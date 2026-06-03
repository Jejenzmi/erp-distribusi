import { Router } from 'express';
import {
  getReturns, getReturnById, createReturn,
  approveReturn, rejectReturn, receiveReturn,
} from '../controllers/returnController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', getReturns);
router.get('/:id', getReturnById);
router.post('/', authorize('returns', 'create'), createReturn);
router.patch('/:id/approve', authorize('returns', 'approve'), approveReturn);
router.patch('/:id/reject', authorize('returns', 'edit'), rejectReturn);
router.patch('/:id/receive', authorize('returns', 'edit'), receiveReturn);

export default router;
