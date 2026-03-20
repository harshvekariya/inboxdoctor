'use client';

import { Mailbox, MailboxStatus } from '@/types';
import { Mail, CheckCircle2, XCircle, AlertCircle, Play, Pause, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import ActivityChart from './ActivityChart';
import { useMailboxRefreshHealth, useMailboxStatus } from '@/api/mailbox';

interface MailboxCardProps {
  mailbox: Mailbox;
}

export default function MailboxCard({ mailbox }: MailboxCardProps) {
  const {mutateAsync: toggleMailboxStatus, isPending: isMailboxStatusPending} = useMailboxStatus();

  const {mutateAsync: refreshMailboxHealth, isPending: isRefreshMailboxHealthPending} = useMailboxRefreshHealth();

  const getStatusColor = (status: MailboxStatus) => {
    switch (status) {
      case MailboxStatus.ACTIVE:
        return 'text-green-600 bg-green-50 ring-green-500/20';
      case MailboxStatus.PAUSED:
        return 'text-orange-600 bg-orange-50 ring-orange-500/20';
      case MailboxStatus.PENDING:
        return 'text-amber-600 bg-amber-50 ring-amber-500/20';
      case MailboxStatus.ERROR:
        return 'text-red-600 bg-red-50 ring-red-500/20';
    }
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className={cn(
               "w-10 h-10 rounded-full flex items-center justify-center font-medium",
               mailbox.provider === 'gmail' ? "bg-red-50 text-red-600" :
               mailbox.provider === 'outlook' ? "bg-blue-50 text-blue-600" :
               "bg-gray-100 text-gray-600"
            )}>
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 leading-none">{mailbox.email}</h3>
              <p className="text-sm text-gray-500 mt-1 capitalize">{mailbox.provider}</p>
            </div>
          </div>
          <span className={cn(
            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset uppercase tracking-wide",
            getStatusColor(mailbox.status)
          )}>
            {mailbox.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-500 font-medium mb-1 uppercase tracking-wide">Daily Target</p>
            <p className="text-2xl font-bold text-gray-900">{mailbox.dailyTarget}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-500 font-medium mb-1 uppercase tracking-wide">Health Score</p>
            <div className="flex items-end gap-1">
              <p className={cn("text-2xl font-bold", getHealthScoreColor(mailbox.health?.score ?? 0))}>
                {mailbox.health?.score ?? 'N/A'}
              </p>
              {mailbox.health && <span className="text-sm text-gray-400 mb-0.5">/100</span>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-6">
          <StatBox label="Sent" value={mailbox.stats.sent} />
          <StatBox label="Recv" value={mailbox.stats.received} />
          <StatBox label="Open" value={mailbox.stats.opens} />
          <StatBox label="Rep" value={mailbox.stats.replies} />
        </div>

        {mailbox.activity && mailbox.activity.length > 0 && (
          <div className="h-32 mb-6">
            <ActivityChart data={mailbox.activity} />
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <button
            onClick={() => refreshMailboxHealth({id: mailbox.id})}
            disabled={isRefreshMailboxHealthPending}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 flex items-center gap-1.5"
          >
            <Activity className="w-4 h-4" />
            {isRefreshMailboxHealthPending ? 'Checking...' : 'Run Health Check'}
          </button>
          
          <button
            onClick={() => toggleMailboxStatus({id: mailbox.id, status: mailbox.status})}
            disabled={isMailboxStatusPending}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-50",
              mailbox.status === MailboxStatus.ACTIVE 
                ? "bg-orange-50 text-orange-700 hover:bg-orange-100" 
                : "bg-green-50 text-green-700 hover:bg-green-100"
            )}
          >
            {isMailboxStatusPending ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : mailbox.status === MailboxStatus.ACTIVE ? (
              <><Pause className="w-4 h-4" /> Pause Warming</>
            ) : (
              <><Play className="w-4 h-4" /> Resume Warming</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <p className="text-xl font-bold text-gray-700">{value}</p>
      <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">{label}</p>
    </div>
  );
}
