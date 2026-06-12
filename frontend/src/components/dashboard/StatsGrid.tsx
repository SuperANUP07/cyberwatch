'use client'

import { useQuery } from '@tanstack/react-query'
import { TrendingUp, TrendingDown, Minus, AlertTriangle, Shield, Bug, Database } from 'lucide-react'
import { cn } from '@/lib/utils'
import { dashboardApi } from '@/lib/api/client'
import type { DashboardStats } from '@/types'

const MOCK_STATS: DashboardStats = {
  activeThreats:   2847,
  indiaIncidents:  341,
  newCves24h:      128,
  criticalCves24h: 23,
  dataBreaches:    19,
  feedsOnline:     16,
  lastUpdated:     new Date().toISOString(),
  trendsVsYesterday: {
    activeThreats:  12,
    indiaIncidents: 8,
    newCves24h:     5,
    dataBreaches:   -3,
  },
}

interface StatCardProps {
  label:       string
  value:       string | number
  sub?:        string
  change?:     number
  icon:        React.ReactNode
  iconBg:      string
  valueColor?: string
  highlight?:  boolean
}

function StatCard({ label, value, sub, change, icon, iconBg, valueColor, highlight }: StatCardProps) {
  const isPositive = change !== undefined && change > 0
  const isNegative = change !== undefined && change < 0
  const isNeutral  = change === undefined || change === 0

  return (
    <div className={cn(
      'relative overflow-hidden rounded-xl border p-5 transition-all hover:border-[#263556]',
      highlight
        ? 'bg-gradient-to-br from-orange-500/5 to-green-500/5 border-orange-500/20'
        : 'bg-[#0f1525] border-[#1e2d4a]'
    )}>
      {/* Background icon watermark */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-[0.06] text-6xl select-none pointer-events-none">
        {icon}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-[11px] text-[#5a6a8a] uppercase tracking-[0.6px] mb-2">
            {label}
          </p>
          <p className={cn('text-[30px] font-bold leading-none', valueColor || 'text-[#e2e8f8]')}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {sub && (
            <p className="text-[11px] text-[#5a6a8a] mt-1.5">{sub}</p>
          )}
          {change !== undefined && (
            <div className={cn(
              'flex items-center gap-1 mt-1.5 text-[11px] font-medium',
              isPositive && label.toLowerCase().includes('breach') ? 'text-green-400' :
              isPositive ? 'text-red-400' : 'text-green-400'
            )}>
              {isPositive ? (
                <TrendingUp size={12} />
              ) : isNegative ? (
                <TrendingDown size={12} />
              ) : (
                <Minus size={12} />
              )}
              <span>
                {isPositive ? '+' : ''}{change}% vs yesterday
              </span>
            </div>
          )}
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', iconBg)}>
          {icon}
        </div>
      </div>
    </div>
  )
}

export function DashboardStatsGrid() {
  const { data: stats = MOCK_STATS, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn:  dashboardApi.getStats,
    refetchInterval: 30_000,
  })

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-[120px] rounded-xl skeleton" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Active Threats"
        value={stats.activeThreats}
        change={stats.trendsVsYesterday.activeThreats}
        icon={<AlertTriangle size={20} className="text-red-400" />}
        iconBg="bg-red-500/15"
        valueColor="text-red-400"
      />
      <StatCard
        label="India Incidents"
        value={stats.indiaIncidents}
        sub="Across all sectors"
        change={stats.trendsVsYesterday.indiaIncidents}
        icon={<Shield size={20} className="text-orange-400" />}
        iconBg="bg-orange-500/15"
        valueColor="text-orange-400"
        highlight
      />
      <StatCard
        label="New CVEs (24h)"
        value={stats.newCves24h}
        sub={`${stats.criticalCves24h} critical severity`}
        change={stats.trendsVsYesterday.newCves24h}
        icon={<Bug size={20} className="text-yellow-400" />}
        iconBg="bg-yellow-500/15"
        valueColor="text-yellow-400"
      />
      <StatCard
        label="Data Breaches"
        value={stats.dataBreaches}
        sub="Active this week"
        change={stats.trendsVsYesterday.dataBreaches}
        icon={<Database size={20} className="text-purple-400" />}
        iconBg="bg-purple-500/15"
        valueColor="text-purple-400"
      />
    </div>
  )
}
