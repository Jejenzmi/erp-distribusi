import { Router } from 'express';
import {
  getVendors, createVendor,
  getPurchaseReqs, createPurchaseReq, approvePurchaseReq,
  getPurchaseOrders, getPurchaseOrderById, createPurchaseOrder, approvePurchaseOrder,
  createGoodsReceipt,
  getReorderPoints, checkReorderPoints,
} from '../controllers/purchasingController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/vendors', getVendors);
router.post('/vendors', authorize('purchasing', 'create'), createVendor);

router.get('/requisitions', getPurchaseReqs);
router.post('/requisitions', authorize('purchasing', 'create'), createPurchaseReq);
router.patch('/requisitions/:id/approve', authorize('purchasing', 'approve'), approvePurchaseReq);

router.get('/orders', getPurchaseOrders);
router.get('/orders/:id', getPurchaseOrderById);
router.post('/orders', authorize('purchasing', 'create'), createPurchaseOrder);
router.patch('/orders/:id/approve', authorize('purchasing', 'approve'), approvePurchaseOrder);

router.post('/receipts', authorize('purchasing', 'create'), createGoodsReceipt);

router.get('/reorder-points', getReorderPoints);
router.post('/reorder-points/check', authorize('purchasing', 'create'), checkReorderPoints);

export default router;
