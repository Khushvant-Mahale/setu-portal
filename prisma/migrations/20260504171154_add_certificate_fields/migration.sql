/*
  Warnings:

  - Added the required column `customerMobile` to the `CertificateRecord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customerName` to the `CertificateRecord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `CertificateRecord` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "CertificateRecord" DROP CONSTRAINT "CertificateRecord_customerProfileId_fkey";

-- AlterTable
ALTER TABLE "CertificateRecord" ADD COLUMN "certificateType" TEXT NOT NULL DEFAULT 'Income Certificate',
ADD COLUMN "customerMobile" TEXT NOT NULL DEFAULT '',
ADD COLUMN "customerName" TEXT NOT NULL DEFAULT '',
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
ALTER COLUMN "customerProfileId" DROP NOT NULL,
ALTER COLUMN "serviceName" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "CertificateRecord_agentId_expiresAt_idx" ON "CertificateRecord"("agentId", "expiresAt");

-- AddForeignKey
ALTER TABLE "CertificateRecord" ADD CONSTRAINT "CertificateRecord_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
