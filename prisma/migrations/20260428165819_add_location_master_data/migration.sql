-- CreateTable
CREATE TABLE "MasterDistrict" (
    "id" TEXT NOT NULL,
    "lgdCode" TEXT,
    "nameEn" TEXT NOT NULL,
    "nameMr" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterDistrict_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterTaluka" (
    "id" TEXT NOT NULL,
    "lgdCode" TEXT,
    "districtId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameMr" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterTaluka_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterVillage" (
    "id" TEXT NOT NULL,
    "lgdCode" TEXT,
    "talukaId" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameMr" TEXT,
    "pincode" TEXT,
    "isUrban" BOOLEAN,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterVillage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterDataImportLog" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "districtCount" INTEGER NOT NULL DEFAULT 0,
    "talukaCount" INTEGER NOT NULL DEFAULT 0,
    "villageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasterDataImportLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MasterDistrict_lgdCode_key" ON "MasterDistrict"("lgdCode");

-- CreateIndex
CREATE INDEX "MasterDistrict_nameEn_idx" ON "MasterDistrict"("nameEn");

-- CreateIndex
CREATE INDEX "MasterDistrict_lgdCode_idx" ON "MasterDistrict"("lgdCode");

-- CreateIndex
CREATE UNIQUE INDEX "MasterTaluka_lgdCode_key" ON "MasterTaluka"("lgdCode");

-- CreateIndex
CREATE INDEX "MasterTaluka_districtId_idx" ON "MasterTaluka"("districtId");

-- CreateIndex
CREATE INDEX "MasterTaluka_nameEn_idx" ON "MasterTaluka"("nameEn");

-- CreateIndex
CREATE INDEX "MasterTaluka_lgdCode_idx" ON "MasterTaluka"("lgdCode");

-- CreateIndex
CREATE UNIQUE INDEX "MasterVillage_lgdCode_key" ON "MasterVillage"("lgdCode");

-- CreateIndex
CREATE INDEX "MasterVillage_districtId_idx" ON "MasterVillage"("districtId");

-- CreateIndex
CREATE INDEX "MasterVillage_talukaId_idx" ON "MasterVillage"("talukaId");

-- CreateIndex
CREATE INDEX "MasterVillage_nameEn_idx" ON "MasterVillage"("nameEn");

-- CreateIndex
CREATE INDEX "MasterVillage_lgdCode_idx" ON "MasterVillage"("lgdCode");

-- CreateIndex
CREATE INDEX "MasterDataImportLog_createdAt_idx" ON "MasterDataImportLog"("createdAt");

-- AddForeignKey
ALTER TABLE "MasterTaluka" ADD CONSTRAINT "MasterTaluka_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "MasterDistrict"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasterVillage" ADD CONSTRAINT "MasterVillage_talukaId_fkey" FOREIGN KEY ("talukaId") REFERENCES "MasterTaluka"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasterVillage" ADD CONSTRAINT "MasterVillage_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "MasterDistrict"("id") ON DELETE CASCADE ON UPDATE CASCADE;
