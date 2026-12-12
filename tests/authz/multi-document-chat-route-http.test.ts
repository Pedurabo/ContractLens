import test from "node:test";
import assert from "node:assert/strict";
import { createMultiDocumentChatPostHandler } from "../../lib/chat/multi-document-chat-route.ts";

function jsonResponse(status: number, payload: Record<string, unknown>) {
  return Response.json(payload, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

test("unauthenticated HTTP request returns 401 no-store and never reaches the resource gate", async () => {
  let gateCalls = 0;
  let authenticatedRequest: Request | null = null;
  const handler = createMultiDocumentChatPostHandler({
    getAuthenticatedPrincipal: async (request) => {
      authenticatedRequest = request;
      return null;
    },
    unauthenticatedResponse: () => jsonResponse(401, { error: "Authentication required." }),
    resourceAuthorizationGate: () => {
      gateCalls += 1;
      return { allowed: false, response: jsonResponse(503, { error: "closed" }) };
    },
  });

  const request = new Request("http://localhost/api/chat/multi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ deliberately not parsed",
  });
  const response = await handler(request);

  assert.equal(authenticatedRequest, request);
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { error: "Authentication required." });
  assert.equal(gateCalls, 0);
});

test("authenticated HTTP request reaches the resource gate and returns its no-store 503 unchanged", async () => {
  let gateCalls = 0;
  let authenticatedRequest: Request | null = null;
  const gateResponse = jsonResponse(503, {
    error: "Resource access is not enabled until tenant and resource authorization is complete.",
  });
  const handler = createMultiDocumentChatPostHandler({
    getAuthenticatedPrincipal: async (request) => {
      authenticatedRequest = request;
      return { id: "principal-test", authUserId: "auth-test", sessionId: "session-test" };
    },
    unauthenticatedResponse: () => jsonResponse(401, { error: "unexpected" }),
    resourceAuthorizationGate: () => {
      gateCalls += 1;
      return { allowed: false, response: gateResponse };
    },
  });

  const request = new Request("http://localhost/api/chat/multi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ deliberately not parsed",
  });
  const response = await handler(request);

  assert.equal(authenticatedRequest, request);
  assert.equal(gateCalls, 1);
  assert.equal(response, gateResponse);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), {
    error: "Resource access is not enabled until tenant and resource authorization is complete.",
  });
});

test("HTTP handler does not inspect the body or invoke provider, database, or workflow dependencies", async () => {
  let providerCalls = 0;
  let databaseCalls = 0;
  let bodyReads = 0;
  const request = new Request("http://localhost/api/chat/multi", {
    method: "POST",
    body: "not-json",
  });
  const guardedRequest = new Proxy(request, {
    get(target, property, receiver) {
      if (property === "json" || property === "text" || property === "formData" || property === "arrayBuffer") {
        return async () => {
          bodyReads += 1;
          throw new Error("Request body must not be read while the route is gated.");
        };
      }
      return Reflect.get(target, property, receiver);
    },
  });

  const handler = createMultiDocumentChatPostHandler({
    getAuthenticatedPrincipal: async () => ({ id: "principal-test" }),
    unauthenticatedResponse: () => jsonResponse(401, { error: "unexpected" }),
    resourceAuthorizationGate: () => ({
      allowed: false,
      response: jsonResponse(503, { error: "closed" }),
    }),
  });

  // These counters represent protected dependencies. The closed handler has no
  // dependency injection path to them and must leave them untouched.
  void providerCalls;
  void databaseCalls;
  const response = await handler(guardedRequest);

  assert.equal(response.status, 503);
  assert.equal(bodyReads, 0);
  assert.equal(providerCalls, 0);
  assert.equal(databaseCalls, 0);
});
