-- AlterTable
ALTER TABLE "Pallet" ADD COLUMN     "solicitudId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Pallet_solicitudId_key" ON "Pallet"("solicitudId");
