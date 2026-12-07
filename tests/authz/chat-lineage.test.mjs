import test from "node:test";
import assert from "node:assert/strict";
import { isSingleDocumentChatLineageValid, isChatHistoryAccessAllowed } from "../../lib/authz/chat-lineage.mjs";

function validChat() {
  return {
    id: "chat-1",
    documentId: "doc-1",
    organizationId: "org-1",
    workspaceId: "workspace-1",
    sources: [{
      id: "source-1",
      chatId: "chat-1",
      documentId: "doc-1",
      organizationId: "org-1",
      workspaceId: "workspace-1",
    }],
    messages: [{
      id: "message-1",
      citations: [{
        sourceId: "source-1",
        documentId: "doc-1",
        source: {
          id: "source-1",
          chatId: "chat-1",
          documentId: "doc-1",
          organizationId: "org-1",
          workspaceId: "workspace-1",
        },
      }],
    }],
  };
}

test("accepts a single-document chat with consistent source and citation lineage", () => {
  assert.equal(isSingleDocumentChatLineageValid(validChat(), "doc-1"), true);
});

test("denies chats without an explicit source association", () => {
  const chat = validChat();
  chat.sources = [];
  assert.equal(isSingleDocumentChatLineageValid(chat, "doc-1"), false);
});

test("denies multi-document chats through the single-document history route", () => {
  const chat = validChat();
  chat.sources.push({
    id: "source-2",
    chatId: "chat-1",
    documentId: "doc-2",
    organizationId: "org-1",
    workspaceId: "workspace-1",
  });
  assert.equal(isSingleDocumentChatLineageValid(chat, "doc-1"), false);
});

test("denies source associations with a different tenant or workspace", () => {
  for (const [field, value] of [["organizationId", "org-2"], ["workspaceId", "workspace-2"]]) {
    const chat = validChat();
    chat.sources[0][field] = value;
    assert.equal(isSingleDocumentChatLineageValid(chat, "doc-1"), false);
  }
});

test("denies citations that do not resolve to the same chat source", () => {
  for (const mutate of [
    (citation) => { citation.source.chatId = "chat-2"; },
    (citation) => { citation.source.documentId = "doc-2"; },
    (citation) => { citation.sourceId = "other-source"; },
    (citation) => { citation.source = null; },
  ]) {
    const chat = validChat();
    mutate(chat.messages[0].citations[0]);
    assert.equal(isSingleDocumentChatLineageValid(chat, "doc-1"), false);
  }
});

test("denies a parent document mismatch", () => {
  assert.equal(isSingleDocumentChatLineageValid(validChat(), "doc-2"), false);
});


test("external document-only ShareGrant does not authorize chat history", () => {
  assert.equal(isChatHistoryAccessAllowed({ allowed: true, reason: "EXACT_SHARE_GRANT" }), false);
});

test("internal document access may proceed to the independent chat-lineage check", () => {
  assert.equal(isChatHistoryAccessAllowed({ allowed: true, reason: "EXACT_INTERNAL_RESOURCE_GRANT" }), true);
  assert.equal(isChatHistoryAccessAllowed({ allowed: true, reason: "CREATOR_READ" }), true);
  assert.equal(isChatHistoryAccessAllowed({ allowed: false, reason: "RESOURCE_NOT_FOUND" }), false);
});
