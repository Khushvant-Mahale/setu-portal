ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isAcceptingWork" BOOLEAN DEFAULT true;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "upiVpa" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "upiQrUrl" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ApplicationRoutingMode') THEN
    CREATE TYPE "ApplicationRoutingMode" AS ENUM ('POOL', 'DIRECT', 'INVITE');
  END IF;
END $$;

ALTER TABLE "Application" ADD COLUMN IF NOT EXISTS "routingMode" "ApplicationRoutingMode" DEFAULT 'POOL';
ALTER TABLE "Application" ADD COLUMN IF NOT EXISTS "assignedProcessorId" TEXT;
ALTER TABLE "Application" ADD COLUMN IF NOT EXISTS "transferCount" INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS "ApplicationInvite" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "inviteCode" TEXT NOT NULL UNIQUE,
  "applicationId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "targetPhone" TEXT,
  "targetEmail" TEXT,
  "isClaimed" BOOLEAN NOT NULL DEFAULT false,
  "claimedById" TEXT,
  "claimedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
