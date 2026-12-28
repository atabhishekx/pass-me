import { Router } from 'express';
import {
  createPaymentOrder,
  markPaymentFailed,
  verifyPayment,
} from '../controllers/registrationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.post('/fail', markPaymentFailed);

export default router;
