CREATE TYPE "WalletTransactionType" AS ENUM ('CREDIT', 'DEBIT');

CREATE TYPE "WalletTransactionSource" AS ENUM ('RAZORPAY_RECHARGE', 'APPLICATION_SUBMISSION', 'ADMIN_ADJUSTMENT');

CREATE TYPE "WalletTransactionStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED');

CREATE TYPE "SettlementStatus" AS ENUM ('PENDING', 'EARNED', 'SETTLED', 'CANCELLED');

CREATE TABLE "AgentWallet" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgentWallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WalletTransaction" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "type" "WalletTransactionType" NOT NULL,
    "source" "WalletTransactionSource" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "WalletTransactionStatus" NOT NULL DEFAULT 'PENDING',
    "description" TEXT,
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "applicationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WalletTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApplicationSettlement" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "processorId" TEXT,
    "totalServiceFee" DECIMAL(10,2) NOT NULL,
    "adminCut" DECIMAL(10,2) NOT NULL,
    "processorEarning" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "agentMargin" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "SettlementStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationSettlement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AgentWallet_agentId_key" ON "AgentWallet"("agentId");

CREATE UNIQUE INDEX "WalletTransaction_razorpayOrderId_key" ON "WalletTransaction"("razorpayOrderId");

CREATE INDEX "WalletTransaction_agentId_createdAt_idx" ON "WalletTransaction"("agentId", "createdAt");

CREATE INDEX "WalletTransaction_walletId_createdAt_idx" ON "WalletTransaction"("walletId", "createdAt");

CREATE INDEX "WalletTransaction_applicationId_idx" ON "WalletTransaction"("applicationId");

CREATE INDEX "WalletTransaction_status_createdAt_idx" ON "WalletTransaction"("status", "createdAt");

CREATE INDEX "WalletTransaction_razorpayPaymentId_idx" ON "WalletTransaction"("razorpayPaymentId");

CREATE UNIQUE INDEX "ApplicationSettlement_applicationId_key" ON "ApplicationSettlement"("applicationId");

CREATE INDEX "ApplicationSettlement_agentId_createdAt_idx" ON "ApplicationSettlement"("agentId", "createdAt");

CREATE INDEX "ApplicationSettlement_processorId_createdAt_idx" ON "ApplicationSettlement"("processorId", "createdAt");

CREATE INDEX "ApplicationSettlement_status_createdAt_idx" ON "ApplicationSettlement"("status", "createdAt");

ALTER TABLE "AgentWallet" ADD CONSTRAINT "AgentWallet_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WalletTransaction" ADD CONSTRAINT "WalletTransaction_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "AgentWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WalletTransaction" ADD CONSTRAINT "WalletTransaction_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WalletTransaction" ADD CONSTRAINT "WalletTransaction_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ApplicationSettlement" ADD CONSTRAINT "ApplicationSettlement_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
