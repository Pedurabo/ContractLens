import assert from "node:assert/strict";
import { Client } from "pg";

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

async function requestAt(url, path, { method = "GET", cookie, body } = {}) {
  const headers = { origin: baseUrl };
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
  const signup = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: { name: "F1 Runtime Test", email, password },
  });
  const signupText = await signup.text();
  assert.equal(signup.status, 200, `Sign-up failed: ${signupText}`);
  const signupPayload = JSON.parse(signupText);
  assert.ok(signupPayload.user?.id, "Sign-up must return the created user.");
  const userId = signupPayload.user.id;
  const signupCookie = sessionCookie(signup);

  const principalResult = await db.query(
    'SELECT "id", "status" FROM "contractlens_principal" WHERE "authUserId" = $1',
    [userId],
  );
  assert.equal(principalResult.rowCount, 1, "New auth user must receive one ContractLens principal.");
  assert.equal(principalResult.rows[0].status, "ACTIVE");
  console.log("PASS sign-up creates an active ContractLens principal and secure session cookie");

  const currentSession = await request("/api/auth/get-session", { cookie: signupCookie });
  assert.equal(currentSession.status, 200);
  const sessionPayload = await currentSession.json();
  assert.equal(sessionPayload.user.id, userId);
  assert.ok(sessionPayload.session.id);
  const signupSessionId = sessionPayload.session.id;
  console.log("PASS server-side session can be resolved after sign-up");

  // Authentication alone must never expose protected application data before F2.
  const authenticatedButNotAuthorized = await request("/api/documents", { cookie: signupCookie });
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
    cookie: signupCookie,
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
    cookie: signupCookie,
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
      cookie: signupCookie,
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

  const signin = await request("/api/auth/sign-in/email", {
    method: "POST",
    cookie: signupCookie,
    body: { email, password },
  });
  const signinText = await signin.text();
  assert.equal(signin.status, 200, `Sign-in failed: ${signinText}`);
  const signinCookie = sessionCookie(signin);
  const signinPayload = JSON.parse(signinText);
  assert.equal(signinPayload.user.id, userId);
  const signinSessionResponse = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal(signinSessionResponse.status, 200);
  const signinSessionPayload = await signinSessionResponse.json();
  const sessionId = signinSessionPayload.session.id;
  assert.ok(sessionId);
  assert.notEqual(
    sessionId,
    signupSessionId,
    "A successful sign-in must issue a fresh session identifier rather than reuse the prior session.",
  );
  const oldIdentifierRequest = await request("/api/documents", { cookie: signupCookie });
  assert.equal(
    oldIdentifierRequest.status,
    401,
    "The previous browser session identifier must no longer authenticate after sign-in.",
  );
  console.log("PASS sign-in rotates the current browser session and rejects its previous identifier");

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

  // A separately running application instance sharing only the same database
  // must resolve the same opaque session before revocation.
  const secondaryBeforeRevocation = await requestAt(
    secondaryBaseUrl,
    "/api/documents",
    { cookie: secondDeviceCookie },
  );
  assert.equal(
    secondaryBeforeRevocation.status,
    503,
    "The secondary instance must authenticate the shared session before revocation.",
  );
  console.log("PASS independent application instance resolves the shared active session");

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

  // Revoke a different, still-active device session on instance A, then prove
  // instance B rejects that exact cookie immediately after the commit response.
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
  const crossInstanceDenied = await requestAt(
    secondaryBaseUrl,
    "/api/documents",
    { cookie: secondDeviceCookie },
  );
  const crossInstanceDenialMs = Date.now() - revocationCommittedAt;
  assert.equal(
    crossInstanceDenied.status,
    401,
    "The secondary application instance must deny the revoked session on its next protected request.",
  );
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
    `PASS D-014 cross-instance session revocation: second instance denied within ${crossInstanceDenialMs}ms after committed sign-out`,
  );

  console.log("F1 runtime authentication/session acceptance: PASS");
} finally {
  await db.end();
}
