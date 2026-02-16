-- AlterTable
ALTER TABLE "Post" ADD COLUMN "downvoteCount" INTEGER NOT NULL DEFAULT 0;

-- Backfill: count existing DOWN votes per post
UPDATE "Post" p
SET "downvoteCount" = (
  SELECT COUNT(*) FROM "Vote" v
  WHERE v."postId" = p."id" AND v."type" = 'DOWN'
);
