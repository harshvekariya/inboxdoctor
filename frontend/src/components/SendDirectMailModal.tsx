'use client';

import { useState } from 'react';
import { X, Send, Wand2 } from 'lucide-react';
import { Mailbox } from '@/types';
import Input from './FormField/Input';
import { useSendDirectEmail } from '@/api/mailbox';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  mailbox: Mailbox;
}

export default function SendDirectMailModal({ isOpen, onClose, mailbox }: Props) {
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [useAI, setUseAI] = useState(false);

  const { mutateAsync: sendDirectEmail, isPending } = useSendDirectEmail();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendDirectEmail({
        mailboxId: mailbox.id,
        toEmail,
        subject: subject || undefined,
        message: message || undefined,
        useAI,
      });
      onClose();
      // Reset form
      setToEmail('');
      setSubject('');
      setMessage('');
      setUseAI(false);
    } catch (err) {
      // Error handled by hook's toast
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-600" />
            Quick Send Mail
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            <div className="text-sm text-gray-500 mb-2">
              Sending from: <span className="font-bold text-gray-900">{mailbox.email}</span>
            </div>

            <Input
              label="To Email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="recipient@example.com"
              required
              type="email"
              icon="mail"
              iconClassName='absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400'
              iconPosition="start"
              className='!pl-12 py-2.5'
            />

            {!useAI && (
              <>
                <Input
                  label="Subject (Optional)"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter subject"
                  className="py-2.5"
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Message (Optional)
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Enter message body"
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white resize-none text-sm text-gray-700"
                  />
                </div>
              </>
            )}

            <div className="flex items-center gap-3 p-3 bg-blue-50/30 rounded-xl border border-blue-100/50">
              <input
                id="useAI"
                type="checkbox"
                checked={useAI}
                onChange={(e) => setUseAI(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500/20"
              />
              <label htmlFor="useAI" className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                <Wand2 className="w-4 h-4 text-purple-600" />
                Generate content using AI
              </label>
            </div>
          </div>

          <div className="mt-8 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-xl transition-colors border border-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-blue-600/10 flex items-center justify-center gap-2"
            >
              {isPending ? 'Sending...' : (
                <>
                  <Send className="w-4 h-4" />
                  Send Now
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
