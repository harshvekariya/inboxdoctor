import fs from 'fs/promises';
import path from 'path';
import { config } from '../config/env';
import { Mailbox, MailboxStatus, Provider } from '../models/mailbox.model';
import { Job } from './jobQueue';
import { runHealthCheck } from '../health/healthChecker';

export interface DataStore {
  mailboxes: Mailbox[];
  jobs: Job[];
  sendLogs: any[];
  healthLogs: any[];
}

let memoryStore: DataStore = { mailboxes: [], jobs: [], sendLogs: [], healthLogs: [] };

export const storeIndices = {
  mailboxes: new Map<string, Mailbox>(),
  jobs: new Map<string, Job>(),
};

export function rebuildIndices(): void {
  storeIndices.mailboxes.clear();
  memoryStore.mailboxes.forEach(m => storeIndices.mailboxes.set(m.id, m));

  storeIndices.jobs.clear();
  memoryStore.jobs.forEach(j => storeIndices.jobs.set(j.id, j));
}

function getFilePath(): string {
  return path.resolve(process.cwd(), config.data.filePath);
}

export async function initDataStore(): Promise<void> {
  if (config.data.store === 'memory') {
    console.log('Using in-memory data store');
    return;
  }

  const filePath = getFilePath();
  const dir = path.dirname(filePath);

  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.access(filePath);
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;

    memoryStore = {
      mailboxes: parsed.mailboxes || [],
      jobs: parsed.jobs || [],
      sendLogs: parsed.sendLogs || [],
      healthLogs: parsed.healthLogs || []
    };

    rebuildIndices();
    console.log(`Data store loaded from ${filePath}`);
  } catch {
    // File doesn't exist yet — seed empty store
    memoryStore = { mailboxes: [], jobs: [], sendLogs: [], healthLogs: [] };
    rebuildIndices();
    await persistStore();
    console.log(`Data store initialized at ${filePath}`);
  }

  // Seed default mailboxes from config if they don't exist
  await seedDefaultMailboxes();
}

async function seedDefaultMailboxes(): Promise<void> {
  const defaultEmails = [
    config.mailboxes.mail1.email,
    config.mailboxes.mail2.email,
  ];

  let updated = false;
  for (const email of defaultEmails) {
    if (!memoryStore.mailboxes.some(m => m.email === email)) {
      const now = new Date().toISOString();

      const result = await runHealthCheck(email);

      // If score is below 60, auto-pause / mark as PENDING
      const isPassing = result.score >= 60;
      const status = isPassing ? MailboxStatus.ACTIVE : MailboxStatus.PENDING;

      // Using Provider.GMAIL for these
      const newMailbox: Mailbox = {
        id: `mailbox-${email.split('@')[0]}-${Math.random().toString(36).substr(2, 5)}`,
        email,
        provider: Provider.GMAIL,
        status,
        dayNumber: 1,
        dailyTarget: 10, // default target
        stats: { sent: 0, received: 0, bounces: 0, opens: 0, replies: 0 },
        activity: [],
        health: result,
        warmupPairs: defaultEmails.filter(e => e !== email),
        createdAt: now,
        updatedAt: now,
      };
      memoryStore.mailboxes.push(newMailbox);
      updated = true;
    }
  }

  if (updated) {
    rebuildIndices();
    await persistStore();
    console.log('Seeded default mailboxes from configuration');
  }
}

async function persistStore(): Promise<void> {
  if (config.data.store === 'memory') return;
  const filePath = getFilePath();
  await fs.writeFile(filePath, JSON.stringify(memoryStore, null, 2), 'utf-8');
}

export async function readStore(): Promise<DataStore> {
  return memoryStore;
}

export async function writeStore(updater: (store: DataStore) => DataStore): Promise<void> {
  memoryStore = updater(memoryStore);
  rebuildIndices();
  await persistStore();
}
