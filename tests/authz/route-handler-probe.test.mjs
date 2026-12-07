import test from "node:test";
import assert from "node:assert/strict";

test("all closed protected handlers authenticate and stop before processing", async (t) => {
  let principal = null;
  let authenticationCalls = 0;
  let gateCalls = 0;

  t.mock.module("../../lib/auth/session.ts", {
    namedExports: {
      getAuthenticatedPrincipal: async () => {
        authenticationCalls++;
        return principal;
      },
      unauthenticatedResponse: () =>
        Response.json(
          { error: "Authentication required." },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        ),
      resourceAuthorizationGate: () => {
        gateCalls++;
        return {
          allowed: false,
          response: Response.json(
            { error: "Resource access is not enabled." },
            { status: 503, headers: { "Cache-Control": "no-store" } }
          )
        };
      }
    }
  });

  const operations = [
    ["../../app/api/documents/route.ts", "POST"],
    ["../../app/api/documents/[id]/route.ts", "DELETE"],
    ["../../app/api/chat/route.ts", "POST"],
    ["../../app/api/chat/multi/route.ts", "POST"],
    ["../../app/api/chat/stop/route.ts", "POST"],
    ["../../app/api/compare/route.ts", "POST"],
    ["../../app/api/research/route.ts", "POST"]
  ];

  for (const [modulePath, method] of operations) {
    const route = await import(modulePath);
    assert.equal(typeof route[method], "function", `${modulePath} must export ${method}`);

    for (const authenticated of [false, true]) {
      principal = authenticated ? { id: "test-principal" } : null;

      const request = new Request("http://localhost/api/test", {
        method,
        ...(method === "POST"
          ? { body: '{"probe":true}', headers: { "Content-Type": "application/json" } }
          : {})
      });

      let bodyRead = false;

      for (const reader of ["json", "formData", "text", "arrayBuffer"]) {
        Object.defineProperty(request, reader, {
          value: async () => {
            bodyRead = true;
            throw new Error(`Request body was read through ${reader}`);
          }
        });
      }

      const response = await route[method](request);

      assert.equal(response.status, authenticated ? 503 : 401, `${method} ${modulePath}`);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      assert.equal(bodyRead, false, `${method} ${modulePath} must not read the request body`);
    }
  }

  assert.equal(authenticationCalls, 14);
  assert.equal(gateCalls, 7);
});
