import { Suspense } from 'react'
import { Metadata } from 'next'
import { DashboardStatsGrid } from '@/components/dashboard/StatsGrid'
import { ThreatTrendChart } from '@/components/charts/ThreatTrendChart'
import { IndiaScamAlerts } from '@/components/india/ScamAlerts'
import { LiveThreatFeed } from '@/components/threats/LiveThreatFeed'
import { ThreatTypeChart } from '@/components/charts/ThreatTypeChart'
import { IndustryRiskPanel } from '@/components/dashboard/IndustryRiskPanel'
import { LatestCVEs } from '@/components/dashboard/LatestCVEs'
import { CountryHeatmap } from '@/components/dashboard/CountryHeatmap'

export const metadata: Metadata = {
  title: 'Dashboard',
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5 p-5 max-w-[1600px] mx-auto">
      {/* Stats Row */}
      <Suspense fallback={<div className="h-[120px] skeleton rounded-xl" />}>
        <DashboardStatsGrid />
      </Suspense>

      {/* Chart + Feed Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-5">
          <Suspense fallback={<div className="h-[280px] skeleton rounded-xl" />}>
            <ThreatTrendChart />
          </Suspense>
          <Suspense fallback={<div className="h-[400px] skeleton rounded-xl" />}>
            <LiveThreatFeed />
          </Suspense>
        </div>

        <div className="flex flex-col gap-5">
          <Suspense fallback={<div className="h-[220px] skeleton rounded-xl" />}>
            <ThreatTypeChart />
          </Suspense>
          <Suspense fallback={<div className="h-[240px] skeleton rounded-xl" />}>
            <IndustryRiskPanel />
          </Suspense>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Suspense fallback={<div className="h-[300px] skeleton rounded-xl" />}>
          <LatestCVEs />
        </Suspense>
        <Suspense fallback={<div className="h-[300px] skeleton rounded-xl" />}>
          <CountryHeatmap />
        </Suspense>
        <Suspense fallback={<div className="h-[300px] skeleton rounded-xl" />}>
          <IndiaScamAlerts />
        </Suspense>
      </div>
    </div>
  )
}
