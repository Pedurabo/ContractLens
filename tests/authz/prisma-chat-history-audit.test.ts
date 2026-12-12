import "./w1-database-guard";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createChatHistoryAuditService } from "@/lib/authz/prisma-chat-history-audit";

test("chat-history allow and deny decisions persist privacy-safe action-specific audit events", async () => {
  const actorPrincipalId = `principal-${randomUUID()}`;
  const organizationId = `org-${randomUUID()}`;
  const documentId = `document-${randomUUID()}`;
  const chatId = `chat-${randomUUID()}`;
  const audit = createChatHistoryAuditService();
  const correlationIds: string[] = [];

  try {
    correlationIds.push(await audit({
      actorPrincipalId,
      organizationId,
      documentId,
      chatId,
      outcome: "ALLOW",
      reasonCode: "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE",
      lineageValidated: true,
    }));
    correlationIds.push(await audit({
      actorPrincipalId,
      organizationId,
      documentId,
      chatId: null,
      outcome: "DENY",
      reasonCode: "EXTERNAL_SHARE_GRANT_CHAT_HISTORY_FORBIDDEN",
      lineageValidated: false,
      authorizationReason: "EXACT_SHARE_GRANT",
    }));

    const events = await prisma.authorizationAuditEvent.findMany({
      where: { correlationId: { in: correlationIds } },
      orderBy: { occurredAt: "asc" },
    });
    assert.equal(events.length, 2);

    const allow = events.find((event) => event.outcome === "ALLOW");
    assert.ok(allow);
    assert.equal(allow.actorPrincipalId, actorPrincipalId);
    assert.equal(allow.organizationId, organizationId);
    assert.equal(allow.resourceType, "DOCUMENT_CHAT_HISTORY");
    assert.equal(allow.resourceId, chatId);
    assert.equal(allow.action, "chat:history:read");
    assert.equal(allow.reasonCode, "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE");
    assert.equal((allow.metadata as Record<string, unknown>).parentDocumentId, documentId);
    assert.equal((allow.metadata as Record<string, unknown>).lineageValidated, true);

    const deny = events.find((event) => event.outcome === "DENY");
    assert.ok(deny);
    assert.equal(deny.resourceId, null);
    assert.equal(deny.action, "chat:history:read");
    assert.equal(deny.reasonCode, "EXTERNAL_SHARE_GRANT_CHAT_HISTORY_FORBIDDEN");
    assert.equal((deny.metadata as Record<string, unknown>).authorizationReason, "EXACT_SHARE_GRANT");
    assert.equal((deny.metadata as Record<string, unknown>).lineageValidated, false);
  } finally {
    await prisma.authorizationAuditEvent.deleteMany({
      where: { correlationId: { in: correlationIds } },
    });
  }
});

test("chat-history audit persistence failure rejects the access operation", async () => {
  const failingDatabase = new Proxy(prisma, {
    get(target, property) {
      if (property === "$transaction") {
        return async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            authorizationAuditEvent: {
              create: async () => {
                throw new Error("audit store unavailable");
              },
            },
          });
      }
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as typeof prisma;

  const audit = createChatHistoryAuditService(failingDatabase);
  await assert.rejects(
    audit({
      actorPrincipalId: "principal-test",
      organizationId: null,
      documentId: "document-test",
      chatId: "chat-test",
      outcome: "ALLOW",
      reasonCode: "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE",
      lineageValidated: true,
    }),
    /audit store unavailable/,
  );
});
