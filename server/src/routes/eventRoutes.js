import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { uploadBanner } from '../middleware/upload.js';

const router = Router();

// Public routes
router.get('/', getEvents);
router.get('/:id', getEventById);

// Admin-only routes
router.post('/', protect, authorizeRoles('admin'), uploadBanner, createEvent);
router.put('/:id', protect, authorizeRoles('admin'), uploadBanner, updateEvent);
router.delete('/:id', protect, authorizeRoles('admin'), deleteEvent);

export default router;
