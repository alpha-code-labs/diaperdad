-- AlterTable
ALTER TABLE "Comment" ADD COLUMN "downvoteCount" INTEGER NOT NULL DEFAULT 0;

-- Backfill: count existing DOWN votes per comment
UPDATE "Comment" c
SET "downvoteCount" = (
  SELECT COUNT(*) FROM "Vote" v
  WHERE v."commentId" = c."id" AND v."type" = 'DOWN'
);
