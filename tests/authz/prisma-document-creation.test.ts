import "./w1-database-guard";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createDocumentCreationAuthorizationService } from "@/lib/authz/prisma-document-creation";
import { createDocumentRegistrationService } from "@/lib/documents/prisma-registration";

async function fixture(options: { role?: string; sessionExpiresAt?: Date } = {}) {
  const suffix = randomUUID();
  const user = await prisma.user.create({
    data: {
      id: `upload-user-${suffix}`,
      name: "Upload authorization test",
      email: `upload-${suffix}@example.test`,
      emailVerified: true,
    },
  });
  const principal = await prisma.contractLensPrincipal.create({
    data: { id: `upload-principal-${suffix}`, authUserId: user.id, status: "ACTIVE" },
  });
  const session = await prisma.session.create({
    data: {
      id: `upload-session-${suffix}`,
      token: `upload-token-${suffix}`,
      userId: user.id,
      expiresAt: options.sessionExpiresAt ?? new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  const organization = await prisma.organization.create({
    data: { name: `Upload organization ${suffix}` },
  });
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
  await prisma.membership.create({
    data: {
      principalId: principal.id,
      organizationId: organization.id,
      role: options.role ?? "MEMBER",
      status: "ACTIVE",
    },
  });

  const principalInput = {
    id: principal.id,
    authUserId: user.id,
    sessionId: session.id,
  };
  const correlationIds: string[] = [];

  return {
    principal: principalInput,
    organizationId: organization.id,
    workspaceId: workspace.id,
    correlationIds,
    async cleanup() {
      await prisma.authorizationAuditEvent.deleteMany({
        where: { correlationId: { in: correlationIds } },
      });
      await prisma.organization.updateMany({
        where: { id: organization.id },
        data: { defaultWorkspaceId: null },
      });
      await prisma.organization.deleteMany({ where: { id: organization.id } });
      await prisma.user.deleteMany({ where: { id: user.id } });
    },
  };
}

test("document creation authorization allows an eligible member only with synthetic current A1 evidence and persists an audit event", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const before = await prisma.document.count({
    where: { organizationId: data.organizationId },
  });
  const service = createDocumentCreationAuthorizationService(prisma, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, correlationId);
    assert.equal(result.allowed, true);
    if (result.allowed) {
      const context = result.context as { organizationId: string; workspaceId: string; principalId: string };
      assert.equal(context.organizationId, data.organizationId);
      assert.equal(context.workspaceId, data.workspaceId);
      assert.equal(context.principalId, data.principal.id);
    }

    const event = await prisma.authorizationAuditEvent.findFirst({
      where: { correlationId },
    });
    assert.ok(event);
    assert.equal(event?.actorPrincipalId, data.principal.id);
    assert.equal(event?.organizationId, data.organizationId);
    assert.equal(event?.action, "document:create");
    assert.equal(event?.outcome, "ALLOW");
    assert.equal(event?.reasonCode, "AUTHORIZED_DOCUMENT_CREATION");
    assert.equal(
      await prisma.document.count({ where: { organizationId: data.organizationId } }),
      before,
      "authorization must not create a document before the upload lifecycle is integrated",
    );
  } finally {
    await data.cleanup();
  }
});

test("production-default assurance seam denies creation and persists the A1 denial", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const service = createDocumentCreationAuthorizationService(prisma);

  try {
    const result = await service(data.principal, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "A1_ASSURANCE_REQUIRED");
    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "DENY");
    assert.equal(event?.reasonCode, "A1_ASSURANCE_REQUIRED");
    assert.equal(event?.actorPrincipalId, data.principal.id);
  } finally {
    await data.cleanup();
  }
});

test("assurance resolver failure denies and persists a distinct audit event", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const service = createDocumentCreationAuthorizationService(prisma, async () => {
    throw new Error("assurance backend unavailable");
  });

  try {
    const result = await service(data.principal, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "ASSURANCE_PROVIDER_UNAVAILABLE");
    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "DENY");
    assert.equal(event?.reasonCode, "ASSURANCE_PROVIDER_UNAVAILABLE");
    assert.equal(event?.actorPrincipalId, data.principal.id);
    assert.equal(event?.organizationId, data.organizationId);
  } finally {
    await data.cleanup();
  }
});

test("reviewer cannot create documents even with current synthetic A1 evidence", async () => {
  const data = await fixture({ role: "REVIEWER" });
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const service = createDocumentCreationAuthorizationService(prisma, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "DOCUMENT_CREATION_ROLE_NOT_PERMITTED");
    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "DENY");
    assert.equal(event?.reasonCode, "DOCUMENT_CREATION_ROLE_NOT_PERMITTED");
  } finally {
    await data.cleanup();
  }
});

test("expired F1 session denies before tenant resolution and records a non-attributed denial", async () => {
  const data = await fixture({ sessionExpiresAt: new Date(Date.now() - 1000) });
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const service = createDocumentCreationAuthorizationService(prisma, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "INVALID_PRINCIPAL_OR_SESSION");
    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "DENY");
    assert.equal(event?.actorPrincipalId, null);
    assert.equal(event?.systemActor, "AUTHORIZATION_SERVICE");
  } finally {
    await data.cleanup();
  }
});


test("authorized document registration atomically attributes and quarantines the new record", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  let documentId: string | null = null;
  const service = createDocumentRegistrationService(prisma, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, {
      fileName: "new-agreement.pdf",
      mimeType: "application/pdf",
      size: 1024,
    }, correlationId);
    assert.equal(result.allowed, true);
    if (result.allowed) {
      const document = result.document as {
        id: string;
        status: string;
        quarantined: boolean;
        size: number;
      };
      documentId = document.id;
      assert.equal(document.status, "PROCESSING");
      assert.equal(document.quarantined, true);
      assert.equal(document.size, 1024);
    }

    const stored = await prisma.document.findUnique({ where: { id: documentId ?? "" } });
    assert.ok(stored);
    assert.equal(stored?.organizationId, data.organizationId);
    assert.equal(stored?.workspaceId, data.workspaceId);
    assert.equal(stored?.createdByPrincipalId, data.principal.id);
    assert.equal(stored?.extractedText, "");
    assert.equal(stored?.status, "PROCESSING");
    assert.equal(stored?.quarantined, true);

    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "ALLOW");
    assert.equal(event?.resourceId, documentId);
    assert.equal(event?.action, "document:create");
  } finally {
    if (documentId) await prisma.document.deleteMany({ where: { id: documentId } });
    await data.cleanup();
  }
});

test("production-default assurance prevents registration and leaves no document", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const service = createDocumentRegistrationService(prisma);
  const before = await prisma.document.count({ where: { organizationId: data.organizationId } });

  try {
    const result = await service(data.principal, {
      fileName: "blocked.pdf",
      mimeType: "application/pdf",
      size: 100,
    }, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "A1_ASSURANCE_REQUIRED");
    assert.equal(
      await prisma.document.count({ where: { organizationId: data.organizationId } }),
      before,
    );
    const event = await prisma.authorizationAuditEvent.findFirst({ where: { correlationId } });
    assert.equal(event?.outcome, "DENY");
    assert.equal(event?.reasonCode, "A1_ASSURANCE_REQUIRED");
  } finally {
    await data.cleanup();
  }
});

test("invalid upload metadata is rejected before authorization or document creation", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  const service = createDocumentRegistrationService(prisma, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));
  const before = await prisma.document.count({ where: { organizationId: data.organizationId } });

  try {
    const result = await service(data.principal, {
      fileName: "too-large.pdf",
      mimeType: "application/pdf",
      size: 1024 ** 3 + 1,
    }, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "FILE_TOO_LARGE");
    assert.equal(
      await prisma.document.count({ where: { organizationId: data.organizationId } }),
      before,
    );
    assert.equal(
      await prisma.authorizationAuditEvent.count({ where: { correlationId } }),
      0,
    );
  } finally {
    await data.cleanup();
  }
});

test("document registration retries one P2034 conflict and commits one document and audit event", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const before = await prisma.document.count({
    where: { organizationId: data.organizationId },
  });

  let transactionAttempts = 0;
  const database = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (...args: unknown[]) => {
          transactionAttempts += 1;
          if (transactionAttempts === 1) {
            return Promise.reject(
              Object.assign(new Error("simulated serialization conflict"), {
                code: "P2034",
              }),
            );
          }
          return Reflect.apply(
            Reflect.get(target, property, target),
            target,
            args,
          );
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  let documentId: string | null = null;
  const service = createDocumentRegistrationService(database, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, {
      fileName: "retry-success.pdf",
      mimeType: "application/pdf",
      size: 100,
    }, correlationId);

    assert.equal(result.allowed, true);
    assert.equal(transactionAttempts, 2);

    if (result.allowed) {
      documentId = (result.document as { id: string }).id;
    }

    assert.ok(documentId);

    assert.equal(
      await prisma.document.count({
        where: { organizationId: data.organizationId },
      }),
      before + 1,
    );

    assert.equal(
      await prisma.authorizationAuditEvent.count({
        where: { correlationId, outcome: "ALLOW" },
      }),
      1,
    );

    const event = await prisma.authorizationAuditEvent.findFirst({
      where: { correlationId },
    });
    assert.equal(event?.resourceId, documentId);
  } finally {
    if (documentId) {
      await prisma.document.deleteMany({ where: { id: documentId } });
    }
    await data.cleanup();
  }
});

test("document registration stops after three persistent P2034 conflicts without partial writes", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  data.correlationIds.push(correlationId);
  const before = await prisma.document.count({
    where: { organizationId: data.organizationId },
  });

  let transactionAttempts = 0;
  const database = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (..._args: unknown[]) => {
          transactionAttempts += 1;
          return Promise.reject(
            Object.assign(new Error("simulated persistent serialization conflict"), {
              code: "P2034",
            }),
          );
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  const service = createDocumentRegistrationService(database, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, {
      fileName: "retry-exhausted.pdf",
      mimeType: "application/pdf",
      size: 100,
    }, correlationId);

    assert.equal(result.allowed, false);
    assert.equal(result.reason, "DOCUMENT_REGISTRATION_TRANSACTION_FAILED");
    assert.equal(transactionAttempts, 3);

    assert.equal(
      await prisma.document.count({
        where: { organizationId: data.organizationId },
      }),
      before,
    );

    assert.equal(
      await prisma.authorizationAuditEvent.count({
        where: { correlationId },
      }),
      0,
    );
  } finally {
    await data.cleanup();
  }
});
test("audit persistence failure rolls back the new document registration", async () => {
  const data = await fixture();
  const correlationId = randomUUID();
  const before = await prisma.document.count({ where: { organizationId: data.organizationId } });
  const database = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (callback: (tx: unknown) => Promise<unknown>, options: unknown) =>
          target.$transaction((tx) => {
            const auditDelegate = new Proxy(tx.authorizationAuditEvent, {
              get(delegate, method) {
                if (method === "create") {
                  return async () => { throw new Error("audit store unavailable"); };
                }
                const value = Reflect.get(delegate, method, delegate);
                return typeof value === "function" ? value.bind(delegate) : value;
              },
            });
            const observed = new Proxy(tx, {
              get(transaction, key) {
                if (key === "authorizationAuditEvent") return auditDelegate;
                const value = Reflect.get(transaction, key, transaction);
                return typeof value === "function" ? value.bind(transaction) : value;
              },
            });
            return callback(observed);
          }, options as never);
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const service = createDocumentRegistrationService(database, async () => ({
    level: "A1",
    verified: true,
    evidenceId: "test-evidence-id",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  }));

  try {
    const result = await service(data.principal, {
      fileName: "atomic.pdf",
      mimeType: "application/pdf",
      size: 100,
    }, correlationId);
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "DOCUMENT_REGISTRATION_TRANSACTION_FAILED");
    assert.equal(
      await prisma.document.count({ where: { organizationId: data.organizationId } }),
      before,
      "document creation must roll back when the audit event cannot be persisted",
    );
    assert.equal(
      await prisma.authorizationAuditEvent.count({ where: { correlationId } }),
      0,
    );
  } finally {
    await data.cleanup();
  }
});
