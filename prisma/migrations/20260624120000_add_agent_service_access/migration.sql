CREATE TABLE "AgentServiceAccess" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "grantedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AgentServiceAccess_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AgentServiceAccess_userId_serviceId_key" ON "AgentServiceAccess"("userId", "serviceId");
CREATE INDEX "AgentServiceAccess_userId_idx" ON "AgentServiceAccess"("userId");
CREATE INDEX "AgentServiceAccess_serviceId_idx" ON "AgentServiceAccess"("serviceId");

ALTER TABLE "AgentServiceAccess"
  ADD CONSTRAINT "AgentServiceAccess_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AgentServiceAccess"
  ADD CONSTRAINT "AgentServiceAccess_serviceId_fkey"
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AgentServiceAccess"
  ADD CONSTRAINT "AgentServiceAccess_grantedById_fkey"
  FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;