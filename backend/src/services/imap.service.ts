import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { config } from '../config/env';
import { readStore, writeStore, storeIndices } from '../utils/dataStore';
import { getIO } from '../sockets/socket.server';
import { logger } from '../utils/logger';

export class ImapService {
  /**
   * Syncs all active mailboxes by checking their inboxes via IMAP.
   */
  public async syncAllInboxes(): Promise<void> {
    const store = await readStore();
    const mailboxes = store.mailboxes.filter(m => m.status === 'active');

    for (const mailbox of mailboxes) {
      try {
        await this.syncMailbox(mailbox.id, mailbox.email);
      } catch (error: any) {
        logger.error(`Failed to sync mailbox ${mailbox.email}: ${error.message}`);
      }
    }
  }

  /**
   * Syncs a single mailbox via IMAP.
   */
  private async syncMailbox(mailboxId: string, email: string): Promise<void> {
    const mailboxKeys = ['mail1', 'mail2', 'mail3'] as const;
    const mailboxConfig = mailboxKeys
      .map(key => config.mailboxes[key])
      .find(m => m.email === email);

    if (!mailboxConfig) {
      logger.warn(`No IMAP credentials found for ${email}`);
      return;
    }

    const client = new ImapFlow({
      host: config.imap.host,
      port: config.imap.port,
      secure: config.imap.secure,
      auth: {
        user: mailboxConfig.email,
        pass: mailboxConfig.password,
      },
      logger: false,
    });

    await client.connect();

    try {
      // Select INBOX
      const lock = await client.getMailboxLock('INBOX');
      try {
        // Fetch recent messages (last 50 for performance)
        let newEmailsCount = 0;
        let newRepliesCount = 0;

        for await (const message of client.fetch({ recent: true }, { source: true, envelope: true })) {
          if (!message.source) continue;
          
          const parsed = await simpleParser(message.source);
          const fromEmail = parsed.from?.value[0]?.address;
          const subject = parsed.subject || '';
          const msgId = parsed.messageId;
          const inReplyTo = parsed.inReplyTo;
          
          logger.debug(`Processing IMAP message: ${subject} from ${fromEmail}`, { msgId });
          
          // Check if this email is from one of our warmup partners
          const partnerEmails = [
            config.mailboxes.mail1.email,
            config.mailboxes.mail2.email,
            config.mailboxes.mail3.email,
          ].filter(e => e !== email);

          if (fromEmail && partnerEmails.includes(fromEmail)) {
            // It's a warmup email!
            newEmailsCount++;

            // If it's a reply (In-Reply-To or subject starts with Re:)
            if (inReplyTo || subject.toLowerCase().startsWith('re:')) {
               newRepliesCount++;
            }
          }
        }

        if (newEmailsCount > 0 || newRepliesCount > 0) {
          await this.updateStats(mailboxId, newEmailsCount, newRepliesCount);
        }
      } finally {
        lock.release();
      }
    } finally {
      await client.logout();
    }
  }

  private async updateStats(mailboxId: string, received: number, replies: number): Promise<void> {
    await writeStore((prev) => {
      const updatedMailboxes = prev.mailboxes.map(m => {
        if (m.id === mailboxId) {
          const updatedStats = { ...m.stats };
          updatedStats.received += received;
          updatedStats.replies += replies;
          
          // Update daily activity
          const today = new Date().toISOString().split('T')[0];
          const activity = [...m.activity];
          const todayIndex = activity.findIndex(a => a.date === today);
          if (todayIndex > -1) {
            activity[todayIndex].received += received;
          } else {
            activity.push({ date: today, sent: 0, received: received });
          }

          return { ...m, stats: updatedStats, activity };
        }
        return m;
      });

      return { ...prev, mailboxes: updatedMailboxes };
    });

    // Notify via Socket
    const io = getIO();
    const updatedMailbox = storeIndices.mailboxes.get(mailboxId);
    if (updatedMailbox) {
      io.emit('mailboxUpdated', updatedMailbox);
      io.emit('emailReceived', { mailboxId, received, replies });
    }
  }
}

export const imapService = new ImapService();
