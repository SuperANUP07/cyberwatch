import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { AiService }     from '../ai/ai.service'
import { InjectQueue }   from '@nestjs/bull'
import { Queue }         from 'bull'
import { Prisma }        from '@prisma/client'
import type { CreateThreatDto, SearchThreatsDto } from './dto/threats.dto'

@Injectable()
export class ThreatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai:     AiService,
    @InjectQueue('feeds') private readonly queue: Queue,
  ) {}

  // ── Find All ──────────────────────────────────────────────────────

  async findAll(query: SearchThreatsDto) {
    const {
      severity, threatType, industry, country, source,
      fromDate, toDate, kevOnly, indiaOnly,
      page = 1, limit = 20,
      sortBy = 'publishedAt', sortDir = 'desc',
    } = query

    const where: Prisma.ThreatArticleWhereInput = {
      moderationStatus: 'approved',
    }

    if (severity?.length)   where.severity   = { in: severity as any[] }
    if (threatType?.length) where.threatType = { in: threatType as any[] }
    if (industry?.length)   where.industry   = { in: industry as any[] }
    if (country?.length)    where.country    = { in: country }
    if (source?.length)     where.source     = { in: source as any[] }
    if (indiaOnly)          where.country    = 'IN'

    if (fromDate || toDate) {
      where.publishedAt = {}
      if (fromDate) where.publishedAt.gte = new Date(fromDate)
      if (toDate)   where.publishedAt.lte = new Date(toDate)
    }

    const [data, total] = await Promise.all([
      this.prisma.threatArticle.findMany({
        where,
        orderBy: { [sortBy]: sortDir },
        skip:    (page - 1) * limit,
        take:    limit,
        select:  this.articleSelect(),
      }),
      this.prisma.threatArticle.count({ where }),
    ])

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  // ── Live Feed ─────────────────────────────────────────────────────

  async getLive(limit = 20) {
    return this.prisma.threatArticle.findMany({
      where:   { moderationStatus: 'approved' },
      orderBy: { publishedAt: 'desc' },
      take:    limit,
      select:  this.articleSelect(),
    })
  }

  // ── India Feed ────────────────────────────────────────────────────

  async getIndia(query: SearchThreatsDto) {
    return this.findAll({ ...query, indiaOnly: true })
  }

  // ── Full-text Search ──────────────────────────────────────────────

  async search(q: string, query: SearchThreatsDto) {
    const { page = 1, limit = 20 } = query
    const safeQ = q.trim().slice(0, 200)

    // PostgreSQL full-text search
    const data = await this.prisma.$queryRaw<any[]>`
      SELECT
        id, title, summary, source, severity, "threatType", country,
        "publishedAt", "riskScore", "cveIds", "authorAlias", "aiSummary"
      FROM threat_articles
      WHERE moderation_status = 'approved'
        AND (
          to_tsvector('english', title || ' ' || summary)
          @@ plainto_tsquery('english', ${safeQ})
          OR title ILIKE ${`%${safeQ}%`}
          OR ${safeQ} = ANY("cveIds")
        )
      ORDER BY "riskScore" DESC, "publishedAt" DESC
      LIMIT ${limit} OFFSET ${(page - 1) * limit}
    `

    const total = await this.prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) FROM threat_articles
      WHERE moderation_status = 'approved'
        AND (
          to_tsvector('english', title || ' ' || summary)
          @@ plainto_tsquery('english', ${safeQ})
          OR title ILIKE ${`%${safeQ}%`}
        )
    `

    return {
      data,
      total:      Number(total[0].count),
      page,
      limit,
      totalPages: Math.ceil(Number(total[0].count) / limit),
    }
  }

  // ── Find One ──────────────────────────────────────────────────────

  async findOne(id: string) {
    const article = await this.prisma.threatArticle.findUnique({
      where:  { id },
      select: { ...this.articleSelect(), content: true },
    })

    if (!article) throw new NotFoundException(`Threat article ${id} not found`)

    // Increment views (fire and forget)
    this.prisma.threatArticle.update({
      where: { id },
      data:  { views: { increment: 1 } },
    }).catch(() => {})

    return article
  }

  // ── Create ────────────────────────────────────────────────────────

  async create(dto: CreateThreatDto, user: any, ip: string) {
    const article = await this.prisma.threatArticle.create({
      data: {
        title:            dto.title,
        summary:          dto.description,
        sourceUrl:        dto.sourceUrl || `https://cyberwatch.in/community/${user.alias}`,
        source:           'community',
        sourceReputation: 60,
        publishedAt:      new Date(),
        authorId:         user.id,
        isAnonymous:      true,              // Always anonymous for community posts
        authorAlias:      user.alias,
        country:          dto.country || 'IN',
        threatType:       dto.threatType as any || 'other',
        industry:         dto.industry  as any || 'other',
        severity:         dto.severity  as any || 'medium',
        riskScore:        dto.severity === 'critical' ? 80 : dto.severity === 'high' ? 65 : 45,
        cveIds:           dto.cveIds    || [],
        iocRefs:          dto.iocs      || [],
        relatedDomains:   [],
        relatedIps:       [],
        aiTags:           [],
        moderationStatus: 'pending',        // Community posts need moderation
      },
    })

    // Queue AI enrichment
    await this.queue.add('ai-enrich', { articleId: article.id }, { delay: 1000 })

    // Update user post count
    await this.prisma.user.update({
      where: { id: user.id },
      data:  { postCount: { increment: 1 } },
    })

    return {
      id:      article.id,
      message: 'Report submitted for moderation review',
      alias:   user.alias,
    }
  }

  // ── Upvote ────────────────────────────────────────────────────────

  async toggleUpvote(articleId: string, userId: string) {
    const existing = await this.prisma.upvote.findUnique({
      where: { userId_articleId: { userId, articleId } },
    })

    if (existing) {
      await this.prisma.upvote.delete({ where: { id: existing.id } })
      await this.prisma.threatArticle.update({
        where: { id: articleId },
        data:  { upvoteCount: { decrement: 1 } },
      })
      return { upvoted: false }
    } else {
      await this.prisma.upvote.create({ data: { userId, articleId } })
      await this.prisma.threatArticle.update({
        where: { id: articleId },
        data:  { upvoteCount: { increment: 1 } },
      })
      return { upvoted: true }
    }
  }

  // ── Report Abuse ──────────────────────────────────────────────────

  async reportAbuse(articleId: string, userId: string, reason: string) {
    await this.prisma.threatArticle.update({
      where: { id: articleId },
      data:  { reportCount: { increment: 1 } },
    })

    // Auto-flag articles with 5+ reports
    const article = await this.prisma.threatArticle.findUnique({
      where: { id: articleId }, select: { reportCount: true },
    })
    if (article && article.reportCount >= 5) {
      await this.prisma.threatArticle.update({
        where: { id: articleId },
        data:  { moderationStatus: 'pending' },
      })
    }

    return { reported: true }
  }

  // ── Stats ─────────────────────────────────────────────────────────

  async getStatsByType(period: string) {
    const since = new Date(
      Date.now() - (period === '24h' ? 86400 : period === '7d' ? 604800 : 2592000) * 1000
    )

    const rows = await this.prisma.threatArticle.groupBy({
      by:     ['threatType'],
      where:  { publishedAt: { gte: since }, moderationStatus: 'approved' },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    })

    return rows.map((r) => ({ type: r.threatType, count: r._count.id }))
  }

  // ── Selector ──────────────────────────────────────────────────────

  private articleSelect() {
    return {
      id:               true,
      title:            true,
      summary:          true,
      sourceUrl:        true,
      source:           true,
      sourceReputation: true,
      publishedAt:      true,
      country:          true,
      threatType:       true,
      industry:         true,
      severity:         true,
      riskScore:        true,
      cveIds:           true,
      iocRefs:          true,
      malwareFamily:    true,
      threatActor:      true,
      aiSummary:        true,
      aiTags:           true,
      thumbnailUrl:     true,
      isAnonymous:      true,
      authorAlias:      true,
      views:            true,
      upvoteCount:      true,
      // Never return: authorId, content (use findOne), moderatedBy
    }
  }
}
