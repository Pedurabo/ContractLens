import test from "node:test";
import assert from "node:assert/strict";
import { buildDocumentChatHistoryQuery } from "../../lib/authz/chat-history-query.mjs";

test("chat history query loads the explicit source set and verified citations with source lineage", () => {
  const documentId = "authorized-document-123";
  const query = buildDocumentChatHistoryQuery(documentId);

  assert.deepEqual(query.where, { documentId });
  assert.deepEqual(query.include.sources.orderBy, { sourceOrder: "asc" });
  assert.deepEqual(query.include.sources.select, {
    id: true,
    chatId: true,
    documentId: true,
    organizationId: true,
    workspaceId: true,
    sourceOrder: true,
    sourceKind: true,
  });
  assert.deepEqual(query.include.messages.include.citations.where, {
    verified: true,
    documentId,
    sourceId: { not: null },
  });
  assert.deepEqual(query.include.messages.include.citations.include.source.select, {
    id: true,
    chatId: true,
    documentId: true,
    organizationId: true,
    workspaceId: true,
  });
  assert.deepEqual(query.include.messages.orderBy, { createdAt: "asc" });
  assert.deepEqual(query.include.messages.include.citations.orderBy, {
    createdAt: "asc",
  });
});

test("chat history query rejects an empty document ID", () => {
  assert.throws(() => buildDocumentChatHistoryQuery(""), {
    name: "TypeError",
  });
  assert.throws(() => buildDocumentChatHistoryQuery("   "), {
    name: "TypeError",
  });
});
