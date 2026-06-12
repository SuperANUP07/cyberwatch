'use client'

import { useQuery } from '@tanstack/react-query'
import { AlertCircle, TrendingUp, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { scamsApi } from '@/lib/api/client'
import type { ScamReport } from '@/types'

const MOCK_ALERTS: ScamReport[] = [
  {
    id: '1',
    title: 'FedEx Digital Arrest Scam',
    description: 'Fraudsters posing as FedEx agents and CBI officers claim illegal items were found in a parcel in your name, demanding payment to avoid arrest.',
    scamType: 'social_engineering' as any,
    targetMethod: 'phone',
    country: 'IN',
    state: 'Pan-India',
    victimCount: 12000,
    financialLoss: 45000000,
    currency: 'INR',
    reportedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    source: 'cert_in',
    iocs: [],
    isVerified: true,
    severity: 'critical' as any,
  },
  {
    id: '2',
    title: 'Aadhaar OTP Phishing Campaign',
    description: 'Fake UIDAI SMS messages and website links requesting OTP for "mandatory Aadhaar verification update" — links to credential harvesting sites.',
    scamType: 'phishing',
    targetMethod: 'sms',
    country: 'IN',
    victimCount: 40000,
    reportedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    source: 'cert_in',
    iocs: ['uidai-verify[.]in', 'aadhaar-update[.]net'],
    isVerified: true,
    severity: 'high' as any,
  },
  {
    id: '3',
    title: 'WhatsApp Part-Time Job Scam',
    description: 'Fake job offers on WhatsApp/Telegram requesting small initial deposits for "task completion" before larger payouts. Uses crypto wallets.',
    scamType: 'crypto_scam',
    targetMethod: 'whatsapp',
    country: 'IN',
    financialLoss: 45000000,
    currency: 'INR',
    reportedAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    source: 'cert_in',
    iocs: [],
    isVerified: true,
    severity: 'high' as any,
  },
  {
    id: '4',
    title: 'KYC Expiry Banking Fraud',
    description: 'SMS/calls claiming bank account KYC is expiring. Victims directed to fake banking portal where credentials are harvested.',
    scamType: 'banking_fraud',
    targetMethod: 'sms',
    country: 'IN',
    victimCount: 8000,
    reportedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    source: 'cert_in',
    iocs: [],
    isVerified: true,
    severity: 'high' as any,
  },
]

const SEVERITY_STYLES: Record<string, { bg: string; border: string; text: string; tag: string }> = {
  critical: {
    bg:     'bg-red-500/5',
    border: 'border-red-500/25',
    text:   'text-red-400',
    tag:    '🚨 TRENDING',
  },
  high: {
    bg:     'bg-orange-500/5',
    border: 'border-orange-500/25',
    text:   'text-orange-400',
    tag:    '⚠ ACTIVE',
  },
  medium: {
    bg:     'bg-yellow-500/5',
    border: 'border-yellow-500/25',
    text:   'text-yellow-400',
    tag:    '📢 ALERT',
  },
}

function formatINR(amount: number) {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)} Cr`
  if (amount >= 100000)  return `₹${(amount / 100000).toFixed(1)} L`
  return `₹${amount.toLocaleString()}`
}

export function IndiaScamAlerts() {
  const { data: alerts = MOCK_ALERTS } = useQuery({
    queryKey: ['scam-alerts'],
    queryFn:  scamsApi.getLatestAlerts,
    refetchInterval: 120_000,
  })

  return (
    <div className="cyber-card p-5 india-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[13px] font-semibold text-[#e2e8f8]">
            🇮🇳 India Scam Alert Board
          </h3>
          <p className="text-[11px] text-[#5a6a8a] mt-0.5">
            CERT-In · MHA CyberDost · NCCRP
          </p>
        </div>
        <Link
          href="/scams"
          className="text-[11px] text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
        >
          View all <ExternalLink size={11} />
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        {alerts.slice(0, 4).map((alert) => {
          const sev = (alert as any).severity as string
          const style = SEVERITY_STYLES[sev] || SEVERITY_STYLES.medium

          return (
            <div
              key={alert.id}
              className={cn(
                'rounded-lg p-3 border transition-all hover:border-opacity-50 cursor-pointer',
                style.bg, style.border
              )}
            >
              <div className={cn('text-[11px] font-semibold mb-1.5', style.text)}>
                {style.tag}: {alert.title}
              </div>
              <p className="text-[12px] text-[#8896b3] leading-relaxed line-clamp-2">
                {alert.description}
              </p>
              <div className="flex items-center gap-3 mt-2 text-[10px] text-[#5a6a8a]">
                {alert.victimCount && (
                  <span className="flex items-center gap-1">
                    <TrendingUp size={10} />
                    {alert.victimCount.toLocaleString()} victims
                  </span>
                )}
                {alert.financialLoss && (
                  <span>{formatINR(alert.financialLoss)} lost</span>
                )}
                <span className="capitalize">{alert.targetMethod.replace(/_/g, ' ')}</span>
                {alert.state && <span>{alert.state}</span>}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-[#1e2d4a] flex items-center justify-between">
        <p className="text-[11px] text-[#5a6a8a]">
          Report a scam at{' '}
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            cybercrime.gov.in
          </a>{' '}
          or call <span className="text-[#e2e8f8]">1930</span>
        </p>
        <AlertCircle size={14} className="text-orange-400" />
      </div>
    </div>
  )
}
