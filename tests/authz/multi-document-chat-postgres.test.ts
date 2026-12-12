import "./w3-database-guard";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { prisma } from "@/lib/prisma";
import { PrismaClient } from "@/src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createDocumentAccessService } from "@/lib/authz/prisma-document-access";
import { createMultiDocumentChatService } from "@/lib/chat/multi-document-chat";

const secondPrisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.CONTRACTLENS_W3_TEST_DATABASE_URL! }),
});

const textA = "The supplier must provide written notice within thirty days of discovering the issue.";
const textB = "The customer must pay the annual service fee within fifteen days after receiving the invoice.";
const answer = "The supplier must provide written notice within thirty days. The customer must pay the annual service fee within fifteen days.";

async function createFixture(options: { grantSecond?: boolean } = {}) {
  const suffix = randomUUID();
  const userIds: string[] = [];
  const principalIds: string[] = [];
  const organization = await prisma.organization.create({ data: { name: "W3 acceptance " + suffix } });
  const workspace = await prisma.workspace.create({
    data: { organizationId: organization.id, name: "Default " + suffix, isDefault: true },
  });
  await prisma.organization.update({
    where: { id: organization.id }, data: { defaultWorkspaceId: workspace.id },
  });

  const makePrincipal = async (label: string) => {
    const user = await prisma.user.create({
      data: { id: "w3-user-" + label + "-" + suffix, name: label, email: "w3-" + label + "-" + suffix + "@example.test", emailVerified: true },
    });
    userIds.push(user.id);
    const principal = await prisma.contractLensPrincipal.create({
      data: { id: "w3-principal-" + label + "-" + suffix, authUserId: user.id, status: "ACTIVE" },
    });
    principalIds.push(principal.id);
    return { user, principal };
  };
  const owner = await makePrincipal("owner");
  const member = await makePrincipal("member");
  const session = await prisma.session.create({
    data: { id: "w3-session-" + suffix, token: "w3-token-" + suffix, userId: member.user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  const ownerMembership = await prisma.membership.create({
    data: { principalId: owner.principal.id, organizationId: organization.id, role: "OWNER", status: "ACTIVE" },
  });
  await prisma.membership.create({
    data: { principalId: member.principal.id, organizationId: organization.id, role: "MEMBER", status: "ACTIVE" },
  });

  const createDocument = async (name: string, extractedText: string, pageNumber: number) => {
    const document = await prisma.document.create({
      data: {
        name, originalName: name + ".pdf", mimeType: "application/pdf", size: extractedText.length,
        extractedText, status: "PROCESSED", organizationId: organization.id, workspaceId: workspace.id,
        createdByPrincipalId: owner.principal.id, quarantined: false,
      },
    });
    await prisma.documentChunk.create({
      data: { documentId: document.id, content: extractedText, chunkIndex: 0, startChar: 0, endChar: extractedText.length, pageNumber },
    });
    return document;
  };
  const documentA = await createDocument("Supplier Agreement", textA, 1);
  const documentB = await createDocument("Service Agreement", textB, 3);

  const createGrant = async (documentId: string) => prisma.resourceGrant.create({
    data: {
      organizationId: organization.id, workspaceId: workspace.id, documentId,
      recipientPrincipalId: member.principal.id, grantorPrincipalId: owner.principal.id,
      grantorMembershipId: ownerMembership.id, grantorPolicyVersion: "p1-f2-v1",
      permissions: { create: [{ action: "document:read" }] },
    },
  });
  const grantA = await createGrant(documentA.id);
  const grantB = options.grantSecond ? await createGrant(documentB.id) : null;

  return {
    principal: { id: member.principal.id, authUserId: member.user.id, sessionId: session.id },
    documentIds: [documentA.id, documentB.id],
    grantA,
    grantB,
    organizationId: organization.id,
    principalIds,
    userIds,
    async cleanup() {
      await prisma.authorizationAuditEvent.deleteMany({ where: { actorPrincipalId: { in: principalIds } } });
      const chats = await prisma.chat.findMany({ where: { organizationId: organization.id }, select: { id: true } });
      const chatIds = chats.map((chat) => chat.id);
      if (chatIds.length) {
        await prisma.citation.deleteMany({ where: { message: { chatId: { in: chatIds } } } });
        await prisma.message.deleteMany({ where: { chatId: { in: chatIds } } });
        await prisma.chatDocumentSource.deleteMany({ where: { chatId: { in: chatIds } } });
        await prisma.chat.deleteMany({ where: { id: { in: chatIds } } });
      }
      await prisma.document.deleteMany({ where: { organizationId: organization.id } });
      await prisma.membership.deleteMany({ where: { organizationId: organization.id } });
      await prisma.organization.update({ where: { id: organization.id }, data: { defaultWorkspaceId: null } });
      await prisma.workspace.deleteMany({ where: { organizationId: organization.id } });
      await prisma.organization.delete({ where: { id: organization.id } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    },
  };
}

test("W3 persists complete source lineage, verified citations and completion audit in PostgreSQL", async () => {
  const fixture = await createFixture({ grantSecond: true });
  let providerCalls = 0;
  const service = createMultiDocumentChatService({
    database: prisma,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async (input) => {
      providerCalls += 1;
      assert.deepEqual(input.documents.map((document) => document.documentId), fixture.documentIds);
      assert.equal(input.documents.length, 2);
      return answer;
    },
  });
  try {
    const result = await service({
      principal: fixture.principal,
      documentIds: fixture.documentIds,
      question: "What notice must the supplier provide and when must the customer pay the annual service fee?",
    });
    assert.equal(result.ok, true);
    assert.equal(providerCalls, 1);
    if (!result.ok) return;

    const chat = await prisma.chat.findUnique({
      where: { id: result.chatId },
      include: { sources: { orderBy: { sourceOrder: "asc" } }, messages: { include: { citations: true } } },
    });
    assert.ok(chat);
    assert.deepEqual(chat.sources.map((source) => source.documentId), fixture.documentIds);
    assert.deepEqual(chat.sources.map((source) => source.sourceOrder), [0, 1]);
    assert.deepEqual(chat.sources.map((source) => source.sourceKind), ["PRIMARY", "SUPPORTING"]);
    const assistant = chat.messages.find((message) => message.role === "assistant");
    assert.ok(assistant);
    assert.equal(assistant.citations.length, 2);
    assert.deepEqual(assistant.citations.map((citation) => citation.documentId).sort(), [...fixture.documentIds].sort());
    for (const citation of assistant.citations) {
      assert.equal(citation.verified, true);
      assert.ok(chat.sources.some((source) => source.id === citation.sourceId && source.documentId === citation.documentId));
    }
    const completion = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", resourceId: chat.id, action: "chat:generate-multi", outcome: "COMPLETED", reasonCode: "VERIFIED_MULTI_DOCUMENT_RESPONSE" },
    });
    assert.ok(completion);
    assert.equal((completion.metadata as Record<string, unknown>).lineageValidated, true);
  } finally {
    await fixture.cleanup();
  }
});

test("W3 rejects a mixed authorized and unauthorized source set before provider or persistence", async () => {
  const fixture = await createFixture({ grantSecond: false });
  let providerCalls = 0;
  const service = createMultiDocumentChatService({
    database: prisma,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => { providerCalls += 1; return answer; },
  });
  try {
    const result = await service({
      principal: fixture.principal,
      documentIds: fixture.documentIds,
      question: "Compare the notice and payment obligations.",
    });
    assert.equal(result.ok, false);
    assert.equal(result.status, 404);
    assert.equal(providerCalls, 0);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    assert.equal(await prisma.message.count({ where: { chat: { organizationId: fixture.organizationId } } }), 0);
    const denial = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "DENY", reasonCode: "SOURCE_SET_AUTHORIZATION_DENIED" },
    });
    assert.ok(denial);
  } finally {
    await fixture.cleanup();
  }
});

test("W3 independent service instances observe committed grant revocation before provider access", async () => {
  const fixture = await createFixture({ grantSecond: true });
  let instanceAProviderCalls = 0;
  let instanceBProviderCalls = 0;
  const instanceA = createMultiDocumentChatService({
    database: prisma,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => { instanceAProviderCalls += 1; return answer; },
  });
  const instanceB = createMultiDocumentChatService({
    database: secondPrisma,
    authorizeDocument: createDocumentAccessService(secondPrisma),
    generateAnswer: async () => { instanceBProviderCalls += 1; return answer; },
  });
  try {
    await prisma.resourceGrant.update({
      where: { id: fixture.grantB!.id },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    for (const service of [instanceA, instanceB]) {
      const result = await service({
        principal: fixture.principal,
        documentIds: fixture.documentIds,
        question: "Compare the notice and payment obligations.",
      });
      assert.equal(result.ok, false);
      assert.equal(result.status, 404);
    }
    assert.equal(instanceAProviderCalls, 0);
    assert.equal(instanceBProviderCalls, 0);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    const denials = await prisma.authorizationAuditEvent.count({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "DENY", reasonCode: "SOURCE_SET_AUTHORIZATION_DENIED" },
    });
    assert.equal(denials, 2);
  } finally {
    await fixture.cleanup();
  }
});


test("W3 rolls back chat, messages and citations when citation persistence fails", async () => {
  const fixture = await createFixture({ grantSecond: true });
  let providerCalls = 0;
  const failingDatabase = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (callback: (tx: unknown) => Promise<unknown>, options?: unknown) =>
          target.$transaction(async (tx) => {
            const citation = new Proxy(tx.citation, {
              get(delegate, method) {
                if (method === "create") return async () => { throw new Error("simulated citation write failure"); };
                const value = Reflect.get(delegate, method, delegate);
                return typeof value === "function" ? value.bind(delegate) : value;
              },
            });
            const wrapped = new Proxy(tx, {
              get(delegate, method) {
                if (method === "citation") return citation;
                const value = Reflect.get(delegate, method, delegate);
                return typeof value === "function" ? value.bind(delegate) : value;
              },
            });
            return callback(wrapped);
          }, options as never);
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as typeof prisma;
  const service = createMultiDocumentChatService({
    database: failingDatabase,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => { providerCalls += 1; return answer; },
  });
  try {
    const result = await service({
      principal: fixture.principal,
      documentIds: fixture.documentIds,
      question: "What notice must the supplier provide and when must the customer pay the annual service fee?",
    });
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.equal(providerCalls, 1);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    assert.equal(await prisma.message.count({ where: { chat: { organizationId: fixture.organizationId } } }), 0);
    assert.equal(await prisma.citation.count({ where: { documentId: { in: fixture.documentIds } } }), 0);
    const failure = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "FAILURE", reasonCode: "MULTI_DOCUMENT_CHAT_PROVIDER_OR_PERSISTENCE_FAILURE" },
    });
    assert.ok(failure);
    const completion = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "COMPLETED" },
    });
    assert.equal(completion, null);
  } finally {
    await fixture.cleanup();
  }
});

test("W3 provider failure creates no chat and records a FAILURE audit", async () => {
  const fixture = await createFixture({ grantSecond: true });
  const service = createMultiDocumentChatService({
    database: prisma,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => { throw new Error("simulated provider outage"); },
  });
  try {
    const result = await service({
      principal: fixture.principal,
      documentIds: fixture.documentIds,
      question: "Compare the notice and payment obligations.",
    });
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    assert.equal(await prisma.message.count({ where: { chat: { organizationId: fixture.organizationId } } }), 0);
    const failure = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "FAILURE", reasonCode: "MULTI_DOCUMENT_CHAT_PROVIDER_OR_PERSISTENCE_FAILURE" },
    });
    assert.ok(failure);
  } finally {
    await fixture.cleanup();
  }
});

test("W3 audit persistence failure fails closed and rolls back workflow persistence", async () => {
  const fixture = await createFixture({ grantSecond: true });
  const auditFailingDatabase = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return (callback: (tx: unknown) => Promise<unknown>, options?: unknown) =>
          target.$transaction(async (tx) => {
            const auditDelegate = new Proxy(tx.authorizationAuditEvent, {
              get(delegate, method) {
                if (method === "create") return async () => { throw new Error("simulated audit persistence outage"); };
                const value = Reflect.get(delegate, method, delegate);
                return typeof value === "function" ? value.bind(delegate) : value;
              },
            });
            const wrapped = new Proxy(tx, {
              get(delegate, method) {
                if (method === "authorizationAuditEvent") return auditDelegate;
                const value = Reflect.get(delegate, method, delegate);
                return typeof value === "function" ? value.bind(delegate) : value;
              },
            });
            return callback(wrapped);
          }, options as never);
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as typeof prisma;
  let providerCalls = 0;
  const service = createMultiDocumentChatService({
    database: auditFailingDatabase,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => { providerCalls += 1; return answer; },
  });
  try {
    const result = await service({
      principal: fixture.principal,
      documentIds: fixture.documentIds,
      question: "What notice must the supplier provide and when must the customer pay the annual service fee?",
    });
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.equal(providerCalls, 1);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    assert.equal(await prisma.message.count({ where: { chat: { organizationId: fixture.organizationId } } }), 0);
    assert.equal(await prisma.citation.count({ where: { documentId: { in: fixture.documentIds } } }), 0);
    assert.equal(await prisma.authorizationAuditEvent.count({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi" },
    }), 0);
  } finally {
    await fixture.cleanup();
  }
});


test("W3 separate operating-system process observes committed grant revocation before provider access", async () => {
  const fixture = await createFixture({ grantSecond: true });
  try {
    await prisma.resourceGrant.update({
      where: { id: fixture.grantB!.id },
      data: { status: "REVOKED", revokedAt: new Date() },
    });

    const child = spawnSync(process.execPath, [
      "--experimental-strip-types",
      "--experimental-test-isolation=none",
      "--loader",
      "./tests/documents/tsconfig-paths-loader.mjs",
      "./tests/authz/multi-document-chat-revocation-worker.ts",
      JSON.stringify({ principal: fixture.principal, documentIds: fixture.documentIds }),
    ], {
      cwd: process.cwd(),
      env: { ...process.env },
      encoding: "utf8",
      timeout: 30_000,
      maxBuffer: 2 * 1024 * 1024,
    });

    assert.equal(child.error, undefined, child.error?.message);
    assert.equal(child.status, 0, child.stderr || child.stdout);
    const resultLine = child.stdout.split("\\r?\\n").find((line) => line.startsWith("W3_RESULT:"));
    assert.ok(resultLine, child.stdout + "\\n" + child.stderr);
    const result = JSON.parse(resultLine.slice("W3_RESULT:".length)) as { ok: boolean; status?: number };
    assert.equal(result.ok, false);
    assert.equal(result.status, 404);
    assert.equal(await prisma.chat.count({ where: { organizationId: fixture.organizationId } }), 0);
    assert.equal(await prisma.message.count({ where: { chat: { organizationId: fixture.organizationId } } }), 0);
    const denial = await prisma.authorizationAuditEvent.findFirst({
      where: { actorPrincipalId: fixture.principal.id, resourceType: "MULTI_DOCUMENT_CHAT", action: "chat:generate-multi", outcome: "DENY", reasonCode: "SOURCE_SET_AUTHORIZATION_DENIED" },
    });
    assert.ok(denial);
  } finally {
    await fixture.cleanup();
  }
});
