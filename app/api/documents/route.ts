import { getAuthenticatedPrincipal, resourceAuthorizationGate, unauthenticatedResponse } from "@/lib/auth/session";
import { listReadableDocumentsForPrincipal } from "@/lib/authz/prisma-document-list";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const principal = await getAuthenticatedPrincipal(request);
    if (!principal) return unauthenticatedResponse();

    const result = await listReadableDocumentsForPrincipal(principal);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "Unable to resolve authorized document access." },
        { status: 403 }
      );
    }

    return NextResponse.json(result.documents);
  } catch (error: unknown) {
    console.error("Failed to fetch documents:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Document upload remains deliberately unavailable.
 *
 * Do not parse multipart bodies or create records here until the accepted
 * transfer mechanism, A1 assurance provider, and processing integration are
 * in place. Registration and processing services are server-side primitives,
 * not permission to expose this endpoint.
 */
export async function POST(request: NextRequest) {
  const principal = await getAuthenticatedPrincipal(request);
  if (!principal) return unauthenticatedResponse();

  const authorizationGate = resourceAuthorizationGate();
  return authorizationGate.response;
}
