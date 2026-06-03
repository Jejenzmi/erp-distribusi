import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  getLocations, createZone, createRack, createBin,
  getPutawayList, assignBin, getPickingList, getQcList, setQc,
} from '../controllers/wmsController';

const router = Router();
router.use(authenticate);

router.get('/locations', getLocations);
router.post('/zones', authorize('inventory', 'create'), createZone);
router.post('/racks', authorize('inventory', 'create'), createRack);
router.post('/bins', authorize('inventory', 'create'), createBin);

router.get('/putaway', getPutawayList);
router.post('/putaway', authorize('inventory', 'edit'), assignBin);
router.get('/picking/:doId', getPickingList);

router.get('/qc', getQcList);
router.post('/qc/:grItemId', authorize('inventory', 'edit'), setQc);

export default router;
