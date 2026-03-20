import { readStore, writeStore } from '../utils/dataStore';
import { scheduleDayPool } from '../warmup/warmup.algorithm';
import { jobQueue } from '../utils/jobQueue';
import { logger } from '../utils/logger';
import { emitScheduleUpdated } from '../sockets/socket.server';

/**
 * STEP 5 — Schedule Execution Trigger
 * Service to manage the periodic scheduling of warmup emails.
 */
export class SchedulerService {
  private intervalId: NodeJS.Timeout | null = null;
  
  // For demo purposes, we run the "daily" check every 5 minutes
  private readonly CHECK_INTERVAL_MS = 5 * 60 * 1000;

  public start(): void {
    if (this.intervalId) return;

    logger.info(`Scheduler Service started. Checking for new jobs every ${this.CHECK_INTERVAL_MS / 1000}s`);
    
    // Initial run
    this.runDailyWarmupTask();
    this.runImapSyncTask();
    
    this.intervalId = setInterval(() => {
      this.runDailyWarmupTask();
      this.runImapSyncTask();
    }, this.CHECK_INTERVAL_MS);
  }

  private async runImapSyncTask(): Promise<void> {
    try {
      const { imapService } = await import('./imap.service');
      logger.info('Running IMAP sync task...');
      await imapService.syncAllInboxes();
    } catch (err) {
      logger.error('Failed to run IMAP sync task:', err);
    }
  }

  public stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async runDailyWarmupTask(): Promise<void> {
    try {
      const store = await readStore();
      const now = new Date();
      
      logger.info('Running daily warmup scheduling task...', { mailboxCount: store.mailboxes.length });
      
      const dayPool = scheduleDayPool(store.mailboxes, now);
      if (dayPool.sends.length === 0) {
        logger.info('No warmup emails to schedule today.');
        return;
      }

      let scheduledCount = 0;
      for (const send of dayPool.sends) {
        const sender = store.mailboxes.find(m => m.email === send.fromEmail);
        if (!sender) continue;

        // Calculate delay from now until scheduled time
        const delayMs = Math.max(0, send.scheduledAt.getTime() - now.getTime());
        
        const jobId = await jobQueue.add('sendEmailJob', {
          mailboxId: sender.id,
          toEmail: send.toEmail,
          dailyTarget: sender.dailyTarget
        }, {
          delayMs
        });

        if (jobId) scheduledCount++;
      }

      logger.info(`Successfully scheduled ${scheduledCount} warmup jobs into the queue.`);
      
      // Update mailbox dayNumber if needed (simplified for simulation: increment if jobs were created)
      if (scheduledCount > 0) {
        await writeStore((prev) => ({
          ...prev,
          mailboxes: prev.mailboxes.map(m => ({
            ...m,
            dayNumber: m.dayNumber + 1,
            updatedAt: new Date().toISOString()
          }))
        }));
        emitScheduleUpdated();
      }

    } catch (err) {
      logger.error('Failed to run daily warmup task:', err);
    }
  }
}

export const schedulerService = new SchedulerService();
