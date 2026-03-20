'use client';

import { DailyActivity } from '@/types';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';

interface ActivityChartProps {
  data: DailyActivity[];
}

export default function ActivityChart({ data }: ActivityChartProps) {
  // Sort data chronologically just in case, and format dates for the X axis
  const formattedData = [...data]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((item) => ({
      ...item,
      displayDate: format(parseISO(item.date), 'MMM d'),
    }));

  if (formattedData.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center text-sm text-gray-400">
        No activity data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={formattedData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis 
          dataKey="displayDate" 
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 10, fill: '#64748b' }}
          dy={10}
        />
        <YAxis 
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 10, fill: '#64748b' }}
          dx={-10}
        />
        <Tooltip 
          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
          itemStyle={{ padding: '0px' }}
        />
        <Line
          type="monotone"
          dataKey="sent"
          name="Sent"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
        <Line
          type="monotone"
          dataKey="received"
          name="Received"
          stroke="#10b981"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
