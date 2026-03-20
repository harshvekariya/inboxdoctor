'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Plus, Mail } from 'lucide-react';
import api from '@/api/axios';
import Input from './FormField/Input';
import { extractErrors } from '@/lib/utils';
import { useCreateMailbox } from '@/api/mailbox';
import { useToast } from '@/lib/toast';

interface CreateMailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateMailboxModal({ isOpen, onClose }: CreateMailboxModalProps) {
  const [email, setEmail] = useState('');
  const [provider, setProvider] = useState('gmail');
  const [errorMsg, setErrorMsg] = useState('');

  const { success, error } = useToast();

  const { mutateAsync: createMailbox, isPending: isCreateMailboxLoading } = useCreateMailbox();

  const handleSubmit = async (e: React.FormEvent) => {
    try {
      e.preventDefault();
      setErrorMsg('');
      await createMailbox({ email, provider });
      setEmail('');
      setProvider('gmail');
      onClose();
      success('Mailbox created successfully');
    } catch (err) {
      const er = extractErrors(error);
      error(er);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-600" />
            Add Mailbox
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium mb-5 border border-red-100">
              {errorMsg}
            </div>
          )}

          <div className="space-y-5">
            <Input
              label="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@example.com"
              required
              icon='mail'
              iconPosition='start'
              iconClassName='absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400'
              className='!pl-12 py-2.5'
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Provider
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white appearance-none text-gray-700"
              >
                <option value="gmail">Google Workspace / Gmail</option>
                <option value="outlook">Microsoft Outlook / 365</option>
                <option value="other">Other IMAP/SMTP Provider</option>
              </select>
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
              disabled={isCreateMailboxLoading}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-blue-600/10"
            >
              {isCreateMailboxLoading ? 'Connecting...' : 'Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
