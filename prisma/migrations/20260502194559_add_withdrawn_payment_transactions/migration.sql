-- CreateEnum
CREATE TYPE "PaymentTransactionType" AS ENUM ('CHARGE', 'PAYMENT', 'REVERSAL', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "PaymentTransactionTarget" AS ENUM ('CHARGE', 'PAYMENT');

-- AlterEnum
ALTER TYPE "ApplicationStatus" ADD VALUE 'WITHDRAWN';

-- CreateTable
CREATE TABLE "PaymentTransaction" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT,
    "customerProfileId" TEXT,
    "agentId" TEXT NOT NULL,
    "sourcePaymentId" TEXT,
    "type" "PaymentTransactionType" NOT NULL,
    "target" "PaymentTransactionTarget",
    "amount" DECIMAL(10,2) NOT NULL,
    "mode" "PaymentMode",
    "note" TEXT,
    "reason" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_sourcePaymentId_key" ON "PaymentTransaction"("sourcePaymentId");

-- CreateIndex
CREATE INDEX "PaymentTransaction_agentId_createdAt_idx" ON "PaymentTransaction"("agentId", "createdAt");

-- CreateIndex
CREATE INDEX "PaymentTransaction_customerProfileId_createdAt_idx" ON "PaymentTransaction"("customerProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "PaymentTransaction_applicationId_createdAt_idx" ON "PaymentTransaction"("applicationId", "createdAt");

-- CreateIndex
CREATE INDEX "PaymentTransaction_sourcePaymentId_idx" ON "PaymentTransaction"("sourcePaymentId");

-- CreateIndex
CREATE INDEX "PaymentTransaction_type_target_idx" ON "PaymentTransaction"("type", "target");

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_sourcePaymentId_fkey" FOREIGN KEY ("sourcePaymentId") REFERENCES "CustomerPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
