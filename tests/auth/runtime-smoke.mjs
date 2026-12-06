import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";

const verificationSecrets = [];

const baseUrl = process.env.CONTRACTLENS_BASE_URL ?? "http://127.0.0.1:3000";
const secondaryBaseUrl = process.env.CONTRACTLENS_SECONDARY_BASE_URL ?? "http://127.0.0.1:3001";
const databaseUrl = process.env.DATABASE_URL;
assert.ok(databaseUrl, "DATABASE_URL must point to the disposable CI PostgreSQL service.");

const db = new Client({ connectionString: databaseUrl });
await db.connect();

async function waitForApplication(url) {
  const deadline = Date.now() + 60_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/api/auth/get-session`);
      if (response.ok) return;
      lastError = new Error(`Readiness returned HTTP ${response.status} from ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`ContractLens did not become ready at ${url}: ${String(lastError)}`);
}

function assertNoSensitiveSessionFields(value, path = "response") {
  const forbiddenKeys = new Set([
    "token",
    "password",
    "accessToken",
    "refreshToken",
    "idToken",
    "secret",
    "apiKey",
    "ipAddress",
    "userAgent",
    "verificationToken",
  ]);

  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoSensitiveSessionFields(item, `${path}[${index}]`));
    return;
  }

  if (!value || typeof value !== "object") return;

  for (const [key, child] of Object.entries(value)) {
    assert.ok(
      !forbiddenKeys.has(key),
      `${path} must not disclose sensitive field "${key}".`,
    );
    assertNoSensitiveSessionFields(child, `${path}.${key}`);
  }
}

function assertMinimalSessionDto(payload, label) {
  assertNoSensitiveSessionFields(payload, label);
  assert.deepEqual(
    Object.keys(payload).sort(),
    ["session", "user"],
    `${label} must contain only the session and user objects.`,
  );
  assert.deepEqual(
    Object.keys(payload.session).sort(),
    ["createdAt", "expiresAt", "id", "updatedAt", "userId"],
    `${label}.session must expose only the approved session metadata.`,
  );
  assert.deepEqual(
    Object.keys(payload.user).sort(),
    ["createdAt", "email", "emailVerified", "id", "image", "name", "updatedAt"],
    `${label}.user must expose only the approved profile fields.`,
  );
}

function sessionCookie(response) {
  const lines = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") ?? ""];
  const line = lines.find((value) => /session_token=/i.test(value));
  assert.ok(line, "Authentication response must set a session cookie.");
  const pair = line.split(";", 1)[0];
  assert.match(line, /HttpOnly/i, "Session cookie must be HttpOnly.");
  assert.match(line, /SameSite=Lax/i, "Session cookie must use SameSite=Lax.");
  assert.match(line, /Secure/i, "Production session cookie must be Secure.");
  return pair;
}

async function requestAt(url, path, { method = "GET", cookie, body, origin = baseUrl, extraHeaders = {} } = {}) {
  const headers = { origin, ...extraHeaders };
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  return fetch(`${url}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
}

async function request(path, options) {
  return requestAt(baseUrl, path, options);
}

async function latestVerificationUrl(email) {
  const response = await fetch(
    `http://127.0.0.1:4010/messages/latest?to=${encodeURIComponent(email)}`,
  );
  assert.equal(response.status, 200, "Resend mock must contain a message for the test account.");
  const message = await response.json();
  const link = message.text.split(String.fromCharCode(10)).find((line) => line.startsWith("http"));
  assert.ok(link, "Verification email must contain a verification URL.");
  const verificationUrl = link.trim();
  verificationSecrets.push(verificationUrl, new URL(verificationUrl).searchParams.get("token"));
  return verificationUrl;
}

async function followVerificationUrl(url, cookie) {
  const headers = { origin: baseUrl };
  if (cookie) headers.cookie = cookie;
  return fetch(url, { headers, redirect: "manual" });
}

async function assertVerificationRejected(response, description) {
  const location = response.headers.get("location") ?? "";
  const body = await response.clone().text();
  const cookies = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") ?? ""];
  const issuedSession = cookies.some((value) => /session_token=/i.test(value));
  // Better Auth deliberately redirects browser verification failures to the
  // callback URL. The redirect alone is not success: callers also assert the
  // persisted user/token state remains unchanged and no session was issued.
  assert.ok(
    response.status >= 400 ||
      /error=/i.test(location) ||
      /invalid|expired/i.test(body) ||
      (response.status === 302 && !issuedSession),
    `${description} must be rejected without creating a session; received HTTP ${response.status}.`,
  );
  assert.equal(issuedSession, false, `${description} must not issue a session cookie.`);
}

async function assertUnauthenticatedRoute(method, path) {
  const response = await request(path, {
    method,
    body: method === "GET" ? undefined : {},
  });
  assert.equal(response.status, 401, `${method} ${path} must reject an unauthenticated request.`);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.error, "Authentication required.");
}

try {
  await Promise.all([waitForApplication(baseUrl), waitForApplication(secondaryBaseUrl)]);

  // Each existing protected API route is independently checked before login.
  const protectedRoutes = [
    ["GET", "/api/documents"],
    ["POST", "/api/documents"],
    ["GET", "/api/documents/f1-runtime-nonexistent"],
    ["DELETE", "/api/documents/f1-runtime-nonexistent"],
    ["GET", "/api/documents/f1-runtime-nonexistent/chats"],
    ["POST", "/api/chat"],
    ["POST", "/api/chat/multi"],
    ["POST", "/api/chat/stop"],
    ["POST", "/api/compare"],
    ["POST", "/api/research"],
  ];
  for (const [method, path] of protectedRoutes) {
    await assertUnauthenticatedRoute(method, path);
    console.log(`PASS unauthenticated denial: ${method} ${path}`);
  }

  const email = `f1-runtime-${Date.now()}@contractlens.invalid`;
  const password = "ContractLens-F1-Test-Password-2026!";

  // First-login CSRF: an untrusted browser origin must not create an account.
  const rejectedSignupEmail = `f1-csrf-rejected-${Date.now()}@contractlens.invalid`;
  const rejectedSignup = await request("/api/auth/sign-up/email", {
    method: "POST",
    origin: "https://attacker.invalid",
    body: { name: "Rejected CSRF Signup", email: rejectedSignupEmail, password },
  });
  assert.equal(rejectedSignup.status, 403, "Sign-up from an untrusted Origin must be rejected.");
  const rejectedSignupUser = await db.query('SELECT "id" FROM "user" WHERE "email" = $1', [rejectedSignupEmail]);
  assert.equal(rejectedSignupUser.rowCount, 0, "Rejected first-login CSRF must not create a user.");
  console.log("PASS first-login sign-up rejects an untrusted Origin without creating an account");

  const signup = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: { name: "F1 Runtime Test", email, password },
  });
  const signupText = await signup.text();
  assert.equal(signup.status, 200, `Sign-up failed: ${signupText}`);
  const signupPayload = JSON.parse(signupText);
  assert.ok(signupPayload.user?.id, "Sign-up must return the created user.");
  const userId = signupPayload.user.id;
  const signupSetCookies = typeof signup.headers.getSetCookie === "function"
    ? signup.headers.getSetCookie()
    : [signup.headers.get("set-cookie") ?? ""];
  assert.equal(
    signupSetCookies.some((value) => /session_token=/i.test(value)),
    false,
    "Sign-up must not issue a session when autoSignIn is disabled.",
  );

  const principalResult = await db.query(
    'SELECT "id", "status" FROM "contractlens_principal" WHERE "authUserId" = $1',
    [userId],
  );
  assert.equal(principalResult.rowCount, 1, "New auth user must receive one ContractLens principal.");
  assert.equal(principalResult.rows[0].status, "PENDING_EMAIL_VERIFICATION");
  const tokenRecordId = `contractlens-email-verification:${userId}`;
  const firstVerificationUrl = await latestVerificationUrl(email);
  const firstToken = new URL(firstVerificationUrl).searchParams.get("token");
  assert.ok(firstToken, "Verification URL must contain a token.");
  const tokenRecord = await db.query(
    'SELECT "id", "identifier", "value" FROM "verification" WHERE "id" = $1',
    [tokenRecordId],
  );
  assert.equal(tokenRecord.rowCount, 1, "Sign-up must persist one custom verification token record.");
  const expectedTokenHash = createHash("sha256").update(firstToken).digest("hex");
  assert.equal(tokenRecord.rows[0].value, expectedTokenHash, "Persisted custom token must equal SHA-256(token).");
  assert.notEqual(tokenRecord.rows[0].value, firstToken, "Persisted custom token must not contain the bearer token.");
  const rawTokenRecords = await db.query(
    'SELECT "id" FROM "verification" WHERE "id" = $1 OR "identifier" = $1 OR "value" = $1',
    [firstToken],
  );
  assert.equal(rawTokenRecords.rowCount, 0, "No Better Auth/custom verification row may store the raw token in its key fields.");

  // The account cannot sign in before verification, and sign-up sends a real
  // Better Auth verification URL through the mocked Resend HTTP boundary.
  const blockedSignin = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(blockedSignin.status, 403, "Unverified users must not establish an application session.");
  const blockedSigninCookies = typeof blockedSignin.headers.getSetCookie === "function"
    ? blockedSignin.headers.getSetCookie()
    : [blockedSignin.headers.get("set-cookie") ?? ""];
  assert.equal(blockedSigninCookies.some((value) => /session_token=/i.test(value)), false);
  const firstVerification = await followVerificationUrl(firstVerificationUrl);
  assert.ok(firstVerification.status < 400, `Verification failed with HTTP ${firstVerification.status}.`);
  const verifiedUser = await db.query(
    'SELECT "emailVerified" FROM "user" WHERE "id" = $1',
    [userId],
  );
  assert.equal(verifiedUser.rows[0].emailVerified, true, "Verification must update Better Auth user state.");
  const activatedPrincipal = await db.query(
    'SELECT "status" FROM "contractlens_principal" WHERE "authUserId" = $1',
    [userId],
  );
  assert.equal(activatedPrincipal.rows[0].status, "ACTIVE", "Successful verification must activate the principal.");
  const consumedTokenRecord = await db.query('SELECT "id" FROM "verification" WHERE "id" = $1', [tokenRecordId]);
  assert.equal(consumedTokenRecord.rowCount, 0, "Successful verification must consume the token record.");
  console.log("PASS Resend delivery, Better Auth verification, and pending-to-active principal transition");

  // A verification URL is single-use; replay cannot repeat the transition.
  const replayedVerification = await followVerificationUrl(firstVerificationUrl);
  await assertVerificationRejected(replayedVerification, "Replayed verification token");
  const stillVerified = await db.query(
    'SELECT "emailVerified" FROM "user" WHERE "id" = $1',
    [userId],
  );
  assert.equal(stillVerified.rows[0].emailVerified, true);
  const replayTokenRecord = await db.query(
    'SELECT "id" FROM "verification" WHERE "id" = $1',
    [tokenRecordId],
  );
  assert.equal(replayTokenRecord.rowCount, 0, "Replay must not recreate or restore the consumed token.");
  console.log("PASS replay redirects without a session and the consumed token remains absent");

  // Sign-in is permitted only after Better Auth persists emailVerified=true.
  const firstSignin = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  const firstSigninText = await firstSignin.text();
  assert.equal(firstSignin.status, 200, `Verified sign-in failed: ${firstSigninText}`);
  const firstSigninCookie = sessionCookie(firstSignin);
  const firstSigninPayload = JSON.parse(firstSigninText);
  assert.equal(firstSigninPayload.user.id, userId);
  const firstSigninSessionResponse = await request("/api/auth/get-session", { cookie: firstSigninCookie });
  assert.equal(firstSigninSessionResponse.status, 200);
  assert.match(firstSigninSessionResponse.headers.get("cache-control") ?? "", /no-store/i,
    "Authenticated session introspection must not be cached.");
  const firstSigninSessionPayload = await firstSigninSessionResponse.json();
  assertMinimalSessionDto(firstSigninSessionPayload, "primary-instance session introspection");
  const secondarySigninSessionResponse = await requestAt(secondaryBaseUrl, "/api/auth/get-session", {
    cookie: firstSigninCookie,
  });
  assert.equal(secondarySigninSessionResponse.status, 200);
  assert.match(secondarySigninSessionResponse.headers.get("cache-control") ?? "", /no-store/i,
    "Secondary-instance session introspection must not be cached.");
  const secondarySigninSessionPayload = await secondarySigninSessionResponse.json();
  assertMinimalSessionDto(secondarySigninSessionPayload, "secondary-instance session introspection");
  assert.deepEqual(
    secondarySigninSessionPayload,
    firstSigninSessionPayload,
    "Both application instances must expose the same minimal session DTO.",
  );
  assert.ok(firstSigninSessionPayload.session?.id);
  assert.ok(firstSigninSessionPayload.session?.expiresAt);
  assert.ok(firstSigninSessionPayload.user?.id);
  assert.ok(firstSigninSessionPayload.user?.email);
  const firstSigninSessionId = firstSigninSessionPayload.session.id;
  assert.ok(firstSigninSessionId);
  console.log("PASS verified account can sign in and establish a server-side session");

  // The unverified and verified sign-in attempts above consume the default
  // three-attempt Better Auth window before the credential-enumeration checks.
  await new Promise((resolve) => setTimeout(resolve, 11_000));

  // Duplicate-email registration must be indistinguishable at the HTTP status
  // boundary and must not create a second identity or issue a session.
  const duplicateSignup = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: { name: "Duplicate Attempt", email, password },
  });
  const duplicateSignupText = await duplicateSignup.text();
  assert.equal(duplicateSignup.status, signup.status, "Duplicate sign-up must not expose account existence by status.");
  const duplicateSignupPayload = JSON.parse(duplicateSignupText);
  assert.equal(
    Object.keys(duplicateSignupPayload).sort().join(","),
    Object.keys(signupPayload).sort().join(","),
    "Duplicate and first-time sign-up responses must have the same top-level shape.",
  );
  const duplicateUserCount = await db.query('SELECT COUNT(*)::int AS count FROM "user" WHERE "email" = $1', [email]);
  assert.equal(duplicateUserCount.rows[0].count, 1, "Duplicate sign-up must not create another user.");
  const duplicateSetCookies = typeof duplicateSignup.headers.getSetCookie === "function"
    ? duplicateSignup.headers.getSetCookie()
    : [duplicateSignup.headers.get("set-cookie") ?? ""];
  assert.equal(duplicateSetCookies.some((value) => /session_token=/i.test(value)), false);
  console.log("PASS duplicate-email sign-up uses the non-enumerating response path");

  // Invalid credentials must use the same public response for an unknown
  // email and a known email with an incorrect password.
  const wrongPassword = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password: "Definitely-Wrong-Password-2026!" },
  });
  const unknownEmail = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email: `unknown-${Date.now()}@contractlens.invalid`, password },
  });
  assert.equal(wrongPassword.status, unknownEmail.status);
  const wrongPasswordPayload = await wrongPassword.json();
  const unknownEmailPayload = await unknownEmail.json();
  assert.equal(wrongPasswordPayload.message, unknownEmailPayload.message);
  assert.equal(wrongPasswordPayload.code, unknownEmailPayload.code);
  console.log("PASS sign-in uses the same public error for unknown email and incorrect password");

  // Better Auth permits three sign-in attempts per 10-second window.
  // The preceding credential-enumeration checks consume that allowance, so
  // let the test window expire before asserting the origin-protection result.
  await new Promise((resolve) => setTimeout(resolve, 11_000));

  // A valid credential submission from an untrusted Origin must be rejected
  // before a session is created.
  const sessionsBeforeRejectedSignin = await db.query('SELECT COUNT(*)::int AS count FROM "session" WHERE "userId" = $1', [userId]);
  const rejectedSignin = await request("/api/auth/sign-in/email", {
    method: "POST",
    origin: "https://attacker.invalid",
    body: { email, password },
  });
  assert.equal(rejectedSignin.status, 403, "Sign-in from an untrusted Origin must be rejected.");
  const sessionsAfterRejectedSignin = await db.query('SELECT COUNT(*)::int AS count FROM "session" WHERE "userId" = $1', [userId]);
  assert.equal(sessionsAfterRejectedSignin.rows[0].count, sessionsBeforeRejectedSignin.rows[0].count);
  console.log("PASS sign-in rejects an untrusted Origin without creating a session");

  // Authentication alone must never expose protected application data before F2.
  const authenticatedButNotAuthorized = await request("/api/documents", { cookie: firstSigninCookie });
  assert.equal(authenticatedButNotAuthorized.status, 503);
  assert.equal(authenticatedButNotAuthorized.headers.get("cache-control"), "no-store");
  assert.match((await authenticatedButNotAuthorized.json()).error, /resource authorization/i);

  const guardedDocumentId = "f1-runtime-guard-document";
  await db.query(
    `INSERT INTO "Document"
      ("id", "name", "originalName", "mimeType", "size", "extractedText", "status", "createdAt", "updatedAt")
     VALUES ($1, 'F1 guard fixture', 'F1 guard fixture', 'application/pdf', 1, 'synthetic fixture', 'PROCESSED', NOW(), NOW())`,
    [guardedDocumentId],
  );
  const documentCountBeforeUpload = await db.query('SELECT COUNT(*)::int AS count FROM "Document"');
  const authenticatedUpload = await request("/api/documents", {
    method: "POST",
    cookie: firstSigninCookie,
    body: {},
  });
  assert.equal(authenticatedUpload.status, 503, "Authenticated upload must remain blocked by the F2 gate.");
  const documentCountAfterUpload = await db.query('SELECT COUNT(*)::int AS count FROM "Document"');
  assert.equal(
    documentCountAfterUpload.rows[0].count,
    documentCountBeforeUpload.rows[0].count,
    "Blocked authenticated upload must not create a document record.",
  );

  const authenticatedDelete = await request(`/api/documents/${guardedDocumentId}`, {
    method: "DELETE",
    cookie: firstSigninCookie,
  });
  assert.equal(authenticatedDelete.status, 503, "Authenticated delete must remain blocked by the F2 gate.");
  const guardedFixture = await db.query('SELECT "id" FROM "Document" WHERE "id" = $1', [guardedDocumentId]);
  assert.equal(guardedFixture.rowCount, 1, "Blocked authenticated delete must not remove the document.");
  await db.query('DELETE FROM "Document" WHERE "id" = $1', [guardedDocumentId]);
  console.log("PASS authenticated upload and delete methods fail closed without database side effects");
  console.log("PASS authenticated request remains fail-closed pending F2 resource authorization");

  // Until F2 implements tenant/resource authorization, exercise every remaining
  // protected workflow entry point with a valid session and prove the gate runs
  // before protected database work or external/model execution.
  const protectedWorkflowMethods = [
    ["GET", `/api/documents/${guardedDocumentId}`],
    ["GET", `/api/documents/${guardedDocumentId}/chats`],
    ["POST", "/api/chat"],
    ["POST", "/api/chat/multi"],
    ["POST", "/api/chat/stop"],
    ["POST", "/api/compare"],
    ["POST", "/api/research"],
  ];
  const protectedTableCounts = async () => {
    const result = await db.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "Document") AS documents,
        (SELECT COUNT(*)::int FROM "Chat") AS chats,
        (SELECT COUNT(*)::int FROM "Message") AS messages,
        (SELECT COUNT(*)::int FROM "Citation") AS citations
    `);
    return result.rows[0];
  };
  const countsBeforeProtectedWorkflowChecks = await protectedTableCounts();
  for (const [method, path] of protectedWorkflowMethods) {
    const response = await request(path, {
      method,
      cookie: firstSigninCookie,
      body: method === "GET" ? undefined : {},
    });
    assert.equal(
      response.status,
      503,
      `Authenticated ${method} ${path} must remain blocked until F2 authorization exists.`,
    );
    assert.equal(response.headers.get("cache-control"), "no-store");
    const payload = await response.json();
    assert.match(payload.error, /resource authorization/i);
    console.log(`PASS authenticated fail-closed gate: ${method} ${path}`);
  }
  const countsAfterProtectedWorkflowChecks = await protectedTableCounts();
  assert.deepEqual(
    countsAfterProtectedWorkflowChecks,
    countsBeforeProtectedWorkflowChecks,
    "Blocked authenticated workflow requests must not create or mutate protected database records.",
  );
  console.log("PASS authenticated protected-route matrix remains fail-closed without database side effects");

  const rotatedSignin = await request("/api/auth/sign-in/email", {
    method: "POST",
    cookie: firstSigninCookie,
    body: { email, password },
  });
  const rotatedSigninText = await rotatedSignin.text();
  assert.equal(rotatedSignin.status, 200, `Session rotation sign-in failed: ${rotatedSigninText}`);
  const signinCookie = sessionCookie(rotatedSignin);
  const rotatedSigninPayload = JSON.parse(rotatedSigninText);
  assert.equal(rotatedSigninPayload.user.id, userId);
  const signinSessionResponse = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal(signinSessionResponse.status, 200);
  assert.match(signinSessionResponse.headers.get("cache-control") ?? "", /no-store/i,
    "Rotated session introspection must not be cached.");
  const signinSessionPayload = await signinSessionResponse.json();
  const sessionId = signinSessionPayload.session.id;
  assert.ok(sessionId);
  assert.notEqual(
    sessionId,
    firstSigninSessionId,
    "A successful sign-in with the current browser session must issue a fresh session identifier.",
  );
  const oldIdentifierRequest = await request("/api/documents", { cookie: firstSigninCookie });
  assert.equal(
    oldIdentifierRequest.status,
    401,
    "The previous browser session identifier must no longer authenticate after sign-in.",
  );
  console.log("PASS sign-in rotates the current browser session and rejects its previous identifier");

  // A rejected cross-site sign-out must not revoke the current valid session.
  const rejectedSignout = await request("/api/auth/sign-out", {
    method: "POST",
    cookie: signinCookie,
    origin: "https://attacker.invalid",
    body: {},
  });
  assert.equal(rejectedSignout.status, 403, "Sign-out from an untrusted Origin must be rejected.");
  const sessionAfterRejectedSignout = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal(sessionAfterRejectedSignout.status, 200);
  assert.equal((await sessionAfterRejectedSignout.json()).session.id, sessionId);
  console.log("PASS sign-out rejects an untrusted Origin and preserves the active session");

  // A separate client that does not present the first client's cookie receives
  // its own session without terminating the first client's active session.
  const secondDeviceSignin = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  const secondDeviceSigninText = await secondDeviceSignin.text();
  assert.equal(secondDeviceSignin.status, 200, `Second-device sign-in failed: ${secondDeviceSigninText}`);
  const secondDeviceCookie = sessionCookie(secondDeviceSignin);
  const firstDeviceStillValid = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal(firstDeviceStillValid.status, 200);
  const firstDevicePayload = await firstDeviceStillValid.json();
  assert.equal(firstDevicePayload.session.id, sessionId);
  const secondDeviceSession = await request("/api/auth/get-session", { cookie: secondDeviceCookie });
  assert.equal(secondDeviceSession.status, 200);
  const secondDevicePayload = await secondDeviceSession.json();
  const secondDeviceSessionId = secondDevicePayload.session.id;
  assert.ok(secondDeviceSessionId);
  assert.notEqual(secondDeviceSessionId, sessionId);
  console.log("PASS independent device sign-in preserves the first device's active session");

  // Resend creates a fresh token, invalidates the previous link, and is
  // bounded both per account in PostgreSQL and per source IP by Better Auth.
  const secondEmail = `f1-resend-${Date.now()}@contractlens.invalid`;
  const secondSignup = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: { name: "F1 Resend Test", email: secondEmail, password },
  });
  assert.equal(secondSignup.status, 200, "Second pending account must be created.");
  const secondUserId = (await secondSignup.json()).user.id;
  const secondInitialUrl = await latestVerificationUrl(secondEmail);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const resend = await request("/api/auth/send-verification-email", {
      method: "POST",
      body: { email: secondEmail, callbackURL: "/" },
    });
    assert.equal(resend.status, 200, `Resend attempt ${attempt} should be accepted.`);
    await resend.text();
  }
  const rateLimitedResend = await request("/api/auth/send-verification-email", {
    method: "POST",
    body: { email: secondEmail, callbackURL: "/" },
  });
  assert.equal(rateLimitedResend.status, 429, "The fourth resend request in the window must be rate-limited.");
  const latestSecondUrl = await latestVerificationUrl(secondEmail);

  const supersededTokenResponse = await followVerificationUrl(secondInitialUrl);
  await assertVerificationRejected(supersededTokenResponse, "Superseded verification token");
  // A tampered token must not consume the latest valid resend token.
  const tamperedUrl = new URL(latestSecondUrl);
  tamperedUrl.searchParams.set("token", `tampered-${tamperedUrl.searchParams.get("token") ?? ""}`);
  const tamperedResponse = await followVerificationUrl(tamperedUrl.toString());
  await assertVerificationRejected(tamperedResponse, "Tampered verification token");
  const stillPendingSecondUser = await db.query(
    'SELECT "emailVerified" FROM "user" WHERE "id" = $1',
    [secondUserId],
  );
  assert.equal(stillPendingSecondUser.rows[0].emailVerified, false);
  const latestTokenRecord = await db.query(
    'SELECT "id" FROM "verification" WHERE "id" = $1',
    [`contractlens-email-verification:${secondUserId}`],
  );
  assert.equal(latestTokenRecord.rowCount, 1, "Tampered token must not consume the latest valid token.");

  const secondVerification = await followVerificationUrl(latestSecondUrl);
  assert.ok(secondVerification.status < 400, `Latest resend verification failed with HTTP ${secondVerification.status}.`);
  const secondVerified = await db.query(
    'SELECT "emailVerified" FROM "user" WHERE "id" = $1',
    [secondUserId],
  );
  assert.equal(secondVerified.rows[0].emailVerified, true);
  const secondReplay = await followVerificationUrl(latestSecondUrl);
  await assertVerificationRejected(secondReplay, "Replayed resent verification token");
  console.log("PASS resend replaces old tokens, enforces resend throttling, rejects tampering, and verifies once");

  // Two browser tabs share one cookie. Concurrent introspection and protected
  // requests across both app instances must resolve the same active session.
  const concurrentTabChecks = await Promise.all(
    Array.from({ length: 8 }, (_, index) => {
      const target = index % 2 === 0 ? baseUrl : secondaryBaseUrl;
      return requestAt(target, "/api/auth/get-session", { cookie: secondDeviceCookie });
    }),
  );
  const concurrentTabPayloads = await Promise.all(
    concurrentTabChecks.map(async (response) => {
      assert.equal(response.status, 200, "Concurrent tabs must resolve the active session.");
      return response.json();
    }),
  );
  for (const payload of concurrentTabPayloads) {
    assert.equal(payload.session.id, secondDeviceSessionId, "Concurrent tabs must resolve one shared session identifier.");
  }
  const concurrentProtectedChecks = await Promise.all(
    [baseUrl, secondaryBaseUrl, baseUrl, secondaryBaseUrl].map((target) =>
      requestAt(target, "/api/documents", { cookie: secondDeviceCookie }),
    ),
  );
  for (const response of concurrentProtectedChecks) {
    assert.equal(response.status, 503, "Both instances must authenticate the session before the F2 authorization gate.");
  }
  console.log("PASS concurrent multi-tab requests across two instances resolve one shared active session");

  // Better Auth inactivity expiry is enforced by the persisted expiresAt boundary.
  await db.query(
    'UPDATE "session" SET "expiresAt" = NOW() - INTERVAL \'1 minute\' WHERE "id" = $1',
    [sessionId],
  );
  const inactiveSession = await request("/api/documents", { cookie: signinCookie });
  assert.equal(inactiveSession.status, 401, "Expired inactivity session must be rejected.");
  console.log("PASS expired inactivity session is rejected");

  // Restore a future inactivity expiry but exceed the immutable 12-hour absolute age.
  await db.query(
    'UPDATE "session" SET "createdAt" = NOW() - INTERVAL \'13 hours\', "expiresAt" = NOW() + INTERVAL \'1 hour\' WHERE "id" = $1',
    [sessionId],
  );
  const absoluteExpiredSession = await request("/api/documents", { cookie: signinCookie });
  assert.equal(absoluteExpiredSession.status, 401, "Session older than 12 hours must be rejected.");
  console.log("PASS 12-hour absolute session lifetime is enforced independently of rolling expiry");
  const expiredSessionIntrospection = await request("/api/auth/get-session", {
    cookie: signinCookie,
  });
  assert.equal(expiredSessionIntrospection.status, 200);
  assert.equal(
    await expiredSessionIntrospection.json(),
    null,
    "Better Auth session introspection must not report a session beyond the 12-hour absolute lifetime.",
  );
  console.log("PASS Better Auth session introspection rejects the expired absolute lifetime");

  // Sign-out must revoke the server-side session, not merely clear browser state.
  const signout = await request("/api/auth/sign-out", {
    method: "POST",
    cookie: signinCookie,
    body: {},
  });
  const signoutText = await signout.text();
  assert.equal(signout.status, 200, `Sign-out failed: ${signoutText}`);
  const remainingSession = await db.query(
    'SELECT "id" FROM "session" WHERE "id" = $1',
    [sessionId],
  );
  assert.equal(remainingSession.rowCount, 0, "Sign-out must delete/revoke the persisted session.");
  const afterSignout = await request("/api/documents", { cookie: signinCookie });
  assert.equal(afterSignout.status, 401, "Signed-out session must no longer authenticate.");
  console.log("PASS sign-out revokes the database session and subsequent protected requests return 401");

  // Sign out from one tab on instance A. Every concurrent tab request on
  // both instances must observe revocation from the shared database.
  const secondarySessionSignout = await request("/api/auth/sign-out", {
    method: "POST",
    cookie: secondDeviceCookie,
    body: {},
  });
  const secondarySessionSignoutText = await secondarySessionSignout.text();
  assert.equal(
    secondarySessionSignout.status,
    200,
    `Cross-instance sign-out failed: ${secondarySessionSignoutText}`,
  );
  const revocationCommittedAt = Date.now();
  const concurrentAfterSignout = await Promise.all(
    Array.from({ length: 8 }, (_, index) => {
      const target = index % 2 === 0 ? baseUrl : secondaryBaseUrl;
      const path = index % 2 === 0 ? "/api/documents" : "/api/auth/get-session";
      return requestAt(target, path, { cookie: secondDeviceCookie });
    }),
  );
  const crossInstanceDenialMs = Date.now() - revocationCommittedAt;
  for (let index = 0; index < concurrentAfterSignout.length; index += 1) {
    const response = concurrentAfterSignout[index];
    if (index % 2 === 0) {
      assert.equal(response.status, 401, "Every tab's protected request must reject the revoked session.");
    } else {
      assert.equal(response.status, 200, "Session introspection should return a normal unauthenticated response.");
      assert.equal(await response.json(), null, "Every tab must observe the session as revoked.");
    }
  }
  assert.ok(
    crossInstanceDenialMs <= 30_000,
    `D-014 session denial exceeded 30 seconds: ${crossInstanceDenialMs}ms`,
  );
  const revokedSessionRow = await db.query(
    'SELECT "id" FROM "session" WHERE "id" = $1',
    [secondDeviceSessionId],
  );
  assert.equal(revokedSessionRow.rowCount, 0);
  console.log(
    `PASS multi-tab and cross-instance revocation: all concurrent tabs denied within ${crossInstanceDenialMs}ms after committed sign-out`,
  );

  // Core self-service all-session revocation must invalidate every device.
  // This is distinct from administrator revocation of another user's sessions,
  // which remains unavailable until F2 supplies an authorization boundary.
  // Earlier sign-in and rejected-origin checks consume Better Auth's shared
  // three-attempt-per-10-second IP allowance. Wait for that test-only window
  // to expire; production rate limits remain unchanged.
  await new Promise((resolve) => setTimeout(resolve, 11_000));
  const allSessionsSigninA = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(allSessionsSigninA.status, 200, "First all-session test sign-in must succeed.");
  const allSessionsCookieA = sessionCookie(allSessionsSigninA);
  const allSessionsSigninB = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(allSessionsSigninB.status, 200, "Second all-session test sign-in must succeed.");
  const allSessionsCookieB = sessionCookie(allSessionsSigninB);
  const allSessionsBefore = await db.query(
    'SELECT "id" FROM "session" WHERE "userId" = $1 AND "expiresAt" > NOW()',
    [userId],
  );
  assert.ok(allSessionsBefore.rowCount >= 2, "The user must have multiple live sessions before revoke-all.");

  const revokeAllResponse = await request("/api/auth/revoke-sessions", {
    method: "POST",
    cookie: allSessionsCookieA,
    body: {},
  });
  const revokeAllText = await revokeAllResponse.text();
  assert.equal(revokeAllResponse.status, 200, `Revoke-all-sessions failed: ${revokeAllText}`);
  assert.equal(JSON.parse(revokeAllText).status, true, "Better Auth must confirm all-session revocation.");
  const allSessionsAfter = await db.query(
    'SELECT "id" FROM "session" WHERE "userId" = $1',
    [userId],
  );
  assert.equal(allSessionsAfter.rowCount, 0, "Revoke-all must remove every persisted session for the user.");

  for (const [label, target, cookie] of [
    ["device A on primary instance", baseUrl, allSessionsCookieA],
    ["device B on secondary instance", secondaryBaseUrl, allSessionsCookieB],
  ]) {
    const introspection = await requestAt(target, "/api/auth/get-session", { cookie });
    assert.equal(introspection.status, 200, `${label} introspection must return an unauthenticated response.`);
    assert.equal(await introspection.json(), null, `${label} must observe the revoked session.`);
    const protectedResponse = await requestAt(target, "/api/documents", { cookie });
    assert.equal(protectedResponse.status, 401, `${label} must no longer authenticate protected requests.`);
  }
  const clearedCookies = typeof revokeAllResponse.headers.getSetCookie === "function"
    ? revokeAllResponse.headers.getSetCookie()
    : [revokeAllResponse.headers.get("set-cookie") ?? ""];
  assert.ok(
    clearedCookies.some((value) => /session_token=/i.test(value) && /(max-age=0|expires=)/i.test(value)),
    "Revoke-all must clear the initiating browser's session cookie.",
  );
  console.log("PASS self-service revoke-all invalidates every device across both app instances and clears the initiating cookie");

  // Force the persisted one-hour token record past expiry in the disposable
  // CI database. Better Auth's signed token is still syntactically valid, so
  // this proves the application-side expiry boundary is independently enforced.
  const expiredEmail = `f1-expired-${Date.now()}@contractlens.invalid`;
  const expiredSignup = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: { name: "F1 Expiry Test", email: expiredEmail, password },
  });
  assert.equal(expiredSignup.status, 200);
  const expiredUserId = (await expiredSignup.json()).user.id;
  const expiredUrl = await latestVerificationUrl(expiredEmail);
  await db.query(
    'UPDATE "verification" SET "expiresAt" = NOW() - INTERVAL \'1 second\' WHERE "id" = $1',
    [`contractlens-email-verification:${expiredUserId}`],
  );
  const expiredVerification = await followVerificationUrl(expiredUrl);
  await assertVerificationRejected(expiredVerification, "Expired verification token");
  const expiredUserState = await db.query(
    'SELECT "emailVerified" FROM "user" WHERE "id" = $1',
    [expiredUserId],
  );
  const expiredPrincipalState = await db.query(
    'SELECT "status" FROM "contractlens_principal" WHERE "authUserId" = $1',
    [expiredUserId],
  );
  assert.equal(expiredUserState.rows[0].emailVerified, false);
  assert.equal(expiredPrincipalState.rows[0].status, "PENDING_EMAIL_VERIFICATION");
  console.log("PASS expired verification token cannot activate an account");

  const logFiles = (process.env.CONTRACTLENS_LOG_FILES ?? "").split(":").filter(Boolean);
  for (const logFile of logFiles) {
    const logContent = await readFile(logFile, "utf8");
    for (const secret of verificationSecrets.filter(Boolean)) {
      assert.equal(
        logContent.includes(secret),
        false,
        `Application log ${logFile} must not contain a verification token or URL.`,
      );
    }
  }
  assert.ok(logFiles.length >= 2, "Runtime acceptance must inspect both application-instance log files.");
  console.log("PASS verification tokens and full verification URLs are absent from both application logs");
  console.log("F1 runtime authentication/session acceptance: PASS");
} finally {
  await db.end();
}
