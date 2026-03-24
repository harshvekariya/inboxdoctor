import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware';
import * as MailboxController from '../controllers/mailbox.controller';

const router = Router();

// All mailbox routes require auth
router.use(authMiddleware);

// GET  /api/mailboxes
router.get('/', MailboxController.getAllMailboxes);

// POST /api/mailboxes
router.post('/', MailboxController.createMailbox);

// POST /api/mailboxes/:id/pause
router.post('/:id/pause', MailboxController.pauseMailbox);

// POST /api/mailboxes/:id/resume
router.post('/:id/resume', MailboxController.resumeMailbox);

// GET  /api/mailboxes/:id/stats
router.get('/:id/stats', MailboxController.getMailboxStats);

// GET  /api/mailboxes/:id/warmup-report
router.get('/:id/warmup-report', MailboxController.getWarmupReport);

// POST /api/mailboxes/:id/send-direct
router.post('/:id/send-direct', MailboxController.sendDirectEmail);

export default router;
