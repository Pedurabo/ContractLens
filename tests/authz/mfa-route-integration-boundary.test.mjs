import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");

const mfaRouteFiles = {
  enroll: "app/api/auth/mfa/enroll/route.ts",
  confirm: "app/api/auth/mfa/confirm/route.ts",
  challenge: "app/api/auth/mfa/challenge/route.ts",
  verify: "app/api/auth/mfa/verify/route.ts",
  disable: "app/api/auth/mfa/disable/route.ts",
};
const session = read("lib/auth/session.ts");
const resourceGate = read("lib/auth/resource-authorization-gate.ts");
const sessionPolicy = read("lib/auth/session-policy.js");
const routes = read("lib/auth/mfa-routes.ts");
const mfa = read("lib/auth/mfa-totp.mjs");
const home = read("app/page.tsx");

function section(source, start, end) {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `Missing section start: ${start}`);
  const to = end ? source.indexOf(end, from + start.length) : source.length;
  assert.notEqual(to, -1, `Missing section end: ${end}`);
  return source.slice(from, to);
}

test("homepage waits for Clerk before requesting the document library", () => {
  const effect = section(home, "useEffect(() => {", "async function fetchDocuments()");
  assert.match(effect, /if\s*\(!isLoaded\)\s*return/);
  assert.match(effect, /if\s*\(!isSignedIn\)/);
  assert.match(effect, /setDocuments\(\[\]\)/);
  assert.match(effect, /void fetchDocuments\(\)/);
  assert.match(effect, /\},\s*\[isLoaded,\s*isSignedIn\]\)/);
});

test("Clerk architecture exposes each MFA operation through a dedicated POST route", () => {
  const expected = {
    enroll: "enroll",
    confirm: "confirm",
    challenge: "challenge",
    verify: "verify",
    disable: "disable",
  };

  for (const [name, handler] of Object.entries(expected)) {
    const source = read(mfaRouteFiles[name]);
    assert.ok(source.includes(`import { ${handler} } from "@/lib/auth/mfa-routes"`));
    assert.match(source, /export const runtime = "nodejs"/);
    assert.match(source, /export const dynamic = "force-dynamic"/);
    assert.ok(source.includes("export async function POST(request: Request)"));
    assert.ok(source.includes(`return ${handler}(request)`));
  }
});

test("legacy Better Auth catch-all is retired", () => {
  assert.throws(() => read("app/api/auth/[...all]/route.ts"), /ENOENT/);
});

test("legacy Better Auth implementation and direct dependencies are removed", () => {
  for (const legacyPath of [
    "lib/auth/server.ts",
    "lib/auth/client.ts",
    "lib/auth/resend-email.mjs",
    "lib/auth/verification-token.mjs",
  ]) {
    assert.throws(() => read(legacyPath), /ENOENT/);
  }

  const manifest = JSON.parse(read("package.json"));
  assert.equal(manifest.dependencies["better-auth"], undefined);
  assert.equal(manifest.dependencies["@better-auth/prisma-adapter"], undefined);
});

test("authenticated principal delegates to the validated Clerk session", () => {
  assert.match(
    session,
    /import\s*\{\s*getClerkAuthenticatedPrincipal\s*\}\s*from\s*["']@\/lib\/auth\/clerk-session["']/,
  );

  assert.match(
    session,
    /export type AuthenticatedPrincipal\s*=\s*\{\s*id:\s*string;\s*authUserId:\s*string;\s*sessionId:\s*string;/,
  );

  assert.match(
    session,
    /export async function getAuthenticatedPrincipal\([\s\S]*?return getClerkAuthenticatedPrincipal\(\);/,
  );

  assert.doesNotMatch(
    session,
    /getAuth\(\)\.api\.getSession|sessionResult\.user|sessionResult\.session/,
  );
});

test("absolute session policy rejects invalid, future and expired sessions", () => {
  assert.match(sessionPolicy, /if\s*\(!session\s*\|\|\s*!Number\.isFinite\(now\)\)\s*return false/);
  assert.match(sessionPolicy, /createdAt\s*>\s*now/);
  assert.match(sessionPolicy, /expiresAt\s*<=\s*now/);
  assert.match(sessionPolicy, /ABSOLUTE_SESSION_LIFETIME_MS/);
});

test("MFA routes validate origin before resolving the principal", () => {
  const context = section(
    routes,
    "async function context(request: Request)",
    "async function limited(",
  );

  assert.ok(context.indexOf("sameOrigin(request)") < context.indexOf("getAuthenticatedPrincipal(request)"));
  assert.match(context, /response\(\{ error: "Request rejected\." \},\s*403\)/);
  assert.match(context, /response\(\{ error: "Authentication required\." \},\s*401\)/);
  assert.match(routes, /CONTRACTLENS_APP_URL/);
  assert.match(routes, /CONTRACTLENS_TRUSTED_ORIGINS/);
  assert.doesNotMatch(routes, /BETTER_AUTH_URL|BETTER_AUTH_TRUSTED_ORIGINS/);
});

test("MFA tenant selection requires active internal membership and organization", () => {
  const tenant = section(
    routes,
    "async function tenant(",
    "export async function enroll(",
  );

  assert.match(tenant, /principalId/);
  assert.match(tenant, /organizationId:\s*requested/);
  assert.match(tenant, /status:\s*["']ACTIVE["']/);
  assert.match(tenant, /principalType:\s*["']INTERNAL["']/);
  assert.match(tenant, /organization:\s*\{\s*status:\s*["']ACTIVE["']/);
});

test("MFA operations pass server-derived identity and tenant context", () => {
  const operations = [
    ["enroll", "beginEnrollment"],
    ["confirm", "confirmEnrollment"],
    ["challenge", "issueChallenge"],
    ["verify", "verify"],
    ["disable", "revoke"],
  ];

  for (const [routeName, serviceName] of operations) {
    const route = section(
      routes,
      `export async function ${routeName}(request: Request)`,
      operations.find(([name]) => name !== routeName &&
        routes.indexOf(`export async function ${name}(request: Request)`) >
        routes.indexOf(`export async function ${routeName}(request: Request)`))
        ? `export async function ${operations
            .filter(([name]) => name !== routeName)
            .map(([name]) => name)
            .find((name) => routes.indexOf(`export async function ${name}(request: Request)`) >
              routes.indexOf(`export async function ${routeName}(request: Request)`))}(request: Request)`
        : undefined,
    );

    assert.match(route, /context\(request\)/);
    assert.match(route, /auth\.principal\.id/);
    assert.match(route, /auth\.principal\.sessionId/);
    assert.match(route, /org\.organizationId/);
    assert.ok(
      route.includes(`mfa.${serviceName}(`),
      `${routeName} must call mfa.${serviceName}`,
    );
  }
});

test("document creation MFA action is fixed server-side", () => {
  assert.match(routes, /const ACTION = ["']document:create["']/);
  assert.match(
    routes,
    /mfa\.issueChallenge\([\s\S]*?action:\s*ACTION/,
  );
  assert.match(
    routes,
    /mfa\.verify\([\s\S]*?action:\s*ACTION/,
  );
});

test("MFA responses are non-cacheable and request bodies are bounded", () => {
  assert.match(routes, /Cache-Control["']:\s*["']no-store["']/);
  assert.match(routes, /Pragma["']:\s*["']no-cache["']/);
  assert.match(routes, /declaredLength\s*>\s*4096/);
  assert.match(routes, /length\s*>\s*4096/);
  assert.match(routes, /reader\.cancel\(\)/);
});

test("MFA routes rate-limit each operation by authenticated principal", () => {
  assert.match(routes, /createHash\(["']sha256["']\)/);
  assert.match(routes, /limited\\(database,\\s*auth\\.principal\\.id,\s*["']enroll["']\)/);
  assert.match(routes, /limited\\(database,\\s*auth\\.principal\\.id,\s*["']confirm["']\)/);
  assert.match(routes, /limited\\(database,\\s*auth\\.principal\\.id,\s*["']challenge["']\)/);
  assert.match(routes, /limited\\(database,\\s*auth\\.principal\\.id,\s*["']verify["']\)/);
  assert.match(routes, /limited\\(database,\\s*auth\\.principal\\.id,\s*["']disable["']\)/);
  assert.match(routes, /response\(\{ error: "Try again later\." \},\s*429\)/);
});

test("MFA verification binds challenge, principal, session, tenant, environment and action", () => {
  const verify = section(
    mfa,
    "async function verify(",
    "async function resolveA1(",
  );

  for (const field of [
    "challengeId",
    "principalId",
    "sessionId",
    "organizationId",
    "environment",
    "action",
  ]) {
    assert.ok(
      verify.includes(field),
      `MFA verification must bind ${field}`,
    );
  }

  assert.match(verify, /consumedAt:\s*null/);
  assert.match(verify, /assuranceExpiresAt:\s*\{\s*gt:\s*instant\s*\}/);
  assert.match(verify, /assuranceLevel:\s*["']A1["']/);
  assert.match(verify, /isolationLevel:\s*["']Serializable["']/);
});

test("A1 resolution checks current session and exact evidence context", () => {
  const resolve = section(
    mfa,
    "async function resolveA1(",
    "return Object.freeze(",
  );

  for (const field of [
    "principalId",
    "sessionId",
    "organizationId",
    "environment",
    "action",
  ]) {
    assert.ok(
      resolve.includes(field),
      `A1 resolution must bind ${field}`,
    );
  }

  assert.match(resolve, /expiresAt:\s*\{\s*gt:\s*instant\s*\}/);
  assert.match(resolve, /session:\s*\{\s*expiresAt:\s*\{\s*gt:\s*instant\s*\}\s*\}/);
  assert.match(resolve, /challenge:\s*\{/);
  assert.match(resolve, /consumedAt:\s*\{\s*not:\s*null\s*\}/);
  assert.match(resolve, /evidence\.expiresAt\s*>\s*session\.expiresAt/);
});

test("A1 evidence is invalidated by factor version or authority changes", () => {
  const resolve = section(
    mfa,
    "async function resolveA1(",
    "return Object.freeze(",
  );

  assert.match(resolve, /status:\s*["']ACTIVE["']/);
  assert.match(resolve, /version:\s*evidence\.factorVersion/);
  assert.match(resolve, /membership\.updatedAt\s*<=\s*evidence\.verifiedAt/);
  assert.match(resolve, /organization\.updatedAt\s*<=\s*evidence\.verifiedAt/);
  assert.match(resolve, /principalType:\s*["']INTERNAL["']/);
    assert.match(resolve, /principal:\s*\{\s*status:\s*["']ACTIVE["']/);
  assert.match(resolve, /contractLensPrincipal\.findFirst\(\{\s*where:\s*\{\s*id:\s*principalId,\s*status:\s*["']ACTIVE["'],\s*principalType:\s*["']INTERNAL["']/);
});

test("factor revocation removes A1 evidence and changes factor status/version", () => {
  const revoke = section(
    mfa,
    "async function revoke(",
    "async function verify(",
  );

  assert.match(revoke, /status:\s*\{\s*in:\s*\[\s*["']ACTIVE["'],\s*["']PENDING["']\s*\]\s*\}/);
  assert.match(revoke, /status:\s*["']REVOKED["']/);
  assert.match(revoke, /version:\s*\{\s*increment:\s*1\s*\}/);
  assert.match(revoke, /mfaEvidence\.deleteMany/);
});

test("public resource authorization gate remains closed", () => {
  const gate = section(
    resourceGate,
    "export function resourceAuthorizationGate",
  );

  assert.match(gate, /allowed:\s*false/);
  assert.match(gate, /status:\s*503/);
  assert.match(gate, /Cache-Control/);
  assert.match(gate, /no-store/);
});


