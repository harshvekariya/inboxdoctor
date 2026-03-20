/**
 * Structured JSON Logger and metrics tracker
 * Implements Step 19 criteria.
 */
export const logger = {
  info: (msg: string, meta: any = {}) => console.log(JSON.stringify({ level: 'info', msg, timestamp: new Date().toISOString(), ...meta })),
  warn: (msg: string, meta: any = {}) => console.warn(JSON.stringify({ level: 'warn', msg, timestamp: new Date().toISOString(), ...meta })),
  error: (msg: string, meta: any = {}) => console.error(JSON.stringify({ level: 'error', msg, timestamp: new Date().toISOString(), ...meta })),
  debug: (msg: string, meta: any = {}) => console.debug(JSON.stringify({ level: 'debug', msg, timestamp: new Date().toISOString(), ...meta })),
};

export const metrics = {
  emailSuccess: 0,
  emailFailures: 0,
  healthScoreHistory: [] as { mailboxId: string; score: number; timestamp: string }[],

  getSuccessRate: function (): number {
    const total = this.emailSuccess + this.emailFailures;
    return total === 0 ? 0 : (this.emailSuccess / total) * 100;
  },

  logEmailResult: function (success: boolean) {
    if (success) {
      this.emailSuccess++;
    } else {
      this.emailFailures++;
    }

    logger.info('Email metrics updated', {
      successRate: `${this.getSuccessRate().toFixed(2)}%`,
      totalSent: this.emailSuccess,
      totalFailed: this.emailFailures,
    });
  },

  trackHealthScore: function (mailboxId: string, score: number) {
    this.healthScoreHistory.push({ mailboxId, score, timestamp: new Date().toISOString() });
    logger.info('Health score recorded', { mailboxId, score });
  },
};
