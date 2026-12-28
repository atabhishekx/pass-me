import { Router } from 'express';
import { registerForFreeEvent } from '../controllers/registrationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/free', registerForFreeEvent);

export default router;
