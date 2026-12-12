import { getAuthenticatedPrincipal, unauthenticatedResponse } from "@/lib/auth/session";
import { getReadableDocumentForPrincipal } from "@/lib/authz/prisma-document-access";
import { auditChatHistory } from "@/lib/authz/prisma-chat-history-audit";
import { buildDocumentChatHistoryQuery } from "@/lib/authz/chat-history-query.mjs";
import { isSingleDocumentChatLineageValid, isChatHistoryAccessAllowed } from "@/lib/authz/chat-lineage.mjs";
import { NextRequest, NextResponse } from "next/server";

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
      await auditChatHistory({
        actorPrincipalId: principal.id,
        organizationId: null,
        documentId: id,
        chatId: null,
        outcome: "DENY",
        reasonCode: "PARENT_DOCUMENT_ACCESS_DENIED",
        lineageValidated: false,
        authorizationReason: access.reason,
      });
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!isChatHistoryAccessAllowed(access)) {
      await auditChatHistory({
        actorPrincipalId: principal.id,
        organizationId: access.document.organizationId,
        documentId: id,
        chatId: null,
        outcome: "DENY",
        reasonCode: "EXTERNAL_SHARE_GRANT_CHAT_HISTORY_FORBIDDEN",
        lineageValidated: false,
        authorizationReason: access.reason,
      });
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    const { prisma } = await import("@/lib/prisma");
    const chat = await prisma.chat.findFirst(buildDocumentChatHistoryQuery(id));

    if (!chat) {
      await auditChatHistory({
        actorPrincipalId: principal.id,
        organizationId: access.document.organizationId,
        documentId: id,
        chatId: null,
        outcome: "ALLOW",
        reasonCode: "NO_CHAT_HISTORY",
        lineageValidated: true,
      });
      return NextResponse.json({
        chatId: null,
        messages: [],
      });
    }

    // This endpoint serves single-document history only. The full derived
    // artifact is denied if any source or citation relationship is inconsistent.
    if (!isSingleDocumentChatLineageValid(chat, id)) {
      await auditChatHistory({
        actorPrincipalId: principal.id,
        organizationId: access.document.organizationId,
        documentId: id,
        chatId: chat.id,
        outcome: "DENY",
        reasonCode: "SOURCE_LINEAGE_INVALID",
        lineageValidated: false,
      });
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    await auditChatHistory({
      actorPrincipalId: principal.id,
      organizationId: access.document.organizationId,
      documentId: id,
      chatId: chat.id,
      outcome: "ALLOW",
      reasonCode: "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE",
      lineageValidated: true,
    });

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
