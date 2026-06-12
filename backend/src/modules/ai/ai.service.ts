import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../common/prisma/prisma.service'
import Anthropic from '@anthropic-ai/sdk'

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name)
  private readonly client: Anthropic

  constructor(
    private readonly prisma:  PrismaService,
    private readonly config:  ConfigService,
  ) {
    this.client = new Anthropic({
      apiKey: this.config.get<string>('ANTHROPIC_API_KEY', ''),
    })
  }

  // ── Enrich Article ────────────────────────────────────────────────

  async enrichArticle(articleId: string): Promise<void> {
    const article = await this.prisma.threatArticle.findUnique({
      where: { id: articleId },
    })
    if (!article || article.aiSummary) return  // Already enriched

    const text = `${article.title}\n\n${article.summary}`

    try {
      const response = await this.client.messages.create({
        model:      'claude-sonnet-4-6',
        max_tokens: 600,
        system: `You are a senior cyber security analyst. Analyze threat intelligence and respond ONLY with valid JSON.
Never add markdown, explanation or preamble. Return exactly this structure:
{
  "summary": "2-3 sentence executive summary for security teams",
  "tags": ["tag1", "tag2"],  // 3-6 specific technical tags
  "iocs": ["ip/domain/hash if mentioned"],
  "threatActor": "actor name or null",
  "malwareFamily": "family name or null",
  "indiaRelevance": true or false,
  "mitreTactics": ["tactic1"]  // from MITRE ATT&CK if applicable
}`,
        messages: [{
          role:    'user',
          content: `Analyze this cyber security article:\n\nTitle: ${article.title}\n\nContent: ${text.slice(0, 2000)}`,
        }],
      })

      const raw  = response.content[0].type === 'text' ? response.content[0].text : ''
      const data = JSON.parse(raw.replace(/```json|```/g, '').trim())

      await this.prisma.threatArticle.update({
        where: { id: articleId },
        data:  {
          aiSummary:    data.summary,
          aiTags:       data.tags || [],
          iocRefs:      [...new Set([...article.iocRefs, ...(data.iocs || [])])],
          threatActor:  data.threatActor || article.threatActor,
          malwareFamily: data.malwareFamily || article.malwareFamily,
        },
      })

      this.logger.debug(`🤖 AI enriched article: ${articleId}`)
    } catch (err: any) {
      this.logger.warn(`AI enrichment failed for ${articleId}: ${err.message}`)
    }
  }

  // ── Summarize CVE ────────────────────────────────────────────────

  async summarizeCve(cveId: string): Promise<string | null> {
    const cve = await this.prisma.cVEEntry.findUnique({ where: { id: cveId } })
    if (!cve || cve.aiSummary) return cve?.aiSummary || null

    try {
      const response = await this.client.messages.create({
        model:      'claude-sonnet-4-6',
        max_tokens: 200,
        messages: [{
          role:    'user',
          content: `Summarize this CVE for a security operations team in 2 sentences, plain text, no markdown:
CVE ID: ${cveId}
Description: ${cve.description}
CVSS: ${cve.cvssScore}
Product: ${cve.vendor} ${cve.product}`,
        }],
      })

      const summary = response.content[0].type === 'text' ? response.content[0].text.trim() : ''

      await this.prisma.cVEEntry.update({
        where: { id: cveId },
        data:  { aiSummary: summary },
      })

      return summary
    } catch {
      return null
    }
  }

  // ── Detect Duplicate ─────────────────────────────────────────────

  async detectDuplicate(title: string, existingTitles: string[]): Promise<boolean> {
    if (existingTitles.length === 0) return false

    try {
      const response = await this.client.messages.create({
        model:      'claude-sonnet-4-6',
        max_tokens: 50,
        system:     'You detect duplicate news. Reply only with "true" or "false".',
        messages: [{
          role:    'user',
          content: `Is this title a duplicate of any in the list?
New title: "${title}"
Existing titles: ${existingTitles.slice(0, 10).map((t, i) => `${i + 1}. "${t}"`).join('\n')}`,
        }],
      })

      const text = response.content[0].type === 'text' ? response.content[0].text.trim().toLowerCase() : ''
      return text === 'true'
    } catch {
      return false
    }
  }

  // ── Generate Executive Report ─────────────────────────────────────

  async generateExecutiveSummary(period: '24h' | '7d'): Promise<string> {
    const hoursBack = period === '24h' ? 24 : 168
    const since     = new Date(Date.now() - hoursBack * 3600000)

    const [criticalCount, indiaCount, topThreats] = await Promise.all([
      this.prisma.threatArticle.count({
        where: { severity: 'critical', publishedAt: { gte: since } },
      }),
      this.prisma.threatArticle.count({
        where: { country: 'IN', publishedAt: { gte: since } },
      }),
      this.prisma.threatArticle.findMany({
        where:   { severity: { in: ['critical', 'high'] }, publishedAt: { gte: since } },
        orderBy: { riskScore: 'desc' },
        take:    5,
        select:  { title: true, threatType: true, country: true },
      }),
    ])

    const context = `Period: Last ${period}
Critical threats: ${criticalCount}
India incidents: ${indiaCount}
Top threats: ${topThreats.map((t) => `- ${t.title} (${t.country})`).join('\n')}`

    const response = await this.client.messages.create({
      model:      'claude-sonnet-4-6',
      max_tokens: 400,
      messages: [{
        role:    'user',
        content: `Write a 3-paragraph executive cyber security brief for the ${period} period. Plain text, no markdown.
Data: ${context}`,
      }],
    })

    return response.content[0].type === 'text' ? response.content[0].text : ''
  }

  // ── Extract IOCs from text ────────────────────────────────────────

  async extractIocs(text: string): Promise<{
    ips: string[]; domains: string[]; hashes: string[]; urls: string[]
  }> {
    const ipRegex     = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
    const domainRegex = /\b[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}\b/g
    const md5Regex    = /\b[a-fA-F0-9]{32}\b/g
    const sha256Regex = /\b[a-fA-F0-9]{64}\b/g
    const urlRegex    = /https?:\/\/[^\s<>"]+/g

    return {
      ips:     [...new Set(text.match(ipRegex) || [])].filter((ip) => !ip.startsWith('10.') && !ip.startsWith('192.168.')),
      domains: [...new Set(text.match(domainRegex) || [])].slice(0, 20),
      hashes:  [...new Set([...(text.match(md5Regex) || []), ...(text.match(sha256Regex) || [])])].slice(0, 10),
      urls:    [...new Set(text.match(urlRegex) || [])].slice(0, 10),
    }
  }
}
