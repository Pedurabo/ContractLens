import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVerifiedCitationCandidates,
  isValidSingleDocumentChatLineage,
  rankAuthorizedChunks,
} from "../../lib/chat/single-document-chat-policy.mjs";

const sourceText =
  "The supplier must provide written notice within thirty days of discovering the issue. " +
  "The customer may terminate this agreement if the supplier fails to cure the breach.";

const chunks = [
  {
    id: "chunk-1",
    chunkIndex: 0,
    startChar: 0,
    endChar: sourceText.length,
    pageNumber: 2,
    content: sourceText,
  },
  {
    id: "chunk-2",
    chunkIndex: 1,
    startChar: 0,
    endChar: sourceText.length,
    pageNumber: 3,
    content: "A completely unrelated provision about invoices and payment processing.",
  },
];

test("retrieval ranks only the chunks supplied by authorized document access", () => {
  const selected = rankAuthorizedChunks(chunks, "When must the supplier provide written notice?");
  assert.deepEqual(selected.map((chunk) => chunk.id), ["chunk-1", "chunk-2"]);
  assert.ok(selected.every((chunk) => chunks.includes(chunk)));
});

test("citations require exact source text, source offsets, and question/answer relevance", () => {
  const citations = buildVerifiedCitationCandidates({
    chunks: [chunks[0]],
    extractedText: sourceText,
    question: "When must the supplier provide written notice?",
    answer: "The supplier must provide written notice within thirty days.",
  });

  assert.equal(citations.length, 1);
  assert.equal(citations[0].quote, "The supplier must provide written notice within thirty days of discovering the issue.");
  assert.equal(sourceText.slice(citations[0].startChar, citations[0].endChar), citations[0].quote);
  assert.equal(citations[0].pageNumber, 2);
});

test("citation candidates reject text that is not present at the chunk's source offsets", () => {
  const tamperedChunk = {
    ...chunks[0],
    content: "The supplier must provide written notice within thirty days of discovering the issue.",
    startChar: 20,
    endChar: 40,
  };
  const citations = buildVerifiedCitationCandidates({
    chunks: [tamperedChunk],
    extractedText: sourceText,
    question: "When must the supplier provide written notice?",
    answer: "The supplier must provide written notice within thirty days.",
  });
  assert.deepEqual(citations, []);
});

test("single-document chat lineage requires exactly one matching source", () => {
  const document = { id: "doc-1", organizationId: "org-1", workspaceId: "ws-1" };
  const chat = {
    id: "chat-1",
    documentId: "doc-1",
    organizationId: "org-1",
    workspaceId: "ws-1",
    sources: [{
      chatId: "chat-1",
      documentId: "doc-1",
      organizationId: "org-1",
      workspaceId: "ws-1",
    }],
  };
  assert.equal(isValidSingleDocumentChatLineage(chat, document), true);
  assert.equal(isValidSingleDocumentChatLineage({ ...chat, sources: [] }, document), false);
  assert.equal(isValidSingleDocumentChatLineage({
    ...chat,
    sources: [{ ...chat.sources[0], documentId: "doc-2" }],
  }, document), false);
  assert.equal(isValidSingleDocumentChatLineage({
    ...chat,
    sources: [chat.sources[0], chat.sources[0]],
  }, document), false);
});
