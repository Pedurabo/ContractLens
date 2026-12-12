import "server-only";

import { getClerkAuthenticatedPrincipal } from "@/lib/auth/clerk-session";

export type AuthenticatedPrincipal = {
  id: string;
  authUserId: string;
  sessionId: string;
};

/**
 * Resolve identity through the validated Clerk session and trusted ContractLens principal mapping.
 * The Clerk resolver requires a verified email and an active ContractLens principal.
 */
export async function getAuthenticatedPrincipal(
  _request: Request,
): Promise<AuthenticatedPrincipal | null> {
  return getClerkAuthenticatedPrincipal();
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

export { resourceAuthorizationGate } from "@/lib/auth/resource-authorization-gate";
