import test from "node:test";
import assert from "node:assert/strict";
import { sendResendVerificationEmail } from "../../lib/auth/resend-email.mjs";

const user = { id: "user-123", email: "person@example.test" };
const url = "https://app.contractlens.example/api/auth/verify-email?token=secret-token";

function configuredEnv(overrides = {}) {
  return {
    RESEND_API_KEY: "re_test_key",
    RESEND_FROM_EMAIL: "ContractLens <no-reply@contractlens.example>",
    BETTER_AUTH_URL: "https://app.contractlens.example",
    ...overrides,
  };
}

test("sends a verification message through the Resend API with an opaque idempotency key", async () => {
  let captured;
  const result = await sendResendVerificationEmail(
    { user, url },
    {
      env: configuredEnv(),
      fetchImpl: async (endpoint, options) => {
        captured = { endpoint, options, body: JSON.parse(options.body) };
        return { ok: true, status: 200 };
      },
    },
  );

  assert.deepEqual(result, { delivered: true });
  assert.equal(captured.endpoint, "https://api.resend.com/emails");
  assert.equal(captured.options.method, "POST");
  assert.equal(captured.options.headers.Authorization, "Bearer re_test_key");
  assert.match(captured.options.headers["Idempotency-Key"], /^contractlens-verification-[a-f0-9]{64}$/);
  assert.equal(captured.body.from, configuredEnv().RESEND_FROM_EMAIL);
  assert.deepEqual(captured.body.to, [user.email]);
  assert.match(captured.body.text, /secret-token/);
  assert.match(captured.body.html, /Verify email address/);
  assert.doesNotMatch(captured.body.html, /<script/i);
});

test("rejects missing provider configuration without making a network request", async () => {
  let called = false;
  await assert.rejects(
    sendResendVerificationEmail(
      { user, url },
      { env: configuredEnv({ RESEND_API_KEY: "" }), fetchImpl: async () => { called = true; } },
    ),
    /not configured/,
  );
  assert.equal(called, false);
});

test("rejects a verification URL on an untrusted origin", async () => {
  let called = false;
  await assert.rejects(
    sendResendVerificationEmail(
      { user, url: "https://attacker.example/steal?token=secret-token" },
      { env: configuredEnv(), fetchImpl: async () => { called = true; } },
    ),
    /URL is invalid/,
  );
  assert.equal(called, false);
});

test("does not expose verification tokens or provider response bodies in delivery errors", async () => {
  await assert.rejects(
    sendResendVerificationEmail(
      { user, url },
      {
        env: configuredEnv(),
        fetchImpl: async () => ({ ok: false, status: 429, text: async () => "secret-token provider detail" }),
      },
    ),
    (error) => {
      assert.equal(error.message, "Resend email delivery failed with HTTP 429.");
      assert.doesNotMatch(error.message, /secret-token|provider detail/);
      return true;
    },
  );
});

test("normalizes network errors without leaking request details", async () => {
  await assert.rejects(
    sendResendVerificationEmail(
      { user, url },
      {
        env: configuredEnv(),
        fetchImpl: async () => { throw new Error("secret-token network diagnostic"); },
      },
    ),
    (error) => {
      assert.equal(error.message, "Resend email delivery request failed.");
      assert.doesNotMatch(error.message, /secret-token|diagnostic/);
      return true;
    },
  );
});
