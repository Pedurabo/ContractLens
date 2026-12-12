import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import * as processingApi from "../../lib/documents/prisma-processing";
import { createDocumentProcessingService } from "../../lib/documents/prisma-processing";

const bytes = Buffer.from("%PDF-1.7 trusted fixture");
const checksum = createHash("sha256").update(bytes).digest("hex");
const source = {
  id: "doc_1",
  status: "PROCESSING",
  quarantined: true,
  organizationId: "org_1",
  workspaceId: "ws_1",
  createdByPrincipalId: "principal_1",
  objectReferenceId: "123e4567-e89b-12d3-a456-426614174000",
  objectChecksum: checksum,
  objectSize: bytes.length,
  size: bytes.length,
  mimeType: "application/pdf",
};

function harness(overrides: Record<string, unknown> = {}) {
  const writes: string[] = [];
  const token = randomUUID();
  const transaction = {
    $queryRaw: async (strings: TemplateStringsArray) => {
      const query = strings.join("?");
      if (query.includes('"processingAttemptCount" >=') && query.includes("SET")) {
        writes.push("recovery-check");
        return [];
      }
      if (query.includes('SET\n          "processingLeaseToken"')) {
        if (overrides.objectSize !== undefined && overrides.objectSize !== source.objectSize) {
          writes.push("claim-rejected");
          return [];
        }
        writes.push("claimed");
        return [{ processingLeaseToken: token }];
      }
      const setClause = query.match(/\bSET\b([\s\S]*?)\bWHERE\b/)?.[1] ?? "";
      if (/ "status"\s*=\s*'FINALIZING'/.test(setClause)) {
        writes.push("FINALIZING");
        return [{ id: source.id }];
      }
      if (/ "status"\s*=\s*'PROCESSED'/.test(setClause)) {
        writes.push("PROCESSED");
        return [{ id: source.id }];
      }
      if (query.includes('"status" = \'FAILED\'')) {
        writes.push("FAILED");
        return [{ id: source.id }];
      }
      if (/UPDATE\s+"Document"\s+SET\s+"processingLeaseExpiresAt"/.test(query)) {
        writes.push("renewed");
        if (overrides.supersedeLease) return [];
        return [{ id: source.id }];
      }
      throw new Error(`Unexpected SQL in processing test harness: ${query}`);
    },
    documentChunk: {
      createMany: async () => { writes.push("chunks"); return { count: 1 }; },
      deleteMany: async () => { writes.push("delete-chunks"); return { count: 0 }; },
    },
  };
  const database = {
    document: { findFirst: async () => ({ ...source, ...overrides }) },
    $transaction: async (fn: (tx: unknown) => unknown) => fn(transaction),
    $queryRaw: transaction.$queryRaw,
  };
  return {
    service: createDocumentProcessingService(database as never),
    writes,
    token,
  };
}

test("processing API exposes stored-object processing and token-checked failure only", () => {
  assert.equal("completeDocumentProcessing" in processingApi, false);
  assert.equal("completeDocumentProcessing" in createDocumentProcessingService({} as never), false);
});

test("valid stored bytes are retrieved and finalized under the claimed lease", async () => {
  const { service, writes } = harness();
  let extractionCalls = 0;
  let requested: Record<string, unknown> | undefined;
  const result = await service.processStoredDocument(
    { documentId: source.id },
    {
      get: async (ref: Record<string, unknown>) => {
        requested = ref;
        return new Uint8Array(bytes);
      },
    } as never,
    async () => {
      extractionCalls++;
      return { text: "Verified clause." } as never;
    },
  );

  assert.deepEqual(result, { completed: true, reason: "DOCUMENT_PROCESSED" });
  assert.equal(requested?.checksum, checksum);
  assert.equal(requested?.size, bytes.length);
  assert.equal(extractionCalls, 1);
  assert.deepEqual(writes, ["recovery-check", "claimed", "FINALIZING", "chunks", "PROCESSED"]);
});

test("invalid stored bytes fail the claimed lease without extraction or finalization", async () => {
  const { service, writes } = harness();
  let extractionCalls = 0;
  const result = await service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(Buffer.from("not a pdf file")) } as never,
    async () => {
      extractionCalls++;
      return { text: "Must not be used." } as never;
    },
  );

  assert.deepEqual(result, { completed: false, reason: "INVALID_DOCUMENT_CONTENT" });
  assert.equal(extractionCalls, 0);
  assert.equal(writes.includes("FINALIZING"), false);
  assert.equal(writes.includes("PROCESSED"), false);
  assert.ok(writes.includes("FAILED"));
  assert.ok(writes.includes("delete-chunks"));
});

test("empty extraction fails closed under the claimed lease", async () => {
  const { service, writes } = harness();
  const result = await service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(bytes) } as never,
    async () => ({ text: "   " }) as never,
  );

  assert.deepEqual(result, { completed: false, reason: "NO_READABLE_TEXT" });
  assert.ok(writes.includes("FAILED"));
  assert.equal(writes.includes("PROCESSED"), false);
});

test("stored object metadata mismatch cannot reach extraction", async () => {
  const { service, writes } = harness({ objectSize: bytes.length + 1 });
  let extractionCalls = 0;
  const result = await service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(bytes) } as never,
    async () => {
      extractionCalls++;
      return { text: "Must not be used." } as never;
    },
  );

  assert.deepEqual(result, { completed: false, reason: "DOCUMENT_NOT_CLAIMABLE" });
  assert.equal(extractionCalls, 0);
  assert.ok(writes.includes("claim-rejected"));
  assert.equal(writes.includes("FAILED"), false);
});

test("heartbeat handles transient renewal failures if time remains", async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = Date.now();
  t.mock.method(global.Date, 'now', () => now);

  const writes: string[] = [];
  const token = randomUUID();
  let renewalAttempts = 0;

  const transaction = {
    $queryRaw: async (strings: TemplateStringsArray) => {
      const query = strings.join("?");
      if (/UPDATE\s+"Document"\s+SET\s+"processingLeaseExpiresAt"/.test(query)) {
        renewalAttempts++;
        if (renewalAttempts === 1) {
          throw new Error("Transient DB Error");
        }
        writes.push("renewed");
        return [{ id: source.id }];
      }
      if (query.includes('"processingAttemptCount" >=') && query.includes("SET")) return [];
      if (query.includes('SET\n          "processingLeaseToken"')) return [{ processingLeaseToken: token }];
      const setClause = query.match(/\bSET\b([\s\S]*?)\bWHERE\b/)?.[1] ?? "";
      if (/ "status"\s*=\s*'FINALIZING'/.test(setClause)) {
        return [{ id: source.id }];
      }
      if (/ "status"\s*=\s*'PROCESSED'/.test(setClause)) {
        return [{ id: source.id }];
      }
      return [];
    },
    documentChunk: {
      createMany: async () => ({ count: 1 }),
    }
  };

  const database = {
    document: { findFirst: async () => source },
    $transaction: async (fn: (tx: typeof transaction) => unknown) => fn(transaction),
    $queryRaw: transaction.$queryRaw,
  };

  const service = createDocumentProcessingService(database as never);

  let finishExtraction: (value: { text: string }) => void;
  const extractionPromise = new Promise<{ text: string }>((resolve) => {
    finishExtraction = resolve;
  });

  let signalExtractionStarted!: () => void;
  const extractionStarted = new Promise<void>((resolve) => {
    signalExtractionStarted = resolve;
  });

  const run = service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(bytes) } as never,
    async () => {
      signalExtractionStarted();
      return extractionPromise;
    }
  );

  await extractionStarted;

  // Heartbeat is Math.floor(10 mins / 3) = 200,000 ms.
  // Wait for first heartbeat (fails)
  now += 200000 + 100;
  await t.mock.timers.tick(200000 + 100);
  await new Promise<void>((resolve) => setImmediate(resolve));

  // Second heartbeat (succeeds)
  now += 200000;
  await t.mock.timers.tick(200000);
  await new Promise<void>((resolve) => setImmediate(resolve));

  finishExtraction!({ text: "Resilient." });
  const result = await run;

  assert.deepEqual(result, { completed: true, reason: "DOCUMENT_PROCESSED" });
  assert.equal(renewalAttempts, 2);
  assert.ok(writes.includes("renewed"));
});

test("heartbeat detects superseded lease", async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = Date.now();
  t.mock.method(global.Date, 'now', () => now);

  const { service } = harness({ supersedeLease: true });

  let finishExtraction: (value: { text: string }) => void;
  const extractionPromise = new Promise<{ text: string }>((resolve) => {
    finishExtraction = resolve;
  });

  let signalExtractionStarted!: () => void;
  const extractionStarted = new Promise<void>((resolve) => {
    signalExtractionStarted = resolve;
  });

  const run = service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(bytes) } as never,
    async () => {
      signalExtractionStarted();
      return extractionPromise;
    }
  );

  // Ensure the heartbeat has been installed before advancing mocked time.
  await extractionStarted;

  // Wait for heartbeat
  now += 200000 + 100;
  await t.mock.timers.tick(200000 + 100);
  await new Promise<void>((resolve) => setImmediate(resolve));

  // Heartbeat should have set leaseLost = true because supersedeLease returns []
  finishExtraction!({ text: "Too late." });
  const result = await run;

  assert.deepEqual(result, { completed: false, reason: "DOCUMENT_LEASE_LOST" });
});

test("heartbeat detects local lease expiration", async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = Date.now();
  t.mock.method(global.Date, 'now', () => now);

  // Harness that never responds to renewal to simulate huge delay
  const database = {
    document: { findFirst: async () => source },
    $transaction: async (fn: (tx: { $queryRaw: (strings: TemplateStringsArray) => Promise<Array<{ processingLeaseToken?: string }>> }) => unknown) => fn({
        $queryRaw: async (strings: TemplateStringsArray) => {
            const query = strings.join("?");
            if (query.includes('SET\n          "processingLeaseToken"')) return [{ processingLeaseToken: "token" }];
            if (query.includes('"processingAttemptCount" >=')) return [];
            return [];
        }
    }),
    $queryRaw: async () => new Promise(() => {}) // Never resolves
  };

  const service = createDocumentProcessingService(database as never);

  let signalExtractionStarted!: () => void;
  const extractionStarted = new Promise<void>((resolve) => {
    signalExtractionStarted = resolve;
  });

  const run = service.processStoredDocument(
    { documentId: source.id },
    { get: async () => new Uint8Array(bytes) } as never,
    async () => {
      signalExtractionStarted();
      return new Promise(() => {}); // Long extraction
    }
  );

  // Wait until the processing heartbeat is active.
  await extractionStarted;

  // Advance in three heartbeat intervals, then beyond lease expiry.
  for (let i = 0; i < 3; i++) {
    now += 200000;
    await t.mock.timers.tick(200000);
  }
  now += 100;
  await t.mock.timers.tick(100);

  const result = await run;
  assert.deepEqual(result, { completed: false, reason: "DOCUMENT_LEASE_LOST" });
});