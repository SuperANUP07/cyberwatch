'use client'

import { useQuery } from '@tanstack/react-query'
import { feedsApi } from '@/lib/api/client'
import { AlertTriangle } from 'lucide-react'

const FALLBACK_ITEMS = [
  { tag: 'CRITICAL', text: 'RansomHub ransomware claims attack on Indian banking subsidiary — 450GB data' },
  { tag: 'HIGH',     text: 'CVE-2025-21334 actively exploited in Windows Hyper-V — patch immediately' },
  { tag: 'CERT-IN',  text: 'Advisory CI-2025-106: Ivanti Connect Secure exploitation in Indian organizations' },
  { tag: 'BREACH',   text: '8.3M Indian users\' data leaked — suspected food delivery platform origin' },
  { tag: 'APT',      text: 'APT41 resumes operations targeting South Asian telecom providers with new implant' },
  { tag: 'CISA',     text: 'Known Exploited Vulnerabilities catalog updated — 3 new critical entries added' },
  { tag: 'INDIA',    text: 'FedEx courier scam variant spreading across India — 12,000+ victims this week' },
  { tag: 'MALWARE',  text: 'New Mirai botnet variant detected — 12,000+ Indian IPs compromised and active' },
]

const TAG_COLORS: Record<string, string> = {
  CRITICAL: 'bg-red-500/20 text-red-400 border-red-500/30',
  HIGH:     'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'CERT-IN':'bg-blue-500/20 text-blue-400 border-blue-500/30',
  BREACH:   'bg-purple-500/20 text-purple-400 border-purple-500/30',
  APT:      'bg-pink-500/20 text-pink-400 border-pink-500/30',
  CISA:     'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  INDIA:    'bg-orange-500/20 text-orange-300 border-orange-500/30',
  MALWARE:  'bg-red-500/20 text-red-400 border-red-500/30',
  default:  'bg-[#1a2440] text-[#8896b3] border-[#263556]',
}

export function LiveTicker() {
  const { data: tickerItems } = useQuery({
    queryKey:    ['ticker'],
    queryFn:     feedsApi.getTicker,
    refetchInterval: 60_000, // refresh every minute
  })

  // Build display items from API or fallback
  const items: { tag: string; text: string }[] = tickerItems
    ? (tickerItems as any[]).map((t: string) => {
        const match = t.match(/^\[([^\]]+)\]\s*(.+)/)
        return match ? { tag: match[1], text: match[2] } : { tag: 'ALERT', text: t }
      })
    : FALLBACK_ITEMS

  // Double the items so the animation loops seamlessly
  const doubled = [...items, ...items]

  return (
    <div className="flex items-stretch border-b border-[#1e2d4a] bg-blue-500/[0.04] overflow-hidden flex-shrink-0">
      {/* Live label */}
      <div className="flex items-center gap-2 bg-blue-600 text-white text-[10px] font-bold px-3 uppercase tracking-[1px] flex-shrink-0">
        <span className="live-indicator" />
        LIVE
      </div>

      {/* Scroll container */}
      <div className="flex-1 overflow-hidden flex items-center">
        <div className="ticker-scroll flex gap-0 whitespace-nowrap">
          {doubled.map((item, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 px-5 border-r border-[#1e2d4a] text-[11px]"
            >
              <span
                className={`
                  inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase
                  border tracking-[0.5px] leading-none
                  ${TAG_COLORS[item.tag] || TAG_COLORS.default}
                `}
              >
                {item.tag}
              </span>
              <span className="text-[#8896b3]">{item.text}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
