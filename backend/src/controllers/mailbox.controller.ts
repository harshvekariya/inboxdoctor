import { Request, Response, NextFunction } from 'express';
import * as MailboxService from '../services/mailbox.service';
import {
  createMailboxSchema,
  mailboxIdParamSchema,
  sendDirectEmailSchema,
} from '../validators/mailbox.validator';
import { successResponse } from '../types/api.types';

export async function getAllMailboxes(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const mailboxes = await MailboxService.getAllMailboxes();
    res.json(successResponse(mailboxes));
  } catch (err) {
    next(err);
  }
}

export async function createMailbox(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, provider } = createMailboxSchema.parse(req.body);
    const mailbox = await MailboxService.createMailbox(email, provider);
    res.status(201).json(successResponse(mailbox, 'Mailbox created'));
  } catch (err) {
    next(err);
  }
}

export async function pauseMailbox(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = mailboxIdParamSchema.parse(req.params);
    const mailbox = await MailboxService.pauseMailbox(id);
    res.json(successResponse(mailbox, 'Mailbox paused'));
  } catch (err) {
    next(err);
  }
}

export async function resumeMailbox(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = mailboxIdParamSchema.parse(req.params);
    const mailbox = await MailboxService.resumeMailbox(id);
    res.json(successResponse(mailbox, 'Mailbox resumed'));
  } catch (err) {
    next(err);
  }
}

export async function getMailboxStats(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = mailboxIdParamSchema.parse(req.params);
    const stats = await MailboxService.getMailboxStats(id);
    res.json(successResponse(stats));
  } catch (err) {
    next(err);
  }
}

export async function getWarmupReport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = mailboxIdParamSchema.parse(req.params);
    const { generateWarmupReport } = await import('../services/warmupReport.service');
    const report = await generateWarmupReport(id);
    res.json(successResponse(report));
  } catch (err) {
    next(err);
  }
}

export async function sendDirectEmail(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id: mailboxId } = mailboxIdParamSchema.parse(req.params);
    const payload = sendDirectEmailSchema.parse(req.body);

    const { sendDirectEmail: sendDirectEmailService } = await import('../services/email/sendDirectEmail.service');
    const result = await sendDirectEmailService({
      mailboxId,
      ...payload,
    });

    res.json(successResponse(result, 'Email sent successfully'));
  } catch (err) {
    next(err);
  }
}
