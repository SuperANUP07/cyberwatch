// ──────────────────────────────────────────────────────────────────
// CyberWatch — Core TypeScript Types
// ──────────────────────────────────────────────────────────────────

// ── Enums ─────────────────────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'

export type ThreatType =
  | 'phishing'
  | 'smishing'
  | 'vishing'
  | 'ransomware'
  | 'malware'
  | 'spyware'
  | 'banking_fraud'
  | 'crypto_scam'
  | 'data_breach'
  | 'ddos'
  | 'supply_chain'
  | 'apt'
  | 'insider_threat'
  | 'zero_day'
  | 'credential_theft'
  | 'social_engineering'
  | 'identity_theft'
  | 'deepfake_fraud'
  | 'vulnerability'
  | 'other'

export type Industry =
  | 'banking'
  | 'healthcare'
  | 'government'
  | 'education'
  | 'telecom'
  | 'manufacturing'
  | 'energy'
  | 'retail'
  | 'it_services'
  | 'crypto'
  | 'defense'
  | 'other'

export type CountryCode =
  | 'IN' | 'US' | 'GB' | 'DE' | 'FR' | 'AU' | 'CA' | 'SG' | 'JP'
  | 'CN' | 'RU' | 'UA' | 'BR' | 'KR' | 'PK' | 'BD' | 'GLOBAL'

export type UserRole = 'guest' | 'user' | 'moderator' | 'admin'

export type FeedSource =
  | 'cert_in'
  | 'nciipc'
  | 'cisa'
  | 'nvd'
  | 'enisa'
  | 'uk_ncsc'
  | 'acsc'
  | 'alienvault_otx'
  | 'abuseipdb'
  | 'virustotal'
  | 'urlhaus'
  | 'openphish'
  | 'greynoise'
  | 'circl_cve'
  | 'the_hacker_news'
  | 'bleepingcomputer'
  | 'krebs'
  | 'securityweek'
  | 'dark_reading'
  | 'community'
  | 'unknown'

// ── Threat / News Article ──────────────────────────────────────────

export interface ThreatArticle {
  id:                 string
  title:              string
  summary:            string
  content?:           string
  sourceUrl:          string
  source:             FeedSource
  sourceReputation:   number        // 0–100
  publishedAt:        string        // ISO 8601
  updatedAt:          string
  author?:            string

  country:            CountryCode
  threatType:         ThreatType
  industry:           Industry
  severity:           Severity

  riskScore:          number        // 0–100
  sentimentScore:     number        // -1 to 1

  cveIds:             string[]
  iocRefs:            string[]
  relatedDomains:     string[]
  relatedIps:         string[]
  malwareFamily?:     string
  threatActor?:       string

  aiSummary?:         string
  aiTags:             string[]
  thumbnailUrl?:      string

  isVerified:         boolean
  isAnonymous:        boolean
  authorAlias?:       string        // CyberTiger8421
  views:              number
  upvotes:            number
  reportCount:        number

  geolocation?: {
    lat:     number
    lng:     number
    city?:   string
    region?: string
  }
}

// ── CVE ───────────────────────────────────────────────────────────

export interface CVEEntry {
  id:                 string        // CVE-YYYY-NNNNN
  description:        string
  cvssScore:          number
  cvssVector:         string
  severity:           Severity
  vendor:             string
  product:            string
  affectedVersions:   string[]
  publishedAt:        string
  updatedAt:          string
  patchAvailable:     boolean
  exploitPublic:      boolean
  kevListed:          boolean       // CISA Known Exploited Vulnerabilities
  indiaImpact:        boolean
  references:         string[]
  cweIds:             string[]
  aiSummary?:         string
}

// ── IOC ───────────────────────────────────────────────────────────

export type IOCType = 'ip' | 'domain' | 'url' | 'md5' | 'sha1' | 'sha256' | 'email' | 'cve'

export interface IOCEntry {
  id:            string
  value:         string
  type:          IOCType
  confidence:    number           // 0–100
  severity:      Severity
  threatType:    ThreatType
  source:        FeedSource
  firstSeen:     string
  lastSeen:      string
  tags:          string[]
  country?:      CountryCode
  malwareFamily?: string
  pulseCount:    number           // How many OTX pulses reference this
  abuseScore?:   number           // AbuseIPDB confidence score
}

// ── Scam Report ───────────────────────────────────────────────────

export interface ScamReport {
  id:            string
  title:         string
  description:   string
  scamType:      ThreatType
  targetMethod:  'sms' | 'email' | 'phone' | 'whatsapp' | 'social_media' | 'website' | 'other'
  country:       CountryCode
  state?:        string
  city?:         string
  victimCount?:  number
  financialLoss?: number         // INR
  currency?:     string
  reportedAt:    string
  source:        FeedSource
  iocs:          string[]
  isVerified:    boolean
  authorAlias?:  string
}

// ── User ──────────────────────────────────────────────────────────

export interface User {
  id:              string
  alias:           string           // CyberTiger8421 — public username
  role:            UserRole
  avatarUrl?:      string
  joinedAt:        string
  lastActiveAt:    string
  postCount:       number
  reputation:      number
  isVerified:      boolean
  isBanned:        boolean
  // Real name encrypted + server-side only, never sent to frontend
}

// ── Auth ──────────────────────────────────────────────────────────

export interface AuthSession {
  user:         User
  accessToken:  string
  expiresAt:    string
}

export interface LoginPayload {
  email:    string
  password: string
  mfaCode?: string
}

export interface RegisterPayload {
  firstName:  string
  email:      string
  password:   string
}

// ── Dashboard Stats ───────────────────────────────────────────────

export interface DashboardStats {
  activeThreats:      number
  indiaIncidents:     number
  newCves24h:         number
  criticalCves24h:    number
  dataBreaches:       number
  feedsOnline:        number
  lastUpdated:        string
  trendsVsYesterday: {
    activeThreats:    number      // percentage change
    indiaIncidents:   number
    newCves24h:       number
    dataBreaches:     number
  }
}

export interface ThreatsByType {
  type:   ThreatType
  count:  number
  change: number                  // % change vs prior period
}

export interface IndustryRisk {
  industry:     Industry
  riskScore:    number            // 0–100
  incidentCount: number
  trend:        'rising' | 'falling' | 'stable'
}

export interface CountryStat {
  country:   CountryCode
  name:      string
  flag:      string
  incidents: number
  rank:      number
  change:    number
}

// ── API Response wrappers ─────────────────────────────────────────

export interface ApiResponse<T> {
  data:      T
  success:   boolean
  message?:  string
}

export interface PaginatedResponse<T> {
  data:       T[]
  total:      number
  page:       number
  limit:      number
  totalPages: number
}

// ── Feed Source metadata ──────────────────────────────────────────

export interface FeedSourceStatus {
  id:           FeedSource
  name:         string
  type:         'rss' | 'api' | 'osint' | 'community'
  status:       'online' | 'offline' | 'rate_limited' | 'degraded'
  lastFetched:  string
  articlesLast24h: number
  avgResponseMs: number
  reliability:  number            // 0–100
}

// ── Admin Types ───────────────────────────────────────────────────

export interface AuditLog {
  id:           string
  userId:       string
  userAlias:    string
  action:       string
  targetType:   'user' | 'post' | 'comment' | 'feed' | 'system'
  targetId?:    string
  ip:           string
  userAgent:    string
  device:       string
  timestamp:    string
  metadata?:    Record<string, unknown>
}

export interface ModerationItem {
  id:           string
  type:         'report' | 'post' | 'comment'
  content:      ThreatArticle | ScamReport
  reportReason: string
  reportedBy:   string
  reportedAt:   string
  status:       'pending' | 'approved' | 'rejected' | 'escalated'
  assignedTo?:  string
}

// ── Websocket Events ──────────────────────────────────────────────

export type WSEventType =
  | 'new_threat'
  | 'new_cve'
  | 'new_breach'
  | 'feed_update'
  | 'india_alert'
  | 'ticker_update'

export interface WSEvent {
  type:      WSEventType
  payload:   ThreatArticle | CVEEntry | ScamReport
  timestamp: string
}

// ── Search ────────────────────────────────────────────────────────

export interface SearchFilters {
  q?:           string
  severity?:    Severity[]
  threatType?:  ThreatType[]
  industry?:    Industry[]
  country?:     CountryCode[]
  source?:      FeedSource[]
  fromDate?:    string
  toDate?:      string
  kevOnly?:     boolean
  indiaOnly?:   boolean
  page?:        number
  limit?:       number
  sortBy?:      'publishedAt' | 'riskScore' | 'cvssScore' | 'views'
  sortDir?:     'asc' | 'desc'
}
