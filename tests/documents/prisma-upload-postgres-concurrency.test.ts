import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.CONTRACTLENS_W1_TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error("CONTRACTLENS_W1_TEST_DATABASE_URL is required for isolated PostgreSQL upload tests.");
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

// Ensure any application singleton imported below is also bound to this
// dedicated test database, never the normal DATABASE_URL.
process.env.DATABASE_URL = databaseUrl;

const {
  createDocumentUploadService,
  reconcilePendingDocumentUploads,
} = await import("../../lib/documents/prisma-registration");

const pdfBytes = Buffer.from("%PDF-1.7\nContractLens W1 concurrency fixture\n");
const checksum = createHash("sha256").update(pdfBytes).digest("hex");

function client() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl! }),
  });
}

async function assertAcceptanceDatabase(db: ReturnType<typeof client>) {
  const rows = await db.$queryRaw<Array<{
    database: string;
    address: string;
    port: number;
  }>>`
    SELECT
      current_database() AS database,
      inet_server_addr()::text AS address,
      inet_server_port() AS port
  `;

  const identity = rows[0];
  assert.equal(identity.database, "contractlens_w1_acceptance_20261212");
  assert.ok(
    identity.address === "127.0.0.1" ||
    identity.address === "127.0.0.1/32",
  );
  assert.equal(identity.port, 5433);
}

async function tenantFixture() {
  const owner = client();
  const suffix = randomUUID();
  const userId = `w1-upload-user-${suffix}`;
  const principalId = `w1-upload-principal-${suffix}`;
  const sessionId = `w1-upload-session-${suffix}`;
  const organizationId = `w1-upload-org-${suffix}`;
  const workspaceId = `w1-upload-workspace-${suffix}`;
  const correlationIds: string[] = [];

  try {
    await assertAcceptanceDatabase(owner);

    await owner.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: "Synthetic W1 upload concurrency fixture",
          email: `w1-upload-${suffix}@example.test`,
          emailVerified: true,
        },
      });

      await tx.contractLensPrincipal.create({
        data: { id: principalId, authUserId: userId },
      });

      await tx.session.create({
        data: {
          id: sessionId,
          userId,
          token: `w1-upload-token-${suffix}`,
          expiresAt: new Date(Date.now() + 60 * 60_000),
        },
      });

      await tx.organization.create({
        data: {
          id: organizationId,
          name: `W1 upload concurrency ${suffix}`,
        },
      });

      await tx.workspace.create({
        data: {
          id: workspaceId,
          organizationId,
          name: "W1 concurrency workspace",
          isDefault: true,
        },
      });

      await tx.organization.update({
        where: { id: organizationId },
        data: { defaultWorkspaceId: workspaceId },
      });

      await tx.membership.create({
        data: {
          id: `w1-upload-membership-${suffix}`,
          principalId,
          organizationId,
          role: "OWNER",
          status: "ACTIVE",
        },
      });
    });
  } catch (error) {
    await owner.$disconnect();
    throw error;
  }

  return {
    owner,
    principal: { id: principalId, authUserId: userId, sessionId },
    principalId,
    userId,
    organizationId,
    workspaceId,
    correlationId() {
      const value = `w1-upload-${suffix}-${randomUUID()}`;
      correlationIds.push(value);
      return value;
    },
    async cleanup() {
      const cleanupDb = client();
      try {
        await assertAcceptanceDatabase(cleanupDb);

        if (correlationIds.length) {
          await cleanupDb.authorizationAuditEvent.deleteMany({
            where: { correlationId: { in: correlationIds } },
          });
        }

        await cleanupDb.document.deleteMany({
          where: { createdByPrincipalId: principalId },
        });

        await cleanupDb.documentUploadIntent.deleteMany({
          where: { principalId },
        });

        await cleanupDb.organization.updateMany({
          where: { id: organizationId },
          data: { defaultWorkspaceId: null },
        });

        await cleanupDb.organization.deleteMany({
          where: { id: organizationId },
        });

        await cleanupDb.user.deleteMany({
          where: { id: userId },
        });
      } finally {
        await cleanupDb.$disconnect();
        await owner.$disconnect();
      }
    },
  };
}

async function intentFixture(status: string) {
  const owner = client();
  const suffix = randomUUID();
  const id = `w1-upload-intent-${suffix}`;

  await assertAcceptanceDatabase(owner);
  await owner.documentUploadIntent.create({
    data: {
      id,
      principalId: `w1-synthetic-principal-${suffix}`,
      idempotencyKey: `w1-intent-${suffix}`,
      requestChecksum: "a".repeat(64),
      organizationId: `w1-synthetic-org-${suffix}`,
      workspaceId: `w1-synthetic-workspace-${suffix}`,
      documentId: `w1-synthetic-document-${suffix}`,
      objectReferenceId: `w1-synthetic-object-${suffix}`,
      objectChecksum: "b".repeat(64),
      objectSize: pdfBytes.byteLength,
      contentType: "application/pdf",
      status,
      updatedAt: new Date(Date.now() - 5 * 60_000),
    },
  });

  return {
    owner,
    id,
    async cleanup() {
      try {
        await owner.documentUploadIntent.deleteMany({ where: { id } });
      } finally {
        await owner.$disconnect();
      }
    },
  };
}

test("two independent upload requests reserve one idempotency key and store one object", {
  timeout: 45_000,
}, async () => {
  const f = await tenantFixture();
  const workers = [client(), client()];
  let putCalls = 0;

  let releaseAssurance!: () => void;
  const assuranceBarrier = new Promise<void>((resolve) => {
    releaseAssurance = resolve;
  });
  let assuranceCalls = 0;

  const resolveAssurance = async () => {
    assuranceCalls += 1;
    if (assuranceCalls <= 2) {
      if (assuranceCalls === 2) releaseAssurance();
      await assuranceBarrier;
    }

    return {
      level: "A1" as const,
      verified: true as const,
      evidenceId: "test-evidence-id",
      expiresAt: new Date(Date.now() + 60 * 60_000),
    };
  };

  const storage = {
    async put(input: {
      objectReferenceId: string;
      bytes: Uint8Array;
    }) {
      putCalls += 1;
      return {
        id: input.objectReferenceId,
        checksum: createHash("sha256").update(input.bytes).digest("hex"),
        size: input.bytes.byteLength,
      };
    },
    async delete() {
      return true;
    },
  };

  try {
    await Promise.all(workers.map(assertAcceptanceDatabase));

    const uploads = workers.map((db) =>
      createDocumentUploadService(db, resolveAssurance, storage as never),
    );

    const metadata = {
      fileName: "concurrent-upload.pdf",
      mimeType: "application/pdf",
      size: pdfBytes.byteLength,
    };
    const idempotencyKey = `w1-idempotency-${randomUUID()}`;

    const correlationIds = [f.correlationId(), f.correlationId()];

    const results = await Promise.all(
      uploads.map((upload, index) =>
        upload(
          f.principal,
          metadata,
          pdfBytes,
          correlationIds[index],
          idempotencyKey,
        ),
      ),
    );

    assert.equal(results.length, 2);

    const successfulUploads = results.filter(
      (result) => result.allowed && !("duplicate" in result && result.duplicate),
    );
    assert.equal(successfulUploads.length, 1);

    const duplicateOrPending = results.filter(
      (result) =>
        (result.allowed && "duplicate" in result && result.duplicate) ||
        (!result.allowed && result.reason === "UPLOAD_ALREADY_IN_PROGRESS"),
    );
    assert.equal(duplicateOrPending.length, 1);
    assert.equal(putCalls, 1);

    const intent = await f.owner.documentUploadIntent.findUniqueOrThrow({
      where: {
        principalId_idempotencyKey: {
          principalId: f.principalId,
          idempotencyKey,
        },
      },
    });

    const auditEvents = await f.owner.authorizationAuditEvent.findMany({
      where: { correlationId: { in: correlationIds } },
      select: { action: true, outcome: true, resourceId: true },
    });
    assert.equal(auditEvents.length, 2);
    for (const event of auditEvents) {
      assert.equal(event.action, "document:create");
      assert.equal(event.outcome, "ALLOW");
      assert.equal(event.resourceId, intent.documentId);
    }

    const duplicateResult = results.find(
      (result) => result.allowed && "duplicate" in result && result.duplicate && "document" in result,
    );
    if (duplicateResult && duplicateResult.allowed === true) {
      const document: unknown = duplicateResult.document;
      if (typeof document === "object" && document !== null && "id" in document) {
        assert.equal(document.id, intent.documentId);
      }
    }

    assert.equal(intent.status, "REGISTERED");
    assert.equal(
      await f.owner.document.count({ where: { id: intent.documentId } }),
      1,
    );
    assert.equal(
      await f.owner.documentUploadIntent.count({
        where: { principalId: f.principalId, idempotencyKey },
      }),
      1,
    );
  } finally {
    await Promise.all(workers.map((db) => db.$disconnect()));
    await f.cleanup();
  }
});

test("two reconciliation workers reclaim one abandoned CLEANING lease only once", async () => {
  const f = await intentFixture("CLEANING:abandoned-worker");
  const workers = [client(), client()];
  let deleteCalls = 0;

  const storage = {
    async delete() {
      deleteCalls += 1;
      return true;
    },
  };

  try {
    await Promise.all(workers.map(assertAcceptanceDatabase));

    const cutoff = new Date(Date.now() - 60_000);
    const results = await Promise.all(
      workers.map((db) =>
        reconcilePendingDocumentUploads(db, storage as never, cutoff, 20),
      ),
    );

    const saved = await f.owner.documentUploadIntent.findUniqueOrThrow({
      where: { id: f.id },
    });

    assert.equal(deleteCalls, 1);
    assert.equal(saved.status, "CLEANED");
    assert.equal(results[0].cleaned + results[1].cleaned, 1);
  } finally {
    await Promise.all(workers.map((db) => db.$disconnect()));
    await f.cleanup();
  }
});

test("a cleanup claim prevents a competing upload finalizer from claiming the same intent", {
  timeout: 30_000,
}, async () => {
  const f = await intentFixture("UPLOADING:upload-owner");
  const worker = client();

  let signalDeleteStarted!: () => void;
  let releaseDelete!: () => void;
  const deleteStarted = new Promise<void>((resolve) => {
    signalDeleteStarted = resolve;
  });
  const deleteGate = new Promise<void>((resolve) => {
    releaseDelete = resolve;
  });

  const storage = {
    async delete() {
      signalDeleteStarted();
      await deleteGate;
      return true;
    },
  };

  try {
    await assertAcceptanceDatabase(worker);

    const reconciliation = reconcilePendingDocumentUploads(
      worker,
      storage as never,
      new Date(Date.now() - 60_000),
      20,
    );

    await deleteStarted;

    // This is the same owner/status condition used by upload finalization.
    const competingFinalizer = await f.owner.documentUploadIntent.updateMany({
      where: {
        id: f.id,
        status: "UPLOADING:upload-owner",
        updatedAt: { gte: new Date(Date.now() - 60_000) },
      },
      data: { status: "OBJECT_STORED:upload-owner" },
    });

    assert.equal(competingFinalizer.count, 0);

    releaseDelete();
    await reconciliation;

    const saved = await f.owner.documentUploadIntent.findUniqueOrThrow({
      where: { id: f.id },
    });
    assert.equal(saved.status, "CLEANED");
  } finally {
    releaseDelete();
    await worker.$disconnect();
    await f.cleanup();
  }
});

test("reconciliation preserves an object whose matching document is registered", async () => {
  const f = await tenantFixture();
  const worker = client();
  const suffix = randomUUID();
  const documentId = `w1-registered-document-${suffix}`;
  const objectReferenceId = `w1-registered-object-${suffix}`;
  let deleteCalls = 0;

  const storage = {
    async delete() {
      deleteCalls += 1;
      return true;
    },
  };

  try {
    await assertAcceptanceDatabase(worker);

    await f.owner.document.create({
      data: {
        id: documentId,
        name: "registered.pdf",
        originalName: "registered.pdf",
        mimeType: "application/pdf",
        size: pdfBytes.byteLength,
        extractedText: "",
        status: "PROCESSING",
        organizationId: f.organizationId,
        workspaceId: f.workspaceId,
        createdByPrincipalId: f.principalId,
        quarantined: true,
        objectReferenceId,
        objectChecksum: checksum,
        objectSize: pdfBytes.byteLength,
      },
    });

    const intentId = `w1-registered-intent-${suffix}`;
    await f.owner.documentUploadIntent.create({
      data: {
        id: intentId,
        principalId: f.principalId,
        idempotencyKey: `w1-registered-key-${suffix}`,
        requestChecksum: checksum,
        organizationId: f.organizationId,
        workspaceId: f.workspaceId,
        documentId,
        objectReferenceId,
        objectChecksum: checksum,
        objectSize: pdfBytes.byteLength,
        contentType: "application/pdf",
        status: "UPLOADING:stale-owner",
        updatedAt: new Date(Date.now() - 5 * 60_000),
      },
    });

    await reconcilePendingDocumentUploads(
      worker,
      storage as never,
      new Date(Date.now() - 60_000),
      20,
    );

    const saved = await f.owner.documentUploadIntent.findUniqueOrThrow({
      where: { id: intentId },
    });

    assert.equal(saved.status, "REGISTERED");
    assert.equal(deleteCalls, 0);
  } finally {
    await worker.$disconnect();
    await f.cleanup();
  }
});


