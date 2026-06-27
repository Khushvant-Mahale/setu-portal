CREATE TABLE "FeeSplitSetting" (
    "id" TEXT NOT NULL,
    "adminPercent" DECIMAL(5,2) NOT NULL DEFAULT 100,
    "processorPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "agentPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeSplitSetting_pkey" PRIMARY KEY ("id")
);

INSERT INTO "FeeSplitSetting" ("id", "adminPercent", "processorPercent", "agentPercent", "updatedAt")
VALUES ('global', 100, 0, 0, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
