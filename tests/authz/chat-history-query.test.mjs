import test from "node:test";
import assert from "node:assert/strict";
import { buildDocumentChatHistoryQuery } from "../../lib/authz/chat-history-query.mjs";

test("chat history query scopes chat and verified citations to the authorized document", () => {
  const documentId = "authorized-document-123";
  const query = buildDocumentChatHistoryQuery(documentId);

  assert.deepEqual(query.where, { documentId });
  assert.deepEqual(query.include.messages.include.citations.where, {
    verified: true,
    documentId,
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
