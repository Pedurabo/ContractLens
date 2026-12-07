/**
 * Validate the complete lineage for the single-document chat-history route.
 * Multi-source chats remain unavailable through this document-only endpoint.
 */
export function isSingleDocumentChatLineageValid(chat, documentId) {
  if (
    !chat ||
    typeof documentId !== "string" ||
    documentId.trim().length === 0 ||
    chat.documentId !== documentId ||
    typeof chat.id !== "string" ||
    !chat.id ||
    typeof chat.organizationId !== "string" ||
    !chat.organizationId ||
    typeof chat.workspaceId !== "string" ||
    !chat.workspaceId ||
    !Array.isArray(chat.sources) ||
    chat.sources.length !== 1 ||
    !Array.isArray(chat.messages)
  ) {
    return false;
  }

  const [source] = chat.sources;
  if (
    source.chatId !== chat.id ||
    source.documentId !== documentId ||
    source.organizationId !== chat.organizationId ||
    source.workspaceId !== chat.workspaceId
  ) {
    return false;
  }

  return chat.messages.every((message) =>
    Array.isArray(message.citations) &&
    message.citations.every((citation) =>
      Boolean(
        citation.source &&
        citation.source.id === citation.sourceId &&
        citation.source.id === source.id &&
        citation.source.chatId === chat.id &&
        citation.source.documentId === citation.documentId &&
        citation.source.documentId === documentId &&
        citation.source.organizationId === chat.organizationId &&
        citation.source.workspaceId === chat.workspaceId
      )
    )
  );
}
