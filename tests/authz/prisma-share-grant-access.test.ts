import "./w1-database-guard";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { prisma } from "@/lib/prisma";
import { PrismaClient } from "@/src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createDocumentAccessService } from "@/lib/authz/prisma-document-access";

before(async () => {
  const identity = await prisma.$queryRaw<Array<{ database: string; address: string; port: number }>>`
    SELECT current_database() AS database, inet_server_addr()::text AS address, inet_server_port() AS port
  `;
  assert.deepEqual(identity[0], {
    database: "contractlens_w1_acceptance_20261212",
    address: "127.0.0.1/32",
    port: 5433,
  }, "authorization integration tests require the dedicated local acceptance database");
});

type FixtureOptions = {
  createGrant?: boolean;
  grantStatus?: string;
  grantExpiresAt?: Date | null;
  grantRevokedAt?: Date | null;
  grantActions?: string[];
  grantorRole?: "OWNER" | "ADMIN";
  grantorPrincipalStatus?: string;
  grantorPolicyVersion?: string;
  recipientEmailVerified?: boolean;
  recipientPrincipalStatus?: string;
  recipientType?: string;
  recipientHasMembership?: boolean;
  wrongRecipient?: boolean;
  sessionExpiresAt?: Date;
};

async function createFixture(options: FixtureOptions = {}) {
  const suffix = randomUUID();
  const userIds: string[] = [];
  const principalIds: string[] = [];
  const organizationIds: string[] = [];

  const createPrincipal = async (
    label: string,
    principalType = "INTERNAL",
    emailVerified = true,
    principalStatus = "ACTIVE",
  ) => {
    const userId = `user-${label}-${suffix}`;
    userIds.push(userId);
    const user = await prisma.user.create({
      data: {
        id: userId,
        name: label,
        email: `${userId}@example.test`,
        emailVerified,
      },
    });
    const principal = await prisma.contractLensPrincipal.create({
      data: {
        id: `principal-${label}-${suffix}`,
        authUserId: user.id,
        principalType,
        status: principalStatus,
      },
    });
    principalIds.push(principal.id);
    return { user, principal };
  };

  const owner = await createPrincipal(
    "grantor",
    "INTERNAL",
    true,
    options.grantorPrincipalStatus ?? "ACTIVE",
  );
  const recipient = await createPrincipal(
    "recipient",
    options.recipientType ?? "EXTERNAL_COLLABORATOR",
    options.recipientEmailVerified ?? true,
    options.recipientPrincipalStatus ?? "ACTIVE",
  );
  const session = await prisma.session.create({
    data: {
      id: `session-${suffix}`,
      token: `token-${suffix}`,
      userId: recipient.user.id,
      expiresAt: options.sessionExpiresAt ?? new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const organization = await prisma.organization.create({
    data: { name: `External share test organization ${suffix}` },
  });
  organizationIds.push(organization.id);
  const workspace = await prisma.workspace.create({
    data: {
      organizationId: organization.id,
      name: `Default workspace ${suffix}`,
      isDefault: true,
    },
  });
  await prisma.organization.update({
    where: { id: organization.id },
    data: { defaultWorkspaceId: workspace.id },
  });

  const grantorMembership = await prisma.membership.create({
    data: {
      principalId: owner.principal.id,
      organizationId: organization.id,
      role: options.grantorRole ?? "OWNER",
      status: "ACTIVE",
    },
  });

  if (options.recipientHasMembership) {
    await prisma.membership.create({
      data: {
        principalId: recipient.principal.id,
        organizationId: organization.id,
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
  }

  const documentText = "EXTERNAL-CONFIDENTIAL-DOCUMENT-TEXT";
  const chunkText = "EXTERNAL-CONFIDENTIAL-CHUNK";
  const document = await prisma.document.create({
    data: {
      name: "Shared agreement",
      originalName: "shared-agreement.pdf",
      mimeType: "application/pdf",
      size: 128,
      extractedText: documentText,
      status: "PROCESSED",
      organizationId: organization.id,
      workspaceId: workspace.id,
      createdByPrincipalId: owner.principal.id,
      quarantined: false,
    },
  });
  await prisma.documentChunk.create({
    data: {
      documentId: document.id,
      content: chunkText,
      chunkIndex: 0,
      startChar: 0,
      endChar: chunkText.length,
      pageNumber: 1,
    },
  });

  if (options.createGrant ?? true) {
    let recipientPrincipalId = recipient.principal.id;
    if (options.wrongRecipient) {
      const other = await createPrincipal("other-recipient");
      recipientPrincipalId = other.principal.id;
    }

    await prisma.shareGrant.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: document.id,
        recipientPrincipalId,
        grantorPrincipalId: owner.principal.id,
        grantorMembershipId: grantorMembership.id,
        grantorPolicyVersion: options.grantorPolicyVersion ?? "p1-f2-v1",
        status: options.grantStatus ?? "ACTIVE",
        expiresAt: options.grantExpiresAt,
        revokedAt: options.grantRevokedAt ?? null,
        permissions: {
          create: (options.grantActions ?? ["document:read"]).map((action) => ({ action })),
        },
      },
    });
  }

  return {
    principal: {
      id: recipient.principal.id,
      authUserId: recipient.user.id,
      sessionId: session.id,
    },
    grantorPrincipalId: owner.principal.id,
    grantorMembershipId: grantorMembership.id,
    documentId: document.id,
    documentText,
    chunkText,
    organizationId: organization.id,
    organizationIds,
    async cleanup() {
      await prisma.authorizationAuditEvent.deleteMany({
        where: { actorPrincipalId: { in: principalIds } },
      });
      for (const id of organizationIds) {
        await prisma.document.deleteMany({ where: { organizationId: id } });
        await prisma.organization.updateMany({
          where: { id },
          data: { defaultWorkspaceId: null },
        });
        await prisma.organization.deleteMany({ where: { id } });
      }
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    },
  };
}

function observeDocumentQueries() {
  const queries: Array<Record<string, unknown>> = [];
  const database = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (callback: (tx: unknown) => Promise<unknown>, options: unknown) =>
          target.$transaction(
            (tx) => {
              const documentDelegate = new Proxy(tx.document, {
                get(delegate, method) {
                  const original = Reflect.get(delegate, method, delegate);
                  if (method === "findFirst") {
                    return (args: Record<string, unknown>) => {
                      queries.push(args);
                      return original.call(delegate, args);
                    };
                  }
                  return typeof original === "function" ? original.bind(delegate) : original;
                },
              });
              const observedTransaction = new Proxy(tx, {
                get(transaction, key) {
                  if (key === "document") return documentDelegate;
                  const value = Reflect.get(transaction, key, transaction);
                  return typeof value === "function" ? value.bind(transaction) : value;
                },
              });
              return callback(observedTransaction);
            },
            options as never,
          );
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return { service: createDocumentAccessService(database), queries };
}

test("external collaborator reads only the exact active recipient-bound document grant", async () => {
  const fixture = await createFixture();
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, true);
    if (result.allowed) {
      assert.equal(result.reason, "EXACT_SHARE_GRANT");
      assert.equal(result.document.extractedText, fixture.documentText);
      assert.equal(result.document.chunks[0]?.content, fixture.chunkText);
    }
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "ALLOW");
    assert.equal(audit.reasonCode, "EXACT_SHARE_GRANT");
    assert.equal(audit.organizationId, fixture.organizationId);
    assert.ok(audit.correlationId);
    assert.equal((audit.metadata as Record<string, unknown>).authorizationPath, "SHARE_GRANT");
    assert.equal("extractedText" in (audit.metadata as Record<string, unknown>), false);
    assert.equal(observed.queries.length, 1);
    const select = observed.queries[0].select as Record<string, unknown>;
    assert.equal(select.extractedText, true);
    assert.ok(select.chunks);
    assert.equal("fileUrl" in select, false);
  } finally {
    await fixture.cleanup();
  }
});

test("missing, wrong-recipient, expired, revoked and wrong-action grants deny before content access", async (t) => {
  const cases: Array<[string, FixtureOptions]> = [
    ["missing", { createGrant: false }],
    ["wrong recipient", { wrongRecipient: true }],
    ["expired", { grantExpiresAt: new Date(Date.now() - 1000) }],
    ["revoked", { grantRevokedAt: new Date() }],
    ["wrong action", { grantActions: ["document:review"] }],
  ];
  for (const [name, options] of cases) {
    await t.test(name, async () => {
      const fixture = await createFixture(options);
      const observed = observeDocumentQueries();
      try {
        const result = await observed.service(fixture.principal, fixture.documentId);
        assert.equal(result.allowed, false);
        assert.equal(result.reason, "RESOURCE_NOT_FOUND");
        const audit = await prisma.authorizationAuditEvent.findFirst({
          where: {
            actorPrincipalId: fixture.principal.id,
            resourceId: fixture.documentId,
            action: "document:read",
          },
        });
        assert.ok(audit);
        assert.equal(audit.outcome, "DENY");
        assert.equal(audit.reasonCode, "RESOURCE_NOT_FOUND");
        assert.ok(audit.correlationId);
        assert.equal(observed.queries.length, 0);
      } finally {
        await fixture.cleanup();
      }
    });
  }
});

test("external collaborators with any membership are denied", async () => {
  const fixture = await createFixture({ recipientHasMembership: true });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "EXTERNAL_PRINCIPAL_HAS_MEMBERSHIP");
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "DENY");
    assert.equal(audit.reasonCode, "EXTERNAL_PRINCIPAL_HAS_MEMBERSHIP");
    assert.equal(observed.queries.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("Admin grantor is denied until a persisted Owner delegation contract exists", async () => {
  const fixture = await createFixture({ grantorRole: "ADMIN" });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "EXACT_SHARE_GRANT_REQUIRED");
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "DENY");
    assert.equal(audit.reasonCode, "EXACT_SHARE_GRANT_REQUIRED");
    assert.equal(observed.queries.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("external principal, verified identity and live session are revalidated before grant lookup", async (t) => {
  const cases: Array<[string, FixtureOptions]> = [
    ["unverified email", { recipientEmailVerified: false }],
    ["inactive principal", { recipientPrincipalStatus: "SUSPENDED" }],
    ["expired session", { sessionExpiresAt: new Date(Date.now() - 1000) }],
    ["internal principal cannot consume a ShareGrant", { recipientType: "INTERNAL" }],
  ];
  for (const [name, options] of cases) {
    await t.test(name, async () => {
      const fixture = await createFixture(options);
      const observed = observeDocumentQueries();
      try {
        const result = await observed.service(fixture.principal, fixture.documentId);
        assert.equal(result.allowed, false);
        assert.equal(observed.queries.length, 0);
      } finally {
        await fixture.cleanup();
      }
    });
  }
});

test("Admin or stale grantor authority and mismatched grant policy version fail closed", async (t) => {
  const cases: Array<[string, FixtureOptions]> = [
    ["inactive grantor", { grantorPrincipalStatus: "SUSPENDED" }],
    ["unsupported grant policy version", { grantorPolicyVersion: "unknown-policy" }],
  ];
  for (const [name, options] of cases) {
    await t.test(name, async () => {
      const fixture = await createFixture(options);
      const observed = observeDocumentQueries();
      try {
        const result = await observed.service(fixture.principal, fixture.documentId);
        assert.equal(result.allowed, false);
        assert.equal(result.reason, "EXACT_SHARE_GRANT_REQUIRED");
        assert.equal(observed.queries.length, 0);
      } finally {
        await fixture.cleanup();
      }
    });
  }
});


function createIndependentPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required for revocation tests.");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

test("ShareGrant revocation is observed by two independent Prisma clients on their next requests", async () => {
  const fixture = await createFixture();
  const secondClient = createIndependentPrismaClient();
  await secondClient.$connect();
  try {
    const instanceA = createDocumentAccessService(prisma);
    const instanceB = createDocumentAccessService(secondClient);

    assert.equal((await instanceA(fixture.principal, fixture.documentId)).allowed, true);
    assert.equal((await instanceB(fixture.principal, fixture.documentId)).allowed, true);

    await prisma.shareGrant.updateMany({
      where: {
        documentId: fixture.documentId,
        recipientPrincipalId: fixture.principal.id,
      },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    // The successful update has committed; measure the latest post-commit
    // denial observed across both independent access-service instances.
    const revocationCommittedAt = Date.now();

    const [afterA, afterB] = await Promise.all([
      instanceA(fixture.principal, fixture.documentId),
      instanceB(fixture.principal, fixture.documentId),
    ]);
    const bothInstancesDeniedAt = Date.now();
    const revocationToDenialMs = bothInstancesDeniedAt - revocationCommittedAt;
    assert.ok(revocationToDenialMs >= 0);
    assert.ok(
      revocationToDenialMs <= 30_000,
      `D-014 denial exceeded 30 seconds: ${revocationToDenialMs}ms`,
    );
    assert.equal(afterA.allowed, false);
    assert.equal(afterA.reason, "RESOURCE_NOT_FOUND");
    assert.equal(afterB.allowed, false);
    assert.equal(afterB.reason, "RESOURCE_NOT_FOUND");
  } finally {
    await secondClient.$disconnect();
    await fixture.cleanup();
  }
});


test("ShareGrant revocation is observed by a separately started Node.js access process", async () => {
  const fixture = await createFixture();

  const runSeparateProcessAccessCheck = () => {
    const probe = `
      (async () => {
        const accessModule = await import("./lib/authz/prisma-document-access.ts");
        const createDocumentAccessService =
          accessModule.createDocumentAccessService ?? accessModule.default?.createDocumentAccessService;
        const prismaModule = await import("./lib/prisma.ts");
        const prisma = prismaModule.prisma ?? prismaModule.default?.prisma;
        if (typeof createDocumentAccessService !== "function") {
          throw new Error("Separate process could not resolve the document access service export.");
        }
        if (!prisma) throw new Error("Separate process could not resolve the Prisma client export.");
        try {
          const identity = await prisma.$queryRaw\`SELECT current_database() AS database, inet_server_addr()::text AS address, inet_server_port() AS port\`;
          if (identity[0]?.database !== "contractlens_w1_acceptance_20261212" || identity[0]?.address !== "127.0.0.1/32" || identity[0]?.port !== 5433) {
            throw new Error("Separate process connected to an unexpected database identity.");
          }
          const principal = JSON.parse(process.env.PROBE_PRINCIPAL);
          const result = await createDocumentAccessService()(principal, process.env.PROBE_DOCUMENT_ID);
          process.stdout.write(JSON.stringify({ database: identity[0].database, address: identity[0].address, port: identity[0].port, allowed: result.allowed, reason: result.reason }));
        } finally {
          await prisma.$disconnect();
        }
      })().catch((error) => {
        console.error(error);
        process.exitCode = 1;
      });
    `;
    const child = spawnSync(process.execPath, [
      "--experimental-strip-types",
      "--loader",
      "./tests/documents/tsconfig-paths-loader.mjs",
      "--input-type=module",
      "--eval",
      probe,
    ], {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 30_000,
      env: {
        ...process.env,
        PROBE_PRINCIPAL: JSON.stringify(fixture.principal),
        PROBE_DOCUMENT_ID: fixture.documentId,
      },
    });
    assert.equal(child.error, undefined, child.error?.message);
    assert.equal(child.status, 0, child.stderr || "separate access process failed");
    return JSON.parse(child.stdout);
  };

  try {
    const beforeRevocation = runSeparateProcessAccessCheck();
    assert.equal(beforeRevocation.database, "contractlens_w1_acceptance_20261212");
    assert.equal(beforeRevocation.address, "127.0.0.1/32");
    assert.equal(beforeRevocation.port, 5433);
    assert.equal(beforeRevocation.allowed, true);

    await prisma.shareGrant.updateMany({
      where: {
        documentId: fixture.documentId,
        recipientPrincipalId: fixture.principal.id,
      },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    const revocationCommittedAt = Date.now();

    const afterRevocation = runSeparateProcessAccessCheck();
    const denialObservedAt = Date.now();
    const revocationToDenialMs = denialObservedAt - revocationCommittedAt;

    assert.equal(afterRevocation.database, "contractlens_w1_acceptance_20261212");
    assert.equal(afterRevocation.address, "127.0.0.1/32");
    assert.equal(afterRevocation.port, 5433);
    assert.equal(afterRevocation.allowed, false);
    assert.equal(afterRevocation.reason, "RESOURCE_NOT_FOUND");
    assert.ok(
      revocationToDenialMs <= 30_000,
      `D-014 separate-process denial exceeded 30 seconds: ${revocationToDenialMs}ms`,
    );
  } finally {
    await fixture.cleanup();
  }
});


test("grantor authority revocation is observed by both independent access instances", async () => {
  const fixture = await createFixture();
  const secondClient = createIndependentPrismaClient();
  await secondClient.$connect();
  try {
    const instanceA = createDocumentAccessService(prisma);
    const instanceB = createDocumentAccessService(secondClient);

    assert.equal((await instanceA(fixture.principal, fixture.documentId)).allowed, true);
    assert.equal((await instanceB(fixture.principal, fixture.documentId)).allowed, true);

    await prisma.membership.update({
      where: { id: fixture.grantorMembershipId },
      data: { status: "REVOKED" },
    });

    const [afterA, afterB] = await Promise.all([
      instanceA(fixture.principal, fixture.documentId),
      instanceB(fixture.principal, fixture.documentId),
    ]);
    assert.equal(afterA.allowed, false);
    assert.equal(afterA.reason, "EXACT_SHARE_GRANT_REQUIRED");
    assert.equal(afterB.allowed, false);
    assert.equal(afterB.reason, "EXACT_SHARE_GRANT_REQUIRED");
  } finally {
    await secondClient.$disconnect();
    await fixture.cleanup();
  }
});


test("external ShareGrant access fails closed when its audit event cannot be persisted", async () => {
  const fixture = await createFixture();
  const database = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (callback: (tx: unknown) => Promise<unknown>, options: unknown) =>
          target.$transaction(
            (tx) => {
              const auditDelegate = new Proxy(tx.authorizationAuditEvent, {
                get(delegate, method) {
                  const original = Reflect.get(delegate, method, delegate);
                  if (method === "create") {
                    return async () => {
                      throw new Error("simulated audit persistence failure");
                    };
                  }
                  return typeof original === "function" ? original.bind(delegate) : original;
                },
              });
              const observedTransaction = new Proxy(tx, {
                get(transaction, key) {
                  if (key === "authorizationAuditEvent") return auditDelegate;
                  const value = Reflect.get(transaction, key, transaction);
                  return typeof value === "function" ? value.bind(transaction) : value;
                },
              });
              return callback(observedTransaction);
            },
            options as never,
          );
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  try {
    const service = createDocumentAccessService(database);
    await assert.rejects(service(fixture.principal, fixture.documentId));
    const audit = await prisma.authorizationAuditEvent.findMany({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.equal(audit.length, 0, "failed audit transaction must not leave a partial event");
  } finally {
    await fixture.cleanup();
  }
});

test("a PostgreSQL audit primary-key violation rolls back an earlier transaction write", async () => {
  const suffix = randomUUID();
  const organizationId = `rollback-org-${suffix}`;
  const auditId = `rollback-audit-${suffix}`;
  const correlationId = `rollback-correlation-${suffix}`;
  const independentClient = createIndependentPrismaClient();
  await independentClient.$connect();

  try {
    // This committed sentinel makes the audit insert fail through PostgreSQL's
    // real primary-key constraint after the organization write in the tx.
    await prisma.authorizationAuditEvent.create({
      data: {
        id: auditId,
        resourceType: "w1-rollback-sentinel",
        resourceId: organizationId,
        action: "sentinel",
        outcome: "ALLOW",
        correlationId,
        metadata: { fixture: "synthetic-sentinel" },
      },
    });

    await assert.rejects(
      prisma.$transaction(async (tx) => {
        await tx.organization.create({
          data: { id: organizationId, name: `Synthetic rollback ${suffix}` },
        });
        await tx.authorizationAuditEvent.create({
          data: {
            id: auditId,
            resourceType: "w1-rollback-attempt",
            resourceId: organizationId,
            action: "synthetic-write",
            outcome: "ALLOW",
            correlationId,
          },
        });
      }),
    );

    const persistedOrganization = await independentClient.organization.findUnique({
      where: { id: organizationId },
    });
    assert.equal(persistedOrganization, null, "earlier write must roll back in PostgreSQL");

    const persistedAudit = await independentClient.authorizationAuditEvent.findUnique({
      where: { id: auditId },
    });
    assert.ok(persistedAudit, "the pre-transaction sentinel remains committed");
    assert.equal(persistedAudit.action, "sentinel");
    assert.equal(persistedAudit.resourceType, "w1-rollback-sentinel");
  } finally {
    await independentClient.organization.deleteMany({ where: { id: organizationId } });
    await prisma.authorizationAuditEvent.deleteMany({ where: { id: auditId, correlationId } });
    await independentClient.$disconnect();
  }
});
