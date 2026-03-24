import { v4 as uuidv4 } from 'uuid';
import { readStore, writeStore } from '../utils/dataStore';
import {
  Mailbox,
  MailboxStatus,
  Provider,
  MailboxStats,
} from '../models/mailbox.model';
import { HttpError } from '../middlewares/errorHandler';
import { getDailyTarget } from '../warmup/warmup.algorithm';
import { runHealthCheck } from '../health/healthChecker';

function emptyStats(): MailboxStats {
  return { sent: 0, received: 0, bounces: 0, opens: 0, replies: 0 };
}

export async function getAllMailboxes(): Promise<Mailbox[]> {
  const store = await readStore();
  return store.mailboxes;
}

export async function getMailboxById(id: string): Promise<Mailbox> {
  const store = await readStore();
  const mailbox = store.mailboxes.find((m) => m.id === id);
  if (!mailbox) throw new HttpError(`Mailbox with id '${id}' not found`, 404);
  return mailbox;
}

export async function createMailbox(
  email: string,
  provider: Provider,
): Promise<Mailbox> {
  const store = await readStore();
  const existing = store.mailboxes.find((m) => m.email === email);
  if (existing) throw new HttpError(`Mailbox '${email}' already exists`, 409);

  const now = new Date().toISOString();

  const result = await runHealthCheck(email);

  // If score is below 60, auto-pause / mark as PENDING
  const isPassing = result.score >= 60;
  const status = isPassing ? MailboxStatus.ACTIVE : MailboxStatus.PENDING;

  const newMailbox: Mailbox = {
    id: uuidv4(),
    email,
    provider,
    status,
    dayNumber: 1,
    dailyTarget: getDailyTarget(1, provider),
    stats: emptyStats(),
    activity: [],
    health: result,
    warmupPairs: [],
    createdAt: now,
    updatedAt: now,
  };

  await writeStore((s) => ({
    ...s,
    mailboxes: [...s.mailboxes, newMailbox],
  }));

  return newMailbox;
}

export async function pauseMailbox(id: string): Promise<Mailbox> {
  const mailbox = await getMailboxById(id);
  if (mailbox.status === MailboxStatus.PAUSED) {
    throw new HttpError('Mailbox is already paused', 400);
  }

  const updated: Mailbox = {
    ...mailbox,
    status: MailboxStatus.PAUSED,
    updatedAt: new Date().toISOString(),
  };

  await writeStore((s) => ({
    ...s,
    mailboxes: s.mailboxes.map((m) => (m.id === id ? updated : m)),
  }));

  return updated;
}

export async function resumeMailbox(id: string): Promise<Mailbox> {
  const mailbox = await getMailboxById(id);
  if (mailbox.status === MailboxStatus.ACTIVE) {
    throw new HttpError('Mailbox is already active', 400);
  }

  const updated: Mailbox = {
    ...mailbox,
    status: MailboxStatus.ACTIVE,
    updatedAt: new Date().toISOString(),
  };

  await writeStore((s) => ({
    ...s,
    mailboxes: s.mailboxes.map((m) => (m.id === id ? updated : m)),
  }));

  return updated;
}

export async function getMailboxStats(id: string): Promise<MailboxStats> {
  const mailbox = await getMailboxById(id);
  return mailbox.stats;
}

export async function updateMailbox(
  id: string,
  update: Partial<Mailbox>,
): Promise<Mailbox> {
  const mailbox = await getMailboxById(id);
  const updated: Mailbox = {
    ...mailbox,
    ...update,
    id: mailbox.id, // prevent id override
    updatedAt: new Date().toISOString(),
  };

  await writeStore((s) => ({
    ...s,
    mailboxes: s.mailboxes.map((m) => (m.id === id ? updated : m)),
  }));

  return updated;
}
