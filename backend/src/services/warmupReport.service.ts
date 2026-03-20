import { getMailboxById, getAllMailboxes } from './mailbox.service';
import { scheduleDayPool, evaluateMailboxHealth } from '../warmup/warmup.algorithm';
import { generateWarmupEmail } from './aiEmail.service';
import { Mailbox, HealthSnapshot, MailboxStats, DailyActivity } from '../models/mailbox.model';

export interface WarmupReport {
  mailboxId: string;
  email: string;
  dayNumber: number;
  dailyTarget: number;
  stats: MailboxStats;
  activity: DailyActivity[];
  health: {
    snapshot: HealthSnapshot | null;
    evaluation: { score: number; isPassing: boolean; issues: string[] };
  };
  pairs: string[];
  schedulePreview: Array<{ time: string; to: string }>;
  aiSamples: Array<{ subject: string; bodyPreview: string }>;
}

export async function generateWarmupReport(id: string): Promise<WarmupReport> {
  const mailbox = await getMailboxById(id);
  const allMailboxes = await getAllMailboxes();

  // Evaluate current health
  const healthEvaluation = evaluateMailboxHealth(mailbox.health);

  // Get today's schedule pool
  const today = new Date();
  const pool = scheduleDayPool(allMailboxes, today);

  // Filter sends originating from this mailbox
  const mySends = pool.sends.filter((s) => s.fromEmail === mailbox.email);
  const schedulePreview = mySends.map((s) => ({
    time: s.scheduledAt.toISOString(),
    to: s.toEmail,
  }));

  // Generate 2 AI sample emails
  const samplesP = [];
  for (let i = 0; i < Math.min(2, mySends.length || 1); i++) {
    const toEmail = mySends[i]?.toEmail ?? 'dummyh@example.com';
    samplesP.push(
      generateWarmupEmail({
        dayNumber: mailbox.dayNumber,
        fromEmail: mailbox.email,
        toEmail,
      })
    );
  }

  const generatedAIs = await Promise.all(samplesP);
  const aiSamples = generatedAIs.map((g) => ({
    subject: g.subject,
    bodyPreview: g.body.substring(0, 100) + '...',
  }));

  // Find warmup pairs
  const pairs = pool.sends
    .filter((s) => s.fromEmail === mailbox.email || s.toEmail === mailbox.email)
    .map((s) => (s.fromEmail === mailbox.email ? s.toEmail : s.fromEmail));

  const uniquePairs = Array.from(new Set(pairs));

  return {
    mailboxId: mailbox.id,
    email: mailbox.email,
    dayNumber: mailbox.dayNumber,
    dailyTarget: mailbox.dailyTarget,
    stats: mailbox.stats,
    activity: mailbox.activity,
    health: {
      snapshot: mailbox.health,
      evaluation: healthEvaluation,
    },
    pairs: uniquePairs,
    schedulePreview,
    aiSamples,
  };
}
