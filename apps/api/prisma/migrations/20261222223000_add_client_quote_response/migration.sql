-- AlterTable
ALTER TABLE "RepairQuote" ADD COLUMN     "respondedByClient" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "RepairStatusHistory" ADD COLUMN     "changedByClient" BOOLEAN NOT NULL DEFAULT false;
