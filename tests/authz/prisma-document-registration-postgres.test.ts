import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.CONTRACTLENS_W1_TEST_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("CONTRACTLENS_W1_TEST_DATABASE_URL is required.");
}

const parsed = new URL(databaseUrl);

if (
  !["postgres:", "postgresql:"].includes(parsed.protocol) ||
  parsed.hostname !== "127.0.0.1" ||
  parsed.port !== "5433" ||
  parsed.pathname !== "/contractlens_w1_acceptance_20261212"
) {
  throw new Error("Refusing test: database is not the dedicated loopback W1 acceptance database.");
}

process.env.DATABASE_URL = databaseUrl;

const { createDocumentRegistrationService } =
  await import("../../lib/documents/prisma-registration");
const { encryptTotpSecret } = await import("../../lib/auth/mfa-totp.mjs");

function client() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl! }),
  });
}

async function assertAcceptanceDatabase(db: PrismaClient) {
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

  assert.equal(rows[0].database, "contractlens_w1_acceptance_20261212");
  assert.ok(
    rows[0].address === "127.0.0.1" ||
    rows[0].address === "127.0.0.1/32",
  );
  assert.equal(rows[0].port, 5433);
}

const mfaEnvironment =
  process.env.VERCEL_ENV || process.env.NODE_ENV || "test";

// NODE_ENV is read-only in the Node.js ProcessEnv type; pass it explicitly.

const testMfaEncryptionKey = "0123456789abcdef".repeat(4);
process.env.MFA_ENCRYPTION_KEY = testMfaEncryptionKey;

async function fixture() {
  const db = client();
  const suffix = randomUUID();
  const userId = `w1-registration-user-${suffix}`;
  const principalId = `w1-registration-principal-${suffix}`;
  const sessionId = `w1-registration-session-${suffix}`;
  const organizationId = `w1-registration-org-${suffix}`;
  const workspaceId = `w1-registration-workspace-${suffix}`;
  const correlationIds: string[] = [];
  const factorId = `w1-registration-factor-${suffix}`;
  const challengeId = `w1-registration-challenge-${suffix}`;
  const evidenceId = `w1-registration-evidence-${suffix}`;
  const sessionExpiresAt = new Date(Date.now() + 60 * 60_000);

  await assertAcceptanceDatabase(db);

  try {
    await db.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: "Synthetic W1 registration test",
          email: `w1-registration-${suffix}@example.test`,
          emailVerified: true,
        },
      });

      await tx.contractLensPrincipal.create({
        data: {
          id: principalId,
          authUserId: userId,
          status: "ACTIVE",
        },
      });

      await tx.session.create({
        data: {
          id: sessionId,
          userId,
          token: `w1-registration-token-${suffix}`,
          expiresAt: sessionExpiresAt,
        },
      });

      await tx.organization.create({
        data: {
          id: organizationId,
          name: `W1 registration ${suffix}`,
        },
      });

      await tx.workspace.create({
        data: {
          id: workspaceId,
          organizationId,
          name: "W1 registration workspace",
          isDefault: true,
        },
      });

      await tx.organization.update({
        where: { id: organizationId },
        data: { defaultWorkspaceId: workspaceId },
      });

      await tx.membership.create({
        data: {
          principalId,
          organizationId,
          role: "OWNER",
          status: "ACTIVE",
        },
      });
    });
    await db.$transaction(async (tx) => {
      const verifiedAt = new Date();
      const evidenceExpiresAt = new Date(
        sessionExpiresAt.getTime() - 1_000,
      );

      await tx.mfaFactor.create({
        data: {
          id: factorId,
          principalId,
          encryptedSecret: encryptTotpSecret(
            "JBSWY3DPEHPK3PXP",
            { NODE_ENV: "test", MFA_ENCRYPTION_KEY: testMfaEncryptionKey },
          ),
          status: "ACTIVE",
          lastUsedStep: -1n,
          version: 1,
          verifiedAt,
        },
      });

      await tx.mfaChallenge.create({
        data: {
          id: challengeId,
          principalId,
          sessionId,
          organizationId,
          environment: mfaEnvironment,
          factorId,
          action: "document:create",
          expiresAt: new Date(verifiedAt.getTime() + 300_000),
          assuranceExpiresAt: evidenceExpiresAt,
          consumedAt: verifiedAt,
        },
      });

      await tx.mfaEvidence.create({
        data: {
          id: evidenceId,
          challengeId,
          principalId,
          sessionId,
          organizationId,
          environment: mfaEnvironment,
          action: "document:create",
          factorId,
          factorVersion: 1,
          assuranceLevel: "A1",
          verifiedAt,
          expiresAt: evidenceExpiresAt,
        },
      });
    });
  } catch (error) {
    await db.$disconnect();
    throw error;
  }

  return {
    db,
    principal: { id: principalId, authUserId: userId, sessionId },
    principalId,
    organizationId,
    workspaceId,

    correlationId() {
      const id = `w1-registration-${suffix}-${randomUUID()}`;
      correlationIds.push(id);
      return id;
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


        await cleanupDb.mfaEvidence.deleteMany({
          where: { principalId },
        });

        await cleanupDb.mfaChallenge.deleteMany({
          where: { principalId },
        });

        await cleanupDb.mfaFactor.deleteMany({
          where: { principalId },
        });

        // Remove metadata-only documents before deleting their organization.
        await cleanupDb.document.deleteMany({
          where: { organizationId },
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
        await db.$disconnect();
      }
    },
  };
}

const validMetadata = {
  fileName: "w1-registration-agreement.pdf",
  mimeType: "application/pdf",
  size: 1024,
};



test("PostgreSQL: registration persists tenant-attributed document and ALLOW audit together", async () => {
  const f = await fixture();
  const correlationId = f.correlationId();
  let documentId: string | null = null;

  try {
    const service = createDocumentRegistrationService(f.db);
    const result = await service(f.principal, validMetadata, correlationId);

    assert.equal(result.allowed, true);

    if (!result.allowed) {
      throw new Error("Registration unexpectedly denied.");
    }

    const registeredDocument = result.document as { id: string } | null | undefined;
    assert.ok(registeredDocument?.id, "Registration must return a document ID.");
    documentId = registeredDocument.id;

    const stored = await f.db.document.findUniqueOrThrow({
      where: { id: documentId! },
    });

    assert.equal(stored.organizationId, f.organizationId);
    assert.equal(stored.workspaceId, f.workspaceId);
    assert.equal(stored.createdByPrincipalId, f.principalId);
    assert.equal(stored.name, validMetadata.fileName);
    assert.equal(stored.mimeType, validMetadata.mimeType);
    assert.equal(stored.size, validMetadata.size);
    assert.equal(stored.extractedText, "");
    assert.equal(stored.status, "PROCESSING");
    assert.equal(stored.quarantined, true);

    const event = await f.db.authorizationAuditEvent.findFirstOrThrow({
      where: { correlationId },
    });

    assert.equal(event.actorPrincipalId, f.principalId);
    assert.equal(event.organizationId, f.organizationId);
    assert.equal(event.resourceType, "DOCUMENT");
    assert.equal(event.resourceId, documentId);
    assert.equal(event.action, "document:create");
    assert.equal(event.outcome, "ALLOW");
    assert.equal(event.reasonCode, "AUTHORIZED_DOCUMENT_CREATION");
  } finally {
    await f.cleanup();
  }
});

test("PostgreSQL: audit persistence failure rolls back metadata registration", async () => {
  const f = await fixture();
  const correlationId = f.correlationId();

  try {
    const before = await f.db.document.count({
      where: { organizationId: f.organizationId },
    });

    const failingDatabase = new Proxy(f.db, {
      get(target, property) {
        if (property === "$transaction") {
          return (
            callback: (tx: unknown) => Promise<unknown>,
            options: unknown,
          ) => target.$transaction(
            (tx) => {
              const auditDelegate = new Proxy(tx.authorizationAuditEvent, {
                get(delegate, method) {
                  if (method === "create") {
                    return async () => {
                      throw new Error("Injected W1 audit persistence failure");
                    };
                  }

                  const value = Reflect.get(delegate, method, delegate);
                  return typeof value === "function"
                    ? value.bind(delegate)
                    : value;
                },
              });

              const observed = new Proxy(tx, {
                get(transaction, key) {
                  if (key === "authorizationAuditEvent") {
                    return auditDelegate;
                  }

                  const value = Reflect.get(transaction, key, transaction);
                  return typeof value === "function"
                    ? value.bind(transaction)
                    : value;
                },
              });

              return callback(observed);
            },
            options as never,
          );
        }

        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });

    const service = createDocumentRegistrationService(failingDatabase as never);

    const result = await service(f.principal, validMetadata, correlationId);

    assert.equal(result.allowed, false);
    assert.equal(
      result.reason,
      "DOCUMENT_REGISTRATION_TRANSACTION_FAILED",
    );

    assert.equal(
      await f.db.document.count({
        where: { organizationId: f.organizationId },
      }),
      before,
      "The real PostgreSQL transaction must roll back the document insert.",
    );

    assert.equal(
      await f.db.authorizationAuditEvent.count({
        where: { correlationId },
      }),
      0,
      "The failed audit event must not persist.",
    );
  } finally {
    await f.cleanup();
  }
});

test("PostgreSQL: denied registration persists DENY audit without creating a document", async () => {
  const f = await fixture();
  const correlationId = f.correlationId();

  try {
    const before = await f.db.document.count({
      where: { organizationId: f.organizationId },
    });

    const service = createDocumentRegistrationService(
      f.db,
      async () => null,
    );

    const result = await service(f.principal, validMetadata, correlationId);

    assert.equal(result.allowed, false);
    assert.equal(result.reason, "A1_ASSURANCE_REQUIRED");

    assert.equal(
      await f.db.document.count({
        where: { organizationId: f.organizationId },
      }),
      before,
    );

    const event = await f.db.authorizationAuditEvent.findFirstOrThrow({
      where: { correlationId },
    });

    assert.equal(event.outcome, "DENY");
    assert.equal(event.reasonCode, "A1_ASSURANCE_REQUIRED");
    assert.equal(event.actorPrincipalId, f.principalId);
    assert.equal(event.organizationId, f.organizationId);
    assert.equal(event.resourceId, null);
  } finally {
    await f.cleanup();
  }
});
