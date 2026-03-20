export enum MailboxStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  PENDING = 'pending',
  ERROR = 'error',
}

export enum Provider {
  GMAIL = 'gmail',
  OUTLOOK = 'outlook',
  OTHER = 'other',
}

export interface MailboxStats {
  sent: number;
  received: number;
  bounces: number;
  opens: number;
  replies: number;
}

export interface DailyActivity {
  date: string; // ISO date string
  sent: number;
  received: number;
}

export interface HealthSnapshot {
  score: number;
  spf: boolean;
  dkim: boolean;
  dmarc: boolean;
  mx: boolean;
  domainBlacklisted: boolean;
  ipBlacklisted: boolean;
  tlsEnabled: boolean;
  domainAgeOk: boolean;
  checkedAt: string; // ISO datetime
}

export interface Mailbox {
  id: string;
  email: string;
  provider: Provider;
  status: MailboxStatus;
  dayNumber: number;
  dailyTarget: number;
  stats: MailboxStats;
  activity: DailyActivity[];
  health: HealthSnapshot | null;
  warmupPairs: string[]; // email addresses of warmup partners
  createdAt: string;
  updatedAt: string;
}
