import { Provider, Mailbox, MailboxStatus, HealthSnapshot } from '../models/mailbox.model';
import { config } from '../config/env';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ScheduledSend {
  scheduledAt: Date;
  fromEmail: string;
  toEmail: string;
}

export interface DayPool {
  date: Date;
  sends: ScheduledSend[];
}

export interface WarmupPair {
  sender: Mailbox;
  receiver: Mailbox;
}

// ─── 1. getDailyTarget ────────────────────────────────────────────────────────
// Returns how many emails a mailbox should send on a given warmup day.
// Ramp-up curve differs per provider.

export function getDailyTarget(dayNumber: number, provider: Provider, healthScore: number = 100): number {
  const maxDaily = getMaxDaily(provider);

  if (dayNumber <= 0) return 1;

  // Exponential ramp-up: doubles roughly every 3 days, capped at maxDaily
  let baseTarget = Math.min(
    Math.floor(2 * Math.pow(1.25, dayNumber - 1)),
    maxDaily,
  );

  // Provider-specific multiplier for inbox placement behaviour
  const multiplier = providerMultiplier(provider, dayNumber);
  baseTarget = Math.floor(baseTarget * multiplier);

  // STEP 21: Gradual ramp-down if risk detected
  if (healthScore < 50) {
    baseTarget = Math.max(1, Math.floor(baseTarget * 0.3)); // Severe Drop
  } else if (healthScore < 80) {
    baseTarget = Math.max(1, Math.floor(baseTarget * 0.7)); // Modest Cutback
  }

  // STEP 21: Add randomness per mailbox personality
  const personalityJitter = 1 + (Math.sin(dayNumber * 123.45) * 0.15); // ±15% natural jitter
  baseTarget = Math.floor(baseTarget * personalityJitter);

  return Math.max(1, baseTarget);
}

function getMaxDaily(provider: Provider): number {
  switch (provider) {
    case Provider.GMAIL:
      return config.limits.gmailMaxDaily;
    case Provider.OUTLOOK:
      return config.limits.outlookMaxDaily;
    case Provider.OTHER:
      return config.limits.otherMaxDaily;
  }
}

function providerMultiplier(provider: Provider, dayNumber: number): number {
  switch (provider) {
    case Provider.GMAIL:
      // Gmail: conservative start, accelerate after day 7
      return dayNumber < 7 ? 0.8 : 1.0;
    case Provider.OUTLOOK:
      // Outlook: steady linear ramp
      return 1.0;
    case Provider.OTHER:
      // Unknown providers: be cautious throughout
      return 0.7;
  }
}

// ─── 2. getSendSchedule ───────────────────────────────────────────────────────
// Returns an array of timestamps spread across the working window with
// human-like random gaps between them.

export function getSendSchedule(targetCount: number, date: Date): Date[] {
  const {
    startHour,
    endHour,
    minGapSeconds,
    maxGapSeconds,
  } = config.warmup;

  const windowStart = new Date(date);

  const maxStartHour = startHour < new Date().getHours() ? new Date().getHours() : startHour;

  windowStart.setHours(maxStartHour, 0, 0, 0);

  const windowEnd = new Date(date);
  windowEnd.setHours(endHour, 0, 0, 0);

  const windowMs = windowEnd.getTime() - windowStart.getTime();

  if (targetCount <= 0) return [];

  const timestamps: Date[] = [];
  let cursor = windowStart.getTime();

  for (let i = 0; i < targetCount; i++) {
    const gapMs = randomBetween(minGapSeconds * 1000, maxGapSeconds * 1000);
    // Add human-like jitter: ±20% of gap
    const jitter = (Math.random() - 0.5) * 0.4 * gapMs;
    cursor += gapMs + jitter;

    if (cursor > windowEnd.getTime()) {
      // Spread remaining sends evenly in the remaining window
      const remaining = targetCount - i;
      const remainingWindow = windowMs / remaining;
      cursor = windowEnd.getTime() - remainingWindow * (remaining - 1);
    }

    timestamps.push(new Date(cursor));
  }
  
  return timestamps;
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ─── 3. evaluateMailboxHealth ─────────────────────────────────────────────────
// Returns a health score (0–100) from a HealthSnapshot.
// score < 60 → should be PENDING

export interface HealthEvaluation {
  score: number;
  isPassing: boolean;
  issues: string[];
}

export function evaluateMailboxHealth(
  health: HealthSnapshot | null,
): HealthEvaluation {
  if (!health) {
    return { score: 0, isPassing: false, issues: ['No health check performed'] };
  }

  let score = 100;
  const issues: string[] = [];

  const checks: Array<{ key: keyof HealthSnapshot; label: string; penalty: number }> = [
    { key: 'spf', label: 'SPF record missing', penalty: 15 },
    { key: 'dkim', label: 'DKIM not configured', penalty: 15 },
    { key: 'dmarc', label: 'DMARC policy missing', penalty: 15 },
    { key: 'mx', label: 'MX records missing', penalty: 20 },
    { key: 'tlsEnabled', label: 'TLS/STARTTLS not available', penalty: 10 },
    { key: 'domainAgeOk', label: 'Domain too new', penalty: 10 },
  ];

  for (const check of checks) {
    if (!health[check.key]) {
      score -= check.penalty;
      issues.push(check.label);
    }
  }

  if (health.domainBlacklisted) {
    score -= 10;
    issues.push('Domain is blacklisted');
  }

  if (health.ipBlacklisted) {
    score -= 5;
    issues.push('IP is blacklisted');
  }

  score = Math.max(0, score);
  return {
    score,
    isPassing: score >= config.health.minScore,
    issues,
  };
}

// ─── 4. selectWarmupPairs ─────────────────────────────────────────────────────
// Selects valid pairs from active mailboxes to exchange warmup emails.
// Each mailbox is paired with a different-provider mailbox when possible.

export function selectWarmupPairs(mailboxes: Mailbox[]): WarmupPair[] {
  const active = mailboxes.filter(
    (m) => m.status === MailboxStatus.ACTIVE && m.health?.score !== 0,
  );

  if (active.length < 2) return [];

  const pairs: WarmupPair[] = [];
  const used = new Set<string>();

  for (let i = 0; i < active.length; i++) {
    if (used.has(active[i].id)) continue;

    // Prefer different-provider pairing for diversity
    let partner = active.find(
      (m) =>
        m.id !== active[i].id &&
        !used.has(m.id) &&
        m.provider !== active[i].provider,
    );

    // Fall back to same-provider if no cross-provider available
    if (!partner) {
      partner = active.find(
        (m) => m.id !== active[i].id && !used.has(m.id),
      );
    }

    if (partner) {
      pairs.push({ sender: active[i], receiver: partner });
      used.add(active[i].id);
      used.add(partner.id);
    }
  }

  return pairs;
}

// ─── 5. scheduleDayPool ───────────────────────────────────────────────────────
// Builds the full day's send pool: who sends to whom and when.

export function scheduleDayPool(mailboxes: Mailbox[], date: Date): DayPool {
  const pairs = selectWarmupPairs(mailboxes);
  const sends: ScheduledSend[] = [];

  for (const pair of pairs) {
    const target = pair.sender.dailyTarget;
    const timestamps = getSendSchedule(target, date);

    for (const ts of timestamps) {
      sends.push({
        scheduledAt: ts,
        fromEmail: pair.sender.email,
        toEmail: pair.receiver.email,
      });
    }
  }

  // Sort by scheduled time ascending
  sends.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());

  return { date, sends };
}
