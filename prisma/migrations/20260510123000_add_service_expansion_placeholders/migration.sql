ALTER TABLE "Service"
ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'Certificates',
ADD COLUMN IF NOT EXISTS "isPlaceholder" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "placeholderDocuments" TEXT,
ADD COLUMN IF NOT EXISTS "expectedFeeNote" TEXT;

CREATE INDEX IF NOT EXISTS "Service_category_idx" ON "Service"("category");
CREATE INDEX IF NOT EXISTS "Service_isPlaceholder_idx" ON "Service"("isPlaceholder");
