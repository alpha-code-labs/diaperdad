-- AlterTable: make categoryId optional on Review
ALTER TABLE "Review" ALTER COLUMN "categoryId" DROP NOT NULL;
