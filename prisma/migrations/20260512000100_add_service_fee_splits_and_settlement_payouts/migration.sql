CREATE TYPE "PayoutMethod" AS ENUM ('UPI', 'BANK', 'CASH', 'OTHER');

ALTER TABLE "Service"
ADD COLUMN "adminCut" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "processorEarning" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "agentMargin" DECIMAL(10,2) NOT NULL DEFAULT 0;

ALTER TABLE "ApplicationSettlement"
ADD COLUMN "settledAt" TIMESTAMP(3),
ADD COLUMN "settledByAdminId" TEXT,
ADD COLUMN "settlementNote" TEXT,
ADD COLUMN "payoutMethod" "PayoutMethod",
ADD COLUMN "payoutReference" TEXT;

CREATE UNIQUE INDEX "WalletTransaction_applicationId_source_key" ON "WalletTransaction"("applicationId", "source");
