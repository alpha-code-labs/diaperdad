-- CreateEnum
CREATE TYPE "AvatarType" AS ENUM ('UPLOAD', 'SVG', 'GOOGLE', 'INITIAL');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "avatarType" "AvatarType" NOT NULL DEFAULT 'INITIAL';
ALTER TABLE "User" ADD COLUMN "avatarSvgKey" TEXT;

-- Backfill: SVG presets
UPDATE "User" SET "avatarType" = 'SVG',
  "avatarSvgKey" = REPLACE(REPLACE("avatarUrl", '/avatars/', ''), '.svg', '')
  WHERE "avatarUrl" LIKE '/avatars/%.svg';

-- Backfill: Google users with external URL
UPDATE "User" SET "avatarType" = 'GOOGLE'
  WHERE "avatarUrl" LIKE 'http%' AND "googleId" IS NOT NULL;
