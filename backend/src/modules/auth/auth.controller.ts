import {
  Controller, Post, Get, Body, Req, Res,
  UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { ThrottlerGuard } from '@nestjs/throttler'
import { Request, Response } from 'express'
import { AuthService } from './auth.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import {
  RegisterDto, LoginDto, RefreshDto,
  ConfirmMfaDto,
} from './dto/auth.dto'

@ApiTags('auth')
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // ── Register ──────────────────────────────────────────────────

  @Post('register')
  @ApiOperation({ summary: 'Register new user — real name encrypted, alias auto-generated' })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.auth.register(dto.firstName, dto.email, dto.password, req.ip!)
  }

  // ── Login ─────────────────────────────────────────────────────

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email/password + optional MFA' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(
      dto.email,
      dto.password,
      req.ip!,
      req.headers['user-agent'] || '',
      dto.mfaCode,
    )

    // Set refresh token in httpOnly cookie
    res.cookie('cw_refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days
    })

    return {
      accessToken: result.accessToken,
      user:        result.user,
    }
  }

  // ── Refresh ───────────────────────────────────────────────────

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using httpOnly cookie' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.['cw_refresh_token']
    if (!token) {
      return res.status(HttpStatus.UNAUTHORIZED).json({ message: 'No refresh token' })
    }

    // Decode without verification to get userId
    const payload = this.decodeJwt(token)
    if (!payload?.sub) {
      return res.status(HttpStatus.UNAUTHORIZED).json({ message: 'Invalid token' })
    }

    const result = await this.auth.refreshTokens(payload.sub, token)

    res.cookie('cw_refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge:   7 * 24 * 60 * 60 * 1000,
    })

    return { accessToken: result.accessToken }
  }

  // ── Logout ────────────────────────────────────────────────────

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.clearCookie('cw_refresh_token')
    return this.auth.logout(user.id)
  }

  // ── Me ────────────────────────────────────────────────────────

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user (no real name returned)' })
  async me(@CurrentUser() user: any) {
    return {
      id:          user.id,
      alias:       user.alias,
      role:        user.role,
      avatarUrl:   user.avatarUrl,
      reputation:  user.reputation,
      postCount:   user.postCount,
      isVerified:  user.isVerified,
      mfaEnabled:  user.mfaEnabled,
      joinedAt:    user.createdAt,
      lastLoginAt: user.lastLoginAt,
    }
  }

  // ── MFA Setup ─────────────────────────────────────────────────

  @Post('mfa/enable')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate MFA setup — returns QR code + secret' })
  async enableMfa(@CurrentUser() user: any) {
    return this.auth.setupMfa(user.id)
  }

  @Post('mfa/verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm MFA TOTP code to activate 2FA' })
  async verifyMfa(@CurrentUser() user: any, @Body() dto: ConfirmMfaDto) {
    return this.auth.confirmMfa(user.id, dto.code)
  }

  // ── Helpers ───────────────────────────────────────────────────

  private decodeJwt(token: string): any {
    try {
      const [, payload] = token.split('.')
      return JSON.parse(Buffer.from(payload, 'base64').toString())
    } catch {
      return null
    }
  }
}
