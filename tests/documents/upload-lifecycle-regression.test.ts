/* eslint-disable @typescript-eslint/no-explicit-any */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createDocumentUploadService, reconcilePendingDocumentUploads } from "../../lib/documents/prisma-registration";
import { createDocumentProcessingService } from "../../lib/documents/prisma-processing";

const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const bytes = Buffer.from("%PDF-1.7 checksum regression fixture");
const principal = { id: "principal_1", authUserId: "user_1", sessionId: "session_1" } as never;
const metadata = { fileName: "fixture.pdf", mimeType: "application/pdf", size: bytes.length };

function registrationHarness(storage: Record<string, unknown>) {
  const intent: Record<string, any> = {};
  const docs: Record<string, any>[] = [];
  const transaction = async (fn: (tx: any) => unknown) => fn({
    documentUploadIntent: {
      findUnique: async () => null,
      create: async ({ data }: any) => Object.assign(intent, data),
      createMany: async ({ data }: any) => {
        if (intent.id && data.some((entry: any) => entry.id === intent.id)) {
          return { count: 0 };
        }
        if (data.length > 0) Object.assign(intent, data[0]);
        return { count: data.length };
      },
      updateMany: async ({ where, data }: any) => {
        if (where.id !== intent.id || where.status !== intent.status) return { count: 0 };
        Object.assign(intent, data); return { count: 1 };
      },
    },
    document: { create: async ({ data }: any) => { docs.push(data); return { ...data, createdAt: new Date(0) }; } },
    authorizationAuditEvent: { create: async () => undefined },
    contractLensPrincipal: { findFirst: async () => ({ id: "principal_1", authUserId: "user_1", principalType: "INTERNAL", authUser: { emailVerified: true, sessions: [{ id: "session_1" }] } }) },
    membership: { findMany: async () => [{ id: "membership_1", principalId: "principal_1", organizationId: "org_1", role: "MEMBER", status: "ACTIVE", organization: { id: "org_1", status: "ACTIVE", defaultWorkspaceId: "ws_1", defaultWorkspace: { id: "ws_1", organizationId: "org_1", status: "ACTIVE", isDefault: true } } }] },
  });
  const db = { $transaction: transaction, documentUploadIntent: { updateMany: async ({ where, data }: any) => transaction(async (tx) => tx.documentUploadIntent.updateMany({ where, data })) } } as any;
  const service = createDocumentUploadService(db, async () => ({ level: "A1", verified: true, evidenceId: "test-evidence-id", expiresAt: new Date("2099-01-01T00:00:00.000Z") }), storage as any);
  return { service, intent, docs };
}

test("registration separates metadata request checksum from persisted byte checksum and processing retrieves original bytes", async () => {
  const ref = { id: "", checksum: digest(bytes), size: bytes.length };
  const { service, intent, docs } = registrationHarness({ put: async (input: any) => { ref.id = input.objectReferenceId; return ref; } });
  const result = await service(principal, metadata, bytes, "123e4567-e89b-12d3-a456-426614174000", "123e4567-e89b-12d3-a456-426614174001");
  const requestDigest = digest(Buffer.concat([Buffer.from(JSON.stringify(metadata)), bytes]));
  assert.equal(result.allowed, true, JSON.stringify(result));
  assert.notEqual(intent.requestChecksum, digest(bytes));
  assert.equal(intent.requestChecksum, requestDigest);
  assert.equal(intent.objectChecksum, digest(bytes));
  assert.equal(docs[0].objectChecksum, digest(bytes));
  assert.equal(intent.objectSize, bytes.length);
  assert.equal(docs[0].objectReferenceId, ref.id);
  let retrieved: Record<string, unknown> | undefined;
  const processingToken = "upload-regression-processing-token";
  const processingQuery = async (strings: TemplateStringsArray) => {
    const query = strings.join("?");
    if (query.includes('"processingAttemptCount" >=') && query.includes("SET")) return [];
    if (query.includes('SET\n          "processingLeaseToken"')) {
      return [{ processingLeaseToken: processingToken }];
    }
    if (query.includes("'FINALIZING'")) return [{ id: docs[0].id }];
    if (query.includes("'PROCESSED'")) return [{ id: docs[0].id }];
    if (query.includes("'FAILED'")) return [{ id: docs[0].id }];
    if (query.includes('UPDATE "Document"\n      SET\n        "processingLeaseExpiresAt"')) {
      return [{ id: docs[0].id }];
    }
    throw new Error(`Unexpected SQL in upload processing mock: ${query}`);
  };
  const processingTransaction = {
    $queryRaw: processingQuery,
    documentChunk: {
      createMany: async () => ({ count: 1 }),
      deleteMany: async () => ({ count: 0 }),
    },
  };
  const processingDb = {
    document: {
      findFirst: async () => ({
        id: docs[0].id,
        status: "PROCESSING",
        quarantined: true,
        organizationId: "org_1",
        workspaceId: "ws_1",
        createdByPrincipalId: "principal_1",
        objectReferenceId: ref.id,
        objectChecksum: digest(bytes),
        objectSize: bytes.length,
        size: bytes.length,
        mimeType: "application/pdf",
      }),
    },
    $queryRaw: processingQuery,
    $transaction: async (fn: (tx: any) => unknown) => fn(processingTransaction),
  } as any;
  const processed = await createDocumentProcessingService(processingDb).processStoredDocument({ documentId: docs[0].id }, { get: async (input: Record<string, unknown>) => { retrieved = input; return new Uint8Array(bytes); } } as any, async () => ({ text: "Verified." } as any));
  assert.equal(processed.completed, true);
  assert.equal(retrieved?.checksum, digest(bytes));
  const changed = await createDocumentProcessingService(processingDb).processStoredDocument({ documentId: docs[0].id }, { get: async () => new Uint8Array(Buffer.from("changed")) } as any, async () => ({ text: "unreachable" } as any));
  assert.equal(changed.completed, false);
  assert.equal(changed.reason, "INVALID_DOCUMENT_CONTENT");
});

for (const mismatch of [{ checksum: "f".repeat(64) }, { size: bytes.length + 1 }, { id: "other_object" }]) {
  test(`registration rejects mismatched storage receipt ${Object.keys(mismatch)[0]}`, async () => {
    const { service } = registrationHarness({ put: async (input: any) => ({ id: input.objectReferenceId, checksum: digest(bytes), size: bytes.length, ...mismatch }) });
    const result = await service(principal, metadata, bytes, "123e4567-e89b-12d3-a456-426614174002", "123e4567-e89b-12d3-a456-426614174003");
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "UPLOAD_FINALIZATION_FAILED_RECONCILIATION_PENDING");
  });
}

type Intent = { id: string; status: string; updatedAt: Date; documentId: string; organizationId: string; objectReferenceId: string };
function reconciliationHarness(initial: Intent, hooks: Record<string, (...args: any[]) => any> = {}) {
  const row = { ...initial };
  let deletes = 0;
  const database = {
    documentUploadIntent: {
      findMany: async ({ where }: any) => row.updatedAt < where.updatedAt.lt && where.OR.some((entry: any) => row.status.startsWith(Object.keys(entry.status)[0] === "startsWith" ? entry.status.startsWith : "!")) ? [{ ...row }] : [],
      updateMany: async ({ where, data }: any) => hooks.updateMany ? hooks.updateMany(row, where, data) : row.id === where.id && row.status === where.status && (where.updatedAt?.lt ? row.updatedAt < where.updatedAt.lt : true) ? (Object.assign(row, data), { count: 1 }) : { count: 0 },
      findFirst: async ({ where }: any) => hooks.findFirst ? hooks.findFirst(row, where) : row.id === where.id && row.status === where.status ? { id: row.id } : null,
    },
    document: { findFirst: async () => null },
  } as any;
  const storage = { delete: async () => { deletes++; await hooks.delete?.(row); return true; } };
  return { row, database, storage, get deletes() { return deletes; } };
}
const stale = new Date("2026-12-08T10:00:00.000Z");
const oldIntent = (status = "UPLOADING:upload_owner") => ({ id: "intent_1", status, updatedAt: stale, documentId: "doc_1", organizationId: "org_1", objectReferenceId: "object_1" });
const cutoff = new Date("2026-12-08T11:00:00.000Z");

test("a renewed live upload lease remains protected beyond the former stale threshold", async () => {
  const h = reconciliationHarness({ ...oldIntent(), updatedAt: new Date("2026-12-08T11:59:30.000Z") });
  const result = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  assert.deepEqual(result, { examined: 0, cleaned: 0 });
  assert.equal(h.deletes, 0);
});
test("an expired upload lease is claimed for cleanup", async () => {
  const h = reconciliationHarness(oldIntent());
  const result = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  assert.deepEqual(result, { examined: 1, cleaned: 1 });
  assert.equal(h.row.status, "CLEANED");
  assert.equal(h.deletes, 1);
});
test("competing cleanup workers cannot both claim one intent", async () => {
  const h = reconciliationHarness(oldIntent());
  const [a, b] = await Promise.all([reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff), reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff)]);
  assert.equal(a.cleaned + b.cleaned, 1);
  assert.equal(h.deletes, 1);
});
test("a stale cleanup owner cannot delete or finalize after ownership changes", async () => {
  const h = reconciliationHarness(oldIntent(), { findFirst: async (row) => { row.status = "CLEANING:new_owner"; return null; } });
  const result = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  assert.equal(result.cleaned, 0);
  assert.equal(h.deletes, 0);
  assert.equal(h.row.status, "CLEANING:new_owner");
});
test("finalization and cleanup compete through one conditional state transition", async () => {
  let signalDeleteStarted!: () => void;
  let releaseDelete!: () => void;
  const deleteStarted = new Promise<void>((resolve) => { signalDeleteStarted = resolve; });
  const deleteBarrier = new Promise<void>((resolve) => { releaseDelete = resolve; });
  const h = reconciliationHarness(oldIntent(), { delete: async () => { signalDeleteStarted(); await deleteBarrier; } });
  const cleanupPromise = reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  await deleteStarted;
  const finalization = await h.database.documentUploadIntent.updateMany({ where: { id: "intent_1", status: "UPLOADING:upload_owner" }, data: { status: "REGISTERED" } });
  releaseDelete();
  const cleanup = await cleanupPromise;
  assert.equal(finalization.count, 0);
  assert.equal(cleanup.cleaned, 1);
  assert.equal(h.deletes, 1);
});
test("repeated reconciliation is safe and idempotent", async () => {
  const h = reconciliationHarness(oldIntent());
  const first = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  const second = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  assert.deepEqual(first, { examined: 1, cleaned: 1 });
  assert.deepEqual(second, { examined: 0, cleaned: 0 });
  assert.equal(h.deletes, 1);
});

test("a stale CLEANING lease left by a crashed worker can be reclaimed", async () => {
  const h = reconciliationHarness(oldIntent("CLEANING:abandoned_owner"));
  const result = await reconcilePendingDocumentUploads(h.database, h.storage as any, cutoff);
  assert.deepEqual(result, { examined: 1, cleaned: 1 });
  assert.equal(h.row.status, "CLEANED");
  assert.equal(h.deletes, 1);
});
