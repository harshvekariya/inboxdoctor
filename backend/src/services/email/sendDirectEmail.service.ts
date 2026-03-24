import { randomUUID } from 'crypto';
import { storeIndices, writeStore } from '../../utils/dataStore';
import { generateWarmupEmail } from '../aiEmail.service';
import { getTransporter } from '../../utils/emailUtils';
import { getIO } from '../../sockets/socket.server';
import { metrics } from '../../utils/logger';
import { SendLog } from '../email.service';
// import { schedulerService } from '../scheduler.service';

interface SendDirectEmailParams {
  mailboxId: string;
  toEmail: string;
  subject?: string;
  message?: string;
  useAI?: boolean;
}

export async function sendDirectEmail({
  mailboxId,
  toEmail,
  subject,
  message,
  useAI = false,
}: SendDirectEmailParams) {
  const sender = storeIndices.mailboxes.get(mailboxId);
  if (!sender) {
    throw new Error(`Sender mailbox ${mailboxId} not found`);
  }

  let emailSubject = subject || 'Quick Message';
  let emailBody = message || '';

  if (useAI) {
    const aiContent = await generateWarmupEmail({
      dayNumber: sender.dayNumber,
      fromEmail: sender.email,
      toEmail: toEmail,
      senderName: sender.email.split('@')[0],
    });
    emailSubject = aiContent.subject;
    emailBody = aiContent.body;
  }

  let status: SendLog['status'] = 'sent';
  let errorMsg: string | undefined;
  let isSuccess = true;
  let messageId: string | undefined;

  try {
    const transporter = getTransporter(sender.email);

    const info = await transporter.sendMail({
      from: `"${sender.email.split('@')[0]}" <${sender.email}>`,
      to: toEmail,
      subject: emailSubject,
      text: emailBody,
      headers: {
        'X-Warmup-ID': randomUUID(),
      }
    });

    console.log('==========message send', info);


    messageId = info.messageId;
    console.log(`=*=*=*=*=*= Direct email sent from ${sender.email} to ${toEmail}. Message-ID: ${messageId}`);
  } catch (err: any) {
    isSuccess = false;
    status = 'failed';
    errorMsg = err.message || 'Unknown SMTP error';

    if (errorMsg && (errorMsg.toLowerCase().includes('bounce') || errorMsg.toLowerCase().includes('rejected'))) {
      status = 'bounced';
    }

    console.error(`Failed to send direct email from ${sender.email} to ${toEmail}:`, errorMsg);
  }

  const sentAt = new Date();

  // Store in sendLogs
  const logEntry: SendLog = {
    id: randomUUID(),
    fromId: sender.id,
    toId: toEmail,
    fromEmail: sender.email,
    toEmail: toEmail,
    subject: emailSubject,
    status,
    sentAt,
    messageId,
    error: errorMsg
  };

  // Update stats in data store
  await writeStore((prev) => {
    const updatedMailboxes = prev.mailboxes.map(m => {
      if (m.id === sender.id) {
        const updatedStats = { ...m.stats };
        if (isSuccess) {
          updatedStats.sent++;
        } else if (status === 'bounced') {
          updatedStats.bounces++;
        }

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

  if (!isSuccess) {
    throw new Error(errorMsg || 'Failed to send email');
  }

  // schedulerService.runImapSyncTask();

  return { messageId, sentAt };
}
