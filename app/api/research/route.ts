import {
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
} from "@/lib/auth/session";
import { NextRequest } from "next/server";

/**
 * P1-F2 security boundary.
 *
 * Document research remains unavailable until the selected document is
 * authorized through the trusted document-access service and research
 * execution is bound to that authorized resource and principal.
 *
 * Do not restore direct Prisma document/chunk reads using client-supplied IDs.
 */
export async function POST(request: NextRequest) {
  if (!(await getAuthenticatedPrincipal(request))) {
    return unauthenticatedResponse();
  }

  return resourceAuthorizationGate().response;
}
