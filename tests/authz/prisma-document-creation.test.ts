import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createDocumentCreationAuthorizationService } from "@/lib/authz/prisma-document-creation";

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
