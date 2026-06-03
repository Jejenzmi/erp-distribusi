import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import {
  successResponse,
  errorResponse,
  getPaginationParams,
  buildPaginationMeta,
} from '../utils/helpers';

// GET /api/products
export const getProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, categoryId, brandId, status, familyId } = req.query;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { code: { contains: String(search), mode: 'insensitive' } },
        { barcode: { contains: String(search), mode: 'insensitive' } },
      ];
    }
    if (categoryId) where.categoryId = String(categoryId);
    if (brandId) where.brandId = String(brandId);
    if (status) where.status = String(status);
    if (familyId) where.productCategory = { familyId: String(familyId) };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          productCategory: { include: { productFamily: true } },
          brand: true,
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    successResponse(
      res,
      products,
      'Data produk berhasil diambil',
      200,
      buildPaginationMeta(total, page, limit)
    );
  } catch (error) {
    errorResponse(res, 'Gagal mengambil data produk', 500);
  }
};

// GET /api/products/:id
export const getProductById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: String(req.params.id) },
      include: {
        productCategory: { include: { productFamily: true } },
        brand: true,
        ProductUom: {
          include: { units_of_measure_product_uom_uomIdTounits_of_measure: { select: { id: true, code: true, name: true } } },
        },
        ReorderPoint: { include: { company: true } },
      },
    });

    if (!product) {
      errorResponse(res, 'Produk tidak ditemukan', 404);
      return;
    }

    successResponse(res, product);
  } catch {
    errorResponse(res, 'Gagal mengambil data produk', 500);
  }
};

// POST /api/products
export const createProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = req.body;

    const existing = await prisma.product.findFirst({
      where: { OR: [{ code: data.code }, ...(data.barcode ? [{ barcode: data.barcode }] : [])] },
    });

    if (existing) {
      errorResponse(res, 'Kode atau barcode produk sudah digunakan', 400);
      return;
    }

    const product = await prisma.product.create({ data });
    successResponse(res, product, 'Produk berhasil dibuat', 201);
  } catch (error) {
    errorResponse(res, 'Gagal membuat produk', 500);
  }
};

// PUT /api/products/:id
export const updateProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const product = await prisma.product.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    successResponse(res, product, 'Produk berhasil diperbarui');
  } catch {
    errorResponse(res, 'Gagal memperbarui produk', 500);
  }
};

// GET /api/products/:id/stock
export const getProductStock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId } = req.query;
    const where: Record<string, unknown> = { productId: String(req.params.id) };
    if (warehouseId) where.warehouseId = String(warehouseId);

    const stocks = await prisma.stock.findMany({
      where,
      include: {
        warehouse: { select: { id: true, name: true, code: true } },
        warehouseZone: { select: { id: true, name: true, code: true } },
        bin: { select: { id: true, code: true } },
        batch: true,
      },
    });

    const totalAvailable = stocks
      .filter((s) => s.status === 'AVAILABLE')
      .reduce((sum, s) => sum + s.quantity, 0);

    successResponse(res, { stocks, totalAvailable });
  } catch {
    errorResponse(res, 'Gagal mengambil data stok produk', 500);
  }
};

// =============================================
// SATUAN JUAL (ProductUom)
// =============================================

// POST /api/products/:id/uom  body: { uomId, conversionFactor, barcode?, isActive? }
export const addProductUom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const productId = String(req.params.id);
    const { uomId, conversionFactor, barcode, isActive } = req.body;

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { baseUoMId: true } });
    if (!product) { errorResponse(res, 'Produk tidak ditemukan', 404); return; }
    if (!uomId || !conversionFactor || Number(conversionFactor) <= 0) {
      errorResponse(res, 'Satuan dan faktor konversi (> 0) wajib diisi', 400); return;
    }
    if (uomId === product.baseUoMId) {
      errorResponse(res, 'Satuan dasar tidak perlu ditambahkan (faktor selalu 1)', 400); return;
    }

    const existing = await prisma.productUom.findUnique({ where: { productId_uomId: { productId, uomId } } });
    if (existing) { errorResponse(res, 'Satuan ini sudah terdaftar untuk produk', 400); return; }

    const created = await prisma.productUom.create({
      data: {
        productId,
        uomId,
        baseUomId: product.baseUoMId,
        conversionFactor: Number(conversionFactor),
        barcode: barcode || null,
        isActive: isActive ?? true,
      },
      include: { units_of_measure_product_uom_uomIdTounits_of_measure: { select: { id: true, code: true, name: true } } },
    });
    successResponse(res, created, 'Satuan jual ditambahkan', 201);
  } catch {
    errorResponse(res, 'Gagal menambah satuan jual', 500);
  }
};

// PUT /api/products/uom/:uomRowId  body: { conversionFactor?, barcode?, isActive? }
export const updateProductUom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversionFactor, barcode, isActive } = req.body;
    if (conversionFactor != null && Number(conversionFactor) <= 0) {
      errorResponse(res, 'Faktor konversi harus > 0', 400); return;
    }
    const updated = await prisma.productUom.update({
      where: { id: String(req.params.uomRowId) },
      data: {
        ...(conversionFactor != null ? { conversionFactor: Number(conversionFactor) } : {}),
        ...(barcode !== undefined ? { barcode: barcode || null } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
      include: { units_of_measure_product_uom_uomIdTounits_of_measure: { select: { id: true, code: true, name: true } } },
    });
    successResponse(res, updated, 'Satuan jual diperbarui');
  } catch {
    errorResponse(res, 'Gagal memperbarui satuan jual', 500);
  }
};

// DELETE /api/products/uom/:uomRowId
export const deleteProductUom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await prisma.productUom.delete({ where: { id: String(req.params.uomRowId) } });
    successResponse(res, null, 'Satuan jual dihapus');
  } catch {
    errorResponse(res, 'Gagal menghapus satuan jual', 500);
  }
};

// GET /api/products/categories
export const getCategories = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const categories = await prisma.productCategory.findMany({
      include: { productFamily: true, other_product_categories: true },
      where: { parentId: null },
      orderBy: { name: 'asc' },
    });
    successResponse(res, categories);
  } catch {
    errorResponse(res, 'Gagal mengambil data kategori', 500);
  }
};

// GET /api/products/families
export const getFamilies = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const families = await prisma.productFamily.findMany({
      include: { ProductCategory: true },
      orderBy: { name: 'asc' },
    });
    successResponse(res, families);
  } catch {
    errorResponse(res, 'Gagal mengambil data rumpun', 500);
  }
};

// GET /api/products/brands
export const getBrands = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    successResponse(res, brands);
  } catch {
    errorResponse(res, 'Gagal mengambil data merek', 500);
  }
};
