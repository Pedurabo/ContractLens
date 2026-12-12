import "./w1-database-guard";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const databaseUrl = process.env.CONTRACTLENS_W1_TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error("CONTRACTLENS_W1_TEST_DATABASE_URL is required for isolated PostgreSQL processing tests.");
}

const parsedDatabaseUrl = new URL(databaseUrl);
if (
  !["postgres:", "postgresql:"].includes(parsedDatabaseUrl.protocol) ||
  parsedDatabaseUrl.hostname !== "127.0.0.1" ||
  parsedDatabaseUrl.port !== "5433" ||
  parsedDatabaseUrl.pathname !== "/contractlens_w1_acceptance_20261212"
) {
  throw new Error("Refusing PostgreSQL tests: URL is not the dedicated loopback W1 acceptance database.");
}

process.env.DATABASE_URL = databaseUrl;
const { createDocumentProcessingService } =
  await import("../../lib/documents/prisma-processing");

const bytes = Buffer.from("%PDF-1.7 ContractLens processing lease fixture");
const checksum = createHash("sha256").update(bytes).digest("hex");

function client() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
}

async function assertAcceptanceDatabase(db: ReturnType<typeof client>) {
  const rows = await db.$queryRaw<Array<{ database: string; address: string; port: number }>>`
    SELECT current_database() AS database, inet_server_addr()::text AS address, inet_server_port() AS port
  `;
  const identity = rows[0];
  assert.equal(identity.database, "contractlens_w1_acceptance_20261212");
  assert.ok(identity.address === "127.0.0.1" || identity.address === "127.0.0.1/32");
  assert.equal(identity.port, 5433);
}

async function fixture() {
  const suffix = randomUUID();
  const owner = client();
  const userId = `processing-user-${suffix}`;
  const principalId = `processing-principal-${suffix}`;
  const organizationId = `processing-org-${suffix}`;
  const workspaceId = `processing-workspace-${suffix}`;
  const documentId = `processing-document-${suffix}`;
  const objectReferenceId = `processing-object-${suffix}`;

  try {
    await assertAcceptanceDatabase(owner);
    await owner.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: "Synthetic processing lease test",
          email: `${suffix}@example.test`,
          emailVerified: true,
        },
      });
      await tx.contractLensPrincipal.create({
        data: { id: principalId, authUserId: userId },
      });
      await tx.organization.create({
        data: { id: organizationId, name: `Processing lease ${suffix}` },
      });
      await tx.workspace.create({
        data: {
          id: workspaceId,
          organizationId,
          name: "Processing lease test workspace",
          isDefault: true,
        },
      });
      await tx.organization.update({
        where: { id: organizationId },
        data: { defaultWorkspaceId: workspaceId },
      });
      await tx.document.create({
        data: {
          id: documentId,
          name: "processing-lease.pdf",
          originalName: "processing-lease.pdf",
          mimeType: "application/pdf",
          size: bytes.byteLength,
          extractedText: "",
          status: "PROCESSING",
          organizationId,
          workspaceId,
          createdByPrincipalId: principalId,
          quarantined: true,
          objectReferenceId,
          objectChecksum: checksum,
          objectSize: bytes.byteLength,
        },
      });
    });
  } catch (error) {
    await owner.$disconnect();
    throw error;
  }

  async function state() {
    const rows = await owner.$queryRaw<Array<{
      status: string;
      quarantined: boolean;
      processingLeaseToken: string | null;
      processingLeaseExpiresAt: Date | null;
      processingAttemptCount: number;
      errorMessage: string | null;
    }>>`
      SELECT
        "status", "quarantined", "processingLeaseToken",
        "processingLeaseExpiresAt", "processingAttemptCount", "errorMessage"
      FROM "Document"
      WHERE "id" = ${documentId}
    `;
    return rows[0];
  }

  async function setLease(options: { token?: string; expiresAt?: Date; attempts?: number }) {
    const token = options.token ?? randomUUID();
    const attempts = options.attempts ?? 1;
    const offsetMs = options.expiresAt
      ? options.expiresAt.getTime() - Date.now()
      : -1000;

    await owner.$executeRaw`
      UPDATE "Document"
      SET
        "processingLeaseToken" = ${token},
        "processingLeaseExpiresAt" =
          CURRENT_TIMESTAMP + (${offsetMs} * INTERVAL '1 millisecond'),
        "processingAttemptCount" = ${attempts}
      WHERE "id" = ${documentId}
    `;
  }

  async function cleanup() {
    try {
      await owner.documentChunk.deleteMany({ where: { documentId } });
      await owner.document.deleteMany({ where: { id: documentId } });
      await owner.organization.updateMany({
        where: { id: organizationId },
        data: { defaultWorkspaceId: null },
      });
      await owner.organization.deleteMany({ where: { id: organizationId } });
      await owner.user.deleteMany({ where: { id: userId } });
    } finally {
      await owner.$disconnect();
    }
  }

  return { owner, documentId, objectReferenceId, state, setLease, cleanup };
}

function storage(get?: () => Promise<Uint8Array>) {
  return {
    get: async () => get ? get() : new Uint8Array(bytes),
  } as never;
}

const extractText = async () => ({ text: "Verified clause from the stored PDF." }) as never;

test("two independent PostgreSQL workers cannot claim one document concurrently", async () => {
  const f = await fixture();
  const clients = [client(), client()];
  try {
    await Promise.all(clients.map(assertAcceptanceDatabase));
    let reads = 0;
    const services = clients.map((db) => createDocumentProcessingService(db));
    const results = await Promise.all(services.map((service) =>
      service.processStoredDocument(
        { documentId: f.documentId },
        storage(async () => { reads++; return new Uint8Array(bytes); }),
        extractText,
      )
    ));

    assert.equal(results.filter((result) => result.completed).length, 1);
    assert.equal(reads, 1);
    const saved = await f.state();
    assert.equal(saved.status, "PROCESSED");
    assert.equal(saved.quarantined, false);
    assert.equal(saved.processingAttemptCount, 1);
    assert.equal(saved.processingLeaseToken, null);
    assert.equal(saved.processingLeaseExpiresAt, null);
    const chunks = await f.owner.documentChunk.findMany({ where: { documentId: f.documentId } });
    assert.equal(chunks.length, 1);
    assert.equal(chunks[0].content, "Verified clause from the stored PDF.");
  } finally {
    await Promise.all(clients.map((db) => db.$disconnect()));
    await f.cleanup();
  }
});

test("an expired lease is reclaimed with a new token and incremented attempt count", async () => {
  const f = await fixture();
  const worker = client();
  try {
    await assertAcceptanceDatabase(worker);
    const oldToken = randomUUID();
    await f.setLease({ token: oldToken, expiresAt: new Date(Date.now() - 5000), attempts: 1 });
    const result = await createDocumentProcessingService(worker).processStoredDocument(
      { documentId: f.documentId }, storage(), extractText,
    );
    assert.deepEqual(result, { completed: true, reason: "DOCUMENT_PROCESSED" });
    const saved = await f.state();
    assert.equal(saved.status, "PROCESSED");
    assert.equal(saved.processingAttemptCount, 2);
    assert.equal(saved.processingLeaseToken, null);
  } finally {
    await worker.$disconnect();
    await f.cleanup();
  }
});

test("a stale worker cannot finalize after another worker reclaims its expired lease", async () => {
  const f = await fixture();
  const oldWorker = client();
  const newWorker = client();
  let releaseOldExtraction!: () => void;
  let signalOldExtraction!: () => void;
  const oldExtractionStarted = new Promise<void>((resolve) => { signalOldExtraction = resolve; });
  const holdOldExtraction = new Promise<void>((resolve) => { releaseOldExtraction = resolve; });

  try {
    await Promise.all([oldWorker, newWorker].map(assertAcceptanceDatabase));
    const oldService = createDocumentProcessingService(oldWorker);
    const newService = createDocumentProcessingService(newWorker);

    const oldRun = oldService.processStoredDocument(
      { documentId: f.documentId },
      storage(),
      async () => {
        signalOldExtraction();
        await holdOldExtraction;
        return { text: "Stale worker text must not persist." } as never;
      },
    );

    await oldExtractionStarted;
    await f.owner.$executeRaw`
      UPDATE "Document"
      SET "processingLeaseExpiresAt" = CURRENT_TIMESTAMP - INTERVAL '1 second'
      WHERE "id" = ${f.documentId}
    `;

    const newRun = await newService.processStoredDocument(
      { documentId: f.documentId }, storage(),
      async () => ({ text: "Current lease owner text." }) as never,
    );
    releaseOldExtraction();
    const oldResult = await oldRun;

    assert.deepEqual(newRun, { completed: true, reason: "DOCUMENT_PROCESSED" });
    assert.equal(oldResult.completed, false);
    assert.equal(oldResult.reason, "DOCUMENT_LEASE_LOST");
    const saved = await f.state();
    assert.equal(saved.status, "PROCESSED");
    assert.equal(saved.processingAttemptCount, 2);
    const chunks = await f.owner.documentChunk.findMany({ where: { documentId: f.documentId } });
    assert.deepEqual(chunks.map((chunk) => chunk.content), ["Current lease owner text."]);
  } finally {
    releaseOldExtraction();
    await Promise.all([oldWorker.$disconnect(), newWorker.$disconnect()]);
    await f.cleanup();
  }
});

test("an expired lease at the attempt limit is failed and its chunks are deleted", async () => {
  const f = await fixture();
  const worker = client();
  try {
    await assertAcceptanceDatabase(worker);
    await f.owner.documentChunk.create({
      data: {
        documentId: f.documentId,
        content: "must be removed",
        chunkIndex: 0,
        startChar: 0,
        endChar: 15,
      },
    });
    await f.setLease({ expiresAt: new Date(Date.now() - 5000), attempts: 3 });

    const result = await createDocumentProcessingService(worker).processStoredDocument(
      { documentId: f.documentId }, storage(), extractText,
    );
    assert.deepEqual(result, { completed: false, reason: "PROCESSING_ATTEMPTS_EXHAUSTED" });
    const saved = await f.state();
    assert.equal(saved.status, "FAILED");
    assert.equal(saved.quarantined, true);
    assert.equal(saved.processingAttemptCount, 3);
    assert.equal(saved.processingLeaseToken, null);
    assert.equal(saved.errorMessage, "Document processing did not complete in time.");
    assert.equal((await f.owner.documentChunk.findMany({ where: { documentId: f.documentId } })).length, 0);
  } finally {
    await worker.$disconnect();
    await f.cleanup();
  }
});

test("failure requires the live lease token and terminal failure cannot be repeated", async () => {
  const f = await fixture();
  const worker = client();
  try {
    await assertAcceptanceDatabase(worker);
    const token = randomUUID();
    await f.setLease({ token, expiresAt: new Date(Date.now() + 10 * 60_000), attempts: 1 });
    await f.owner.documentChunk.create({
      data: {
        documentId: f.documentId,
        content: "must be removed",
        chunkIndex: 0,
        startChar: 0,
        endChar: 15,
      },
    });
    const service = createDocumentProcessingService(worker);

    assert.deepEqual(
      await service.failDocumentProcessing({
        documentId: f.documentId,
        leaseToken: "not-the-owner-token",
        reason: "EXTRACTION_FAILED",
      }),
      { failed: false, reason: "DOCUMENT_LEASE_LOST" },
    );

    assert.deepEqual(
      await service.failDocumentProcessing({
        documentId: f.documentId,
        leaseToken: token,
        reason: "EXTRACTION_FAILED",
      }),
      { failed: true, reason: "DOCUMENT_PROCESSING_FAILED" },
    );

    assert.deepEqual(
      await service.failDocumentProcessing({
        documentId: f.documentId,
        leaseToken: token,
        reason: "NO_READABLE_TEXT",
      }),
      { failed: false, reason: "DOCUMENT_LEASE_LOST" },
    );

    const saved = await f.state();
    assert.equal(saved.status, "FAILED");
    assert.equal(saved.quarantined, true);
    assert.equal(saved.processingLeaseToken, null);
    assert.equal(saved.processingLeaseExpiresAt, null);
    assert.equal((await f.owner.documentChunk.findMany({ where: { documentId: f.documentId } })).length, 0);
  } finally {
    await worker.$disconnect();
    await f.cleanup();
  }
});
