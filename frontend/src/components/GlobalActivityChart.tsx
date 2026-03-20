'use client';
import { useMemo } from 'react';
import { Mailbox } from '@/types';
import ActivityChart from './ActivityChart';

export default function GlobalActivityChart({ mailboxes }: { mailboxes: Mailbox[] }) {
  const aggregatedData = useMemo(() => {
    const map = new Map<string, { date: string; sent: number; received: number }>();
    
    mailboxes.forEach(m => {
      m.activity?.forEach(act => {
        let entry = map.get(act.date);
        if (!entry) {
           entry = { date: act.date, sent: 0, received: 0 };
           map.set(act.date, entry);
        }
        entry.sent += act.sent;
        entry.received += act.received;
      });
    });

    const arr = Array.from(map.values()).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return arr.slice(-7);
  }, [mailboxes]);

  if (aggregatedData.length === 0) {
     return <div className="h-full flex items-center justify-center text-gray-400 text-sm font-medium border-2 border-dashed border-gray-100 rounded-xl">No activity data logged globally yet.</div>;
  }

  return <ActivityChart data={aggregatedData} />;
}
