-- CreateTable
CREATE TABLE "CustomerCharge" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "applicationId" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "note" TEXT,
    "chargedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerCharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomerCharge_agentId_chargedAt_idx" ON "CustomerCharge"("agentId", "chargedAt");

-- CreateIndex
CREATE INDEX "CustomerCharge_customerProfileId_chargedAt_idx" ON "CustomerCharge"("customerProfileId", "chargedAt");

-- CreateIndex
CREATE INDEX "CustomerCharge_applicationId_chargedAt_idx" ON "CustomerCharge"("applicationId", "chargedAt");

-- AddForeignKey
ALTER TABLE "CustomerCharge" ADD CONSTRAINT "CustomerCharge_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerCharge" ADD CONSTRAINT "CustomerCharge_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerCharge" ADD CONSTRAINT "CustomerCharge_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;
