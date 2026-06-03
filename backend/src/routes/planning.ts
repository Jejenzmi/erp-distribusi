import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { getReplenishment, getForecast, generatePR } from '../controllers/planningController';

const router = Router();
router.use(authenticate);

router.get('/replenishment', getReplenishment);
router.get('/forecast', getForecast);
router.post('/generate-pr', authorize('purchasing', 'create'), generatePR);

export default router;
