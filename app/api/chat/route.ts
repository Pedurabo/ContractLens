import {
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
} from "@/lib/auth/session";
import { NextRequest } from "next/server";

/**
 * P1-F2 security boundary.
 *
 * Document chat remains unavailable until the supplied document is authorized
 * through the trusted document-access service and any supplied chat is proven
 * to belong to that authorized document and principal.
 *
 * Do not restore direct Prisma document/chat lookups using client-supplied IDs.
 */
export async function POST(request: NextRequest) {
  if (!(await getAuthenticatedPrincipal(request))) {
    return unauthenticatedResponse();
  }

  return resourceAuthorizationGate().response;
}
