import { Router } from 'express';
import {
  cancelEnrollment,
  getMyTickets,
  getTicketByCode,
  resendTicketEmail,
} from '../controllers/registrationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/my', getMyTickets);
router.get('/:ticketCode', getTicketByCode);
router.post('/:ticketCode/email', resendTicketEmail);
router.post('/:ticketCode/cancel', cancelEnrollment);

export default router;
