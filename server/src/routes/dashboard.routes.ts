import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);
router.get('/stats', ReviewController.dashboardStats);

export default router;
