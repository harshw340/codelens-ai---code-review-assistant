import { Router } from 'express';
import { z } from 'zod';
import { ProjectController } from '../controllers/project.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import {
  createProjectSchema,
  objectIdSchema,
  updateProjectSchema,
} from '../utils/validators.js';

const router = Router();
const idParamSchema = z.object({ id: objectIdSchema });

router.use(authMiddleware);

router.get('/', ProjectController.list);
router.post('/', validateBody(createProjectSchema), ProjectController.create);
router.get('/:id', validateParams(idParamSchema), ProjectController.getById);
router.put(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateProjectSchema),
  ProjectController.update
);
router.delete('/:id', validateParams(idParamSchema), ProjectController.remove);

export default router;
