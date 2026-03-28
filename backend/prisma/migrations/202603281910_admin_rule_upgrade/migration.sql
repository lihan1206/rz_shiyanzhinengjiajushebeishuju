CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OPERATOR');
CREATE TYPE "RuleTrigger" AS ENUM ('DEVICE_OFFLINE', 'LOW_BATTERY', 'TEMP_HIGH', 'HUMIDITY_HIGH');
CREATE TYPE "RuleAction" AS ENUM ('TURN_ON', 'TURN_OFF', 'LOCK', 'UNLOCK', 'SET_TEMPERATURE');

ALTER TABLE "User"
ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'OPERATOR';

CREATE TABLE "LinkRule" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "sourceDeviceId" TEXT,
  "targetDeviceId" TEXT NOT NULL,
  "triggerType" "RuleTrigger" NOT NULL,
  "threshold" DOUBLE PRECISION,
  "actionType" "RuleAction" NOT NULL,
  "actionValue" DOUBLE PRECISION,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LinkRule_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LinkRule_ownerId_enabled_idx" ON "LinkRule"("ownerId", "enabled");
CREATE INDEX "LinkRule_targetDeviceId_triggerType_idx" ON "LinkRule"("targetDeviceId", "triggerType");

ALTER TABLE "LinkRule"
ADD CONSTRAINT "LinkRule_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LinkRule"
ADD CONSTRAINT "LinkRule_sourceDeviceId_fkey"
FOREIGN KEY ("sourceDeviceId") REFERENCES "Device"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "LinkRule"
ADD CONSTRAINT "LinkRule_targetDeviceId_fkey"
FOREIGN KEY ("targetDeviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
