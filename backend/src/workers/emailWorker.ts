import { jobQueue } from '../utils/jobQueue';
import { rateLimiter } from '../utils/rateLimiter';
import { logger } from '../utils/logger';
import { sendEmail, SendEmailPayload } from '../services/email.service';

/**
 * Worker handler for email dispatching.
 * STEP 3 — Integrate with Job Queue
 */
jobQueue.registerHandler<SendEmailPayload>('sendEmailJob', async (job) => {
  const { mailboxId, dailyTarget } = job.payload;

  logger.debug(`Processing sendEmailJob for mailbox ${mailboxId}`, { jobId: job.id });

  // STEP 8 & 17: Per-Mailbox Rate Limiting enforcement
  if (!rateLimiter.canSend(mailboxId, dailyTarget)) {
    throw new Error(`Rate limit exceeded for ${mailboxId} (Target: ${dailyTarget})`);
  }

  // Simulate remote operation delay (human-like)
  await new Promise((res) => setTimeout(res, 800 + Math.random() * 400));

  // STEP 1 & 3: Delegate to Email Service
  const result = await sendEmail(job);

  if (!result.success) {
    // STEP 9: Failure Handling is handled by JobQueue retry logic if we throw
    // But we might want to log the specific reason first
    logger.warn(`Email simulation reported failure: ${result.error}`, { jobId: job.id, mailboxId });
    throw new Error(result.error || 'Simulated delivery failure');
  }

  // Success 
  rateLimiter.increment(mailboxId);
  
  logger.info(`Email successfully simulated as sent`, {
    jobId: job.id,
    mailboxId,
    sentAt: result.sentAt,
  });
});
