-- CreateEnum
CREATE TYPE "InventoryMethod" AS ENUM ('FIFO', 'LIFO', 'AVERAGE');

-- CreateTable
CREATE TABLE "company_settings" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "inventoryMethod" "InventoryMethod" NOT NULL DEFAULT 'AVERAGE',
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "currencySymbol" TEXT NOT NULL DEFAULT 'Rp',
    "fiscalYearStart" INTEGER NOT NULL DEFAULT 1,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    "language" TEXT NOT NULL DEFAULT 'id',
    "website" TEXT,
    "bankName" TEXT,
    "bankAccount" TEXT,
    "bankBranch" TEXT,
    "bankSwift" TEXT,
    "siupNo" TEXT,
    "nibNo" TEXT,
    "tdpNo" TEXT,
    "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
    "soPrefix" TEXT NOT NULL DEFAULT 'SO',
    "poPrefix" TEXT NOT NULL DEFAULT 'PO',
    "grPrefix" TEXT NOT NULL DEFAULT 'GR',
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 10,
    "taxRate" DOUBLE PRECISION NOT NULL DEFAULT 11,
    "enableMultiWarehouse" BOOLEAN NOT NULL DEFAULT true,
    "enableSerialNumber" BOOLEAN NOT NULL DEFAULT false,
    "enableBatchTracking" BOOLEAN NOT NULL DEFAULT false,
    "enableApprovalFlow" BOOLEAN NOT NULL DEFAULT true,
    "stampText" TEXT,
    "footerNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "company_settings_companyId_key" ON "company_settings"("companyId");

-- AddForeignKey
ALTER TABLE "company_settings" ADD CONSTRAINT "company_settings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
