import "server-only";

import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth/server";
import { isSessionWithinPolicy } from "@/lib/auth/session-policy";

export type AuthenticatedPrincipal = {
  id: string;
  authUserId: string;
  sessionId: string;
};

/**
 * Resolve identity only from a freshly validated Better Auth database session.
 * Cookie caching is disabled in the auth configuration and bypassed here too,
 * so a revoked database session cannot remain valid through a stale cookie.
 */
export async function getAuthenticatedPrincipal(
  request: Request,
): Promise<AuthenticatedPrincipal | null> {
  const sessionResult = await getAuth().api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  });

  if (!sessionResult) return null;

  if (!isSessionWithinPolicy(sessionResult.session)) return null;

  const principal = await prisma.contractLensPrincipal.findUnique({
    where: { authUserId: sessionResult.user.id },
    select: { id: true, status: true },
  });

  if (!principal || principal.status !== "ACTIVE") return null;

  return {
    id: principal.id,
    authUserId: sessionResult.user.id,
    sessionId: sessionResult.session.id,
  };
}

export function unauthenticatedResponse(): Response {
  return Response.json(
    { error: "Authentication required." },
    {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

/**
 * F1 authenticates the principal; F2 must add tenant/resource authorization.
 * Keep protected data routes closed until that authorization layer is present.
 */
export function resourceAuthorizationGate(): {
  allowed: boolean;
  response: Response;
} {
  return {
    // Deliberately fail closed until F2 implements the actual tenant/resource
    // authorization policy. The boolean type keeps protected handler bodies
    // type-checkable while this gate is active.
    allowed: false,
    response: Response.json(
      { error: "Resource access is not enabled until tenant and resource authorization is complete." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    ),
  };
}
