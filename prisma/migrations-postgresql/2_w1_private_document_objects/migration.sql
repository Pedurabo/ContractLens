-- Add W1 private object identity and durable upload reconciliation records.
ALTER TABLE "Document"
  ADD COLUMN "objectReferenceId" TEXT,
  ADD COLUMN "objectChecksum" TEXT,
  ADD COLUMN "objectSize" INTEGER,
  ADD COLUMN "processingChecksum" TEXT,
  ADD COLUMN "processingProvenance" JSONB;
CREATE UNIQUE INDEX "Document_objectReferenceId_key" ON "Document"("objectReferenceId");
CREATE TABLE "DocumentUploadIntent" (
  "id" TEXT NOT NULL,
  "principalId" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "requestChecksum" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "objectReferenceId" TEXT NOT NULL,
  "objectChecksum" TEXT NOT NULL,
  "objectSize" INTEGER NOT NULL,
  "contentType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'UPLOADING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DocumentUploadIntent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DocumentUploadIntent_principalId_idempotencyKey_key" ON "DocumentUploadIntent"("principalId", "idempotencyKey");
CREATE UNIQUE INDEX "DocumentUploadIntent_documentId_key" ON "DocumentUploadIntent"("documentId");
CREATE UNIQUE INDEX "DocumentUploadIntent_objectReferenceId_key" ON "DocumentUploadIntent"("objectReferenceId");
CREATE INDEX "DocumentUploadIntent_status_updatedAt_idx" ON "DocumentUploadIntent"("status", "updatedAt");
CREATE INDEX "DocumentUploadIntent_organizationId_documentId_idx" ON "DocumentUploadIntent"("organizationId", "documentId");