import test from "node:test";
import assert from "node:assert/strict";
import { createSingleDocumentChatService } from "../../lib/chat/single-document-chat.ts";

type MockRecord = Record<string, unknown>;
type MockChatCreateData = MockRecord & {
  documentId: string;
  organizationId: string;
  workspaceId: string;
  sources: {
    create: {
      documentId: string;
      organizationId: string;
      workspaceId: string;
    };
  };
};

const documentText =
  "The supplier must provide written notice within thirty days of discovering the issue.";

const document = {
  id: "doc-1",
  organizationId: "org-1",
  workspaceId: "ws-1",
  name: "Supplier Agreement",
  originalName: "supplier-agreement.pdf",
  mimeType: "application/pdf",
  size: 1024,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  status: "PROCESSED",
  extractedText: documentText,
  chunks: [{
    id: "chunk-1",
    content: documentText,
    chunkIndex: 0,
    startChar: 0,
    endChar: documentText.length,
    pageNumber: 2,
  }],
};

const principal = { id: "principal-1", authUserId: "user-1", sessionId: "session-1" };

function fakeDatabase(existingChat: MockRecord | null = null) {
  const events: MockRecord[] = [];
  const messages: MockRecord[] = [];
  const citations: MockRecord[] = [];
  let nextId = 0;
  const tx = {
    authorizationAuditEvent: {
      create: async ({ data }: { data: MockRecord }) => { events.push(data); return data; },
    },
    chat: {
      findUnique: async () => existingChat,
      create: async ({ data }: { data: MockChatCreateData }) => ({
        id: "chat-created",
        documentId: data.documentId,
        organizationId: data.organizationId,
        workspaceId: data.workspaceId,
        sources: [{
          id: "source-created",
          chatId: "chat-created",
          documentId: data.sources.create.documentId,
          organizationId: data.sources.create.organizationId,
          workspaceId: data.sources.create.workspaceId,
        }],
      }),
    },
    message: {
      create: async ({ data }: { data: MockRecord }) => {
        const record = { id: `message-${++nextId}`, ...data, createdAt: new Date() };
        messages.push(record);
        return record;
      },
    },
    citation: {
      create: async ({ data }: { data: MockRecord }) => {
        const record = { id: `citation-${++nextId}`, ...data };
        citations.push(record);
        return record;
      },
    },
  };
  const database = {
    chat: { findUnique: async () => existingChat },
    $transaction: async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
  };
  return { database: database as never, events, messages, citations };
}

test("unauthorized document requests never invoke the provider or persist chat messages", async () => {
  const db = fakeDatabase();
  let providerCalls = 0;
  const service = createSingleDocumentChatService({
    database: db.database,
    authorizeDocument: (async () => ({ allowed: false, reason: "RESOURCE_NOT_FOUND", document: null })) as never,
    generateAnswer: async () => { providerCalls += 1; return "should not run"; },
  });

  const result = await service({ principal, documentId: document.id, question: "When is notice due?" });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
  assert.equal(providerCalls, 0);
  assert.equal(db.messages.length, 0);
  assert.equal(db.events[0]?.outcome, "DENY");
});

test("authorized single-document chat persists user, assistant, verified citation and completion audit", async () => {
  const db = fakeDatabase();
  const service = createSingleDocumentChatService({
    database: db.database,
    authorizeDocument: (async () => ({
      allowed: true,
      reason: "EXACT_RESOURCE_PERMISSION",
      document,
    })) as never,
    generateAnswer: async () => "The supplier must provide written notice within thirty days.",
  });

  const result = await service({
    principal,
    documentId: document.id,
    question: "When must the supplier provide written notice?",
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.chatId, "chat-created");
  assert.equal(db.messages.length, 2);
  assert.equal(db.messages[0]?.role, "user");
  assert.equal(db.messages[1]?.role, "assistant");
  assert.equal(db.citations.length, 1);
  assert.equal(db.citations[0]?.sourceId, "source-created");
  assert.equal(db.citations[0]?.verified, true);
  assert.equal(db.events.at(-1)?.outcome, "COMPLETED");
  assert.equal(result.evidenceStatus, "VERIFIED");
});

test("external ShareGrant document viewing cannot be used to generate chat", async () => {
  const db = fakeDatabase();
  let providerCalls = 0;
  const service = createSingleDocumentChatService({
    database: db.database,
    authorizeDocument: (async () => ({
      allowed: true,
      reason: "EXACT_SHARE_GRANT",
      document,
    })) as never,
    generateAnswer: async () => { providerCalls += 1; return "should not run"; },
  });

  const result = await service({ principal, documentId: document.id, question: "When is notice due?" });
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
  assert.equal(providerCalls, 0);
  assert.equal(db.messages.length, 0);
  assert.equal(db.events[0]?.reasonCode, "EXTERNAL_SHARE_GRANT_CHAT_FORBIDDEN");
});

test("invalid existing chat lineage is denied before provider invocation", async () => {
  const invalidChat = {
    id: "chat-other",
    documentId: "doc-other",
    organizationId: "org-1",
    workspaceId: "ws-1",
    sources: [],
  };
  const db = fakeDatabase(invalidChat);
  let providerCalls = 0;
  const service = createSingleDocumentChatService({
    database: db.database,
    authorizeDocument: (async () => ({
      allowed: true,
      reason: "EXACT_RESOURCE_PERMISSION",
      document,
    })) as never,
    generateAnswer: async () => { providerCalls += 1; return "should not run"; },
  });

  const result = await service({
    principal,
    documentId: document.id,
    chatId: "chat-other",
    question: "When is notice due?",
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
  assert.equal(providerCalls, 0);
  assert.equal(db.messages.length, 0);
  assert.equal(db.events[0]?.outcome, "DENY");
});

test("provider failure is audited and does not persist a completed response", async () => {
  const db = fakeDatabase();
  const service = createSingleDocumentChatService({
    database: db.database,
    authorizeDocument: (async () => ({
      allowed: true,
      reason: "EXACT_RESOURCE_PERMISSION",
      document,
    })) as never,
    generateAnswer: async () => { throw new Error("provider unavailable"); },
  });

  const result = await service({ principal, documentId: document.id, question: "When is notice due?" });
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(db.messages.length, 0);
  assert.equal(db.citations.length, 0);
  assert.equal(db.events.at(-1)?.outcome, "FAILURE");
});
