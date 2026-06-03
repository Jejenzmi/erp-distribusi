import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  listPricingMatrices, createPricingMatrix,
  listContracts, createContract,
  listPromotions, createPromotion,
} from '../controllers/pricingController';

const router = Router();
router.use(authenticate);

router.get('/matrices', listPricingMatrices);
router.post('/matrices', authorize('sales', 'create'), createPricingMatrix);
router.get('/contracts', listContracts);
router.post('/contracts', authorize('sales', 'create'), createContract);
router.get('/promotions', listPromotions);
router.post('/promotions', authorize('sales', 'create'), createPromotion);

export default router;
