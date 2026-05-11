-- CreateEnum
CREATE TYPE "CustomerPaymentEntryType" AS ENUM ('RECEIVED', 'PENDING', 'ADJUSTMENT');

-- AlterTable
ALTER TABLE "CustomerPayment" ADD COLUMN     "entryType" "CustomerPaymentEntryType" NOT NULL DEFAULT 'RECEIVED';
