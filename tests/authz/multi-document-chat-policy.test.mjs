import test from "node:test";
import assert from "node:assert/strict";
import { isValidMultiDocumentChatLineage } from "../../lib/chat/multi-document-chat-policy.mjs";

const documents = [
  { id: "doc-a", organizationId: "org-1", workspaceId: "ws-1" },
  { id: "doc-b", organizationId: "org-1", workspaceId: "ws-1" },
];
const chat = {
  id: "chat-1",
  documentId: "doc-a",
  organizationId: "org-1",
  workspaceId: "ws-1",
  sources: [
    { id: "source-a", chatId: "chat-1", documentId: "doc-a", organizationId: "org-1", workspaceId: "ws-1", sourceOrder: 0, sourceKind: "PRIMARY" },
    { id: "source-b", chatId: "chat-1", documentId: "doc-b", organizationId: "org-1", workspaceId: "ws-1", sourceOrder: 1, sourceKind: "SUPPORTING" },
  ],
};

test("multi-document lineage requires the exact ordered source set", () => {
  assert.equal(isValidMultiDocumentChatLineage(chat, documents), true);
  assert.equal(isValidMultiDocumentChatLineage(chat, [documents[1], documents[0]]), false);
  assert.equal(isValidMultiDocumentChatLineage({ ...chat, sources: [chat.sources[0]] }, documents), false);
  assert.equal(isValidMultiDocumentChatLineage({
    ...chat,
    sources: chat.sources.map((source) => ({ ...source, organizationId: "org-other" })),
  }, documents), false);
  assert.equal(isValidMultiDocumentChatLineage({
    ...chat,
    sources: chat.sources.map((source) => ({ ...source, sourceOrder: 0 })),
  }, documents), false);
  assert.equal(isValidMultiDocumentChatLineage({
    ...chat,
    sources: chat.sources.map((source, index) => ({ ...source, sourceKind: index === 0 ? "SUPPORTING" : "PRIMARY" })),
  }, documents), false);
});
