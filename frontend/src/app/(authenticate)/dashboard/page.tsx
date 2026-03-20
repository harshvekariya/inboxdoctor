'use client';

import { useState } from 'react';
import { Plus, Inbox, Filter } from 'lucide-react';
import api from '@/api/axios';
import { ApiResponse, Mailbox, MailboxStatus } from '@/types';
import DashboardOverview from '@/components/DashboardOverview';
import MailboxTable from '@/components/MailboxTable';
import WarmupReportModal from '@/components/WarmupReportModal';
import CreateMailboxModal from '@/components/CreateMailboxModal';
import { useSocket } from '@/lib/SocketProvider';
import { useMailboxes } from '@/api/mailbox';

export default function Dashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | MailboxStatus>('all');
  const [selectedMailbox, setSelectedMailbox] = useState<Mailbox | null>(null);
  const { connected } = useSocket();

  const { data: mailboxes, isLoading, isError, refetch } = useMailboxes();

  const filteredMailboxes = mailboxes?.filter(
    (m) => filterMode === 'all' || m.status === filterMode
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mailboxes</h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
            Manage your email warmup queue
            {connected && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-50 text-green-600 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as any)}
              className="appearance-none pl-9 pr-8 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Mailboxes</option>
              <option value={MailboxStatus.ACTIVE}>Active</option>
              <option value={MailboxStatus.PAUSED}>Paused</option>
              <option value={MailboxStatus.PENDING}>Pending / Errors</option>
            </select>
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Mailbox
          </button>
        </div>
      </div>

      {!isLoading && !isError && mailboxes && mailboxes.length > 0 && (
        <DashboardOverview mailboxes={filteredMailboxes || []} />
      )}

      {isLoading ? (
        <div className="bg-white rounded-[2rem] border border-gray-100 p-12 flex flex-col items-center justify-center animate-pulse min-h-[400px] shadow-sm">
          <div className="w-16 h-16 bg-gray-100/80 rounded-2xl mb-6 shadow-none" />
          <div className="w-64 h-4 bg-gray-100/80 rounded-full mb-3 shadow-none" />
          <div className="w-48 h-3 bg-gray-50/80 rounded-full shadow-none" />
        </div>
      ) : isError ? (
        <div className="bg-red-50 border border-red-100 text-red-600 p-12 rounded-[2rem] text-center flex flex-col items-center justify-center min-h-[400px]">
          <Inbox className="w-16 h-16 text-red-300 mb-6 drop-shadow-sm" />
          <h3 className="text-2xl font-black mb-2 tracking-tight">Failed to load payload</h3>
          <p className="text-red-500/80 mb-8 font-bold">There was a critical error communicating with the orchestration server.</p>
          <button onClick={() => refetch()} className="px-6 py-3 bg-red-600 text-white rounded-xl text-sm font-black hover:bg-red-700 transition-colors shadow-md">
            Retry Connection Request
          </button>
        </div>
      ) : !filteredMailboxes || filteredMailboxes.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-gray-200 p-16 rounded-[2rem] text-center flex flex-col items-center justify-center min-h-[400px]">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-6 shadow-[0_4px_20px_-4px_rgba(59,130,246,0.3)] border border-blue-100">
            <Inbox className="w-10 h-10" />
          </div>
          <h3 className="text-3xl font-black text-gray-900 mb-3 tracking-tighter">No Active Mailboxes</h3>
          <p className="text-gray-500 max-w-sm mb-8 font-bold text-sm">
            {filterMode === 'all'
              ? "You haven't connected any email accounts yet. Connect an external provider to launch your first warmup cycle!"
              : `You don't have any mailboxes matching the "${filterMode}" status slice.`}
          </p>
          {filterMode === 'all' && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              <Plus className="w-5 h-5 bg-white/20 rounded-full p-0.5" />
              Add Your First Mailbox
            </button>
          )}
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150 fill-mode-both">
          <MailboxTable mailboxes={filteredMailboxes || []} onRowClick={(m) => setSelectedMailbox(m)} />
        </div>
      )}

      <CreateMailboxModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      {selectedMailbox && <WarmupReportModal mailbox={selectedMailbox} onClose={() => setSelectedMailbox(null)} />}
    </div>
  );
}
