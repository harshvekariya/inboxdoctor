import { randomUUID } from 'crypto';
import nodemailer from 'nodemailer';
import { Job } from '../utils/jobQueue';
import { writeStore, storeIndices } from '../utils/dataStore';
import { generateWarmupEmail } from './aiEmail.service';
import { metrics } from '../utils/logger';
import { getIO } from '../sockets/socket.server';
import { config } from '../config/env';

export interface SendEmailPayload {
  mailboxId: string;
  toEmail: string;
  dailyTarget: number;
}

export interface SendLog {
  id: string;
  fromId: string;
  toId: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  status: 'sent' | 'bounced' | 'failed' | 'spam';
  sentAt: Date;
  messageId?: string;
  error?: string;
}

/**
 * Gets the SMTP transporter for a specific email address from the config.
 */
function getTransporter(email: string) {
  const mailboxKeys = ['mail1', 'mail2', 'mail3'] as const;
  const mailboxConfig = mailboxKeys
    .map(key => config.mailboxes[key])
    .find(m => m.email === email);

  if (!mailboxConfig) {
    throw new Error(`No credentials found for email: ${email}`);
  }

  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: mailboxConfig.email,
      pass: mailboxConfig.password,
    },
  });
}

/**
 * STEP 1 — Send Email Service
 * Handles REAL email delivery between mailboxes via SMTP.
 */
export async function sendEmail(job: Job<SendEmailPayload>): Promise<{ success: boolean; sentAt: Date; error?: string }> {
  const { mailboxId, toEmail } = job.payload;
  // Get sender mailbox from store
  const sender = storeIndices.mailboxes.get(mailboxId);
  if (!sender) {
    throw new Error(`Sender mailbox ${mailboxId} not found`);
  }

  // Generate email content
  const emailContent = await generateWarmupEmail({
    dayNumber: sender.dayNumber,
    fromEmail: sender.email,
    toEmail: toEmail,
    senderName: sender.email.split('@')[0],
  });

  let status: SendLog['status'] = 'sent';
  let errorMsg: string | undefined;
  let isSuccess = true;
  let messageId: string | undefined;

  try {
    const transporter = getTransporter(sender.email);
    // console.log('=====test', transporter.isIdle());
    
    
    // Send real email
    const info = await transporter.sendMail({
      from: `"${sender.email.split('@')[0]}" <${sender.email}>`,
      to: toEmail,
      subject: emailContent.subject,
      text: emailContent.body,
      // Custom header for easier tracking in IMAP
      headers: {
        'X-Warmup-ID': job.id,
      }
    });

    messageId = info.messageId;
    console.log(`Email sent from ${sender.email} to ${toEmail}. Message-ID: ${messageId}`);
  } catch (err: any) {
    isSuccess = false;
    status = 'failed';
    errorMsg = err.message || 'Unknown SMTP error';
    
    // Check for specific bounce indicators if possible, otherwise default to failed
    if (errorMsg && (errorMsg.toLowerCase().includes('bounce') || errorMsg.toLowerCase().includes('rejected'))) {
      status = 'bounced';
    }
    
    console.error(`Failed to send email from ${sender.email} to ${toEmail}:`, errorMsg);
  }

  const sentAt = new Date();

  // Store in sendLogs
  const logEntry: SendLog = {
    id: randomUUID(),
    fromId: sender.id,
    toId: toEmail,
    fromEmail: sender.email,
    toEmail: toEmail,
    subject: emailContent.subject,
    status,
    sentAt,
    messageId,
    error: errorMsg
  };

  // Update stats in data store
  await writeStore((prev) => {
    // Update sender stats
    const updatedMailboxes = prev.mailboxes.map(m => {
      if (m.id === sender.id) {
        const updatedStats = { ...m.stats };
        if (isSuccess) {
          updatedStats.sent++;
        } else if (status === 'bounced') {
          updatedStats.bounces++;
        }
        
        // Update daily activity
        const today = new Date().toISOString().split('T')[0];
        const activity = [...m.activity];
        const todayIndex = activity.findIndex(a => a.date === today);
        if (todayIndex > -1) {
          if (isSuccess) activity[todayIndex].sent++;
        } else {
          activity.push({ date: today, sent: isSuccess ? 1 : 0, received: 0 });
        }

        return { ...m, stats: updatedStats, activity };
      }

      return m;
    });

    return {
      ...prev,
      mailboxes: updatedMailboxes,
      sendLogs: [logEntry, ...(prev.sendLogs || [])]
    };
  });

  // Socket Events
  const io = getIO();
  if (isSuccess) {
    io.emit('emailSent', { mailboxId: sender.id, log: logEntry });
  } else {
    io.emit('emailFailed', { mailboxId: sender.id, log: logEntry });
  }

  // Refresh sender in UI
  const finalSender = storeIndices.mailboxes.get(sender.id);
  if (finalSender) io.emit('mailboxUpdated', finalSender);

  metrics.logEmailResult(isSuccess);

  return { success: isSuccess, sentAt, error: errorMsg };
}



// async function test() {
//   console.log('-----------------------Mail-----------');
//   const transporter = nodemailer.createTransport({
//     host: process.env.SMTP_HOST,
//     port: Number(process.env.SMTP_PORT),
//     secure: false,
//     auth: {
//       user: process.env.MAIL_1_EMAIL,
//       pass: process.env.MAIL_1_PASSWORD,
//     },
//   });

//   const info = await transporter.sendMail({
//     from: process.env.MAIL_1_EMAIL,
//     to: process.env.MAIL_2_EMAIL,
//     subject: "Warmup Test",
//     text: "Hello from InboxDoctor",
//   });

//   console.log(info);
  

//   console.log("Sent:", info.messageId);
// }

// test();
