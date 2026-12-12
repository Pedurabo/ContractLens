import "server-only";

import { createHash, randomUUID } from "node:crypto";
import {
  evaluateDocumentUploadMetadata,
} from "@/lib/documents/upload-policy.mjs";
import { prisma } from "@/lib/prisma";
import {
  createDocumentCreationAuthorizationService,
  type DocumentCreationAssuranceResolver,
} from "@/lib/authz/prisma-document-creation";
import type { F1Principal } from "@/lib/authz/prisma-document-access";
import { createPrivateObjectStorage, validateDocumentContent } from "@/lib/documents/s3-private-storage.mjs";

export type DocumentRegistrationMetadata = {
  fileName: string;
  mimeType: string;
  size: number;
};

function invalid(reason: string) {
  return { allowed: false as const, reason, context: null };
}

/**
 * Atomically registers an authorized document in the trusted tenant.
 *
 * This creates metadata only: no upload bytes are accepted or stored here.
 * Every new record starts PROCESSING and quarantined. The upload endpoint
 * remains separately gated until a compatible transfer and processing path
 * is implemented and accepted.
 */
export function createDocumentRegistrationService(
  database: typeof prisma = prisma,
  resolveAssurance?: DocumentCreationAssuranceResolver,
) {
  const authorize = createDocumentCreationAuthorizationService(
    database,
    resolveAssurance,
  );

  return async function registerDocument(
    principal: F1Principal,
    metadata: DocumentRegistrationMetadata,
    correlationId: string = randomUUID(),
  ) {
    const metadataDecision = evaluateDocumentUploadMetadata(metadata);
    if (!metadataDecision.allowed) return invalid(metadataDecision.reason);

    const result = await authorize(principal, correlationId, async (tx, context) => {
      const document = await tx.document.create({
        data: {
          name: metadata.fileName,
          originalName: metadata.fileName,
          mimeType: metadata.mimeType,
          size: metadata.size,
          extractedText: "",
          status: "PROCESSING",
          organizationId: context.organizationId as string,
          workspaceId: context.workspaceId as string,
          createdByPrincipalId: context.principalId as string,
          quarantined: true,
        },
        select: {
          id: true,
          name: true,
          originalName: true,
          mimeType: true,
          size: true,
          status: true,
          organizationId: true,
          workspaceId: true,
          createdByPrincipalId: true,
          quarantined: true,
          createdAt: true,
        },
      });

      return {
        resourceId: document.id,
        value: {
          id: document.id,
          name: document.name,
          mimeType: document.mimeType,
          size: document.size,
          status: document.status,
          quarantined: document.quarantined,
          createdAt: document.createdAt,
        },
      };
    });

    if (!result.allowed) return result;
    return {
      allowed: true as const,
      reason: result.reason,
      context: result.context,
      document: result.value,
    };
  };
}

export const registerDocument = createDocumentRegistrationService();

/** Upload lifecycle primitive. The object is written only after authorization and
 * A1 checks; any transaction/audit failure compensates by deleting that object. */
export function createDocumentUploadService(
  database: typeof prisma = prisma,
  resolveAssurance?: DocumentCreationAssuranceResolver,
  storage = createPrivateObjectStorage(),
) {
  const authorize = createDocumentCreationAuthorizationService(database, resolveAssurance);
  return async function uploadDocument(
    principal: F1Principal,
    metadata: DocumentRegistrationMetadata,
    bytes: Uint8Array,
    correlationId: string = randomUUID(),
    idempotencyKey = correlationId,
  ) {
    const metadataDecision = evaluateDocumentUploadMetadata(metadata);
    if (!metadataDecision.allowed) return invalid(metadataDecision.reason);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== metadata.size || !validateDocumentContent(bytes, metadata.mimeType)) {
      return invalid("INVALID_DOCUMENT_CONTENT");
    }
    if (typeof idempotencyKey !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(idempotencyKey)) return invalid("INVALID_IDEMPOTENCY_KEY");
    const objectChecksum = createHash("sha256").update(bytes).digest("hex");
    const requestChecksum = createHash("sha256").update(JSON.stringify({ fileName: metadata.fileName, mimeType: metadata.mimeType, size: metadata.size })).update(bytes).digest("hex");
    const documentId = randomUUID();
    const objectReferenceId = randomUUID();
    const uploadIntentId = randomUUID();
    const ownerToken = randomUUID();
    const uploadingState = `UPLOADING:${ownerToken}`;
    const result = await authorize(principal, correlationId, async (tx, context) => {
      const findPriorIntent = () => tx.documentUploadIntent.findUnique({
        where: {
          principalId_idempotencyKey: {
            principalId: context.principalId as string,
            idempotencyKey,
          },
        },
      });

      const prior = await findPriorIntent();

      if (prior) {
        if (
          prior.requestChecksum !== requestChecksum ||
          prior.contentType !== metadata.mimeType ||
          prior.organizationId !== context.organizationId ||
          prior.workspaceId !== context.workspaceId ||
          prior.principalId !== context.principalId
        ) {
          throw new Error("IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST");
        }

        const document = prior.status === "REGISTERED"
          ? await tx.document.findFirst({
              where: {
                id: prior.documentId,
                organizationId: context.organizationId as string,
                workspaceId: context.workspaceId as string,
                createdByPrincipalId: context.principalId as string,
              },
              select: {
                id: true,
                mimeType: true,
                size: true,
                status: true,
                quarantined: true,
                createdAt: true,
              },
            })
          : null;

        return {
          resourceId: prior.documentId,
          value: {
            duplicate: true,
            document,
            pending: ["UPLOADING:", "OBJECT_STORED:", "CLEANING:", "CLEANUP_PENDING:"].some(prefix => prior.status.startsWith(prefix)),
            resolution: document ? "REGISTERED" : prior.status === "CLEANED" ? "CLEANED" : prior.status === "REGISTERED" ? "REGISTERED_DOCUMENT_MISSING" : "RECONCILIATION_REQUIRED",
          },
        };
      }

      // The compound unique index is the concurrency authority. A losing
      // request reads the winning intent rather than creating another one.
      const inserted = await tx.documentUploadIntent.createMany({
        data: [{
          id: uploadIntentId,
          principalId: context.principalId as string,
          idempotencyKey,
          requestChecksum,
          organizationId: context.organizationId as string,
          workspaceId: context.workspaceId as string,
          documentId,
          objectReferenceId,
          objectChecksum,
          objectSize: bytes.byteLength,
          contentType: metadata.mimeType,
          status: uploadingState,
        }],
        skipDuplicates: true,
      });

      if (inserted.count === 1) {
        return {
          resourceId: documentId,
          value: { duplicate: false },
        };
      }

      const winner = await findPriorIntent();
      if (!winner) {
        throw new Error("UPLOAD_IDEMPOTENCY_RESERVATION_CONFLICT");
      }

      if (
        winner.requestChecksum !== requestChecksum ||
        winner.contentType !== metadata.mimeType ||
        winner.organizationId !== context.organizationId ||
        winner.workspaceId !== context.workspaceId ||
        winner.principalId !== context.principalId
      ) {
        throw new Error("IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST");
      }

      const document = winner.status === "REGISTERED"
        ? await tx.document.findUnique({
            where: { id: winner.documentId },
            select: {
              id: true,
              mimeType: true,
              size: true,
              status: true,
              quarantined: true,
              createdAt: true,
            },
          })
        : null;

      return {
        resourceId: winner.documentId,
        value: {
            duplicate: true,
            document,
            pending: ["UPLOADING:", "OBJECT_STORED:", "CLEANING:", "CLEANUP_PENDING:"].some(prefix => winner.status.startsWith(prefix)),
            resolution: document ? "REGISTERED" : winner.status === "CLEANED" ? "CLEANED" : winner.status === "REGISTERED" ? "REGISTERED_DOCUMENT_MISSING" : "RECONCILIATION_REQUIRED",
          },
      };
    });
    if (!result.allowed) return result;
    const uploadOutcome = result.value as { duplicate?: boolean; document?: unknown } | undefined;
    if (uploadOutcome?.duplicate) {
      if (uploadOutcome.document) return { allowed: true as const, reason: result.reason, context: result.context, document: uploadOutcome.document, duplicate: true as const };
      return { allowed: false as const, reason: "UPLOAD_ALREADY_IN_PROGRESS", context: null };
    }
    try {
      const leaseMs = 60_000;
      let leaseLost = false;
      let leaseExpiresAt = Date.now() + leaseMs;

      const renewLease = async () => {
        const renewed = await database.documentUploadIntent.updateMany({
          where: {
            id: uploadIntentId,
            status: uploadingState,
            updatedAt: { gte: new Date(Date.now() - leaseMs) },
          },
          data: { updatedAt: new Date() },
        });
        if (renewed.count === 1) {
            leaseExpiresAt = Date.now() + leaseMs;
        } else {
            leaseLost = true;
        }
      };

      let renewalInFlight: Promise<void> | null = null;
      const heartbeat = setInterval(() => {
        if (renewalInFlight || leaseLost) return;

        if (Date.now() >= leaseExpiresAt) {
            leaseLost = true;
            return;
        }

        renewalInFlight = renewLease()
          .catch(() => {
            if (Date.now() >= leaseExpiresAt) {
                leaseLost = true;
            }
          })
          .finally(() => { renewalInFlight = null; });
      }, Math.floor(leaseMs / 3));
      heartbeat.unref?.();

      let stored;
      try {
        stored = await storage.put({
          organizationId: result.context?.organizationId as string,
          documentId,
          objectReferenceId,
          bytes,
          contentType: metadata.mimeType,
        });
      } finally {
        clearInterval(heartbeat);
        if (renewalInFlight) await renewalInFlight;
      }
      if (leaseLost || stored.checksum !== objectChecksum || stored.size !== bytes.byteLength || stored.id !== objectReferenceId) throw new Error("UPLOAD_OBJECT_INTEGRITY_OR_LEASE_FAILED");
      const objectStoredState = `OBJECT_STORED:${ownerToken}`;
      const document = await database.$transaction(async (tx) => {
        const claimed = await tx.documentUploadIntent.updateMany({ where: { id: uploadIntentId, status: uploadingState, updatedAt: { gte: new Date(Date.now() - leaseMs) } }, data: { status: objectStoredState } });
        if (claimed.count !== 1) throw new Error("UPLOAD_INTENT_NO_LONGER_FINALIZABLE");
        const created = await tx.document.create({
        data: {
          id: documentId, name: metadata.fileName, originalName: metadata.fileName,
          mimeType: metadata.mimeType, size: bytes.byteLength, extractedText: "", status: "PROCESSING",
          organizationId: result.context?.organizationId as string, workspaceId: result.context?.workspaceId as string,
          createdByPrincipalId: result.context?.principalId as string, quarantined: true,
          objectReferenceId, objectChecksum, objectSize: bytes.byteLength,
        },
        select: { id: true, mimeType: true, size: true, status: true, quarantined: true, createdAt: true },
      });
        const registered = await tx.documentUploadIntent.updateMany({
          where: { id: uploadIntentId, status: objectStoredState },
          data: { status: "REGISTERED", updatedAt: new Date() },
        });
        if (registered.count !== 1) {
          throw new Error("UPLOAD_INTENT_REGISTRATION_STATE_CHANGED");
        }
        return created;
      });
      return { allowed: true as const, reason: result.reason, context: result.context, document };
    } catch {
      // The intent was committed before PUT, so this failure remains durably discoverable.
      return { allowed: false as const, reason: "UPLOAD_FINALIZATION_FAILED_RECONCILIATION_PENDING", context: null };
    }
  };
}

/** Deletes stale unregistered objects from durable, tenant-bound upload intents. */
export async function reconcilePendingDocumentUploads(database: typeof prisma = prisma, storage = createPrivateObjectStorage(), olderThan = new Date(Date.now() - 60_000), limit = 100) {
  const intents = await database.documentUploadIntent.findMany({
    where: {
      OR: [
        { status: { startsWith: "UPLOADING:" } },
        { status: { startsWith: "OBJECT_STORED:" } },
        { status: { startsWith: "CLEANUP_PENDING:" } },
        { status: { startsWith: "CLEANING:" } },
      ],
      updatedAt: { lt: olderThan },
    },
    orderBy: { updatedAt: "asc" },
    take: limit,
  });
  let cleaned = 0;
  for (const intent of intents) {
    const cleanupOwner = randomUUID();
    const cleaningState = `CLEANING:${cleanupOwner}`;
    try {
      const claim = await database.documentUploadIntent.updateMany({ where: { id: intent.id, status: intent.status, updatedAt: { lt: olderThan } }, data: { status: cleaningState, updatedAt: new Date() } });
      if (claim.count !== 1) continue;
      const cleanupLeaseMs = 60_000;
      let cleanupLeaseLost = false;
      let cleanupLeaseExpiresAt = Date.now() + cleanupLeaseMs;
      let cleanupRenewalInFlight: Promise<void> | null = null;

      const renewCleanupLease = async () => {
        const renewed = await database.documentUploadIntent.updateMany({
          where: {
            id: intent.id,
            status: cleaningState,
            updatedAt: { gte: new Date(Date.now() - cleanupLeaseMs) },
          },
          data: { updatedAt: new Date() },
        });
        if (renewed.count === 1) {
            cleanupLeaseExpiresAt = Date.now() + cleanupLeaseMs;
        } else {
            cleanupLeaseLost = true;
        }
      };

      const cleanupHeartbeat = setInterval(() => {
        if (cleanupRenewalInFlight || cleanupLeaseLost) return;

        if (Date.now() >= cleanupLeaseExpiresAt) {
            cleanupLeaseLost = true;
            return;
        }

        cleanupRenewalInFlight = renewCleanupLease()
          .catch(() => {
            if (Date.now() >= cleanupLeaseExpiresAt) {
                cleanupLeaseLost = true;
            }
          })
          .finally(() => { cleanupRenewalInFlight = null; });
      }, Math.floor(cleanupLeaseMs / 3));
      cleanupHeartbeat.unref?.();

      try {
        const registered = await database.document.findFirst({
          where: {
            id: intent.documentId,
            organizationId: intent.organizationId,
            objectReferenceId: intent.objectReferenceId,
          },
          select: { id: true },
        });

        if (cleanupLeaseLost) continue;

        if (registered) {
          await database.documentUploadIntent.updateMany({
            where: { id: intent.id, status: cleaningState },
            data: { status: "REGISTERED" },
          });
          continue;
        }

        const stillOwner = await database.documentUploadIntent.findFirst({
          where: { id: intent.id, status: cleaningState },
          select: { id: true },
        });
        if (!stillOwner || cleanupLeaseLost) continue;

        await storage.delete({
          organizationId: intent.organizationId,
          documentId: intent.documentId,
          id: intent.objectReferenceId,
        });

        if (cleanupLeaseLost) continue;

        const finalized = await database.documentUploadIntent.updateMany({
          where: { id: intent.id, status: cleaningState },
          data: { status: "CLEANED" },
        });
        if (finalized.count === 1) cleaned++;
      } finally {
        clearInterval(cleanupHeartbeat);
        if (cleanupRenewalInFlight) await cleanupRenewalInFlight;
      }
    } catch {
      await database.documentUploadIntent.updateMany({ where: { id: intent.id, status: `CLEANING:${cleanupOwner}` }, data: { status: `CLEANUP_PENDING:${cleanupOwner}` } }).catch(() => undefined);
    }
  }
  return { examined: intents.length, cleaned };
}
