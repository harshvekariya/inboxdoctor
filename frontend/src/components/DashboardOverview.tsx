'use client';

import { Mailbox, MailboxStatus } from '@/types';
import { Activity, Mail, CheckCircle2, AlertCircle, HeartPulse, BarChart3, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import GlobalActivityChart from './GlobalActivityChart';

interface Props {
  mailboxes: Mailbox[];
}

export default function DashboardOverview({ mailboxes }: Props) {
  const stats = useMemo(() => {
    let total = mailboxes.length;
    let active = 0, paused = 0, pending = 0;
    let totalHealth = 0, healthCount = 0;
    let healthyCount = 0, mediumCount = 0, riskCount = 0;
    let totalSent = 0;

    mailboxes.forEach(m => {
      if (m.status === MailboxStatus.ACTIVE) active++;
      else if (m.status === MailboxStatus.PAUSED) paused++;
      else pending++;

      if (m.health) {
        totalHealth += m.health.score;
        healthCount++;
        
        if (m.health.score >= 80) healthyCount++;
        else if (m.health.score >= 60) mediumCount++;
        else riskCount++;
      }
      
      totalSent += m.stats.sent;
    });

    return {
      total, active, paused, pending,
      avgHealth: healthCount ? Math.round(totalHealth / healthCount) : 0,
      healthyCount, mediumCount, riskCount,
      totalSent
    };
  }, [mailboxes]);

  if (!mailboxes || mailboxes.length === 0) return null;

  return (
    <div className="space-y-6 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* STEP 37: Dashboard Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard title="Total Assigned" value={stats.total} icon={Mail} color="blue" />
        <StatCard title="Active Systems" value={stats.active} icon={CheckCircle2} color="green" />
        <StatCard title="Paused Pools" value={stats.paused} icon={Activity} color="orange" />
        <StatCard title="Pending / Error" value={stats.pending} icon={AlertCircle} color="red" />
        <StatCard title="Global Health" value={`${stats.avgHealth}%`} icon={HeartPulse} color="indigo" />
        <StatCard title="Lifetime Sent" value={stats.totalSent} icon={TrendingUp} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* STEP 38: Aggregated Activity Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
             <BarChart3 className="w-5 h-5 text-blue-600" />
             <h3 className="font-semibold text-gray-900 text-lg">Platform Output (7 Days)</h3>
          </div>
          <div className="h-64">
             <GlobalActivityChart mailboxes={mailboxes} />
          </div>
        </div>

        {/* STEP 39: Health Distribution View */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-6">
             <HeartPulse className="w-5 h-5 text-rose-500" />
             <h3 className="font-semibold text-gray-900 text-lg">Health Integrity</h3>
          </div>
          <div className="flex-1 flex flex-col justify-center space-y-6 px-2">
             <HealthBar label="Optimal Score (>80)" count={stats.healthyCount} total={stats.total} color="bg-green-500" />
             <HealthBar label="Moderate Risk (60-80)" count={stats.mediumCount} total={stats.total} color="bg-amber-500" />
             <HealthBar label="Critical Risk (<60)" count={stats.riskCount} total={stats.total} color="bg-red-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  const colorStyles: any = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    green: "bg-green-50 text-green-600 border-green-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100",
    red: "bg-red-50 text-red-600 border-red-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
  };
  
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)] flex flex-col hover:border-blue-100 transition-colors">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors ${colorStyles[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-3xl font-black text-gray-900 mb-1 tracking-tight">{value}</p>
      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">{title}</p>
    </div>
  );
}

function HealthBar({ label, count, total, color }: any) {
  const percentage = total === 0 ? 0 : Math.round((count / total) * 100);
  return (
    <div>
      <div className="flex justify-between text-sm mb-2.5">
        <span className="font-bold text-gray-700">{label}</span>
        <span className="text-gray-500 font-semibold">{count} ({percentage}%)</span>
      </div>
      <div className="h-2.5 w-full bg-gray-100/80 rounded-full overflow-hidden shadow-inner">
        <div className={`h-full ${color} rounded-full transition-all duration-1000 ease-out`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
