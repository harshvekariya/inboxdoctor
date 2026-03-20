/**
 * In-memory rate limiter to enforce daily bounds per mailbox.
 * Implements Step 17 metrics.
 */
export class RateLimiter {
  // Map of mailboxId -> { dateStr: 'YYYY-MM-DD', count: number }
  private counters: Record<string, { dateStr: string; count: number }> = {};

  private getTodayStr(): string {
    return new Date().toISOString().split('T')[0];
  }

  /**
   * Returns current count. Resets daily if date mismatch.
   */
  public getCount(mailboxId: string): number {
    const today = this.getTodayStr();
    const entry = this.counters[mailboxId];
    if (!entry || entry.dateStr !== today) {
      return 0; // Fresh day reset
    }
    return entry.count;
  }

  /**
   * Increments the send counter natively and resets automatically for a unified daily boundary.
   */
  public increment(mailboxId: string): number {
    const today = this.getTodayStr();
    const entry = this.counters[mailboxId];
    
    if (!entry || entry.dateStr !== today) {
      this.counters[mailboxId] = { dateStr: today, count: 1 };
    } else {
      this.counters[mailboxId].count++;
    }
    
    return this.counters[mailboxId].count;
  }

  /**
   * Deterministic guard to ensure schedule and dispatch bounds are preserved.
   */
  public canSend(mailboxId: string, dailyTarget: number): boolean {
    return this.getCount(mailboxId) < dailyTarget;
  }
}

export const rateLimiter = new RateLimiter();
