import test from "node:test";
import assert from "node:assert/strict";
import { createMultiDocumentChatService } from "../../lib/chat/multi-document-chat.ts";

type RecordData = Record<string, unknown>;
const sourceTextA = "The supplier must provide written notice within thirty days of discovering the issue.";
const sourceTextB = "The customer must pay the annual service fee within fifteen days after receiving the invoice.";
const documents = [
  {
    id: "doc-a", organizationId: "org-1", workspaceId: "ws-1", name: "Supplier Agreement",
    status: "PROCESSED", extractedText: sourceTextA,
    chunks: [{ id: "chunk-a", content: sourceTextA, chunkIndex: 0, startChar: 0, endChar: sourceTextA.length, pageNumber: 1 }],
  },
  {
    id: "doc-b", organizationId: "org-1", workspaceId: "ws-1", name: "Service Agreement",
    status: "PROCESSED", extractedText: sourceTextB,
    chunks: [{ id: "chunk-b", content: sourceTextB, chunkIndex: 0, startChar: 0, endChar: sourceTextB.length, pageNumber: 3 }],
  },
];
const principal = { id: "principal-1", authUserId: "user-1", sessionId: "session-1" };

function databaseDouble() {
  const events: RecordData[] = [];
  const messages: RecordData[] = [];
  const citations: RecordData[] = [];
  const createdSources: RecordData[] = [];
  let next = 0;
  const tx = {
    authorizationAuditEvent: {
      create: async ({ data }: { data: RecordData }) => { events.push(data); return data; },
    },
    chat: {
      findUnique: async () => null,
      create: async ({ data }: { data: RecordData }) => {
        const raw = data.sources as { create: Array<RecordData> };
        const sources = raw.create.map((source, index) => ({
          id: "source-" + index,
          chatId: "chat-created",
          ...source,
        }));
        createdSources.push(...sources);
        return {
          id: "chat-created",
          documentId: data.documentId,
          organizationId: data.organizationId,
          workspaceId: data.workspaceId,
          sources,
        };
      },
    },
    message: {
      create: async ({ data }: { data: RecordData }) => {
        const record = { id: "message-" + (++next), ...data, createdAt: new Date() };
        messages.push(record);
        return record;
      },
    },
    citation: {
      create: async ({ data }: { data: RecordData }) => {
        const record = { id: "citation-" + (++next), ...data };
        citations.push(record);
        return record;
      },
    },
  };
  const database = {
    chat: { findUnique: async () => null },
    $transaction: async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
  };
  return { database: database as never, events, messages, citations, createdSources };
}

test("all sources are metadata-authorized before any source content is retrieved or provider is invoked", async () => {
  const db = databaseDouble();
  const calls: string[] = [];
  let providerCalls = 0;
  const service = createMultiDocumentChatService({
    database: db.database,
    authorizeDocument: (async (principal: unknown, id: string, options?: { metadataOnly?: boolean }) => {
      void principal;
      calls.push((options?.metadataOnly ? "metadata:" : "content:") + id);
      if (id === "doc-b" && options?.metadataOnly) {
        return { allowed: false, reason: "RESOURCE_NOT_FOUND", document: null };
      }
      const doc = documents.find((item) => item.id === id)!;
      return {
        allowed: true,
        reason: "EXACT_RESOURCE_PERMISSION",
        document: options?.metadataOnly
          ? { id: doc.id, organizationId: doc.organizationId, workspaceId: doc.workspaceId, status: doc.status, quarantined: false }
          : doc,
      };
    }) as never,
    generateAnswer: async () => { providerCalls += 1; return "should not run"; },
  });
  const result = await service({ principal, documentIds: ["doc-a", "doc-b"], question: "When is notice due?" });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
  assert.deepEqual(calls, ["metadata:doc-a", "metadata:doc-b"]);
  assert.equal(providerCalls, 0);
  assert.equal(db.messages.length, 0);
});

test("authorized source set persists complete lineage and source-specific verified citations", async () => {
  const db = databaseDouble();
  const calls: string[] = [];
  const service = createMultiDocumentChatService({
    database: db.database,
    authorizeDocument: (async (principal: unknown, id: string, options?: { metadataOnly?: boolean }) => {
      void principal;
      calls.push((options?.metadataOnly ? "metadata:" : "content:") + id);
      const doc = documents.find((item) => item.id === id)!;
      return {
        allowed: true,
        reason: "EXACT_RESOURCE_PERMISSION",
        document: options?.metadataOnly
          ? { id: doc.id, organizationId: doc.organizationId, workspaceId: doc.workspaceId, status: doc.status, quarantined: false }
          : doc,
      };
    }) as never,
    generateAnswer: async () => "The supplier must provide written notice within thirty days. The customer must pay the annual service fee within fifteen days.",
  });
  const result = await service({
    principal,
    documentIds: ["doc-a", "doc-b"],
    question: "What notice must the supplier provide and when must the customer pay the annual service fee?",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(calls, ["metadata:doc-a", "metadata:doc-b", "content:doc-a", "content:doc-b"]);
  if (!result.ok) return;
  assert.equal(result.chatId, "chat-created");
  assert.equal(db.createdSources.length, 2);
  assert.deepEqual(db.createdSources.map((source) => source.sourceOrder), [0, 1]);
  assert.equal(db.messages.length, 2);
  assert.equal(db.citations.length, 2);
  assert.deepEqual(db.citations.map((citation) => citation.documentId), ["doc-a", "doc-b"]);
  assert.equal(db.citations.every((citation) => citation.verified === true), true);
  assert.equal(db.events.at(-1)?.outcome, "COMPLETED");
});

test("mixed workspace sources are rejected before content retrieval", async () => {
  const db = databaseDouble();
  const calls: string[] = [];
  const service = createMultiDocumentChatService({
    database: db.database,
    authorizeDocument: (async (principal: unknown, id: string, options?: { metadataOnly?: boolean }) => {
      void principal;
      calls.push((options?.metadataOnly ? "metadata:" : "content:") + id);
      const doc = documents.find((item) => item.id === id)!;
      return {
        allowed: true,
        reason: "EXACT_RESOURCE_PERMISSION",
        document: options?.metadataOnly
          ? { id: doc.id, organizationId: doc.organizationId, workspaceId: id === "doc-b" ? "ws-other" : doc.workspaceId, status: doc.status, quarantined: false }
          : doc,
      };
    }) as never,
    generateAnswer: async () => "should not run",
  });
  const result = await service({ principal, documentIds: ["doc-a", "doc-b"], question: "Compare deadlines." });
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
  assert.deepEqual(calls, ["metadata:doc-a", "metadata:doc-b"]);
});
