/**
 * Build the Prisma query for a single authorized document's chat history.
 *
 * @param {string} documentId
 * @returns {{ where: { documentId: string }, orderBy: { updatedAt: "desc" }, include: { messages: { orderBy: { createdAt: "asc" }, include: { citations: { where: { verified: true, documentId: string }, orderBy: { createdAt: "asc" } } } } }} }
 */
export function buildDocumentChatHistoryQuery(documentId) {
  if (typeof documentId !== "string" || documentId.trim().length === 0) {
    throw new TypeError("A document ID is required to build the chat-history query.");
  }

  return {
    where: { documentId },
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          citations: {
            where: { verified: true, documentId },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  };
}
