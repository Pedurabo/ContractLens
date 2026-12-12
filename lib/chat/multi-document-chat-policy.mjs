export function isValidMultiDocumentChatLineage(chat, documents) {
  if (
    !chat ||
    !Array.isArray(documents) ||
    documents.length < 2 ||
    !Array.isArray(chat.sources) ||
    chat.sources.length !== documents.length
  ) return false;

  const ordered = [...chat.sources].sort((a, b) => a.sourceOrder - b.sourceOrder);
  if (
    chat.documentId !== documents[0].id ||
    chat.organizationId !== documents[0].organizationId ||
    chat.workspaceId !== documents[0].workspaceId
  ) return false;

  return documents.every((document, index) => {
    const source = ordered[index];
    return Boolean(
      source &&
      source.chatId === chat.id &&
      source.documentId === document.id &&
      source.organizationId === document.organizationId &&
      source.workspaceId === document.workspaceId &&
      source.sourceOrder === index &&
      source.sourceKind === (index === 0 ? "PRIMARY" : "SUPPORTING")
    );
  });
}
