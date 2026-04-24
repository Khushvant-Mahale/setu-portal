ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'CORRECTED';

ALTER TABLE "Application"
ADD COLUMN "correctionRemark" TEXT,
ADD COLUMN "correctionRequestedAt" TIMESTAMP(3),
ADD COLUMN "correctionRespondedAt" TIMESTAMP(3);
