const STOPWORDS = new Set([
  "the", "and", "a", "of", "to", "is", "in", "it", "that", "on", "for",
  "with", "as", "by", "at", "an", "be", "this", "which", "or", "from",
  "are", "was", "were", "but", "not", "have", "has", "can", "will",
  "would", "should", "their", "they", "who", "what", "how", "where",
  "when", "does", "did", "about", "into", "than", "then",
]);

function terms(value) {
  return new Set(
    String(value ?? "")
      .toLowerCase()
      .split(/\W+/)
      .filter((word) => word.length > 2 && !STOPWORDS.has(word)),
  );
}

/**
 * Rank only chunks returned by the authorized document-access service.
 * The caller must not pass arbitrary client-selected chunk IDs.
 */
export function rankAuthorizedChunks(chunks, question, maxChunks = 12, maxCharacters = 32000) {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  const questionTerms = terms(question);
  const ranked = chunks
    .filter((chunk) =>
      chunk &&
      typeof chunk.id === "string" &&
      typeof chunk.content === "string" &&
      Number.isInteger(chunk.chunkIndex) &&
      Number.isInteger(chunk.startChar) &&
      Number.isInteger(chunk.endChar) &&
      chunk.startChar >= 0 &&
      chunk.endChar > chunk.startChar
    )
    .map((chunk) => {
      const contentTerms = terms(chunk.content);
      let score = 0;
      for (const term of questionTerms) if (contentTerms.has(term)) score += 1;
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score || a.chunk.chunkIndex - b.chunk.chunkIndex);

  const selected = [];
  let characters = 0;
  for (const item of ranked) {
    if (selected.length >= maxChunks) break;
    const size = item.chunk.content.length;
    if (selected.length > 0 && characters + size > maxCharacters) continue;
    if (size > maxCharacters) continue;
    selected.push(item.chunk);
    characters += size;
  }
  return selected.sort((a, b) => a.chunkIndex - b.chunkIndex);
}

/**
 * Produce citations only from exact passages found in the authorized chunks
 * and at the same character offsets in the persisted extracted document text.
 */
export function buildVerifiedCitationCandidates({
  chunks,
  extractedText,
  question,
  answer,
  maxCitations = 5,
}) {
  if (
    !Array.isArray(chunks) ||
    typeof extractedText !== "string" ||
    typeof question !== "string" ||
    typeof answer !== "string"
  ) return [];

  const questionTerms = terms(question);
  const answerTerms = terms(answer);
  const candidates = [];

  for (const chunk of chunks) {
    if (
      !chunk ||
      typeof chunk.content !== "string" ||
      !Number.isInteger(chunk.startChar) ||
      !Number.isInteger(chunk.endChar)
    ) continue;

    const passages = chunk.content
      .split(/(?<=[.!?])\s+|\n+/)
      .map((passage) => passage.trim())
      .filter((passage) => passage.length >= 20 && passage.length <= 700);

    for (const quote of passages) {
      const quoteTerms = terms(quote);
      const questionOverlap = [...questionTerms].filter((term) => quoteTerms.has(term)).length;
      const answerOverlap = [...answerTerms].filter((term) => quoteTerms.has(term)).length;
      // Require more than a single generic shared word when the question or
      // answer contains multiple meaningful terms. This avoids citing a
      // neighboring sentence merely because it repeats the contract party.
      const minimumQuestionOverlap = Math.min(2, questionTerms.size);
      const minimumAnswerOverlap = Math.min(2, answerTerms.size);
      if (questionOverlap < minimumQuestionOverlap || answerOverlap < minimumAnswerOverlap) continue;

      const startChar = extractedText.indexOf(quote, chunk.startChar);
      if (
        startChar < chunk.startChar ||
        startChar + quote.length > chunk.endChar ||
        extractedText.slice(startChar, startChar + quote.length) !== quote
      ) continue;

      if (candidates.some((item) => item.startChar === startChar && item.endChar === startChar + quote.length)) {
        continue;
      }

      candidates.push({
        quote,
        startChar,
        endChar: startChar + quote.length,
        pageNumber: chunk.pageNumber ?? null,
        chunkIndex: chunk.chunkIndex,
        score: questionOverlap * 3 + answerOverlap,
      });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score || a.startChar - b.startChar)
    .slice(0, maxCitations)
    .map(({ quote, startChar, endChar, pageNumber }) => ({
      quote, startChar, endChar, pageNumber,
    }));
}

export function isValidSingleDocumentChatLineage(chat, document) {
  if (
    !chat ||
    !document ||
    chat.documentId !== document.id ||
    chat.organizationId !== document.organizationId ||
    chat.workspaceId !== document.workspaceId ||
    !Array.isArray(chat.sources) ||
    chat.sources.length !== 1
  ) return false;

  const [source] = chat.sources;
  return Boolean(
    source &&
    source.chatId === chat.id &&
    source.documentId === document.id &&
    source.organizationId === document.organizationId &&
    source.workspaceId === document.workspaceId
  );
}
