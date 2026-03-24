import { v4 as uuidv4 } from 'uuid';
import { logger } from './logger';

export type JobState = 'pending' | 'processing' | 'completed' | 'failed';
export type JobType = 'sendEmailJob';

export interface Job<T = any> {
  id: string;
  type: JobType;
  payload: T;
  state: JobState;
  attempts: number;
  maxAttempts: number;
  nextRunAt: number; // Timestamp in ms
  lastError?: string;
  logs: string[];
  createdAt: number;
  updatedAt: number;
}

export interface JobOptions {
  id?: string;
  maxAttempts?: number;
  delayMs?: number;
}

/**
 * In-memory Job Queue that simulates Redis/Bull-like behavior.
 * Provides basic job execution, retry mechanism with exponential backoff,
 * and comprehensive job lifecycle logging.
 */
export class JobQueue {
  private queue: Job[] = [];
  private processedRegistry = new Set<string>(); // Step 16 Deduplication
  private isProcessing = false;
  private intervalId: NodeJS.Timeout | null = null;
  private handlers: Record<string, (job: Job) => Promise<void>> = {};

  /**
   * @param checkIntervalMs How often the worker polls the queue for pending jobs
   */
  constructor(private checkIntervalMs = 60 * 1000) { }

  /**
   * Register a processor function for a specific job type.
   */
  public registerHandler<T>(type: JobType, handler: (job: Job<T>) => Promise<void>): void {
    this.handlers[type] = handler as (job: Job) => Promise<void>;
  }

  /**
   * Enqueue a new job.
   */
  public async add<T>(type: JobType, payload: T, options: JobOptions = {}): Promise<string | null> {
    const jobId = options.id || uuidv4();

    // Step 16: Idempotency & Deduplication Check
    if (this.processedRegistry.has(jobId)) {
      return null; // Job already processed successfully or failed
    }
    if (this.queue.some((j) => j.id === jobId)) {
      return null; // Job is currently pending/processing
    }

    const job: Job<T> = {
      id: jobId,
      type,
      payload,
      state: 'pending',
      attempts: 0,
      maxAttempts: options.maxAttempts ?? 3, // Default 3 attempts
      nextRunAt: Date.now() + (options.delayMs || 0),
      logs: [`Job enqueued at ${new Date().toISOString()}`],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Ensure duplicate specific jobs don't replace active processing
    // Step 16 (Deduplication) will extend this logic
    this.queue.push(job);
    return job.id;
  }

  /**
   * Fetch a job's status and logs.
   */
  public getJob(id: string): Job | undefined {
    return this.queue.find((j) => j.id === id);
  }

  /**
   * Start the setInterval-based worker processor.
   * Runs recovery operations on boot to requeue stranded payloads.
   */
  public start(): void {
    if (this.intervalId) return;

    // STEP 30: Requeue stuck jobs from simulated or actual process crashes
    let recovered = 0;
    for (const job of this.queue) {
      if (job.state === 'processing') {
        job.state = 'pending';
        this.logToJob(job, '🔄 [RECOVERY] System crash detected. Job requeued automatically.');
        recovered++;
      }
    }

    if (recovered > 0) {
      logger.warn(`Recovered ${recovered} stuck jobs from previous crash interruption.`);
    }

    this.intervalId = setInterval(() => this.process(), this.checkIntervalMs);
  }

  /**
   * Explictly simulate a sudden worker death mid-process (Step 30).
   */
  public simulateCrash(): void {
    this.stop();
    logger.error('💥 [SIMULATOR] Worker node crash simulated. Jobs stranded in processing state.');
  }

  /**
   * Stop the queue processor.
   */
  public stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Process pending jobs whose `nextRunAt` timestamp has passed.
   */
  private async process(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;
    console.log('--------process queue-----------', this.queue.length, this.queue.filter(el => el.state === 'pending' && el.nextRunAt <= Date.now()).length);

    try {
      const now = Date.now();
      // Find eligible jobs
      const pendingJobs = this.queue.filter((j) => j.state === 'pending' && j.nextRunAt <= now);

      for (const job of pendingJobs) {
        const handler = this.handlers[job.type];

        if (!handler) {
          this.logToJob(job, `Error: No handler registered for job type '${job.type}'.`);
          this.markFailed(job);
          continue;
        }

        job.state = 'processing';
        job.attempts++;
        job.updatedAt = Date.now();
        this.logToJob(job, `Started attempt ${job.attempts}...`);

        try {
          // Execute handler
          await handler(job);

          // Success completion
          job.state = 'completed';
          job.updatedAt = Date.now();
          this.logToJob(job, `Completed successfully on attempt ${job.attempts}.`);

          // Cleanup & Registration (Step 16)
          this.processedRegistry.add(job.id);
          this.queue = this.queue.filter(j => j.id !== job.id);
        } catch (error: any) {
          // Failure detection
          const errMsg = error?.message || String(error);
          job.lastError = errMsg;
          this.logToJob(job, `Attempt ${job.attempts} failed: ${errMsg}`);

          if (job.attempts >= job.maxAttempts) {
            this.markFailed(job);
            this.logToJob(job, `Max attempts (${job.maxAttempts}) reached. Job permanently failed.`);

            // Cleanup & Registration (Step 16)
            this.processedRegistry.add(job.id);
            this.queue = this.queue.filter(j => j.id !== job.id);
          } else {
            // Requeue with Exponential Backoff (1s, 2s, 4s...)
            job.state = 'pending';
            const backoffMs = Math.pow(2, job.attempts) * 1000;
            job.nextRunAt = Date.now() + backoffMs;
            job.updatedAt = Date.now();
            this.logToJob(job, `Scheduled retry ${job.attempts + 1} with ${backoffMs}ms backoff.`);
          }
        }
      }
    } finally {
      this.isProcessing = false;
    }
    console.log('--------process queue end-----------', this.queue.length, this.queue.filter(el => el.state === 'pending' && el.nextRunAt <= Date.now()).length);
  }

  private markFailed(job: Job): void {
    job.state = 'failed';
    job.updatedAt = Date.now();
  }

  private logToJob(job: Job, msg: string): void {
    const timestamp = new Date().toISOString();
    job.logs.push(`[${timestamp}] ${msg}`);
  }
}

// Singleton Queue Instance
export const jobQueue = new JobQueue();
