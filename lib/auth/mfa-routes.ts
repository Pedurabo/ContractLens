import "server-only";

import { createHash } from "node:crypto";
import { getAuthenticatedPrincipal } from "@/lib/auth/session";
import { createMfaAssuranceService } from "@/lib/auth/mfa-totp.mjs";

const ACTION = "document:create" as const;

async function getDatabase() {
  return (await import("@/lib/prisma")).prisma;
}

function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "Pragma": "no-cache" } });
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  // Explicit application origins replace the retired Better Auth configuration.
  // Missing or malformed configuration fails closed.
  const configured = [
    process.env.CONTRACTLENS_APP_URL,
    ...(process.env.CONTRACTLENS_TRUSTED_ORIGINS ?? "").split(","),
  ];
  const allowed = configured
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => {
      try {
        const parsed = new URL(value.trim());
        if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return "";
        return parsed.origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean);
  return Boolean(origin && allowed.includes(origin));
}

async function context(request: Request) {
  if (!sameOrigin(request)) return { error: response({ error: "Request rejected." }, 403) };
  const principal = await getAuthenticatedPrincipal(request);
  if (!principal) return { error: response({ error: "Authentication required." }, 401) };
  return { principal };
}

async function limited(database: Awaited<ReturnType<typeof getDatabase>>, principalId: string, purpose: string) {
  const id = `contractlens-mfa-rate:${createHash("sha256").update(`${principalId}:${purpose}`).digest("hex")}`;
  const rows = await database.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "verification" ("id", "identifier", "value", "expiresAt", "createdAt", "updatedAt")
    VALUES (${id}, ${principalId}, '1', NOW() + (60 * INTERVAL '1 second'), NOW(), NOW())
    ON CONFLICT ("id") DO UPDATE SET
      "value" = CASE WHEN "verification"."expiresAt" <= NOW() THEN '1' ELSE (CAST("verification"."value" AS INTEGER) + 1)::text END,
      "expiresAt" = CASE WHEN "verification"."expiresAt" <= NOW() THEN NOW() + (60 * INTERVAL '1 second') ELSE "verification"."expiresAt" END,
      "updatedAt" = NOW()
    RETURNING CAST("value" AS INTEGER) AS count
  `;
  return Number(rows?.[0]?.count) <= 5;
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (!Number.isFinite(declaredLength) || declaredLength > 4096) return null;
    if (!request.body) return null;
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4096) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}

async function tenant(database: Awaited<ReturnType<typeof getDatabase>>, principalId: string, requested: unknown) {
  if (typeof requested !== "string" || requested.length > 128) return null;
  return database.membership.findFirst({
    where: { principalId, organizationId: requested, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } },
    select: { organizationId: true },
  });
}

export async function enroll(request: Request) {
  try {
    const auth = await context(request); if (auth.error) return auth.error;
    const database = await getDatabase();
    const mfa = createMfaAssuranceService(database);
    if (!await limited(database, auth.principal.id, "enroll")) return response({ error: "Try again later." }, 429);
    const data = await body(request); const org = await tenant(database, auth.principal.id, data?.organizationId);
    if (!org) return response({ error: "Invalid request." }, 400);
    const enrollment = await mfa.beginEnrollment({ principalId: auth.principal.id, sessionId: auth.principal.sessionId, organizationId: org.organizationId, existingFactorCode: data?.existingFactorCode });
    const label = encodeURIComponent(auth.principal.authUserId);
    const issuer = encodeURIComponent("ContractLens");
    const uri = `otpauth://totp/${issuer}:${label}?secret=${enrollment.secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    return response({ challengeId: enrollment.challengeId, expiresAt: enrollment.expiresAt, otpauthUrl: uri });
  } catch { return response({ error: "MFA request could not be completed." }, 503); }
}

export async function confirm(request: Request) {
  try {
    const auth = await context(request); if (auth.error) return auth.error;
    const database = await getDatabase();
    const mfa = createMfaAssuranceService(database);
    if (!await limited(database, auth.principal.id, "confirm")) return response({ error: "Try again later." }, 429);
    const data = await body(request); const org = await tenant(database, auth.principal.id, data?.organizationId);
    if (!org || typeof data?.challengeId !== "string" || typeof data?.code !== "string") return response({ error: "Invalid request." }, 400);
    const active = await mfa.confirmEnrollment({ principalId: auth.principal.id, sessionId: auth.principal.sessionId, challengeId: data.challengeId, organizationId: org.organizationId, code: data.code });
    return active ? response({ active: true }) : response({ error: "Invalid or expired confirmation." }, 400);
  } catch { return response({ error: "MFA request could not be completed." }, 503); }
}

export async function challenge(request: Request) {
  try {
    const auth = await context(request); if (auth.error) return auth.error;
    const database = await getDatabase();
    const mfa = createMfaAssuranceService(database);
    if (!await limited(database, auth.principal.id, "challenge")) return response({ error: "Try again later." }, 429);
    const data = await body(request); const org = await tenant(database, auth.principal.id, data?.organizationId);
    if (!org) return response({ error: "Invalid request." }, 400);
    const result = await mfa.issueChallenge({ principalId: auth.principal.id, sessionId: auth.principal.sessionId, organizationId: org.organizationId, action: ACTION });
    return result ? response(result) : response({ error: "MFA factor is not active." }, 403);
  } catch { return response({ error: "MFA request could not be completed." }, 503); }
}

export async function verify(request: Request) {
  try {
    const auth = await context(request); if (auth.error) return auth.error;
    const database = await getDatabase();
    const mfa = createMfaAssuranceService(database);
    if (!await limited(database, auth.principal.id, "verify")) return response({ error: "Try again later." }, 429);
    const data = await body(request); const org = await tenant(database, auth.principal.id, data?.organizationId);
    if (!org || typeof data?.challengeId !== "string" || typeof data?.code !== "string") return response({ error: "Invalid request." }, 400);
    const evidence = await mfa.verify({ principalId: auth.principal.id, sessionId: auth.principal.sessionId, organizationId: org.organizationId, challengeId: data.challengeId, action: ACTION, code: data.code });
    return evidence ? response({ verified: true, expiresAt: evidence.expiresAt }) : response({ error: "Invalid or expired verification." }, 400);
  } catch { return response({ error: "MFA request could not be completed." }, 503); }
}

export async function disable(request: Request) {
  try {
    const auth = await context(request); if (auth.error) return auth.error;
    const database = await getDatabase();
    const mfa = createMfaAssuranceService(database);
    if (!await limited(database, auth.principal.id, "disable")) return response({ error: "Try again later." }, 429);
    const data = await body(request); const org = await tenant(database, auth.principal.id, data?.organizationId);
    if (!org || typeof data?.code !== "string") return response({ error: "Invalid request." }, 400);
    const ok = await mfa.revoke({ principalId: auth.principal.id, sessionId: auth.principal.sessionId, organizationId: org.organizationId, code: data.code });
    return ok ? response({ revoked: true }) : response({ error: "MFA factor unavailable." }, 404);
  } catch { return response({ error: "MFA request could not be completed." }, 503); }
}
