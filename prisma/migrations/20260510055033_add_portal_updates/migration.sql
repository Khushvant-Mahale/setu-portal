-- CreateEnum
CREATE TYPE "PortalUpdateCategory" AS ENUM ('NEW_GR_UPDATES', 'FORM_FILLING_GUIDE', 'PORTAL_UPDATES', 'TRAINING_VIDEO', 'IMPORTANT_NOTICE');

-- CreateTable
CREATE TABLE "PortalUpdate" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "PortalUpdateCategory" NOT NULL,
    "linkUrl" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,

    CONSTRAINT "PortalUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PortalUpdate_category_createdAt_idx" ON "PortalUpdate"("category", "createdAt");

-- CreateIndex
CREATE INDEX "PortalUpdate_isPublished_createdAt_idx" ON "PortalUpdate"("isPublished", "createdAt");

-- AddForeignKey
ALTER TABLE "PortalUpdate" ADD CONSTRAINT "PortalUpdate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
