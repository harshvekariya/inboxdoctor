import { Request, Response, NextFunction } from 'express';
import { runHealthCheck } from '../health/healthChecker';
import { updateMailbox, getMailboxById } from '../services/mailbox.service';
import { successResponse } from '../types/api.types';
import { MailboxStatus } from '../models/mailbox.model';
import { z } from 'zod';

const healthCheckSchema = z.object({
  email: z.string().email(),
});

export async function healthCheck(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email } = healthCheckSchema.parse(req.body);
    const result = await runHealthCheck(email);
    res.json(successResponse(result, 'Health check completed'));
  } catch (err) {
    next(err);
  }
}

export async function refreshMailboxHealth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) throw new Error('Missing ID');

    const mailbox = await getMailboxById(id as string);
    const result = await runHealthCheck(mailbox.email);

    // If score is below 60, auto-pause / mark as PENDING
    const isPassing = result.score >= 60;
    const newStatus = isPassing ? mailbox.status : MailboxStatus.PENDING;

    const updated = await updateMailbox(id as string, {
      health: result,
      status: newStatus,
    });

    res.json(successResponse(updated, 'Mailbox health refreshed'));
  } catch (err) {
    next(err);
  }
}
