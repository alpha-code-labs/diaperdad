-- CreateEnum
CREATE TYPE "GroupVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- AlterTable: add new columns
ALTER TABLE "Group" ADD COLUMN "guidelines" TEXT;
ALTER TABLE "Group" ADD COLUMN "visibility" "GroupVisibility" NOT NULL DEFAULT 'PUBLIC';

-- ownerId: add as nullable first, backfill, then make NOT NULL
ALTER TABLE "Group" ADD COLUMN "ownerId" TEXT;

-- Backfill: set ownerId to the first ADMIN member of each group (if any),
-- otherwise the first member. Groups with no members get NULL (handled below).
UPDATE "Group" g
SET "ownerId" = (
  SELECT gm."userId"
  FROM "GroupMembership" gm
  WHERE gm."groupId" = g."id"
  ORDER BY
    CASE WHEN gm."role" = 'ADMIN' THEN 0 ELSE 1 END,
    gm."joinedAt" ASC
  LIMIT 1
);

-- For any groups with no members, assign the first user in the system
UPDATE "Group"
SET "ownerId" = (SELECT "id" FROM "User" ORDER BY "createdAt" ASC LIMIT 1)
WHERE "ownerId" IS NULL;

-- Now make it NOT NULL
ALTER TABLE "Group" ALTER COLUMN "ownerId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "Group_ownerId_idx" ON "Group"("ownerId");
CREATE INDEX "Group_visibility_idx" ON "Group"("visibility");
