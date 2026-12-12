-- CreateTable
CREATE TABLE "MfaFactor" (
    "id" TEXT NOT NULL,
    "principalId" TEXT NOT NULL,
    "encryptedSecret" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "lastUsedStep" BIGINT NOT NULL DEFAULT -1,
    "version" INTEGER NOT NULL DEFAULT 1,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MfaFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MfaChallenge" (
    "id" TEXT NOT NULL,
    "principalId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "factorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "assuranceExpiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MfaChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MfaEvidence" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "principalId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "factorId" TEXT NOT NULL,
    "factorVersion" INTEGER NOT NULL,
    "assuranceLevel" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MfaEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MfaFactor_principalId_key" ON "MfaFactor"("principalId");

-- CreateIndex
CREATE INDEX "MfaFactor_principalId_status_idx" ON "MfaFactor"("principalId", "status");

-- CreateIndex
CREATE INDEX "MfaChallenge_principalId_sessionId_organizationId_action_ex_idx" ON "MfaChallenge"("principalId", "sessionId", "organizationId", "action", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "MfaEvidence_challengeId_key" ON "MfaEvidence"("challengeId");

-- CreateIndex
CREATE INDEX "MfaEvidence_principalId_sessionId_organizationId_action_exp_idx" ON "MfaEvidence"("principalId", "sessionId", "organizationId", "action", "expiresAt");

-- AddForeignKey
ALTER TABLE "MfaFactor" ADD CONSTRAINT "MfaFactor_principalId_fkey" FOREIGN KEY ("principalId") REFERENCES "contractlens_principal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaChallenge" ADD CONSTRAINT "MfaChallenge_principalId_fkey" FOREIGN KEY ("principalId") REFERENCES "contractlens_principal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaChallenge" ADD CONSTRAINT "MfaChallenge_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaChallenge" ADD CONSTRAINT "MfaChallenge_factorId_fkey" FOREIGN KEY ("factorId") REFERENCES "MfaFactor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaEvidence" ADD CONSTRAINT "MfaEvidence_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "MfaChallenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaEvidence" ADD CONSTRAINT "MfaEvidence_principalId_fkey" FOREIGN KEY ("principalId") REFERENCES "contractlens_principal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaEvidence" ADD CONSTRAINT "MfaEvidence_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaEvidence" ADD CONSTRAINT "MfaEvidence_factorId_fkey" FOREIGN KEY ("factorId") REFERENCES "MfaFactor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
