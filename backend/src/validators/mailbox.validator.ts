import { z } from 'zod';
import { Provider } from '../models/mailbox.model';

export const createMailboxSchema = z.object({
  email: z.email('Invalid email address'),
  provider: z.nativeEnum(Provider, {
    message: `Provider must be one of: ${Object.values(Provider).join(', ')}`,
  }),
});

export const mailboxIdParamSchema = z.object({
  id: z.string().min(1, 'Mailbox ID is required'),
});

export const sendDirectEmailSchema = z.object({
  toEmail: z.string().email('Invalid recipient email address'),
  subject: z.string().optional(),
  message: z.string().optional(),
  useAI: z.boolean().optional().default(false),
});

export type CreateMailboxSchema = z.infer<typeof createMailboxSchema>;
export type MailboxIdParamSchema = z.infer<typeof mailboxIdParamSchema>;
export type SendDirectEmailSchema = z.infer<typeof sendDirectEmailSchema>;
