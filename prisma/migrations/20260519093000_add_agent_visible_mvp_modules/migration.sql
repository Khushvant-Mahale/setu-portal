DO $$ BEGIN
  CREATE TYPE "CustomerDocumentType" AS ENUM (
    'AADHAAR_CARD',
    'PAN_CARD',
    'PHOTO',
    'SIGNATURE',
    'INCOME_CERTIFICATE',
    'CASTE_CERTIFICATE',
    'DOMICILE_CERTIFICATE',
    'NON_CREAMY_LAYER_CERTIFICATE',
    'RATION_CARD',
    'MARKSHEET',
    'LEAVING_CERTIFICATE',
    'OTHER'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "LoanEnquiryStatus" AS ENUM (
    'NEW',
    'DOCUMENTS_PENDING',
    'SUBMITTED',
    'APPROVED',
    'REJECTED',
    'DISBURSED',
    'CANCELLED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "AgentReminderType" AS ENUM (
    'BIRTHDAY',
    'FORM_FOLLOW_UP',
    'PAYMENT_FOLLOW_UP',
    'CERTIFICATE_EXPIRY',
    'LOAN_FOLLOW_UP',
    'GENERAL_TASK'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "AgentReminderStatus" AS ENUM (
    'PENDING',
    'COMPLETED',
    'CANCELLED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE "CustomerDocument" (
  "id" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "customerProfileId" TEXT NOT NULL,
  "documentType" "CustomerDocumentType" NOT NULL,
  "customType" TEXT,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "note" TEXT,
  "uploadedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CustomerDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LoanEnquiry" (
  "id" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "customerProfileId" TEXT,
  "customerName" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "loanAmount" DECIMAL(12,2) NOT NULL,
  "loanType" TEXT NOT NULL,
  "preferredProvider" TEXT NOT NULL,
  "requiredDocumentsStatus" TEXT NOT NULL,
  "followUpDate" TIMESTAMP(3),
  "status" "LoanEnquiryStatus" NOT NULL DEFAULT 'NEW',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "LoanEnquiry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AgentReminder" (
  "id" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "customerProfileId" TEXT,
  "title" TEXT NOT NULL,
  "customerName" TEXT,
  "mobile" TEXT,
  "reminderAt" TIMESTAMP(3) NOT NULL,
  "reminderTime" TEXT,
  "type" "AgentReminderType" NOT NULL,
  "notes" TEXT,
  "status" "AgentReminderStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AgentReminder_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerDocument_agentId_createdAt_idx" ON "CustomerDocument"("agentId", "createdAt");
CREATE INDEX "CustomerDocument_customerProfileId_documentType_idx" ON "CustomerDocument"("customerProfileId", "documentType");

CREATE INDEX "LoanEnquiry_agentId_status_idx" ON "LoanEnquiry"("agentId", "status");
CREATE INDEX "LoanEnquiry_agentId_followUpDate_idx" ON "LoanEnquiry"("agentId", "followUpDate");
CREATE INDEX "LoanEnquiry_mobile_idx" ON "LoanEnquiry"("mobile");

CREATE INDEX "AgentReminder_agentId_status_idx" ON "AgentReminder"("agentId", "status");
CREATE INDEX "AgentReminder_agentId_reminderAt_idx" ON "AgentReminder"("agentId", "reminderAt");
CREATE INDEX "AgentReminder_mobile_idx" ON "AgentReminder"("mobile");

ALTER TABLE "CustomerDocument" ADD CONSTRAINT "CustomerDocument_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CustomerDocument" ADD CONSTRAINT "CustomerDocument_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CustomerDocument" ADD CONSTRAINT "CustomerDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "LoanEnquiry" ADD CONSTRAINT "LoanEnquiry_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LoanEnquiry" ADD CONSTRAINT "LoanEnquiry_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AgentReminder" ADD CONSTRAINT "AgentReminder_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentReminder" ADD CONSTRAINT "AgentReminder_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
