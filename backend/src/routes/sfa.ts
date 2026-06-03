import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  listSalesmen, createSalesman, updateSalesman,
  upsertTarget, getPerformance, listVisits, createVisit,
} from '../controllers/sfaController';

const router = Router();
router.use(authenticate);

router.get('/salesmen', listSalesmen);
router.post('/salesmen', authorize('sales', 'create'), createSalesman);
router.put('/salesmen/:id', authorize('sales', 'edit'), updateSalesman);
router.post('/targets', authorize('sales', 'edit'), upsertTarget);
router.get('/performance', getPerformance);
router.get('/visits', listVisits);
router.post('/visits', authorize('sales', 'create'), createVisit);

export default router;
