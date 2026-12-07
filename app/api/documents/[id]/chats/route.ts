import { getAuthenticatedPrincipal, unauthenticatedResponse } from "@/lib/auth/session";
import { getReadableDocumentForPrincipal } from "@/lib/authz/prisma-document-access";
import { buildDocumentChatHistoryQuery } from "@/lib/authz/chat-history-query.mjs";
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

    const chat = await prisma.chat.findFirst(buildDocumentChatHistoryQuery(id));

    if (!chat) {
      return NextResponse.json({
        chatId: null,
        messages: [],
      });
    }

    // This endpoint serves single-document history only. A missing, mixed,
    // cross-tenant, or otherwise inconsistent source set invalidates the
    // complete derived artifact; never return a partial transcript.
    const source = chat.sources.length === 1 ? chat.sources[0] : null;
    const validSingleSource = Boolean(
      source &&
      chat.documentId === id &&
      source.chatId === chat.id &&
      source.documentId === id &&
      chat.organizationId &&
      chat.workspaceId &&
      source.organizationId === chat.organizationId &&
      source.workspaceId === chat.workspaceId
    );

    const validCitationLineage = chat.messages.every((message) =>
      message.citations.every((citation) =>
        Boolean(
          citation.source &&
          citation.source.id === citation.sourceId &&
          citation.source.chatId === chat.id &&
          citation.source.documentId === citation.documentId &&
          citation.source.documentId === id &&
          citation.source.organizationId === chat.organizationId &&
          citation.source.workspaceId === chat.workspaceId
        )
      )
    );

    if (!validSingleSource || !validCitationLineage) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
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
