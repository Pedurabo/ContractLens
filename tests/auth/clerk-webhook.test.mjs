import assert from "node:assert/strict";
import { mock, test, beforeEach } from "node:test";

let verifyWebhookImpl;
let provisionImpl;

mock.module("@clerk/backend/webhooks", {
  namedExports: {
    verifyWebhook: (...args) => verifyWebhookImpl(...args),
  },
});

mock.module("@/lib/auth/clerk-provisioning", {
  namedExports: {
    provisionVerifiedClerkUser: (...args) => provisionImpl(...args),
  },
});

const { POST } = await import("../../app/api/webhooks/clerk/route.ts");

function request() {
  return new Request("https://contractlens.example/api/webhooks/clerk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}

async function responseBody(response) {
  return response.json();
}

beforeEach(() => {
  process.env.CLERK_WEBHOOK_SIGNING_SECRET = "test-webhook-secret";

  verifyWebhookImpl = async () => ({
    type: "user.created",
    data: { id: "clerk_test_user_123" },
  });

  provisionImpl = async () => ({
    userId: "internal_test_user",
    principalId: "internal_test_principal",
    created: true,
  });
});

test("returns 503 when webhook signing secret is missing", async () => {
  delete process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  let verificationCalled = false;
  verifyWebhookImpl = async () => {
    verificationCalled = true;
    throw new Error("Must not be called");
  };

  const response = await POST(request());

  assert.equal(response.status, 503);
  assert.equal(verificationCalled, false);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("rejects an invalid webhook signature", async () => {
  verifyWebhookImpl = async () => {
    throw new Error("Invalid signature");
  };

  let provisioningCalled = false;
  provisionImpl = async () => {
    provisioningCalled = true;
    throw new Error("Must not be called");
  };

  const response = await POST(request());

  assert.equal(response.status, 400);
  assert.equal(provisioningCalled, false);
});

test("passes the configured signing secret to Clerk verification", async () => {
  let captured;

  verifyWebhookImpl = async (...args) => {
    captured = args;
    return {
      type: "session.created",
      data: { id: "session_test" },
    };
  };

  const response = await POST(request());

  assert.equal(response.status, 200);
  assert.equal(captured.length, 2);
  assert.equal(
    captured[1].signingSecret,
    "test-webhook-secret",
  );
});

test("ignores unsupported verified event types", async () => {
  let provisioningCalled = false;

  verifyWebhookImpl = async () => ({
    type: "session.created",
    data: { id: "session_test" },
  });

  provisionImpl = async () => {
    provisioningCalled = true;
    throw new Error("Must not be called");
  };

  const response = await POST(request());

  assert.equal(response.status, 200);
  assert.deepEqual(await responseBody(response), {
    received: true,
    ignored: true,
  });
  assert.equal(provisioningCalled, false);
});

test("rejects a supported event without a valid user ID", async () => {
  verifyWebhookImpl = async () => ({
    type: "user.created",
    data: { id: " " },
  });

  const response = await POST(request());

  assert.equal(response.status, 400);
});

test("provisions a verified user and returns a minimal success response", async () => {
  let provisionedId;

  provisionImpl = async (id) => {
    provisionedId = id;
    return {
      userId: "internal_test_user",
      principalId: "internal_test_principal",
      created: true,
    };
  };

  const response = await POST(request());

  assert.equal(response.status, 200);
  assert.equal(provisionedId, "clerk_test_user_123");
  assert.deepEqual(await responseBody(response), {
    received: true,
    provisioned: true,
    created: true,
  });
});

test("acknowledges users whose primary email is not yet verified", async () => {
  provisionImpl = async () => {
    throw new Error("A verified primary email is required.");
  };

  const response = await POST(request());

  assert.equal(response.status, 200);
  assert.deepEqual(await responseBody(response), {
    received: true,
    provisioned: false,
    pendingVerification: true,
  });
});

test("returns a retryable failure when provisioning fails", async () => {
  provisionImpl = async () => {
    throw new Error("Database unavailable");
  };

  const response = await POST(request());

  assert.equal(response.status, 500);
  assert.deepEqual(await responseBody(response), {
    error: "Account provisioning could not be completed.",
  });
});

test("handles user.updated events through the same provisioning path", async () => {
  let provisionedId;

  verifyWebhookImpl = async () => ({
    type: "user.updated",
    data: { id: "clerk_updated_user_456" },
  });

  provisionImpl = async (id) => {
    provisionedId = id;
    return {
      userId: "internal_test_user",
      principalId: "internal_test_principal",
      created: false,
    };
  };

  const response = await POST(request());

  assert.equal(response.status, 200);
  assert.equal(provisionedId, "clerk_updated_user_456");
  assert.deepEqual(await responseBody(response), {
    received: true,
    provisioned: true,
    created: false,
  });
});