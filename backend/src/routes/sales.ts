import { Router } from 'express';
import {
  getSalesOrders, getSalesOrderById, createSalesOrder,
  confirmSalesOrder, cancelSalesOrder,
  getCustomers, createCustomer,
  getInvoices, getARAging,
} from '../controllers/salesController';
import { resolvePriceEndpoint } from '../controllers/pricingController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/resolve-price', resolvePriceEndpoint);
router.get('/orders', getSalesOrders);
router.get('/orders/:id', getSalesOrderById);
router.post('/orders', authorize('sales', 'create'), createSalesOrder);
router.patch('/orders/:id/confirm', authorize('sales', 'edit'), confirmSalesOrder);
router.patch('/orders/:id/cancel', authorize('sales', 'edit'), cancelSalesOrder);

router.get('/customers', getCustomers);
router.post('/customers', authorize('sales', 'create'), createCustomer);

router.get('/invoices', getInvoices);
router.get('/ar-aging', getARAging);

export default router;
