import {
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
} from "@/lib/auth/session";
import { createMultiDocumentChatPostHandler } from "@/lib/chat/multi-document-chat-route";
import { NextRequest } from "next/server";

/**
 * P1-F2 security boundary.
 *
 * Multi-document chat remains unavailable until every requested document is
 * independently authorized and the chat's document-source lineage is persisted
 * and enforced through trusted server-side context.
 *
 * Do not restore direct Prisma document lookups using client-supplied IDs.
 */
const handlePost = createMultiDocumentChatPostHandler({
  getAuthenticatedPrincipal,
  resourceAuthorizationGate,
  unauthenticatedResponse,
});

export async function POST(request: NextRequest) {
  return handlePost(request);
}
