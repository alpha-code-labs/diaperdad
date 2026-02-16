-- AlterTable
ALTER TABLE "Post" ADD COLUMN "pinnedAt" TIMESTAMP(3);

-- Backfill: set pinnedAt for already-pinned posts
UPDATE "Post" SET "pinnedAt" = "createdAt" WHERE "isPinned" = true AND "pinnedAt" IS NULL;
