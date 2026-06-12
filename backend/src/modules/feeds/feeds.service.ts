import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { InjectQueue } from '@nestjs/bull'
import { Queue } from 'bull'
import { HttpService } from '@nestjs/axios'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../common/prisma/prisma.service'
import Parser from 'rss-parser'
import axios from 'axios'
import * as crypto from 'crypto'

// ─────────────────────────────────────────────────────────────────
// Feed Source Configurations
// ─────────────────────────────────────────────────────────────────

const RSS_FEEDS = [
  {
    id:       'the_hacker_news',
    name:     'The Hacker News',
    url:      'https://feeds.feedburner.com/TheHackersNews',
    type:     'rss',
    rep:      90,
  },
  {
    id:       'bleepingcomputer',
    name:     'BleepingComputer',
    url:      'https://www.bleepingcomputer.com/feed/',
    type:     'rss',
    rep:      92,
  },
  {
    id:       'krebs',
    name:     'KrebsOnSecurity',
    url:      'https://krebsonsecurity.com/feed/',
    type:     'rss',
    rep:      95,
  },
  {
    id:       'securityweek',
    name:     'SecurityWeek',
    url:      'https://feeds.feedburner.com/securityweek',
    type:     'rss',
    rep:      88,
  },
  {
    id:       'dark_reading',
    name:     'Dark Reading',
    url:      'https://www.darkreading.com/rss.xml',
    type:     'rss',
    rep:      87,
  },
  {
    id:       'cert_in',
    name:     'CERT-In Advisories',
    url:      'https://www.cert-in.org.in/RSS/advisory.xml',
    type:     'rss',
    rep:      98,
  },
]

// ─────────────────────────────────────────────────────────────────
// Threat Keyword Classifier
// ─────────────────────────────────────────────────────────────────

function classifyThreatType(text: string): string {
  const lower = text.toLowerCase()
  if (/ransomware|lockbit|ransomhub|blackcat|cl0p/.test(lower))    return 'ransomware'
  if (/phishing|spear.phish|credential.harvest/.test(lower))        return 'phishing'
  if (/smishing|sms.fraud|fake.sms/.test(lower))                   return 'smishing'
  if (/apt[0-9]|apt-[0-9]|lazarus|cozy.bear|fancy.bear|apt41/.test(lower)) return 'apt'
  if (/zero.day|0day|unpatched/.test(lower))                        return 'zero_day'
  if (/data.breach|leaked|exposed.database|exfiltrat/.test(lower))  return 'data_breach'
  if (/malware|trojan|backdoor|rat |remote.access/.test(lower))     return 'malware'
  if (/ddos|denial.of.service|botnet/.test(lower))                  return 'ddos'
  if (/supply.chain|third.party|dependency/.test(lower))            return 'supply_chain'
  if (/banking|upi|neft|rtgs|otp.fraud/.test(lower))               return 'banking_fraud'
  if (/crypto.scam|pig.butchering|task.scam/.test(lower))           return 'crypto_scam'
  if (/cve-[0-9]|vulnerability|patch|exploit/.test(lower))          return 'vulnerability'
  return 'other'
}

function classifySeverity(text: string): string {
  const lower = text.toLowerCase()
  if (/critical|9\.[0-9]|actively.exploit|in.the.wild/.test(lower)) return 'critical'
  if (/high|8\.[0-9]|remote.code|rce|privilege.escal/.test(lower))  return 'high'
  if (/medium|7\.[0-9]|denial.of.service/.test(lower))              return 'medium'
  return 'medium'
}

function detectCountry(text: string): string {
  const lower = text.toLowerCase()
  if (/india|indian|cert-in|aadhaar|upi|ndtv|mumbai|delhi|bangalore|bsf/.test(lower)) return 'IN'
  if (/china|chinese|beijing|pla|apt41|apt10/.test(lower))          return 'CN'
  if (/russia|russian|cozy.bear|fancy.bear|apt28|sandworm/.test(lower)) return 'RU'
  if (/ukraine|ukrainian/.test(lower))                               return 'UA'
  if (/united.states|american|nsa|cisa|pentagon/.test(lower))       return 'US'
  if (/united.kingdom|british|ncsc|gchq/.test(lower))               return 'GB'
  if (/australia|australian|acsc/.test(lower))                      return 'AU'
  return 'GLOBAL'
}

function detectIndustry(text: string): string {
  const lower = text.toLowerCase()
  if (/bank|financial|fintech|payment|credit.card|atm/.test(lower)) return 'banking'
  if (/hospital|healthcare|medical|health|patient/.test(lower))     return 'healthcare'
  if (/government|ministry|parliament|defence|military/.test(lower)) return 'government'
  if (/university|school|education|college|student/.test(lower))    return 'education'
  if (/telecom|carrier|isp|broadband|airtel|jio/.test(lower))       return 'telecom'
  if (/energy|power.grid|utility|electricity/.test(lower))          return 'energy'
  if (/retail|e.commerce|amazon|flipkart|shopping/.test(lower))     return 'retail'
  return 'it_services'
}

function extractCVEs(text: string): string[] {
  const matches = text.match(/CVE-\d{4}-\d{4,7}/gi) || []
  return [...new Set(matches.map((c) => c.toUpperCase()))]
}

function contentHash(title: string, source: string): string {
  return crypto.createHash('md5').update(`${title}:${source}`).digest('hex')
}

// ─────────────────────────────────────────────────────────────────
// Feeds Service
// ─────────────────────────────────────────────────────────────────

@Injectable()
export class FeedsService {
  private readonly logger = new Logger(FeedsService.name)
  private readonly rssParser = new Parser({
    timeout: 10000,
    headers: { 'User-Agent': 'CyberWatch-Bot/1.0 (+https://cyberwatch.in/bot)' },
  })

  constructor(
    private readonly prisma:  PrismaService,
    private readonly config:  ConfigService,
    @InjectQueue('feeds') private readonly feedsQueue: Queue,
  ) {}

  // ── Scheduled Ingestion ──────────────────────────────────────────

  @Cron(CronExpression.EVERY_5_MINUTES)
  async scheduledRssFetch() {
    this.logger.log('⏰ RSS feed ingestion triggered')
    for (const feed of RSS_FEEDS) {
      await this.feedsQueue.add('fetch-rss', { feed }, {
        attempts:  3,
        backoff:   { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
      })
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async scheduledNvdFetch() {
    await this.feedsQueue.add('fetch-nvd', {}, {
      attempts: 3,
      backoff:  { type: 'exponential', delay: 10000 },
    })
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async scheduledOtxFetch() {
    await this.feedsQueue.add('fetch-otx', {}, { attempts: 2 })
  }

  @Cron(CronExpression.EVERY_HOUR)
  async scheduledCisaKev() {
    await this.feedsQueue.add('fetch-cisa-kev', {}, { attempts: 2 })
  }

  // ── RSS Ingestion ────────────────────────────────────────────────

  async ingestRssFeed(feed: typeof RSS_FEEDS[0]): Promise<number> {
    const start = Date.now()
    let inserted = 0

    try {
      const parsed = await this.rssParser.parseURL(feed.url)

      for (const item of parsed.items.slice(0, 30)) {
        if (!item.title || !item.link) continue

        const fullText = `${item.title} ${item.contentSnippet || item.summary || ''}`
        const hash     = contentHash(item.title, feed.id)

        // Skip duplicates
        const exists = await this.prisma.threatArticle.findUnique({
          where: { contentHash: hash },
        })
        if (exists) continue

        const threatType = classifyThreatType(fullText)
        const severity   = classifySeverity(fullText)
        const country    = detectCountry(fullText)
        const industry   = detectIndustry(fullText)
        const cveIds     = extractCVEs(fullText)

        // Risk score heuristic
        const riskScore = severity === 'critical' ? 85 + Math.random() * 15
          : severity === 'high' ? 65 + Math.random() * 20
          : severity === 'medium' ? 40 + Math.random() * 25
          : 15 + Math.random() * 25

        await this.prisma.threatArticle.create({
          data: {
            title:            item.title.slice(0, 500),
            summary:          (item.contentSnippet || item.summary || '').slice(0, 1000),
            content:          item.content?.slice(0, 10000),
            sourceUrl:        item.link,
            source:           feed.id as any,
            sourceReputation: feed.rep,
            publishedAt:      item.pubDate ? new Date(item.pubDate) : new Date(),
            authorName:       item.creator,
            country,
            threatType:       threatType as any,
            industry:         industry as any,
            severity:         severity as any,
            riskScore:        Math.round(riskScore),
            cveIds,
            iocRefs:          [],
            relatedDomains:   [],
            relatedIps:       [],
            aiTags:           [],
            contentHash:      hash,
            moderationStatus: 'approved',
          },
        })

        inserted++

        // Queue AI enrichment for high-risk articles
        if (riskScore > 70) {
          await this.feedsQueue.add('ai-enrich', { contentHash: hash }, {
            delay: 2000,
            attempts: 2,
          })
        }
      }

      await this.updateSourceStatus(feed.id, 'online', Date.now() - start, inserted)
      this.logger.log(`✅ ${feed.name}: +${inserted} new articles`)
    } catch (err: any) {
      this.logger.error(`❌ ${feed.name} fetch failed: ${err.message}`)
      await this.updateSourceStatus(feed.id, 'offline', 0, 0, err.message)
    }

    return inserted
  }

  // ── NVD CVE Fetch ────────────────────────────────────────────────

  async fetchNvdCves() {
    const apiKey = this.config.get<string>('NVD_API_KEY', '')
    const params = new URLSearchParams({
      resultsPerPage: '50',
      startIndex:     '0',
      pubStartDate:   new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().replace(/\.\d+Z$/, '.000'),
      pubEndDate:     new Date().toISOString().replace(/\.\d+Z$/, '.000'),
    })

    const headers: Record<string, string> = { 'Accept': 'application/json' }
    if (apiKey) headers['apiKey'] = apiKey

    const { data } = await axios.get(
      `https://services.nvd.nist.gov/rest/json/cves/2.0?${params}`,
      { headers, timeout: 30000 }
    )

    let inserted = 0
    for (const vuln of data.vulnerabilities || []) {
      const cve = vuln.cve
      const id  = cve.id

      const existing = await this.prisma.cVEEntry.findUnique({ where: { id } })
      if (existing) continue

      const desc    = cve.descriptions?.find((d: any) => d.lang === 'en')?.value || ''
      const metrics = cve.metrics?.cvssMetricV31?.[0] || cve.metrics?.cvssMetricV30?.[0]
      const cvss    = metrics?.cvssData?.baseScore || 0
      const vector  = metrics?.cvssData?.vectorString || ''

      const severity = cvss >= 9.0 ? 'critical'
        : cvss >= 7.0 ? 'high'
        : cvss >= 4.0 ? 'medium'
        : 'low'

      const vendor  = cve.configurations?.[0]?.nodes?.[0]?.cpeMatch?.[0]?.criteria?.split(':')?.[3] || 'Unknown'
      const product = cve.configurations?.[0]?.nodes?.[0]?.cpeMatch?.[0]?.criteria?.split(':')?.[4] || 'Unknown'

      await this.prisma.cVEEntry.upsert({
        where:  { id },
        create: {
          id,
          description:   desc,
          cvssScore:     cvss,
          cvssVector:    vector,
          severity:      severity as any,
          vendor:        vendor.slice(0, 100),
          product:       product.slice(0, 100),
          affectedVersions: [],
          publishedAt:   new Date(cve.published),
          patchAvailable: false,
          exploitPublic:  false,
          kevListed:      false,
          indiaImpact:    false,
          references:     cve.references?.slice(0, 10).map((r: any) => r.url) || [],
          cweIds:         cve.weaknesses?.map((w: any) => w.description?.[0]?.value).filter(Boolean) || [],
        },
        update: {
          cvssScore:   cvss,
          description: desc,
        },
      })
      inserted++
    }

    this.logger.log(`📋 NVD: +${inserted} new CVEs`)
    return inserted
  }

  // ── CISA KEV Sync ────────────────────────────────────────────────

  async fetchCisaKev() {
    const { data } = await axios.get(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
      { timeout: 20000 }
    )

    let updated = 0
    for (const vuln of data.vulnerabilities || []) {
      const res = await this.prisma.cVEEntry.updateMany({
        where: { id: vuln.cveID },
        data:  { kevListed: true, exploitPublic: true },
      })
      if (res.count > 0) updated++
    }

    this.logger.log(`🔴 CISA KEV: ${updated} CVEs marked as known exploited`)
    return updated
  }

  // ── AlienVault OTX ───────────────────────────────────────────────

  async fetchOtxPulses() {
    const apiKey = this.config.get<string>('OTX_API_KEY', '')
    if (!apiKey) {
      this.logger.warn('OTX_API_KEY not configured — skipping OTX fetch')
      return 0
    }

    const { data } = await axios.get(
      'https://otx.alienvault.com/api/v1/pulses/subscribed?limit=20',
      {
        headers:  { 'X-OTX-API-KEY': apiKey },
        timeout:  15000,
      }
    )

    let inserted = 0
    for (const pulse of data.results || []) {
      for (const indicator of pulse.indicators || []) {
        const type = this.mapOtxType(indicator.type)
        if (!type) continue

        await this.prisma.iOCEntry.upsert({
          where:  { value_type: { value: indicator.indicator, type: type as any } },
          create: {
            value:        indicator.indicator,
            type:         type as any,
            confidence:   75,
            severity:     'high',
            threatType:   'malware',
            source:       'alienvault_otx',
            tags:         pulse.tags?.slice(0, 10) || [],
            malwareFamily: pulse.malware_families?.[0]?.display_name,
            pulseCount:   1,
          },
          update: {
            pulseCount: { increment: 1 },
            lastSeen:   new Date(),
          },
        })
        inserted++
      }
    }

    this.logger.log(`🔎 OTX: ${inserted} IOCs processed`)
    return inserted
  }

  // ── Feed Status ───────────────────────────────────────────────────

  async getStatus() {
    return this.prisma.feedSourceStatus.findMany({
      orderBy: { name: 'asc' },
    })
  }

  async getTicker(): Promise<string[]> {
    const articles = await this.prisma.threatArticle.findMany({
      where:   { severity: { in: ['critical', 'high'] }, moderationStatus: 'approved' },
      orderBy: { publishedAt: 'desc' },
      take:    15,
      select:  { title: true, severity: true, source: true, country: true },
    })

    return articles.map((a) => {
      const tag = a.severity === 'critical' ? 'CRITICAL' : a.country === 'IN' ? 'INDIA' : 'HIGH'
      return `[${tag}] ${a.title}`
    })
  }

  async triggerRefresh(feedId: string) {
    const feed = RSS_FEEDS.find((f) => f.id === feedId)
    if (feed) {
      await this.feedsQueue.add('fetch-rss', { feed }, { priority: 1 })
    }
    return { queued: true, feedId }
  }

  // ── Helpers ───────────────────────────────────────────────────────

  private mapOtxType(otxType: string): string | null {
    const map: Record<string, string> = {
      'IPv4': 'ip', 'IPv6': 'ip', 'domain': 'domain',
      'hostname': 'domain', 'URL': 'url',
      'FileHash-MD5': 'md5', 'FileHash-SHA1': 'sha1', 'FileHash-SHA256': 'sha256',
    }
    return map[otxType] || null
  }

  private async updateSourceStatus(
    id: string, status: string, responseMs: number,
    articles: number, errorMsg?: string,
  ) {
    await this.prisma.feedSourceStatus.upsert({
      where:  { id },
      create: {
        id,
        name:            id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        type:            'rss',
        status,
        avgResponseMs:   responseMs,
        articlesLast24h: articles,
        errorMessage:    errorMsg,
      },
      update: {
        status,
        lastFetched:     new Date(),
        avgResponseMs:   responseMs,
        articlesLast24h: { increment: articles },
        errorMessage:    errorMsg || null,
      },
    })
  }
}
