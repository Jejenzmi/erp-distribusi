import { Router } from 'express';
import {
  getStocks, getStockMovements,
  getTransfers, createTransfer, approveTransfer,
  getCycleCounts, createCycleCount,
  getExpiryAlerts, scanExpiryAlerts,
  createAdjustment,
} from '../controllers/inventoryController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/stocks', getStocks);
router.get('/movements', getStockMovements);

router.get('/transfers', getTransfers);
router.post('/transfers', authorize('inventory', 'create'), createTransfer);
router.patch('/transfers/:id/approve', authorize('inventory', 'approve'), approveTransfer);

router.get('/cycle-counts', getCycleCounts);
router.post('/cycle-counts', authorize('inventory', 'create'), createCycleCount);

router.get('/expiry-alerts', getExpiryAlerts);
router.post('/expiry-alerts/scan', authorize('inventory', 'create'), scanExpiryAlerts);

router.post('/adjustments', authorize('inventory', 'create'), createAdjustment);

export default router;
