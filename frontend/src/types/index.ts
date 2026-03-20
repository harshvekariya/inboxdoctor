import { AxiosError } from "axios";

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
  date: string;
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
  checkedAt: string;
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
  warmupPairs: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
  };
}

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

export type ErrorResponse = Error | AxiosError | string | object | unknown;