import nodemailer from 'nodemailer';
import { config } from '../config/env';

/**
 * Gets the SMTP transporter for a specific email address from the config.
 */
export function getTransporter(email: string) {
  // Find mailbox config by email
  const mailboxConfig = Object.values(config.mailboxes).find(m => m.email === email);
  // const mailboxConfig = config.mailboxes['mail1'];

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
