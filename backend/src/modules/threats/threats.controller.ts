import {
  Controller, Get, Post, Param, Body, Query,
  UseGuards, Req, HttpCode, HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { ThrottlerGuard } from '@nestjs/throttler'
import { Request } from 'express'
import { ThreatsService } from './threats.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { OptionalJwtGuard } from '../../common/guards/optional-jwt.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { RolesGuard } from '../../common/guards/roles.guard'
import { CreateThreatDto, SearchThreatsDto } from './dto/threats.dto'

@ApiTags('threats')
@UseGuards(ThrottlerGuard)
@Controller('threats')
export class ThreatsController {
  constructor(private readonly threats: ThreatsService) {}

  // ── Get all / paginated ───────────────────────────────────────────

  @Get()
  @UseGuards(OptionalJwtGuard)
  @ApiOperation({ summary: 'List threat articles with filtering, sorting, pagination' })
  async findAll(@Query() query: SearchThreatsDto) {
    return this.threats.findAll(query)
  }

  // ── Live feed (latest 20) ─────────────────────────────────────────

  @Get('live')
  @ApiOperation({ summary: 'Latest threat articles for live feed widget' })
  async getLive(@Query('limit') limit = 20) {
    return this.threats.getLive(Number(limit))
  }

  // ── India-focused feed ────────────────────────────────────────────

  @Get('india')
  @ApiOperation({ summary: 'India-specific threat feed' })
  async getIndia(@Query() query: SearchThreatsDto) {
    return this.threats.getIndia(query)
  }

  // ── Search ────────────────────────────────────────────────────────

  @Get('search')
  @ApiOperation({ summary: 'Full-text search across all threat articles' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  async search(@Query('q') q: string, @Query() query: SearchThreatsDto) {
    return this.threats.search(q, query)
  }

  // ── Stats for dashboard ───────────────────────────────────────────

  @Get('stats/by-type')
  async getStatsByType(@Query('period') period: '24h' | '7d' | '30d' = '7d') {
    return this.threats.getStatsByType(period)
  }

  // ── Single article ────────────────────────────────────────────────

  @Get(':id')
  @UseGuards(OptionalJwtGuard)
  @ApiOperation({ summary: 'Get single threat article by ID' })
  async findOne(@Param('id') id: string) {
    return this.threats.findOne(id)
  }

  // ── Submit community report ───────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a community threat report (posted anonymously)' })
  async create(
    @Body() dto: CreateThreatDto,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    return this.threats.create(dto, user, req.ip!)
  }

  // ── Upvote ────────────────────────────────────────────────────────

  @Post(':id/upvote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async upvote(@Param('id') id: string, @CurrentUser() user: any) {
    return this.threats.toggleUpvote(id, user.id)
  }

  // ── Report abuse ──────────────────────────────────────────────────

  @Post(':id/report')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async report(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body('reason') reason: string,
  ) {
    return this.threats.reportAbuse(id, user.id, reason)
  }
}
