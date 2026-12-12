-- Durable processing leases and bounded retry accounting.
ALTER TABLE "Document"
  ADD COLUMN "processingLeaseToken" TEXT,
  ADD COLUMN "processingLeaseExpiresAt" TIMESTAMP(3),
  ADD COLUMN "processingAttemptCount" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Document_status_processingLeaseExpiresAt_idx"
  ON "Document"("status", "processingLeaseExpiresAt");
