import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware';
import * as HealthController from '../controllers/health.controller';

const router = Router();

router.use(authMiddleware);

// POST /api/health-check
router.post('/health-check', HealthController.healthCheck);

// POST /api/mailboxes/:id/refresh-health
router.post('/mailboxes/:id/refresh-health', HealthController.refreshMailboxHealth);

export default router;
