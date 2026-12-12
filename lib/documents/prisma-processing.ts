import "server-only";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/src/generated/prisma/client";
import { createHash, randomUUID } from "node:crypto";
import { createPrivateObjectStorage, validateDocumentContent } from "@/lib/documents/s3-private-storage.mjs";
import { extractDocument } from "@/lib/extract";

type Tx = Prisma.TransactionClient;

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
  SOURCE_RETRIEVAL_FAILED: "The stored document could not be retrieved.",
});

export type DocumentProcessingFailureCode = keyof typeof FAILURE_MESSAGES;

const PROCESSING_LEASE_MS = 10 * 60 * 1000;
const MAX_PROCESSING_ATTEMPTS = 3;

function validateCompletionInput(extractedText: string, chunks: ProcessingChunk[]) {
  if (typeof extractedText !== "string" || !extractedText.trim()) return "EXTRACTED_TEXT_REQUIRED";
  if (!Array.isArray(chunks) || chunks.length === 0) return "DOCUMENT_CHUNKS_REQUIRED";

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
 * quarantined document. Each worker must own a live, database-issued lease.
 */
export function createDocumentProcessingService(database: typeof prisma = prisma) {
  async function claimDocumentProcessing(documentId: string) {
    const leaseToken = randomUUID();

    return database.$transaction(async (tx) => {
      // A document whose final lease expired after exhausting its attempts is
      // failed atomically with chunk cleanup. No worker can reclaim it.
      const timedOut = await tx.$queryRaw<Array<{ id: string }>>`
        UPDATE "Document"
        SET
          "status" = 'FAILED',
          "errorMessage" = ${FAILURE_MESSAGES.PROCESSING_TIMEOUT},
          "extractedText" = '',
          "quarantined" = TRUE,
          "processingLeaseToken" = NULL,
          "processingLeaseExpiresAt" = NULL,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "id" = ${documentId}
          AND "status" = 'PROCESSING'
          AND "quarantined" = TRUE
          AND (
            "processingLeaseToken" IS NULL
            OR "processingLeaseExpiresAt" IS NULL
            OR "processingLeaseExpiresAt" <= CURRENT_TIMESTAMP
          )
          AND "processingAttemptCount" >= ${MAX_PROCESSING_ATTEMPTS}
        RETURNING "id"
      `;

      if (timedOut.length === 1) {
        await tx.documentChunk.deleteMany({ where: { documentId } });
        return { leaseToken: null, timedOut: true as const };
      }

      // This conditional UPDATE is the atomic claim. PostgreSQL row locking
      // ensures only one concurrent worker can receive a token.
      const claimed = await tx.$queryRaw<Array<{ processingLeaseToken: string }>>`
        UPDATE "Document"
        SET
          "processingLeaseToken" = ${leaseToken},
          "processingLeaseExpiresAt" = CURRENT_TIMESTAMP + (${PROCESSING_LEASE_MS} * INTERVAL '1 millisecond'),
          "processingAttemptCount" = "processingAttemptCount" + 1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "id" = ${documentId}
          AND "status" = 'PROCESSING'
          AND "quarantined" = TRUE
          AND "organizationId" IS NOT NULL
          AND "workspaceId" IS NOT NULL
          AND "createdByPrincipalId" IS NOT NULL
          AND "objectReferenceId" IS NOT NULL
          AND "objectChecksum" IS NOT NULL
          AND "objectSize" = "size"
          AND "processingAttemptCount" < ${MAX_PROCESSING_ATTEMPTS}
          AND (
            "processingLeaseToken" IS NULL
            OR "processingLeaseExpiresAt" IS NULL
            OR "processingLeaseExpiresAt" <= CURRENT_TIMESTAMP
          )
        RETURNING "processingLeaseToken"
      `;

      return {
        leaseToken: claimed[0]?.processingLeaseToken ?? null,
        timedOut: false as const,
      };
    }, { isolationLevel: "ReadCommitted" });
  }

  async function renewDocumentProcessingLease(input: { documentId: string; leaseToken: string }) {
    const renewed = await database.$queryRaw<Array<{ id: string }>>`
      UPDATE "Document"
      SET
        "processingLeaseExpiresAt" = CURRENT_TIMESTAMP + (${PROCESSING_LEASE_MS} * INTERVAL '1 millisecond'),
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE
        "id" = ${input.documentId}
        AND "status" = 'PROCESSING'
        AND "quarantined" = TRUE
        AND "processingLeaseToken" = ${input.leaseToken}
        AND "processingLeaseExpiresAt" > CURRENT_TIMESTAMP
      RETURNING "id"
    `;
    return renewed.length === 1;
  }

  async function completeDocumentProcessing(input: {
    documentId: string;
    leaseToken: string;
    extractedText: string;
    chunks: ProcessingChunk[];
    sourceChecksum: string;
    provenance: {
      version: number;
      documentId: string;
      organizationId: string;
      workspaceId: string;
      objectReferenceId: string;
      sourceChecksum: string;
      mimeType: string;
      byteSize: number;
      processor: string;
    };
  }) {
    if (
      typeof input.leaseToken !== "string" ||
      !input.leaseToken ||
      !/^[a-f0-9]{64}$/.test(input.sourceChecksum) ||
      input.provenance?.version !== 1 ||
      input.provenance.documentId !== input.documentId ||
      input.provenance.sourceChecksum !== input.sourceChecksum ||
      !input.provenance.objectReferenceId ||
      !input.provenance.organizationId ||
      !input.provenance.workspaceId ||
      !input.provenance.processor ||
      !Number.isSafeInteger(input.provenance.byteSize)
    ) {
      return { completed: false as const, reason: "INVALID_PROCESSING_PROVENANCE" };
    }

    const validationError = validateCompletionInput(input.extractedText, input.chunks);
    if (validationError) return { completed: false as const, reason: validationError };

    try {
      return await database.$transaction(async (tx: Tx) => {
        // A live matching token is required to enter FINALIZING. Expired or
        // superseded workers cannot persist extracted text or chunks.
        const claim = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "Document"
          SET "status" = 'FINALIZING', "updatedAt" = CURRENT_TIMESTAMP
          WHERE
            "id" = ${input.documentId}
            AND "status" = 'PROCESSING'
            AND "quarantined" = TRUE
            AND "processingLeaseToken" = ${input.leaseToken}
            AND "processingLeaseExpiresAt" > CURRENT_TIMESTAMP
            AND "createdByPrincipalId" IS NOT NULL
            AND "objectChecksum" = ${input.sourceChecksum}
            AND "objectReferenceId" = ${input.provenance.objectReferenceId}
            AND "organizationId" = ${input.provenance.organizationId}
            AND "workspaceId" = ${input.provenance.workspaceId}
            AND "mimeType" = ${input.provenance.mimeType}
            AND "objectSize" = ${input.provenance.byteSize}
          RETURNING "id"
        `;

        if (claim.length !== 1) {
          return { completed: false as const, reason: "DOCUMENT_LEASE_LOST" };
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

        const finalized = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "Document"
          SET
            "extractedText" = ${input.extractedText},
            "processingChecksum" = ${input.sourceChecksum},
            "processingProvenance" = ${JSON.stringify(input.provenance)}::jsonb,
            "status" = 'PROCESSED',
            "quarantined" = FALSE,
            "errorMessage" = NULL,
            "processingLeaseToken" = NULL,
            "processingLeaseExpiresAt" = NULL,
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE
            "id" = ${input.documentId}
            AND "status" = 'FINALIZING'
            AND "processingLeaseToken" = ${input.leaseToken}
          RETURNING "id"
        `;

        if (finalized.length !== 1) {
          throw new Error("DOCUMENT_FINALIZATION_STATE_CHANGED");
        }

        return { completed: true as const, reason: "DOCUMENT_PROCESSED" };
      }, { isolationLevel: "ReadCommitted" });
    } catch {
      return { completed: false as const, reason: "DOCUMENT_PROCESSING_PERSISTENCE_FAILED" };
    }
  }

  async function releaseDocumentProcessingForRetry(input: {
    documentId: string;
    leaseToken: string;
  }) {
    try {
      const released = await database.$queryRaw<Array<{ id: string }>>`
        UPDATE "Document"
        SET
          "processingLeaseToken" = NULL,
          "processingLeaseExpiresAt" = NULL,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE
          "id" = ${input.documentId}
          AND "status" = 'PROCESSING'
          AND "quarantined" = TRUE
          AND "processingLeaseToken" = ${input.leaseToken}
          AND "processingLeaseExpiresAt" > CURRENT_TIMESTAMP
          AND "processingAttemptCount" < ${MAX_PROCESSING_ATTEMPTS}
        RETURNING "id"
      `;
      return released.length === 1;
    } catch {
      return false;
    }
  }

  async function failDocumentProcessing(input: {
    documentId: string;
    leaseToken: string;
    reason: DocumentProcessingFailureCode;
  }) {
    const safeMessage = FAILURE_MESSAGES[input.reason];
    if (!safeMessage) return { failed: false as const, reason: "INVALID_FAILURE_CODE" };
    if (typeof input.leaseToken !== "string" || !input.leaseToken) {
      return { failed: false as const, reason: "INVALID_LEASE_TOKEN" };
    }

    try {
      return await database.$transaction(async (tx: Tx) => {
        const transition = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "Document"
          SET
            "status" = 'FAILED',
            "errorMessage" = ${safeMessage},
            "extractedText" = '',
            "quarantined" = TRUE,
            "processingLeaseToken" = NULL,
            "processingLeaseExpiresAt" = NULL,
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE
            "id" = ${input.documentId}
            AND "status" = 'PROCESSING'
            AND "quarantined" = TRUE
            AND "processingLeaseToken" = ${input.leaseToken}
            AND "processingLeaseExpiresAt" > CURRENT_TIMESTAMP
          RETURNING "id"
        `;

        if (transition.length !== 1) {
          return { failed: false as const, reason: "DOCUMENT_LEASE_LOST" };
        }

        await tx.documentChunk.deleteMany({ where: { documentId: input.documentId } });
        return { failed: true as const, reason: "DOCUMENT_PROCESSING_FAILED" };
      }, { isolationLevel: "ReadCommitted" });
    } catch {
      return { failed: false as const, reason: "DOCUMENT_FAILURE_PERSISTENCE_FAILED" };
    }
  }

  async function processStoredDocument(
    input: { documentId: string },
    storage = createPrivateObjectStorage(),
    extract = extractDocument,
  ) {
    let claim: Awaited<ReturnType<typeof claimDocumentProcessing>>;
    try {
      claim = await claimDocumentProcessing(input.documentId);
    } catch {
      return { completed: false as const, reason: "DOCUMENT_LEASE_CLAIM_FAILED" };
    }

    if (!claim.leaseToken) {
      return {
        completed: false as const,
        reason: claim.timedOut ? "PROCESSING_ATTEMPTS_EXHAUSTED" : "DOCUMENT_NOT_CLAIMABLE",
      };
    }

    // Retrieval and extraction may take longer than one lease interval. Renew
    // only while this worker still owns a live lease; never resurrect an
    // expired or superseded lease. Serialize renewals to avoid overlapping DB
    // writes and await the final renewal before leaving this scope.
    let leaseLost = false;
    let leaseExpiresAt = Date.now() + PROCESSING_LEASE_MS;
    let renewalInFlight: Promise<void> | null = null;

    let resolveLeaseLost!: () => void;
    const leaseLostSignal = new Promise<void>((resolve) => {
      resolveLeaseLost = resolve;
    });

    const markLeaseLost = () => {
      if (leaseLost) return;
      leaseLost = true;
      resolveLeaseLost();
    };

    const heartbeat = setInterval(() => {
      if (leaseLost) return;

      // Expiry takes priority over a pending database renewal.
      if (Date.now() >= leaseExpiresAt) {
        markLeaseLost();
        return;
      }

      if (renewalInFlight) return;

      renewalInFlight = renewDocumentProcessingLease({
        documentId: input.documentId,
        leaseToken: claim.leaseToken!,
      })
        .then((renewed) => {
          if (renewed) {
            leaseExpiresAt = Date.now() + PROCESSING_LEASE_MS;
          } else {
            // A graceful false (no rows updated) means the lease was already
            // superseded or expired in the database.
            markLeaseLost();
          }
        })
        .catch(() => {
          // On transient database error, we do not mark the lease lost immediately
          // if there is still time before the current local expiry. The next
          // heartbeat will retry the renewal.
          if (Date.now() >= leaseExpiresAt) {
            markLeaseLost();
          }
        })
        .finally(() => {
          renewalInFlight = null;
        });
    }, Math.floor(PROCESSING_LEASE_MS / 3));

    heartbeat.unref?.();

    try {
      const source = await database.document.findFirst({
        where: {
          id: input.documentId,
          status: "PROCESSING",
          quarantined: true,
          processingLeaseToken: claim.leaseToken,
        },
      });

      if (
        !source?.organizationId ||
        !source.workspaceId ||
        !source.createdByPrincipalId ||
        !source.objectReferenceId ||
        !source.objectChecksum ||
        source.objectSize === null ||
        source.objectSize !== source.size
      ) {
        if (!leaseLost) {
          await failDocumentProcessing({
            documentId: input.documentId,
            leaseToken: claim.leaseToken,
            reason: "INVALID_DOCUMENT_CONTENT",
          });
        }
        return { completed: false as const, reason: leaseLost ? "DOCUMENT_LEASE_LOST" : "DOCUMENT_NOT_PROCESSABLE" };
      }

      let bytes: Uint8Array;
      try {
        bytes = await storage.get({
          organizationId: source.organizationId,
          documentId: source.id,
          id: source.objectReferenceId,
          checksum: source.objectChecksum,
          size: source.objectSize,
        });
      } catch (error) {
        if (leaseLost) return { completed: false as const, reason: "DOCUMENT_LEASE_LOST" };

        // The storage adapter performs checksum verification itself. An
        // integrity failure is terminal; transport/service failures are
        // retryable while the document remains quarantined.
        if (error instanceof Error && error.message === "Private object integrity verification failed.") {
          await failDocumentProcessing({
            documentId: source.id,
            leaseToken: claim.leaseToken,
            reason: "INVALID_DOCUMENT_CONTENT",
          });
          return { completed: false as const, reason: "INVALID_DOCUMENT_CONTENT" };
        }

        const released = await releaseDocumentProcessingForRetry({
          documentId: source.id,
          leaseToken: claim.leaseToken,
        });

        return {
          completed: false as const,
          reason: released
            ? "DOCUMENT_SOURCE_RETRY_SCHEDULED"
            : "DOCUMENT_SOURCE_RETRY_RELEASE_FAILED",
        };
      }

      if (leaseLost) return { completed: false as const, reason: "DOCUMENT_LEASE_LOST" };
      const checksum = createHash("sha256").update(bytes).digest("hex");
      if (
        checksum !== source.objectChecksum ||
        bytes.byteLength !== source.size ||
        !validateDocumentContent(bytes, source.mimeType)
      ) {
        await failDocumentProcessing({
          documentId: source.id,
          leaseToken: claim.leaseToken,
          reason: "INVALID_DOCUMENT_CONTENT",
        });
        return { completed: false as const, reason: "INVALID_DOCUMENT_CONTENT" };
      }

      try {
        const extracted = await Promise.race([
          extract(Buffer.from(bytes), source.mimeType),
          leaseLostSignal.then(() => null),
        ]);

        if (leaseLost || !extracted) {
          return { completed: false as const, reason: "DOCUMENT_LEASE_LOST" };
        }
        if (typeof extracted.text !== "string" || !extracted.text.trim()) {
          await failDocumentProcessing({
            documentId: source.id,
            leaseToken: claim.leaseToken,
            reason: "NO_READABLE_TEXT",
          });
          return { completed: false as const, reason: "NO_READABLE_TEXT" };
        }

        const chunks: ProcessingChunk[] = [{
          content: extracted.text,
          chunkIndex: 0,
          startChar: 0,
          endChar: extracted.text.length,
          pageNumber: null,
        }];

        return await completeDocumentProcessing({
          documentId: source.id,
          leaseToken: claim.leaseToken,
          extractedText: extracted.text,
          chunks,
          sourceChecksum: checksum,
          provenance: {
            version: 1,
            documentId: source.id,
            organizationId: source.organizationId,
            workspaceId: source.workspaceId,
            objectReferenceId: source.objectReferenceId,
            sourceChecksum: checksum,
            mimeType: source.mimeType,
            byteSize: bytes.byteLength,
            processor: "contractlens-extract-v1",
          },
        });
      } catch (error) {
        if (leaseLost) return { completed: false as const, reason: "DOCUMENT_LEASE_LOST" };
        await failDocumentProcessing({
          documentId: source.id,
          leaseToken: claim.leaseToken,
          reason: error instanceof Error && /No readable text/i.test(error.message)
            ? "NO_READABLE_TEXT"
            : "EXTRACTION_FAILED",
        });
        return { completed: false as const, reason: "DOCUMENT_EXTRACTION_FAILED" };
      }
    } catch {
      if (!leaseLost) {
        await failDocumentProcessing({
          documentId: input.documentId,
          leaseToken: claim.leaseToken,
          reason: "EXTRACTION_FAILED",
        });
      }
      return { completed: false as const, reason: leaseLost ? "DOCUMENT_LEASE_LOST" : "DOCUMENT_PROCESSING_LOOKUP_FAILED" };
    } finally {
      clearInterval(heartbeat);
      // Renewal remains guarded by the database status and lease token.
      // Do not block operation completion on an unresponsive renewal request.
    }
  }

  return { processStoredDocument, failDocumentProcessing };
}

const processingService = createDocumentProcessingService();
export const processStoredDocument = processingService.processStoredDocument;
export const failDocumentProcessing = processingService.failDocumentProcessing;
