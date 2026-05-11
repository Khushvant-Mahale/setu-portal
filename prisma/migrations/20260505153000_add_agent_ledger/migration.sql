-- CreateEnum
CREATE TYPE "AgentLedgerEntryType" AS ENUM ('DUE', 'PAYMENT');

-- CreateTable
CREATE TABLE "AgentLedgerParty" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgentLedgerParty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentLedgerEntry" (
    "id" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "entryType" "AgentLedgerEntryType" NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "mode" "PaymentMode",
    "note" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AgentLedgerParty_agentId_mobile_key" ON "AgentLedgerParty"("agentId", "mobile");

-- CreateIndex
CREATE INDEX "AgentLedgerParty_agentId_isActive_idx" ON "AgentLedgerParty"("agentId", "isActive");

-- CreateIndex
CREATE INDEX "AgentLedgerParty_agentId_createdAt_idx" ON "AgentLedgerParty"("agentId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentLedgerEntry_agentId_entryDate_idx" ON "AgentLedgerEntry"("agentId", "entryDate");

-- CreateIndex
CREATE INDEX "AgentLedgerEntry_partyId_entryDate_idx" ON "AgentLedgerEntry"("partyId", "entryDate");

-- AddForeignKey
ALTER TABLE "AgentLedgerParty" ADD CONSTRAINT "AgentLedgerParty_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentLedgerEntry" ADD CONSTRAINT "AgentLedgerEntry_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "AgentLedgerParty"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentLedgerEntry" ADD CONSTRAINT "AgentLedgerEntry_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
