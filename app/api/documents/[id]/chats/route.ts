import { getAuthenticatedPrincipal, unauthenticatedResponse } from "@/lib/auth/session";
import { getReadableDocumentForPrincipal } from "@/lib/authz/prisma-document-access";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const principal = await getAuthenticatedPrincipal(request);
    if (!principal) return unauthenticatedResponse();

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: "Document ID is required." },
        { status: 400 }
      );
    }

    // Authorize the parent document before looking up its chat or messages.
    // Missing and inaccessible document IDs intentionally share one response.
    const access = await getReadableDocumentForPrincipal(principal, id);
    if (!access.allowed) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    const chat = await prisma.chat.findFirst({
      where: { documentId: id },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            citations: {
              // Citation.documentId is independent of Message.chat.documentId.
              // Scope evidence to the exact parent document authorized above.
              where: { verified: true, documentId: id },
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    });

    if (!chat) {
      return NextResponse.json({
        chatId: null,
        messages: [],
      });
    }

    return NextResponse.json({
      chatId: chat.id,
      messages: chat.messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        stopped: message.stopped,
        createdAt: message.createdAt,
        citations: message.citations.map((citation) => ({
          id: citation.id,
          quote: citation.quote,
          verified: citation.verified,
          startChar: citation.startChar,
          endChar: citation.endChar,
          pageNumber: citation.pageNumber,
        })),
      })),
    });
  } catch (error: unknown) {
    console.error("Chat history load error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
