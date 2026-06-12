'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ExternalLink, ThumbsUp, Flag, Eye } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ThreatArticle, Severity } from '@/types'

const SEVERITY_CONFIG: Record<Severity, { dot: string; badge: string; label: string }> = {
  critical: { dot: 'bg-red-500',    badge: 'badge-critical', label: 'Critical' },
  high:     { dot: 'bg-orange-500', badge: 'badge-high',     label: 'High'     },
  medium:   { dot: 'bg-yellow-500', badge: 'badge-medium',   label: 'Medium'   },
  low:      { dot: 'bg-green-500',  badge: 'badge-low',      label: 'Low'      },
  info:     { dot: 'bg-blue-500',   badge: 'badge-info',     label: 'Info'     },
}

const THREAT_LABELS: Record<string, string> = {
  phishing:         'Phishing',
  ransomware:       'Ransomware',
  malware:          'Malware',
  data_breach:      'Data Breach',
  apt:              'APT',
  zero_day:         'Zero-Day',
  ddos:             'DDoS',
  smishing:         'Smishing',
  supply_chain:     'Supply Chain',
  banking_fraud:    'Banking Fraud',
  credential_theft: 'Cred. Theft',
  crypto_scam:      'Crypto Scam',
  vulnerability:    'Vulnerability',
  other:            'Other',
}

const COUNTRY_FLAGS: Record<string, string> = {
  IN: '🇮🇳', US: '🇺🇸', GB: '🇬🇧', DE: '🇩🇪', FR: '🇫🇷',
  AU: '🇦🇺', CA: '🇨🇦', SG: '🇸🇬', JP: '🇯🇵', CN: '🇨🇳',
  RU: '🇷🇺', UA: '🇺🇦', GLOBAL: '🌍',
}

interface ThreatCardProps {
  article:   ThreatArticle
  compact?:  boolean
  className?: string
  onUpvote?: (id: string) => void
  onReport?: (id: string) => void
}

export function ThreatCard({
  article, compact = false, className, onUpvote, onReport,
}: ThreatCardProps) {
  const sev     = SEVERITY_CONFIG[article.severity] || SEVERITY_CONFIG.info
  const timeAgo = formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })
  const flag    = COUNTRY_FLAGS[article.country] || '🌐'

  if (compact) {
    return (
      <Link
        href={`/threats/${article.id}`}
        className={cn(
          'flex gap-3 py-3 border-b border-[#1e2d4a] last:border-0',
          'hover:bg-[#151d33]/50 -mx-4 px-4 transition-colors group',
          className
        )}
      >
        <div className={cn('w-2 h-2 rounded-full mt-1.5 flex-shrink-0', sev.dot)} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] text-[#e2e8f8] leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">
            {article.title}
          </p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-[11px] text-blue-400">{article.source.replace(/_/g, ' ')}</span>
            <span className="text-[#5a6a8a]">·</span>
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide', sev.badge)}>
              {sev.label}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400 font-medium uppercase tracking-wide">
              {THREAT_LABELS[article.threatType] || article.threatType}
            </span>
            <span className="text-[#5a6a8a]">·</span>
            <span className="text-[11px] text-[#5a6a8a]">{flag} {article.country}</span>
            <span className="text-[#5a6a8a]">·</span>
            <span className="text-[11px] text-[#5a6a8a]">{timeAgo}</span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <article
      className={cn(
        'cyber-card p-4 hover:border-[#263556] transition-all duration-200',
        article.severity === 'critical' && 'border-red-500/30 hover:border-red-500/50',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wide', sev.badge)}>
            {sev.label}
          </span>
          <span className="text-[10px] px-2 py-1 rounded bg-purple-500/15 text-purple-400 font-medium uppercase tracking-wide border border-purple-500/20">
            {THREAT_LABELS[article.threatType] || article.threatType}
          </span>
          {article.isAnonymous && (
            <span className="text-[10px] px-2 py-1 rounded bg-[#1a2440] text-[#8896b3] border border-[#263556]">
              Community
            </span>
          )}
          {article.indiaFocus && (
            <span className="text-[10px] px-2 py-1 rounded bg-orange-500/15 text-orange-400 border border-orange-500/20">
              🇮🇳 India
            </span>
          )}
        </div>
        {article.riskScore >= 80 && (
          <div className="flex-shrink-0 text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded">
            Risk {article.riskScore}
          </div>
        )}
      </div>

      {/* Title */}
      <Link href={`/threats/${article.id}`}>
        <h3 className="text-[14px] font-medium text-[#e2e8f8] leading-snug mb-2 hover:text-blue-400 transition-colors cursor-pointer">
          {article.title}
        </h3>
      </Link>

      {/* Summary */}
      {article.summary && (
        <p className="text-[12px] text-[#8896b3] leading-relaxed mb-3 line-clamp-2">
          {article.summary}
        </p>
      )}

      {/* CVE / IOC badges */}
      {(article.cveIds.length > 0 || article.iocRefs.length > 0) && (
        <div className="flex gap-2 mb-3 flex-wrap">
          {article.cveIds.slice(0, 3).map((cve) => (
            <Link key={cve} href={`/cve/${cve}`}>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded hover:bg-blue-500/20 transition-colors">
                {cve}
              </span>
            </Link>
          ))}
          {article.iocRefs.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 bg-[#1a2440] text-[#8896b3] border border-[#263556] rounded">
              {article.iocRefs.length} IOC{article.iocRefs.length > 1 ? 's' : ''}
            </span>
          )}
          {article.threatActor && (
            <span className="text-[10px] px-2 py-0.5 bg-pink-500/10 text-pink-400 border border-pink-500/20 rounded">
              {article.threatActor}
            </span>
          )}
        </div>
      )}

      {/* AI Summary */}
      {article.aiSummary && (
        <div className="mb-3 p-2.5 bg-blue-500/5 border border-blue-500/15 rounded-lg">
          <div className="text-[9px] text-blue-400 uppercase tracking-wider font-semibold mb-1">
            AI Summary
          </div>
          <p className="text-[11px] text-[#8896b3] leading-relaxed">
            {article.aiSummary}
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1e2d4a]">
        <div className="flex items-center gap-3 text-[11px] text-[#5a6a8a] flex-wrap">
          <span className="text-blue-400/80 font-medium">
            {article.source.replace(/_/g, ' ').toUpperCase()}
          </span>
          <span>·</span>
          <span>{flag} {article.country}</span>
          {article.industry && (
            <>
              <span>·</span>
              <span className="capitalize">{article.industry.replace(/_/g, ' ')}</span>
            </>
          )}
          <span>·</span>
          <span title={new Date(article.publishedAt).toLocaleString()}>{timeAgo}</span>
          {article.authorAlias && (
            <>
              <span>·</span>
              <span className="text-[#8896b3]">@{article.authorAlias}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpvote?.(article.id)}
            className="flex items-center gap-1 text-[11px] text-[#5a6a8a] hover:text-green-400 transition-colors"
          >
            <ThumbsUp size={12} />
            <span>{article.upvotes}</span>
          </button>
          <span className="text-[#5a6a8a]">·</span>
          <span className="flex items-center gap-1 text-[11px] text-[#5a6a8a]">
            <Eye size={12} />
            {article.views}
          </span>
          <span className="text-[#5a6a8a]">·</span>
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#5a6a8a] hover:text-blue-400 transition-colors"
          >
            <ExternalLink size={12} />
          </a>
          <button
            onClick={() => onReport?.(article.id)}
            className="text-[#5a6a8a] hover:text-red-400 transition-colors"
          >
            <Flag size={12} />
          </button>
        </div>
      </div>
    </article>
  )
}
