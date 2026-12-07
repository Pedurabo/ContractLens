import "server-only";

import { prisma } from "@/lib/prisma";

type ProcessingChunk = {
  content: string;
  chunkIndex: number;
  startChar: number;
  endChar: number;
  pageNumber?: number | null;
};

const FAILURE_MESSAGES = Object.freeze({
  EXTRACTION_FAILED: "Document text extraction failed.",
  NO_READABLE_TEXT: "No readable text was found in the document.",
  PROCESSING_TIMEOUT: "Document processing did not complete in time.",
  INVALID_DOCUMENT_CONTENT: "The document content could not be validated.",
});

export type DocumentProcessingFailureCode = keyof typeof FAILURE_MESSAGES;

function validateCompletionInput(extractedText: string, chunks: ProcessingChunk[]) {
  if (typeof extractedText !== "string" || !extractedText.trim()) {
    return "EXTRACTED_TEXT_REQUIRED";
  }
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return "DOCUMENT_CHUNKS_REQUIRED";
  }

  const indexes = new Set<number>();
  for (const chunk of chunks) {
    if (
      !chunk ||
      typeof chunk.content !== "string" ||
      !chunk.content.trim() ||
      !Number.isSafeInteger(chunk.chunkIndex) ||
      chunk.chunkIndex < 0 ||
      indexes.has(chunk.chunkIndex) ||
      !Number.isSafeInteger(chunk.startChar) ||
      !Number.isSafeInteger(chunk.endChar) ||
      chunk.startChar < 0 ||
      chunk.endChar <= chunk.startChar ||
      chunk.endChar - chunk.startChar !== chunk.content.length ||
      chunk.endChar > extractedText.length ||
      extractedText.slice(chunk.startChar, chunk.endChar) !== chunk.content ||
      (chunk.pageNumber !== undefined &&
        chunk.pageNumber !== null &&
        (!Number.isSafeInteger(chunk.pageNumber) || chunk.pageNumber <= 0))
    ) {
      return "INVALID_DOCUMENT_CHUNK";
    }
    indexes.add(chunk.chunkIndex);
  }

  return null;
}

/**
 * Trusted server-side processing transitions for an already registered,
 * quarantined document. No public route should call this directly.
 */
export function createDocumentProcessingService(database: typeof prisma = prisma) {
  async function completeDocumentProcessing(input: {
    documentId: string;
    extractedText: string;
    chunks: ProcessingChunk[];
  }) {
    const validationError = validateCompletionInput(input.extractedText, input.chunks);
    if (validationError) {
      return { completed: false as const, reason: validationError };
    }

    try {
      return await database.$transaction(async (tx) => {
        // Claim the PROCESSING record inside the transaction. Concurrent
        // workers cannot both finalize the same document.
        const claim = await tx.document.updateMany({
          where: {
            id: input.documentId,
            status: "PROCESSING",
            quarantined: true,
            organizationId: { not: null },
            workspaceId: { not: null },
            createdByPrincipalId: { not: null },
          },
          data: { status: "FINALIZING" },
        });

        if (claim.count !== 1) {
          return { completed: false as const, reason: "DOCUMENT_NOT_PROCESSABLE" };
        }

        await tx.documentChunk.createMany({
          data: input.chunks.map((chunk) => ({
            documentId: input.documentId,
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
            startChar: chunk.startChar,
            endChar: chunk.endChar,
            pageNumber: chunk.pageNumber ?? null,
          })),
        });

        const finalized = await tx.document.updateMany({
          where: {
            id: input.documentId,
            status: "FINALIZING",
            quarantined: true,
          },
          data: {
            extractedText: input.extractedText,
            status: "PROCESSED",
            quarantined: false,
            errorMessage: null,
          },
        });

        if (finalized.count !== 1) {
          throw new Error("DOCUMENT_FINALIZATION_STATE_CHANGED");
        }

        return { completed: true as const, reason: "DOCUMENT_PROCESSED" };
      }, { isolationLevel: "RepeatableRead" });
    } catch {
      return { completed: false as const, reason: "DOCUMENT_PROCESSING_PERSISTENCE_FAILED" };
    }
  }

  async function failDocumentProcessing(input: {
    documentId: string;
    reason: DocumentProcessingFailureCode;
  }) {
    const safeMessage = FAILURE_MESSAGES[input.reason];
    if (!safeMessage) {
      return { failed: false as const, reason: "INVALID_FAILURE_CODE" };
    }

    try {
      return await database.$transaction(async (tx) => {
        const transition = await tx.document.updateMany({
          where: {
            id: input.documentId,
            status: "PROCESSING",
            quarantined: true,
          },
          data: {
            status: "FAILED",
            errorMessage: safeMessage,
            extractedText: "",
            quarantined: true,
          },
        });

        if (transition.count !== 1) {
          return { failed: false as const, reason: "DOCUMENT_NOT_FAILABLE" };
        }

        await tx.documentChunk.deleteMany({
          where: { documentId: input.documentId },
        });

        return { failed: true as const, reason: "DOCUMENT_PROCESSING_FAILED" };
      }, { isolationLevel: "RepeatableRead" });
    } catch {
      return { failed: false as const, reason: "DOCUMENT_FAILURE_PERSISTENCE_FAILED" };
    }
  }

  return { completeDocumentProcessing, failDocumentProcessing };
}

const processingService = createDocumentProcessingService();
export const completeDocumentProcessing = processingService.completeDocumentProcessing;
export const failDocumentProcessing = processingService.failDocumentProcessing;
