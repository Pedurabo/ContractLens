import "./w1-database-guard";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { PrismaClient } from "@/src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createDocumentAccessService } from "@/lib/authz/prisma-document-access";
import { createDocumentListAccessService, listReadableDocumentsForPrincipal } from "@/lib/authz/prisma-document-list";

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

async function createFixture(options: {
  role?: "OWNER" | "ADMIN" | "MEMBER" | "REVIEWER";
  grant?: boolean;
  reviewerAssignment?: "valid" | "invalid" | "none";
  emailVerified?: boolean;
  principalStatus?: string;
  sessionExpiresAt?: Date;
} = {}) {
  const suffix = randomUUID();
  const userIds: string[] = [];
  const principalIds: string[] = [];
  const organizationIds: string[] = [];

  const createUserAndPrincipal = async (label: string, emailVerified = true) => {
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
        status: label === "recipient" ? (options.principalStatus ?? "ACTIVE") : "ACTIVE",
      },
    });
    principalIds.push(principal.id);
    return { user, principal };
  };

  const owner = await createUserAndPrincipal("owner");
  const recipient = await createUserAndPrincipal("recipient", options.emailVerified ?? true);
  const session = await prisma.session.create({
    data: {
      id: `session-${suffix}`,
      token: `token-${suffix}`,
      userId: recipient.user.id,
      expiresAt: options.sessionExpiresAt ?? new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const organization = await prisma.organization.create({
    data: { name: `Test organization ${suffix}` },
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

  const ownerMembership = await prisma.membership.create({
    data: {
      principalId: owner.principal.id,
      organizationId: organization.id,
      role: "OWNER",
      status: "ACTIVE",
    },
  });
  await prisma.membership.create({
    data: {
      principalId: recipient.principal.id,
      organizationId: organization.id,
      role: options.role ?? "MEMBER",
      status: "ACTIVE",
    },
  });

  const document = await prisma.document.create({
    data: {
      name: "Confidential test agreement",
      originalName: "agreement.pdf",
      mimeType: "application/pdf",
      size: 128,
      extractedText: "CONFIDENTIAL-EXTRACTED-TEXT",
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
      content: "CONFIDENTIAL-CHUNK-CONTENT",
      chunkIndex: 0,
      startChar: 0,
      endChar: 27,
      pageNumber: 1,
    },
  });

  const shouldCreateGrant = options.grant ??
    (options.role === undefined || options.role === "MEMBER" || options.role === "ADMIN");
  if (shouldCreateGrant) {
    await prisma.resourceGrant.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: document.id,
        recipientPrincipalId: recipient.principal.id,
        grantorPrincipalId: owner.principal.id,
        grantorMembershipId: ownerMembership.id,
        grantorPolicyVersion: "p1-f2-v1",
        permissions: { create: [{ action: "document:read" }] },
      },
    });
  }

  if (options.reviewerAssignment && options.reviewerAssignment !== "none") {
    await prisma.reviewerAssignment.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: document.id,
        assigneePrincipalId: recipient.principal.id,
        assignorPrincipalId: owner.principal.id,
        assignorMembershipId:
          options.reviewerAssignment === "valid" ? ownerMembership.id : `missing-${suffix}`,
        assignorPolicyVersion: "p1-f2-v1",
        permissions: { create: [{ action: "document:read" }] },
      },
    });
  }

  return {
    principal: {
      id: recipient.principal.id,
      authUserId: recipient.user.id,
      sessionId: session.id,
    },
    documentId: document.id,
    grantorMembershipId: ownerMembership.id,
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

function assertMetadataOnly(query: Record<string, unknown>) {
  const select = query.select as Record<string, unknown>;
  assert.ok(select, "metadata query must use an explicit select");
  assert.equal("extractedText" in select, false);
  assert.equal("chunks" in select, false);
}

test("reads extracted text and chunks only after a valid exact resource grant", async () => {
  const fixture = await createFixture();
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, true);
    if (result.allowed) {
      assert.equal(result.document.extractedText, "CONFIDENTIAL-EXTRACTED-TEXT");
      assert.equal(result.document.chunks[0]?.content, "CONFIDENTIAL-CHUNK-CONTENT");
    }
    assert.equal(observed.queries.length, 2, "metadata and content should be separate reads");
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "ALLOW");
    assert.equal(audit.reasonCode, "EXACT_INTERNAL_RESOURCE_GRANT");
    assert.ok(audit.correlationId);
    assert.equal((audit.metadata as Record<string, unknown>).authorizationPath, "INTERNAL_TENANT");
    assert.equal("extractedText" in (audit.metadata as Record<string, unknown>), false);
    assertMetadataOnly(observed.queries[0]);
    const contentSelect = observed.queries[1].select as Record<string, unknown>;
    assert.equal(contentSelect.extractedText, true);
    assert.ok(contentSelect.chunks);
  } finally {
    await fixture.cleanup();
  }
});

test("denied member access never selects extracted text or chunks", async () => {
  const fixture = await createFixture({ grant: false });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "EXPLICIT_RESOURCE_PERMISSION_REQUIRED");
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "DENY");
    assert.equal(audit.reasonCode, "EXPLICIT_RESOURCE_PERMISSION_REQUIRED");
    assert.ok(audit.correlationId);
    assert.equal(observed.queries.length, 1);
    assertMetadataOnly(observed.queries[0]);
  } finally {
    await fixture.cleanup();
  }
});

test("expired session is rejected before any document query", async () => {
  const fixture = await createFixture({ sessionExpiresAt: new Date(Date.now() - 1000) });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "INVALID_PRINCIPAL_OR_SESSION");
    assert.equal(observed.queries.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("unverified user is rejected before any document query", async () => {
  const fixture = await createFixture({ emailVerified: false });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "INVALID_PRINCIPAL_OR_SESSION");
    assert.equal(observed.queries.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("inactive principal is rejected before any document query", async () => {
  const fixture = await createFixture({ principalStatus: "SUSPENDED" });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "INVALID_PRINCIPAL_OR_SESSION");
    assert.equal(observed.queries.length, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("document in another tenant is indistinguishable from a missing document", async () => {
  const fixture = await createFixture();
  const otherOrganization = await prisma.organization.create({
    data: { name: `Other tenant ${randomUUID()}` },
  });
  fixture.organizationIds.push(otherOrganization.id);
  const otherWorkspace = await prisma.workspace.create({
    data: {
      organizationId: otherOrganization.id,
      name: `Other workspace ${randomUUID()}`,
      isDefault: true,
    },
  });
  await prisma.organization.update({
    where: { id: otherOrganization.id },
    data: { defaultWorkspaceId: otherWorkspace.id },
  });
  const foreignDocument = await prisma.document.create({
    data: {
      name: "Foreign agreement",
      originalName: "foreign.pdf",
      mimeType: "application/pdf",
      size: 64,
      extractedText: "FOREIGN-SECRET",
      status: "PROCESSED",
      organizationId: otherOrganization.id,
      workspaceId: otherWorkspace.id,
      quarantined: false,
    },
  });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, foreignDocument.id);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "RESOURCE_NOT_FOUND");
    assert.equal(observed.queries.length, 1);
    assertMetadataOnly(observed.queries[0]);
  } finally {
    await fixture.cleanup();
  }
});

test("reviewer with invalid assignor authority cannot read document content", async () => {
  const fixture = await createFixture({
    role: "REVIEWER",
    grant: false,
    reviewerAssignment: "invalid",
  });
  const observed = observeDocumentQueries();
  try {
    const result = await observed.service(fixture.principal, fixture.documentId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "EXACT_REVIEW_ASSIGNMENT_REQUIRED");
    assert.equal(observed.queries.length, 1);
    assertMetadataOnly(observed.queries[0]);
  } finally {
    await fixture.cleanup();
  }
});


test("document listing returns only authorized metadata and never document content", async () => {
  const fixture = await createFixture();
  try {
    const result = await listReadableDocumentsForPrincipal(fixture.principal);
    assert.equal(result.allowed, true);
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        action: "document:list",
        resourceType: "DOCUMENT_COLLECTION",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "ALLOW");
    assert.equal(audit.reasonCode, "AUTHORIZED_TENANT_CONTEXT");
    assert.ok(audit.correlationId);
    assert.equal((audit.metadata as Record<string, unknown>).visibleDocumentCount, 1);
    assert.equal("documentIds" in (audit.metadata as Record<string, unknown>), false);
    if (result.allowed) {
      assert.equal(result.documents.length, 1);
      assert.equal(result.documents[0]?.id, fixture.documentId);
      assert.equal("extractedText" in (result.documents[0] ?? {}), false);
      assert.equal("chunks" in (result.documents[0] ?? {}), false);
    }
  } finally {
    await fixture.cleanup();
  }
});

test("document listing omits resources without an exact read grant", async () => {
  const fixture = await createFixture({ grant: false });
  try {
    const result = await listReadableDocumentsForPrincipal(fixture.principal);
    assert.equal(result.allowed, true);
    if (result.allowed) assert.equal(result.documents.length, 0);
    const audit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: fixture.principal.id,
        action: "document:list",
        resourceType: "DOCUMENT_COLLECTION",
      },
    });
    assert.ok(audit);
    assert.equal(audit.outcome, "ALLOW");
    assert.equal((audit.metadata as Record<string, unknown>).visibleDocumentCount, 0);
  } finally {
    await fixture.cleanup();
  }
});

test("document listing rejects an expired session before returning metadata", async () => {
  const fixture = await createFixture({ sessionExpiresAt: new Date(Date.now() - 1000) });
  try {
    const result = await listReadableDocumentsForPrincipal(fixture.principal);
    assert.equal(result.allowed, false);
    if (!result.allowed) assert.equal(result.reason, "INVALID_PRINCIPAL_OR_SESSION");
  } finally {
    await fixture.cleanup();
  }
});

test("document listing includes resources assigned to a reviewer with valid assignor authority", async () => {
  const fixture = await createFixture({
    role: "REVIEWER",
    grant: false,
    reviewerAssignment: "valid",
  });
  try {
    const result = await listReadableDocumentsForPrincipal(fixture.principal);
    assert.equal(result.allowed, true);
    if (result.allowed) {
      assert.equal(result.documents.length, 1);
      assert.equal(result.documents[0]?.id, fixture.documentId);
    }
  } finally {
    await fixture.cleanup();
  }
});


function createIndependentPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required for revocation tests.");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

test("internal resource-grant revocation is observed by two independent Prisma clients", async () => {
  const fixture = await createFixture();
  const secondClient = createIndependentPrismaClient();
  await secondClient.$connect();
  try {
    const instanceA = createDocumentAccessService(prisma);
    const instanceB = createDocumentAccessService(secondClient);

    assert.equal((await instanceA(fixture.principal, fixture.documentId)).allowed, true);
    assert.equal((await instanceB(fixture.principal, fixture.documentId)).allowed, true);

    await prisma.resourceGrant.updateMany({
      where: {
        documentId: fixture.documentId,
        recipientPrincipalId: fixture.principal.id,
      },
      data: { status: "REVOKED", revokedAt: new Date() },
    });

    const [afterA, afterB] = await Promise.all([
      instanceA(fixture.principal, fixture.documentId),
      instanceB(fixture.principal, fixture.documentId),
    ]);
    assert.equal(afterA.allowed, false);
    assert.equal(afterA.reason, "EXPLICIT_RESOURCE_PERMISSION_REQUIRED");
    assert.equal(afterB.allowed, false);
    assert.equal(afterB.reason, "EXPLICIT_RESOURCE_PERMISSION_REQUIRED");
  } finally {
    await secondClient.$disconnect();
    await fixture.cleanup();
  }
});

test("reviewer assignment authority revocation is observed by both independent access instances", async () => {
  const fixture = await createFixture({ role: "REVIEWER", grant: false, reviewerAssignment: "valid" });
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
    assert.equal(afterA.reason, "EXACT_REVIEW_ASSIGNMENT_REQUIRED");
    assert.equal(afterB.allowed, false);
    assert.equal(afterB.reason, "EXACT_REVIEW_ASSIGNMENT_REQUIRED");
  } finally {
    await secondClient.$disconnect();
    await fixture.cleanup();
  }
});


test("membership revocation is observed by two independent Prisma clients", async () => {
  const fixture = await createFixture();
  const secondClient = createIndependentPrismaClient();
  await secondClient.$connect();
  try {
    const instanceA = createDocumentAccessService(prisma);
    const instanceB = createDocumentAccessService(secondClient);

    assert.equal((await instanceA(fixture.principal, fixture.documentId)).allowed, true);
    assert.equal((await instanceB(fixture.principal, fixture.documentId)).allowed, true);

    await prisma.membership.updateMany({
      where: { principalId: fixture.principal.id, status: "ACTIVE" },
      data: { status: "REVOKED" },
    });

    const [afterA, afterB] = await Promise.all([
      instanceA(fixture.principal, fixture.documentId),
      instanceB(fixture.principal, fixture.documentId),
    ]);
    assert.equal(afterA.allowed, false);
    assert.equal(afterA.reason, "ACTIVE_MEMBERSHIP_REQUIRED");
    assert.equal(afterB.allowed, false);
    assert.equal(afterB.reason, "ACTIVE_MEMBERSHIP_REQUIRED");
  } finally {
    await secondClient.$disconnect();
    await fixture.cleanup();
  }
});


test("internal document read fails closed when authorization audit persistence fails", async () => {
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
    const events = await prisma.authorizationAuditEvent.findMany({
      where: {
        actorPrincipalId: fixture.principal.id,
        resourceId: fixture.documentId,
        action: "document:read",
      },
    });
    assert.equal(events.length, 0, "failed audit transaction must not leave a partial event");
  } finally {
    await fixture.cleanup();
  }
});


test("document collection listing fails closed when audit persistence fails", async () => {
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
    const service = createDocumentListAccessService(database);
    await assert.rejects(service(fixture.principal));
    const events = await prisma.authorizationAuditEvent.findMany({
      where: {
        actorPrincipalId: fixture.principal.id,
        action: "document:list",
        resourceType: "DOCUMENT_COLLECTION",
      },
    });
    assert.equal(events.length, 0, "failed audit transaction must not leave a partial event");
  } finally {
    await fixture.cleanup();
  }
});
