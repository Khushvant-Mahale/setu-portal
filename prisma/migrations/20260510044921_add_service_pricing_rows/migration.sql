-- AlterTable
ALTER TABLE "CertificateRecord" ALTER COLUMN "customerMobile" DROP DEFAULT,
ALTER COLUMN "customerName" DROP DEFAULT,
ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "ServicePricingRow" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT,
    "serviceName" TEXT NOT NULL,
    "officialFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "serviceCharge" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServicePricingRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServicePricingRow_serviceId_idx" ON "ServicePricingRow"("serviceId");

-- CreateIndex
CREATE INDEX "ServicePricingRow_serviceName_idx" ON "ServicePricingRow"("serviceName");

-- CreateIndex
CREATE INDEX "ServicePricingRow_isActive_idx" ON "ServicePricingRow"("isActive");

-- AddForeignKey
ALTER TABLE "ServicePricingRow" ADD CONSTRAINT "ServicePricingRow_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;
