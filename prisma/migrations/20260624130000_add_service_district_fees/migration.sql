CREATE TABLE "ServiceDistrictFee" (
  "id" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "districtId" TEXT NOT NULL,
  "regularServiceFee" DECIMAL(10,2) NOT NULL DEFAULT 100,
  "fastServiceFee" DECIMAL(10,2) NOT NULL DEFAULT 200,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ServiceDistrictFee_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ServiceDistrictFee_serviceId_districtId_key" ON "ServiceDistrictFee"("serviceId", "districtId");
CREATE INDEX "ServiceDistrictFee_serviceId_idx" ON "ServiceDistrictFee"("serviceId");
CREATE INDEX "ServiceDistrictFee_districtId_idx" ON "ServiceDistrictFee"("districtId");
CREATE INDEX "ServiceDistrictFee_isActive_idx" ON "ServiceDistrictFee"("isActive");

ALTER TABLE "ServiceDistrictFee"
  ADD CONSTRAINT "ServiceDistrictFee_serviceId_fkey"
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ServiceDistrictFee"
  ADD CONSTRAINT "ServiceDistrictFee_districtId_fkey"
  FOREIGN KEY ("districtId") REFERENCES "MasterDistrict"("id") ON DELETE CASCADE ON UPDATE CASCADE;