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


/**
 * External ShareGrant document viewing does not include pre-existing chat
 * history, messages or citations. The exact ShareGrant decision is therefore
 * insufficient authority for this derived-resource endpoint.
 *
 * @param {{allowed?: boolean, reason?: string}|null|undefined} access
 */
export function isChatHistoryAccessAllowed(access) {
  return access?.allowed === true && access.reason !== "EXACT_SHARE_GRANT";
}
