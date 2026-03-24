'use client';

import { Mailbox, MailboxStatus } from '@/types';
import { Mail, ChevronDown, ChevronUp, Play, Pause, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useMemo } from 'react';
import { useMailboxStatus, useMailboxRefreshHealth } from '@/api/mailbox';
import SendDirectMailModal from './SendDirectMailModal';

interface Props {
  mailboxes: Mailbox[];
  onRowClick?: (mailbox: Mailbox) => void;
}

type SortField = 'email' | 'provider' | 'status' | 'health' | 'target' | 'activity';

export default function MailboxTable({ mailboxes, onRowClick }: Props) {
  const [sortField, setSortField] = useState<SortField>('health');
  const [sortAsc, setSortAsc] = useState(true);

  const { mutateAsync: toggleMailboxStatus, isPending: isMailboxStatusPending } = useMailboxStatus();
  const { mutateAsync: refreshMailboxHealth, isPending: isRefreshMailboxHealthPending } = useMailboxRefreshHealth();

  const [selectedMailbox, setSelectedMailbox] = useState<Mailbox | null>(null);
  const [isSendMailModalOpen, setIsSendMailModalOpen] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(false); // Default descending for new sorts
    }
  };

  const sortedMailboxes = useMemo(() => {
    return [...mailboxes].sort((a, b) => {
      let valA: any = a[sortField as keyof Mailbox];
      let valB: any = b[sortField as keyof Mailbox];

      if (sortField === 'health') {
        valA = a.health?.score ?? 0;
        valB = b.health?.score ?? 0;
      }
      if (sortField === 'target') {
        valA = a.dailyTarget;
        valB = b.dailyTarget;
      }
      if (sortField === 'activity') {
        valA = a.activity?.[a.activity.length - 1]?.date ? new Date(a.activity[a.activity.length - 1].date).getTime() : 0;
        valB = b.activity?.[b.activity.length - 1]?.date ? new Date(b.activity[b.activity.length - 1].date).getTime() : 0;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [mailboxes, sortField, sortAsc]);

  const getStatusColor = (status: MailboxStatus) => {
    switch (status) {
      case MailboxStatus.ACTIVE: return 'text-green-600 bg-green-50 ring-green-500/20';
      case MailboxStatus.PAUSED: return 'text-orange-600 bg-orange-50 ring-orange-500/20';
      case MailboxStatus.PENDING: return 'text-amber-600 bg-amber-50 ring-amber-500/20';
      case MailboxStatus.ERROR: return 'text-red-600 bg-red-50 ring-red-500/20';
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronDown className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />;
    return sortAsc ? <ChevronUp className="w-3 h-3 text-blue-600" /> : <ChevronDown className="w-3 h-3 text-blue-600" />;
  };

  return (
    <div className="bg-white border border-gray-100 rounded-3xl shadow-[0_4px_24px_-12px_rgba(0,0,0,0.06)] overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-gray-50/80 text-[10px] font-black uppercase tracking-widest text-gray-400 cursor-pointer border-b border-gray-100">
            <tr>
              <th className="px-6 py-5 group hover:bg-gray-100/50 transition-colors" onClick={() => handleSort('email')}>
                <div className="flex items-center gap-2">Mailbox Handle <SortIcon field="email" /></div>
              </th>
              <th className="px-6 py-5 group hover:bg-gray-100/50 transition-colors" onClick={() => handleSort('provider')}>
                <div className="flex items-center gap-2">Provider <SortIcon field="provider" /></div>
              </th>
              <th className="px-6 py-5 group hover:bg-gray-100/50 transition-colors" onClick={() => handleSort('status')}>
                <div className="flex items-center gap-2">Engine State <SortIcon field="status" /></div>
              </th>
              <th className="px-6 py-5 group hover:bg-gray-100/50 transition-colors" onClick={() => handleSort('target')}>
                <div className="flex items-center gap-2">Target Volume <SortIcon field="target" /></div>
              </th>
              <th className="px-6 py-5 group hover:bg-gray-100/50 transition-colors" onClick={() => handleSort('health')}>
                <div className="flex items-center gap-2">Health Grade <SortIcon field="health" /></div>
              </th>
              <th className="px-6 py-5 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {sortedMailboxes.map((m) => (
              <tr key={m.id} className="hover:bg-blue-50/40 transition-colors cursor-pointer group" onClick={() => onRowClick?.(m)}>
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-900 flex items-center gap-3">
                    <div className={cn("p-2 rounded-xl transition-colors", 
                      m.provider === 'gmail' ? 'bg-red-50 text-red-500 group-hover:bg-red-100' :
                      m.provider === 'outlook' ? 'bg-blue-50 text-blue-500 group-hover:bg-blue-100' : 'bg-gray-100 text-gray-500'
                    )}>
                       <Mail className="w-4 h-4" />
                    </div>
                    {m.email}
                  </div>
                </td>
                <td className="px-6 py-4 font-bold capitalize text-gray-500">{m.provider}</td>
                <td className="px-6 py-4">
                  <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black ring-1 ring-inset uppercase tracking-widest", getStatusColor(m.status))}>
                    {m.status}
                  </span>
                </td>
                <td className="px-6 py-4 font-black text-gray-900 text-base">{m.dailyTarget}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("font-black text-base drop-shadow-sm", 
                       (m.health?.score ?? 0) >= 80 ? 'text-green-500' : 
                       (m.health?.score ?? 0) >= 60 ? 'text-amber-500' : 'text-red-500')}>
                      {m.health?.score ?? 'N/A'}
                    </span>
                    {m.health?.score && <span className="text-[10px] font-bold text-gray-300">/100</span>}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedMailbox(m); setIsSendMailModalOpen(true); }}
                      className="p-2.5 text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                      title="Send Instant Mail"
                    >
                      <Mail className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); refreshMailboxHealth({id: m.id}); }}
                      disabled={isRefreshMailboxHealthPending}
                      className="p-2.5 text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                      title="Run Diagnostic Profile"
                    >
                      <Activity className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleMailboxStatus({id: m.id, status: m.status}); }}
                      disabled={isMailboxStatusPending}
                      className={cn(
                        "p-2.5 rounded-xl transition-all shadow-sm font-bold flex items-center gap-2",
                        m.status === MailboxStatus.ACTIVE 
                          ? "bg-orange-50 text-orange-600 hover:bg-orange-500 hover:text-white" 
                          : "bg-green-50 text-green-600 hover:bg-green-500 hover:text-white"
                      )}
                      title={m.status === MailboxStatus.ACTIVE ? "Pause Volume" : "Resume Flow"}
                    >
                      {m.status === MailboxStatus.ACTIVE ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedMailbox && (
        <SendDirectMailModal
          isOpen={isSendMailModalOpen}
          onClose={() => { setIsSendMailModalOpen(false); setSelectedMailbox(null); }}
          mailbox={selectedMailbox}
        />
      )}
    </div>
  );
}
