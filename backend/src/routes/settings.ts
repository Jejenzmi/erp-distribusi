import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import prisma from '../config/database';
import { successResponse, errorResponse } from '../utils/helpers';

const router = Router();
router.use(authenticate);

// GET /api/settings — ambil profil perusahaan + setting
router.get('/', async (req: any, res) => {
  try {
    // Ambil company pertama (HQ/Holding) milik user yang login
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        company: {
          include: { companySetting: true },
        },
      },
    });

    if (!user || !user.company) {
      return errorResponse(res, 'Data perusahaan tidak ditemukan', 404);
    }

    const company = user.company;

    // Jika belum ada settings, return default
    const settings = company.companySetting ?? {
      inventoryMethod: 'AVERAGE',
      currency: 'IDR',
      currencySymbol: 'Rp',
      fiscalYearStart: 1,
      timezone: 'Asia/Jakarta',
      language: 'id',
      website: null,
      bankName: null,
      bankAccount: null,
      bankBranch: null,
      bankSwift: null,
      siupNo: null,
      nibNo: null,
      tdpNo: null,
      invoicePrefix: 'INV',
      soPrefix: 'SO',
      poPrefix: 'PO',
      grPrefix: 'GR',
      lowStockThreshold: 10,
      taxRate: 11,
      enableMultiWarehouse: true,
      enableSerialNumber: false,
      enableBatchTracking: false,
      enableApprovalFlow: true,
      stampText: null,
      footerNote: null,
    };

    successResponse(res, { company, settings });
  } catch (err) {
    console.error(err);
    errorResponse(res, 'Gagal mengambil data pengaturan', 500);
  }
});

// PUT /api/settings — update profil perusahaan + setting
router.put('/', async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { companyId: true },
    });

    if (!user?.companyId) {
      return errorResponse(res, 'Data perusahaan tidak ditemukan', 404);
    }

    const companyId = user.companyId;

    const {
      // Company fields
      name, address, city, province, phone, email, taxId, logoUrl,
      // Settings fields
      inventoryMethod, currency, currencySymbol, fiscalYearStart, timezone, language,
      website, bankName, bankAccount, bankBranch, bankSwift,
      siupNo, nibNo, tdpNo,
      invoicePrefix, soPrefix, poPrefix, grPrefix,
      lowStockThreshold, taxRate,
      enableMultiWarehouse, enableSerialNumber, enableBatchTracking, enableApprovalFlow,
      stampText, footerNote,
    } = req.body;

    // Update company profile
    const updatedCompany = await prisma.company.update({
      where: { id: companyId },
      data: {
        ...(name && { name }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(province !== undefined && { province }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(taxId !== undefined && { taxId }),
        ...(logoUrl !== undefined && { logoUrl }),
      },
    });

    // Upsert settings
    const updatedSettings = await prisma.companySetting.upsert({
      where: { companyId },
      create: {
        companyId,
        inventoryMethod: inventoryMethod || 'AVERAGE',
        currency: currency || 'IDR',
        currencySymbol: currencySymbol || 'Rp',
        fiscalYearStart: fiscalYearStart ?? 1,
        timezone: timezone || 'Asia/Jakarta',
        language: language || 'id',
        website, bankName, bankAccount, bankBranch, bankSwift,
        siupNo, nibNo, tdpNo,
        invoicePrefix: invoicePrefix || 'INV',
        soPrefix: soPrefix || 'SO',
        poPrefix: poPrefix || 'PO',
        grPrefix: grPrefix || 'GR',
        lowStockThreshold: lowStockThreshold ?? 10,
        taxRate: taxRate ?? 11,
        enableMultiWarehouse: enableMultiWarehouse ?? true,
        enableSerialNumber: enableSerialNumber ?? false,
        enableBatchTracking: enableBatchTracking ?? false,
        enableApprovalFlow: enableApprovalFlow ?? true,
        stampText, footerNote,
      },
      update: {
        ...(inventoryMethod && { inventoryMethod }),
        ...(currency && { currency }),
        ...(currencySymbol && { currencySymbol }),
        ...(fiscalYearStart !== undefined && { fiscalYearStart }),
        ...(timezone && { timezone }),
        ...(language && { language }),
        ...(website !== undefined && { website }),
        ...(bankName !== undefined && { bankName }),
        ...(bankAccount !== undefined && { bankAccount }),
        ...(bankBranch !== undefined && { bankBranch }),
        ...(bankSwift !== undefined && { bankSwift }),
        ...(siupNo !== undefined && { siupNo }),
        ...(nibNo !== undefined && { nibNo }),
        ...(tdpNo !== undefined && { tdpNo }),
        ...(invoicePrefix && { invoicePrefix }),
        ...(soPrefix && { soPrefix }),
        ...(poPrefix && { poPrefix }),
        ...(grPrefix && { grPrefix }),
        ...(lowStockThreshold !== undefined && { lowStockThreshold }),
        ...(taxRate !== undefined && { taxRate }),
        ...(enableMultiWarehouse !== undefined && { enableMultiWarehouse }),
        ...(enableSerialNumber !== undefined && { enableSerialNumber }),
        ...(enableBatchTracking !== undefined && { enableBatchTracking }),
        ...(enableApprovalFlow !== undefined && { enableApprovalFlow }),
        ...(stampText !== undefined && { stampText }),
        ...(footerNote !== undefined && { footerNote }),
      },
    });

    successResponse(res, { company: updatedCompany, settings: updatedSettings }, 'Pengaturan berhasil disimpan');
  } catch (err) {
    console.error(err);
    errorResponse(res, 'Gagal menyimpan pengaturan', 500);
  }
});

// GET /api/settings/status — cek apakah setup wizard sudah selesai (tanpa auth)
router.get('/status', async (_req, res) => {
  try {
    const company = await prisma.company.findFirst({
      where: { isActive: true },
      include: { companySetting: true },
      orderBy: { createdAt: 'asc' },
    });
    const isSetupDone = !!(company?.companySetting);
    successResponse(res, { isSetupDone, companyName: company?.name || null });
  } catch {
    errorResponse(res, 'Gagal cek status setup', 500);
  }
});

// GET /api/settings/public — info perusahaan tanpa auth (untuk halaman login, footer, dll)
router.get('/public', async (_req, res) => {
  try {
    const company = await prisma.company.findFirst({
      where: { isActive: true },
      include: { companySetting: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!company) return errorResponse(res, 'Tidak ada data perusahaan', 404);
    successResponse(res, company);
  } catch {
    errorResponse(res, 'Gagal mengambil data', 500);
  }
});

export default router;
