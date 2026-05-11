DROP INDEX IF EXISTS "Service_isPlaceholder_idx";
DROP INDEX IF EXISTS "Service_category_idx";

ALTER TABLE "Service"
DROP COLUMN IF EXISTS "expectedFeeNote",
DROP COLUMN IF EXISTS "placeholderDocuments",
DROP COLUMN IF EXISTS "isPlaceholder",
DROP COLUMN IF EXISTS "category";
