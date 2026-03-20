import { v4 as uuidv4 } from 'uuid';
import { logger, metrics } from './logger';
import { MailboxStats } from '../models/mailbox.model';

export type AlertType = 'BOUNCE_RATE' | 'COMPLAINT_SPIKE' | 'HEALTH_DROP';

export interface Alert {
  id: string;
  mailboxId: string;
  type: AlertType;
  message: string;
  severity: 'warning' | 'critical';
  timestamp: string;
}

/**
 * Health Monitoring Alert System (Step 20)
 * Evaluates triggers and manages alert logging independently 
 */
class AlertSystem {
  public readonly activeAlerts: Alert[] = [];

  public trigger(
    mailboxId: string,
    type: AlertType,
    message: string,
    severity: 'warning' | 'critical' = 'warning'
  ): void {
    const alert: Alert = {
      id: uuidv4(),
      mailboxId,
      type,
      message,
      severity,
      timestamp: new Date().toISOString(),
    };

    this.activeAlerts.push(alert);

    // Dynamic console outputs and file stream integration 
    if (severity === 'critical') {
      logger.error(`[ALERT: ${type}] ${message}`, { mailboxId, alertId: alert.id });
    } else {
      logger.warn(`[ALERT: ${type}] ${message}`, { mailboxId, alertId: alert.id });
    }
  }

  public evaluateMailboxStats(mailboxId: string, stats: MailboxStats): void {
    if (stats.sent < 5) return; // Disregard minimal sample sizes to prevent false flags

    const bounceRate = stats.bounces / stats.sent;
    if (bounceRate > 0.05) { 
      this.trigger(
        mailboxId,
        'BOUNCE_RATE',
        `High bounce rate detected: ${(bounceRate * 100).toFixed(1)}%`,
        'critical'
      );
    }

    // Soft heuristic proxy since strict complaint endpoints aren't available locally
    if (stats.bounces > 2 && stats.bounces > stats.replies * 2) {
      this.trigger(
        mailboxId,
        'COMPLAINT_SPIKE',
        `Potential complaint/spam-flag spike detected.`,
        'warning'
      );
    }
  }

  public evaluateHealthScore(mailboxId: string, currentScore: number): void {
    const history = metrics.healthScoreHistory.filter((h) => h.mailboxId === mailboxId);
    if (history.length < 2) return;

    // Check for rapid consecutive downgrades
    const previous = history[history.length - 2];
    const drop = previous.score - currentScore;

    if (drop >= 20) {
      this.trigger(
        mailboxId,
        'HEALTH_DROP',
        `Health dramatically dropped by ${drop} points to ${currentScore}.`,
        'critical'
      );
    }
  }
}

export const alertSystem = new AlertSystem();
