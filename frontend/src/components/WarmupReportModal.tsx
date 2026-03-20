'use client';

import { Mailbox } from '@/types';
import { X, Activity, Mail, BarChart, MailQuestion } from 'lucide-react';
import { cn } from '@/lib/utils';
import ActivityChart from './ActivityChart';

interface Props {
  mailbox: Mailbox | null;
  onClose: () => void;
}

export default function WarmupReportModal({ mailbox, onClose }: Props) {
  if (!mailbox) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-gray-900/40 backdrop-blur-md p-4 animate-in fade-in zoom-in-95 duration-200" onClick={onClose}>
      <div className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-gray-100" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-white shadow-sm z-10">
          <div>
             <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3 tracking-tight">
               <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-sm"><Mail className="w-6 h-6"/></div>
               {mailbox.email}
             </h2>
             <p className="text-[11px] font-black text-gray-400 mt-2 uppercase tracking-widest">Global Mailbox Health Diagnostics & Warmup Report</p>
          </div>
          <button onClick={onClose} className="p-3 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-2xl transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-8 overflow-y-auto space-y-8 flex-1 bg-gray-50/50">
           
           {/* Activity & Stats Grid */}
           <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
             <StatBox label="Lifetime Sent" value={mailbox.stats.sent} />
             <StatBox label="Lifetime Received" value={mailbox.stats.received} />
             <StatBox label="Organic Opens" value={mailbox.stats.opens} />
             <StatBox label="Human Replies" value={mailbox.stats.replies} />
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             {/* Health Snapshot */}
             <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm">
               <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500"/> Infrastructure Compliance Map
               </h3>
               <div className="grid grid-cols-2 gap-3">
                  {mailbox.health && Object.entries(mailbox.health).filter(([k]) => !['score','issues'].includes(k)).map(([key, val]) => (
                     <div key={key} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex flex-col justify-center hover:bg-gray-100 transition-colors">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                        {typeof val === 'boolean' ? (
                           <div className="flex items-center gap-2">
                             <div className={cn("w-2.5 h-2.5 rounded-full shadow-sm", val ? "bg-green-500" : "bg-red-500")} />
                             <span className={cn("text-xs font-bold", val ? "text-green-700" : "text-red-700")}>{val ? 'PASS' : 'FAIL'}</span>
                           </div>
                        ) : (
                           <span className="text-xl font-black text-gray-900 tracking-tighter">{String(val)}</span>
                        )}
                     </div>
                  ))}
               </div>
             </div>

             {/* Activity Trend Graph */}
             <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col">
                <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                   <BarChart className="w-4 h-4 text-blue-500"/> Outbound Velocity Signature
                </h3>
                {mailbox.activity && mailbox.activity.length > 0 ? (
                  <div className="flex-1 min-h-[250px] w-full">
                    <ActivityChart data={mailbox.activity} />
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-gray-100 rounded-[2rem] bg-gray-50/50">
                    <MailQuestion className="w-10 h-10 text-gray-300 mb-3" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Velocity Logged</p>
                  </div>
                )}
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-gray-100 rounded-[2rem] p-6 text-center shadow-sm hover:border-blue-200 transition-colors hover:shadow-md cursor-default">
      <p className="text-4xl font-black text-gray-900 mb-2 tracking-tighter">{value}</p>
      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{label}</p>
    </div>
  );
}
