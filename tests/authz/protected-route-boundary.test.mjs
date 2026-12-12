import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function source(path) {
  return readFileSync(path, "utf8");
}

function handler(path, method) {
  const file = source(path);
  const start = file.indexOf(`export async function ${method}(`);
  assert.notEqual(start, -1, `${path} must export ${method}`);
  const nextHandler = file.indexOf("\nexport async function ", start + 1);
  return file.slice(start, nextHandler === -1 ? file.length : nextHandler);
}

const closedOperations = [
  ["app/api/documents/route.ts", "POST"],
  ["app/api/documents/[id]/route.ts", "DELETE"],
  ["app/api/chat/route.ts", "POST"],
  ["app/api/chat/multi/route.ts", "POST"],
  ["app/api/chat/stop/route.ts", "POST"],
  ["app/api/compare/route.ts", "POST"],
  ["app/api/research/route.ts", "POST"],
];

for (const [path, method] of closedOperations) {
  test(`${method} ${"tests/authz/protected-route-boundary.test.mjs"} authenticates and stops at the resource gate without protected work`, () => {
    const file = source(path);
    const body = handler(path, method);
    const isFactoryBackedMultiRoute = path === "app/api/chat/multi/route.ts";
    const authentication = isFactoryBackedMultiRoute
      ? file.indexOf("getAuthenticatedPrincipal,")
      : body.indexOf("getAuthenticatedPrincipal");
    const gate = isFactoryBackedMultiRoute
      ? file.indexOf("resourceAuthorizationGate,")
      : body.indexOf("resourceAuthorizationGate");
    assert.notEqual(authentication, -1, "must resolve the F1 principal");
    assert.notEqual(gate, -1, "must retain the F2 resource gate");
    assert.ok(authentication < gate, "authentication must precede the resource gate");
    assert.match(file, /unauthenticatedResponse/);
    if (isFactoryBackedMultiRoute) {
      assert.match(file, /createMultiDocumentChatPostHandler/);
      assert.match(body, /handlePost\\(request\\)/);
    } else {
      assert.match(body, /unauthenticatedResponse\\(\\)/);
      assert.match(body, /resourceAuthorizationGate\\(\\)\\.response|authorizationGate\\.response/);
    }
    assert.doesNotMatch(body, /request\\.(?:json|formData|text|arrayBuffer)\\s*\\(/);
    assert.doesNotMatch(body, /\\bprisma\\s*\\.|\\bgemini\\b|generateText|streamText|createGoogleGenerativeAI/);
  });
}

test("document collection GET delegates to the audited tenant-scoped list service", () => {
  const body = handler("app/api/documents/route.ts", "GET");
  assert.ok(body.indexOf("getAuthenticatedPrincipal") < body.indexOf("listReadableDocumentsForPrincipal"));
  assert.match(body, /if\s*\(!result\.allowed\)/);
  assert.doesNotMatch(body, /prisma\.document\.(?:findMany|findFirst)/);
});

test("single-document GET delegates exact-resource authorization before returning content", () => {
  const body = handler("app/api/documents/[id]/route.ts", "GET");
  assert.ok(body.indexOf("getAuthenticatedPrincipal") < body.indexOf("getReadableDocumentForPrincipal"));
  assert.match(body, /if\s*\(!access\.allowed\)/);
  assert.match(body, /Document not found/);
  assert.doesNotMatch(body, /prisma\.document\.(?:findMany|findFirst)/);
});

test("chat-history GET authorizes parent, rejects external ShareGrant and validates lineage before response", () => {
  const body = handler("app/api/documents/[id]/chats/route.ts", "GET");
  const parentAuthorization = body.indexOf("getReadableDocumentForPrincipal");
  const historyQuery = body.indexOf("prisma.chat.findFirst");
  const lineageValidation = body.indexOf("isSingleDocumentChatLineageValid");
  const audit = body.lastIndexOf("await auditChatHistory");
  const response = body.lastIndexOf("return NextResponse.json");
  assert.ok(parentAuthorization !== -1 && parentAuthorization < historyQuery);
  assert.ok(body.indexOf("isChatHistoryAccessAllowed") < historyQuery);
  assert.ok(historyQuery < lineageValidation);
  assert.ok(lineageValidation < audit);
  assert.ok(audit < response);
  assert.match(body, /EXTERNAL_SHARE_GRANT_CHAT_HISTORY_FORBIDDEN/);
  assert.match(body, /SOURCE_LINEAGE_INVALID/);
});

test("resource authorization gate remains HTTP 503 with no-store caching", () => {
  const body = source("lib/auth/session.ts");
  const gateStart = body.indexOf("export function resourceAuthorizationGate");
  assert.notEqual(gateStart, -1);
  const gate = body.slice(gateStart);
  assert.match(gate, /allowed:\s*false/);
  assert.match(gate, /status:\s*503/);
  assert.match(gate, /Cache-Control/);
  assert.match(gate, /no-store/);
});
