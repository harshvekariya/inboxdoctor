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

export type CreateMailboxSchema = z.infer<typeof createMailboxSchema>;
export type MailboxIdParamSchema = z.infer<typeof mailboxIdParamSchema>;
