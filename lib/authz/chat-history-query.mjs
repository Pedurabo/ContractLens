/**
 * Build the Prisma query for a single authorized document's chat history.
 *
 * The caller must validate the returned source set before exposing any
 * derived content. Citations are loaded with their source association so
 * message/chat/document lineage can be checked as one invariant.
 *
 * @param {string} documentId
 */
export function buildDocumentChatHistoryQuery(documentId) {
  if (typeof documentId !== "string" || documentId.trim().length === 0) {
    throw new TypeError("A document ID is required to build the chat-history query.");
  }

  // Preserve Prisma's literal sort-order types across the JavaScript module
  // boundary so findFirst can infer the included relations and their payload.
  return /** @type {const} */ ({
    where: { documentId },
    orderBy: { updatedAt: "desc" },
    include: {
      sources: {
        orderBy: { sourceOrder: "asc" },
        select: {
          id: true,
          chatId: true,
          documentId: true,
          organizationId: true,
          workspaceId: true,
          sourceOrder: true,
          sourceKind: true,
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          citations: {
            where: { verified: true, documentId, sourceId: { not: null } },
            orderBy: { createdAt: "asc" },
            include: {
              source: {
                select: {
                  id: true,
                  chatId: true,
                  documentId: true,
                  organizationId: true,
                  workspaceId: true,
                },
              },
            },
          },
        },
      },
    },
  });
}
