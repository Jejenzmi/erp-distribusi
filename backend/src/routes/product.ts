import { Router } from 'express';
import {
  getProducts, getProductById, createProduct, updateProduct,
  getProductStock, getCategories, getFamilies, getBrands,
  addProductUom, updateProductUom, deleteProductUom,
} from '../controllers/productController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/families', getFamilies);
router.get('/brands', getBrands);
router.get('/:id', getProductById);
router.get('/:id/stock', getProductStock);
router.post('/', authorize('products', 'create'), createProduct);
router.put('/:id', authorize('products', 'edit'), updateProduct);

// Satuan jual (ProductUom) — action 'edit' (sesuai permission yang ada di sistem)
router.post('/:id/uom', authorize('products', 'edit'), addProductUom);
router.put('/uom/:uomRowId', authorize('products', 'edit'), updateProductUom);
router.delete('/uom/:uomRowId', authorize('products', 'edit'), deleteProductUom);

export default router;
