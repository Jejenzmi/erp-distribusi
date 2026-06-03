import { Router } from 'express';
import authRoutes from './auth';
import productRoutes from './product';
import inventoryRoutes from './inventory';
import salesRoutes from './sales';
import purchasingRoutes from './purchasing';
import logisticsRoutes from './logistics';
import reportRoutes from './report';
import masterRoutes from './master';
import financeRoutes from './finance';
import settingsRoutes from './settings';
import returnRoutes from './return';
import pricingRoutes from './pricing';
import sfaRoutes from './sfa';
import planningRoutes from './planning';
import wmsRoutes from './wms';
import extrasRoutes from './extras';

const router = Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/sales', salesRoutes);
router.use('/purchasing', purchasingRoutes);
router.use('/logistics', logisticsRoutes);
router.use('/reports', reportRoutes);
router.use('/master', masterRoutes);
router.use('/finance', financeRoutes);
router.use('/settings', settingsRoutes);
router.use('/returns', returnRoutes);
router.use('/pricing', pricingRoutes);
router.use('/sfa', sfaRoutes);
router.use('/planning', planningRoutes);
router.use('/wms', wmsRoutes);
router.use('/', extrasRoutes);

export default router;
