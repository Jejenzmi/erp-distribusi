import { Router } from 'express';
import {
  getDashboard,
  getInventoryValuation,
  getSlowMovingReport,
  getStockTurnover,
} from '../controllers/reportController';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/inventory-valuation', getInventoryValuation);
router.get('/slow-moving', getSlowMovingReport);
router.get('/stock-turnover', getStockTurnover);

export default router;
