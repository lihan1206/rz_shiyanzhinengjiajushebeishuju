CREATE TYPE "DeviceKind" AS ENUM ('LIGHT', 'SOCKET', 'SENSOR', 'LOCK', 'CLIMATE');
CREATE TYPE "PowerMode" AS ENUM ('ON', 'OFF');
CREATE TYPE "LockMode" AS ENUM ('LOCKED', 'UNLOCKED');
CREATE TYPE "ActionState" AS ENUM ('DONE');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "account" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Device" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "serialNo" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "kind" "DeviceKind" NOT NULL,
  "area" TEXT,
  "online" BOOLEAN NOT NULL DEFAULT true,
  "powerMode" "PowerMode",
  "lockMode" "LockMode",
  "currentTemp" DOUBLE PRECISION,
  "currentHumidity" DOUBLE PRECISION,
  "targetTemp" DOUBLE PRECISION,
  "batteryPct" INTEGER,
  "lastBeatAt" TIMESTAMP(3),
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeviceRecord" (
  "id" TEXT NOT NULL,
  "deviceId" TEXT NOT NULL,
  "powerMode" "PowerMode",
  "currentTemp" DOUBLE PRECISION,
  "currentHumidity" DOUBLE PRECISION,
  "batteryPct" INTEGER,
  "mark" TEXT,
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeviceRecord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeviceAction" (
  "id" TEXT NOT NULL,
  "deviceId" TEXT NOT NULL,
  "actionText" TEXT NOT NULL,
  "resultText" TEXT NOT NULL,
  "state" "ActionState" NOT NULL DEFAULT 'DONE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeviceAction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_account_key" ON "User"("account");
CREATE UNIQUE INDEX "Device_serialNo_key" ON "Device"("serialNo");
CREATE INDEX "Device_ownerId_kind_idx" ON "Device"("ownerId", "kind");
CREATE INDEX "DeviceRecord_deviceId_capturedAt_idx" ON "DeviceRecord"("deviceId", "capturedAt");
CREATE INDEX "DeviceAction_deviceId_createdAt_idx" ON "DeviceAction"("deviceId", "createdAt");

ALTER TABLE "Device"
ADD CONSTRAINT "Device_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DeviceRecord"
ADD CONSTRAINT "DeviceRecord_deviceId_fkey"
FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DeviceAction"
ADD CONSTRAINT "DeviceAction_deviceId_fkey"
FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
