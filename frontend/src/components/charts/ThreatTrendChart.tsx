'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { dashboardApi } from '@/lib/api/client'
import { cn } from '@/lib/utils'

type Period = '24h' | '7d' | '30d'

// Fallback mock data
const MOCK_DATA = {
  '24h': Array.from({ length: 24 }, (_, i) => ({
    time: `${String(i).padStart(2, '0')}:00`,
    critical: Math.floor(Math.random() * 15 + 5),
    high:     Math.floor(Math.random() * 30 + 10),
    medium:   Math.floor(Math.random() * 50 + 20),
    india:    Math.floor(Math.random() * 20 + 5),
  })),
  '7d': ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day) => ({
    time:     day,
    critical: Math.floor(Math.random() * 80 + 30),
    high:     Math.floor(Math.random() * 150 + 80),
    medium:   Math.floor(Math.random() * 250 + 100),
    india:    Math.floor(Math.random() * 60 + 20),
  })),
  '30d': Array.from({ length: 30 }, (_, i) => ({
    time: `Jun ${i + 1}`,
    critical: Math.floor(Math.random() * 100 + 40),
    high:     Math.floor(Math.random() * 200 + 100),
    medium:   Math.floor(Math.random() * 350 + 150),
    india:    Math.floor(Math.random() * 80 + 30),
  })),
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0f1525] border border-[#263556] rounded-lg p-3 shadow-xl">
      <p className="text-[11px] text-[#5a6a8a] mb-2">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center gap-2 text-[12px]">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: entry.color }}
          />
          <span className="text-[#8896b3] capitalize">{entry.name}:</span>
          <span className="text-[#e2e8f8] font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export function ThreatTrendChart() {
  const [period, setPeriod] = useState<Period>('7d')

  const { data: chartData = MOCK_DATA[period] } = useQuery({
    queryKey: ['attack-timeline', period],
    queryFn:  () => dashboardApi.getAttackTimeline(period),
    placeholderData: MOCK_DATA[period],
  })

  return (
    <div className="cyber-card p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-[13px] font-semibold text-[#e2e8f8]">Attack Trend Analysis</h3>
          <p className="text-[11px] text-[#5a6a8a] mt-0.5">
            Incidents by severity over time
          </p>
        </div>
        <div className="flex bg-[#151d33] rounded-lg p-1 border border-[#1e2d4a]">
          {(['24h', '7d', '30d'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-3 py-1.5 rounded-md text-[11px] font-medium transition-all',
                period === p
                  ? 'bg-[#0f1525] text-[#e2e8f8] shadow-sm'
                  : 'text-[#5a6a8a] hover:text-[#8896b3]'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="criticalGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="highGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#f97316" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#f97316" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="mediumGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#eab308" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#eab308" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="indiaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#f97316" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#f97316" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: '#5a6a8a' }}
            axisLine={{ stroke: '#1e2d4a' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#5a6a8a' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: '#8896b3', paddingTop: 12 }}
            iconType="circle"
            iconSize={8}
          />
          <Area
            type="monotone" dataKey="critical"
            stroke="#ef4444" strokeWidth={1.5}
            fill="url(#criticalGrad)"
          />
          <Area
            type="monotone" dataKey="high"
            stroke="#f97316" strokeWidth={1.5}
            fill="url(#highGrad)"
          />
          <Area
            type="monotone" dataKey="medium"
            stroke="#eab308" strokeWidth={1.5}
            fill="url(#mediumGrad)"
          />
          <Area
            type="monotone" dataKey="india"
            stroke="#fb923c" strokeWidth={2}
            strokeDasharray="4 2"
            fill="url(#indiaGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
