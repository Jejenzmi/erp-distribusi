import { Router } from 'express';
import {
  getTrips, createTrip, startTrip,
  getDeliveryOrders, createDeliveryOrder,
  createPOD,
  getVehicles, getDrivers,
} from '../controllers/logisticsController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/trips', getTrips);
router.post('/trips', authorize('logistics', 'create'), createTrip);
router.patch('/trips/:id/start', authorize('logistics', 'edit'), startTrip);

router.get('/delivery-orders', getDeliveryOrders);
router.post('/delivery-orders', authorize('logistics', 'create'), createDeliveryOrder);
router.post('/delivery-orders/:id/pod', authorize('logistics', 'edit'), createPOD);

router.get('/vehicles', getVehicles);
router.get('/drivers', getDrivers);

export default router;
