import {
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
} from "@/lib/auth/session";

import { NextRequest } from "next/server";

/**
 * P1-F2 security boundary.
 *
 * Comparison remains unavailable until both documents are independently
 * authorized through the trusted document-access service.
 *
 * Do not restore direct Prisma document lookups using client-supplied IDs.
 */
export async function POST(request: NextRequest) {
  if (!(await getAuthenticatedPrincipal(request))) {
    return unauthenticatedResponse();
  }

  return resourceAuthorizationGate().response;
}
