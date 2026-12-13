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
  const diagnosticsEnabled = process.env.W3_RUNTIME_DIAGNOSTICS === "1";
  const startedAt = performance.now();

  if (diagnosticsEnabled) {
    console.info("[W3 API trace] route.enter method=POST path=/api/chat/multi");
  }

  try {
    const response = await handlePost(request);

    if (diagnosticsEnabled) {
      console.info(
        `[W3 API trace] route.complete elapsedMs=${Math.round(performance.now() - startedAt)} status=${response.status}`,
      );
    }

    return response;
  } catch (error) {
    if (diagnosticsEnabled) {
      const errorType = error instanceof Error ? error.name : typeof error;
      console.error(
        `[W3 API trace] route.error elapsedMs=${Math.round(performance.now() - startedAt)} errorType=${errorType}`,
      );
    }

    throw error;
  }
}
