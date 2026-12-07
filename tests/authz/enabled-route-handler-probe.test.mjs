import test from "node:test";
import assert from "node:assert/strict";

test("enabled document GET handlers enforce authorization and fail closed", async (t) => {
  let principal = { id: "principal-1" };
  let listResult = { allowed: true, documents: [{ id: "doc-1", name: "Allowed document" }] };
  let documentAccess = {
    allowed: true,
    document: {
      id: "doc-1",
      name: "Allowed document",
      originalName: "source.pdf",
      mimeType: "application/pdf",
      size: 100,
      status: "PROCESSED",
      extractedText: "Authorized document content",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-02T00:00:00Z"),
      organizationId: "org-1",
      chunks: [{
        id: "chunk-1",
        chunkIndex: 0,
        content: "Authorized chunk",
        startChar: 0,
        endChar: 17
      }]
    },
    reason: "AUTHORIZED"
  };
  let chatAccessAllowed = true;
  let chatLineageValid = true;
let chatResult = null;
  let auditFailure = false;
  let chatQueryCalls = 0;
  const auditCalls = [];

  t.mock.module("../../lib/auth/session.ts", {
    namedExports: {
      getAuthenticatedPrincipal: async () => principal,
      unauthenticatedResponse: () =>
        Response.json({ error: "Authentication required." }, { status: 401 })
    }
  });

  t.mock.module("../../lib/authz/prisma-document-list.ts", {
    namedExports: {
      listReadableDocumentsForPrincipal: async () => listResult
    }
  });

  t.mock.module("../../lib/authz/prisma-document-access.ts", {
    namedExports: {
      getReadableDocumentForPrincipal: async () => documentAccess
    }
  });

  t.mock.module("../../lib/authz/prisma-chat-history-audit.ts", {
    namedExports: {
      auditChatHistory: async (event) => {
        auditCalls.push(event);
        if (auditFailure) throw new Error("audit store unavailable");
      }
    }
  });

  t.mock.module("../../lib/authz/chat-lineage.mjs", {
    namedExports: {
      isChatHistoryAccessAllowed: () => chatAccessAllowed,
      isSingleDocumentChatLineageValid: () => chatLineageValid
    }
  });

  t.mock.module("../../lib/prisma.ts", {
    namedExports: {
      prisma: {
        chat: {
          findFirst: async () => {
            chatQueryCalls++;
            return chatResult;
          }
        }
      }
    }
  });

  const documentsRoute = await import("../../app/api/documents/route.ts");
  const documentRoute = await import("../../app/api/documents/[id]/route.ts");
  const chatsRoute = await import("../../app/api/documents/[id]/chats/route.ts");

  const request = () => new Request("http://localhost/api/test", { method: "GET" });
  const params = { params: Promise.resolve({ id: "doc-1" }) };

  // Authentication must precede all three enabled read operations.
  principal = null;
  assert.equal((await documentsRoute.GET(request())).status, 401);
  assert.equal((await documentRoute.GET(request(), params)).status, 401);
  assert.equal((await chatsRoute.GET(request(), params)).status, 401);

  principal = { id: "principal-1" };

  // Collection listing: allowed and denied.
  listResult = { allowed: true, documents: [{ id: "doc-1" }] };
  const listAllowed = await documentsRoute.GET(request());
  assert.equal(listAllowed.status, 200);
  assert.deepEqual(await listAllowed.json(), [{ id: "doc-1" }]);

  listResult = { allowed: false, documents: [] };
  assert.equal((await documentsRoute.GET(request())).status, 403);

  // Single-document retrieval: denied content is never returned.
  documentAccess = { allowed: false, reason: "NOT_AUTHORIZED" };
  const deniedDocument = await documentRoute.GET(request(), params);
  assert.equal(deniedDocument.status, 404);
  assert.match((await deniedDocument.json()).error, /Document not found/);

  // Authorized document response contains the service-provided content.
  documentAccess = {
    allowed: true,
    document: {
      id: "doc-1",
      name: "Allowed document",
      originalName: "source.pdf",
      mimeType: "application/pdf",
      size: 100,
      status: "PROCESSED",
      extractedText: "Authorized document content",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-02T00:00:00Z"),
      chunks: [{
        id: "chunk-1",
        chunkIndex: 0,
        content: "Authorized chunk",
        startChar: 0,
        endChar: 17
      }]
    }
  };

  const allowedDocument = await documentRoute.GET(request(), params);
  assert.equal(allowedDocument.status, 200);
  const documentBody = await allowedDocument.json();
  assert.equal(documentBody.extractedText, "Authorized document content");
  assert.equal(documentBody.chunks[0].content, "Authorized chunk");

  // Parent-document denial must stop before the chat query.
  const queriesBeforeDenial = chatQueryCalls;
  documentAccess = { allowed: false, reason: "NOT_AUTHORIZED" };
  auditFailure = false;

  const deniedHistory = await chatsRoute.GET(request(), params);
  assert.equal(deniedHistory.status, 404);
  assert.equal(chatQueryCalls, queriesBeforeDenial);
  assert.equal(auditCalls.at(-1).outcome, "DENY");

  // An audit failure must prevent the denial response from being treated as complete.
  auditFailure = true;
  const failedDenialAudit = await chatsRoute.GET(request(), params);
  assert.equal(failedDenialAudit.status, 500);
  assert.equal(chatQueryCalls, queriesBeforeDenial);

  // An external ShareGrant decision must not reach the chat query.
  auditFailure = false;
  documentAccess = {
    allowed: true,
    document: { id: "doc-1", organizationId: "org-1" },
    reason: "EXACT_SHARE_GRANT"
  };
  chatAccessAllowed = false;

  const externalHistory = await chatsRoute.GET(request(), params);
  assert.equal(externalHistory.status, 404);
  assert.equal(chatQueryCalls, queriesBeforeDenial);
  assert.equal(auditCalls.at(-1).reasonCode, "EXTERNAL_SHARE_GRANT_CHAT_HISTORY_FORBIDDEN");

  // An authorized document with no chat history returns an empty result and is audited.
  chatAccessAllowed = true;
  const emptyHistory = await chatsRoute.GET(request(), params);
  assert.equal(emptyHistory.status, 200);
  assert.deepEqual(await emptyHistory.json(), { chatId: null, messages: [] });
  assert.equal(chatQueryCalls, queriesBeforeDenial + 1);
  assert.equal(auditCalls.at(-1).outcome, "ALLOW");
  assert.equal(auditCalls.at(-1).reasonCode, "NO_CHAT_HISTORY");

  // A valid, non-empty single-document history returns messages and citation metadata.
  auditFailure = false;
  chatLineageValid = true;
  chatResult = {
    id: "chat-1",
    documentId: "doc-1",
    organizationId: "org-1",
    workspaceId: "workspace-1",
    sources: [{
      id: "source-1",
      chatId: "chat-1",
      documentId: "doc-1",
      organizationId: "org-1",
      workspaceId: "workspace-1"
    }],
    messages: [{
      id: "message-1",
      role: "assistant",
      content: "Authorized answer",
      stopped: false,
      createdAt: new Date("2026-01-03T00:00:00Z"),
      citations: [{
        id: "citation-1",
        sourceId: "source-1",
        source: {
          id: "source-1",
          chatId: "chat-1",
          documentId: "doc-1",
          organizationId: "org-1",
          workspaceId: "workspace-1"
        },
        quote: "Authorized excerpt",
        verified: true,
        startChar: 0,
        endChar: 17,
        pageNumber: 1
      }]
    }]
  };

  const populatedHistory = await chatsRoute.GET(request(), params);
  assert.equal(populatedHistory.status, 200);
  const populatedBody = await populatedHistory.json();

  assert.equal(populatedBody.chatId, "chat-1");
  assert.equal(populatedBody.messages.length, 1);
  assert.equal(populatedBody.messages[0].content, "Authorized answer");
  assert.equal(populatedBody.messages[0].citations.length, 1);
  assert.equal(populatedBody.messages[0].citations[0].id, "citation-1");
  assert.equal(populatedBody.messages[0].citations[0].quote, "Authorized excerpt");
  assert.equal(auditCalls.at(-1).outcome, "ALLOW");
  assert.equal(auditCalls.at(-1).reasonCode, "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE");
  assert.equal(auditCalls.at(-1).lineageValidated, true);

  // Invalid lineage must be denied and must not disclose messages or citations.
  chatLineageValid = false;
  const invalidHistory = await chatsRoute.GET(request(), params);

  assert.equal(invalidHistory.status, 404);
  assert.match((await invalidHistory.json()).error, /Document not found/);
  assert.equal(auditCalls.at(-1).outcome, "DENY");
  assert.equal(auditCalls.at(-1).reasonCode, "SOURCE_LINEAGE_INVALID");
  assert.equal(auditCalls.at(-1).lineageValidated, false);

  // Audit persistence failure must prevent disclosure of otherwise valid history.
  chatLineageValid = true;
  auditFailure = true;
  const failedPopulatedAudit = await chatsRoute.GET(request(), params);

  assert.equal(failedPopulatedAudit.status, 500);
  assert.match((await failedPopulatedAudit.json()).error, /Internal server error/);

  // Restore the empty-history fixture for the existing audit-failure assertions.
  chatResult = null;
  auditFailure = false;
  // Failure to persist the allow audit must prevent a successful history response.
  auditFailure = true;
  const failedAllowAudit = await chatsRoute.GET(request(), params);
  assert.equal(failedAllowAudit.status, 500);
  assert.equal(chatQueryCalls, queriesBeforeDenial + 5);
});




