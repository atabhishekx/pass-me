import { Router } from 'express';
import {
  checkInTicket,
  getAllRegistrations,
  getDashboardStats,
  releaseExpired,
  verifyTicketByBody,
  verifyTicketByParam,
} from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';

const router = Router();

// Every admin endpoint requires a valid JWT AND admin role
router.use(protect, authorizeRoles('admin'));

router.get('/stats', getDashboardStats);
router.get('/registrations', getAllRegistrations);
router.get('/tickets/verify/:ticketCode', verifyTicketByParam);
router.post('/tickets/verify', verifyTicketByBody);
router.post('/tickets/check-in', checkInTicket);
router.post('/reservations/release-expired', releaseExpired);

export default router;
