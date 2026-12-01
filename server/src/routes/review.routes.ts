import { Router } from 'express';
import { z } from 'zod';
import { ReviewController } from '../controllers/review.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { reviewRateLimiter } from '../middleware/rateLimit.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { createReviewSchema, objectIdSchema } from '../utils/validators.js';

const router = Router();
const idParamSchema = z.object({ id: objectIdSchema });

router.use(authMiddleware);

router.post('/', reviewRateLimiter, validateBody(createReviewSchema), ReviewController.create);
router.get('/', ReviewController.list);
router.get('/:id', validateParams(idParamSchema), ReviewController.getById);
router.delete('/:id', validateParams(idParamSchema), ReviewController.remove);

export default router;
