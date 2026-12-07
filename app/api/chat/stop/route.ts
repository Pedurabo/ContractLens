import {
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
} from "@/lib/auth/session";
import { NextRequest } from "next/server";

/**
 * Message stopping remains closed until the message can be resolved through
 * an authorized chat/document context and its ownership is verified.
 *
 * Do not restore direct messageId-based Prisma reads or updates here.
 */
export async function POST(request: NextRequest) {
  if (!(await getAuthenticatedPrincipal(request))) {
    return unauthenticatedResponse();
  }

  return resourceAuthorizationGate().response;
}
