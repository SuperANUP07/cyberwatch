import {
  Injectable, UnauthorizedException, ConflictException,
  BadRequestException, ForbiddenException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../common/prisma/prisma.service'
import * as argon2 from 'argon2'
import * as crypto from 'crypto'
import * as speakeasy from 'speakeasy'
import * as qrcode from 'qrcode'
import { v4 as uuidv4 } from 'uuid'
import type { User } from '@prisma/client'

// ─────────────────────────────────────────────────────────────────
// Alias Generator
// ─────────────────────────────────────────────────────────────────

const ALIAS_PREFIXES = [
  'CyberTiger', 'ThreatHunter', 'ShadowAnalyst', 'DarkKnight',
  'CipherWolf',  'NetDefender',  'ByteGuard',     'RedTeam',
  'BlueForce',   'PacketStorm',  'ZeroTrace',     'IronShield',
  'PhantomByte', 'VaultBreaker', 'SilentPatch',   'CryptoHawk',
]

function generateAlias(): string {
  const prefix = ALIAS_PREFIXES[Math.floor(Math.random() * ALIAS_PREFIXES.length)]
  const suffix = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}${suffix}`
}

// ─────────────────────────────────────────────────────────────────
// Encryption helpers  (AES-256-GCM)
// ─────────────────────────────────────────────────────────────────

function encryptName(plainText: string, secret: string): string {
  const iv  = crypto.randomBytes(16)
  const key = crypto.scryptSync(secret, 'cyberwatch-salt', 32)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const enc  = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
  const tag  = cipher.getAuthTag()
  return [iv.toString('hex'), tag.toString('hex'), enc.toString('hex')].join(':')
}

// ─────────────────────────────────────────────────────────────────
// Auth Service
// ─────────────────────────────────────────────────────────────────

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma:  PrismaService,
    private readonly jwt:     JwtService,
    private readonly config:  ConfigService,
  ) {}

  // ── Register ────────────────────────────────────────────────────

  async register(firstName: string, email: string, password: string, ip: string) {
    // Check existing
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('Email already registered')

    // Password strength
    if (password.length < 12) {
      throw new BadRequestException('Password must be at least 12 characters')
    }

    // Hash password (Argon2id — most secure variant)
    const passwordHash = await argon2.hash(password, {
      type:        argon2.argon2id,
      memoryCost:  65536,   // 64 MB
      timeCost:    3,
      parallelism: 4,
    })

    // Encrypt real name with AES-256
    const encSecret   = this.config.get<string>('ENCRYPTION_SECRET', 'change-this-32-char-secret-key!!')
    const encryptedName = encryptName(firstName, encSecret)

    // Generate unique alias
    let alias = generateAlias()
    while (await this.prisma.user.findUnique({ where: { alias } })) {
      alias = generateAlias()
    }

    const user = await this.prisma.user.create({
      data: {
        alias,
        email,
        passwordHash,
        encryptedName,
        role: 'user',
      },
    })

    // Log registration
    await this.prisma.loginHistory.create({
      data: {
        userId:    user.id,
        ip,
        userAgent: 'registration',
        device:    'unknown',
        browser:   'unknown',
        os:        'unknown',
        success:   true,
      },
    })

    return { alias, message: 'Registration successful' }
  }

  // ── Login ────────────────────────────────────────────────────────

  async login(
    email: string,
    password: string,
    ip: string,
    userAgent: string,
    mfaCode?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { email } })

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials')
    }

    if (user.isBanned) {
      throw new ForbiddenException(`Account banned: ${user.banReason || 'Policy violation'}`)
    }

    if (user.isSuspended && user.suspendedUntil && user.suspendedUntil > new Date()) {
      throw new ForbiddenException(`Account suspended until ${user.suspendedUntil.toISOString()}`)
    }

    // Verify password
    const valid = await argon2.verify(user.passwordHash, password)
    if (!valid) {
      await this.logLogin(user.id, ip, userAgent, false)
      throw new UnauthorizedException('Invalid credentials')
    }

    // MFA check
    if (user.mfaEnabled) {
      if (!mfaCode) throw new UnauthorizedException('MFA code required')
      const mfaValid = speakeasy.totp.verify({
        secret:   user.mfaSecret!,
        encoding: 'base32',
        token:    mfaCode,
        window:   1,
      })
      if (!mfaValid) throw new UnauthorizedException('Invalid MFA code')
    }

    await this.logLogin(user.id, ip, userAgent, true)
    await this.prisma.user.update({
      where: { id: user.id },
      data:  { lastLoginAt: new Date(), lastLoginIp: ip },
    })

    return this.issueTokens(user)
  }

  // ── OAuth Login/Register ─────────────────────────────────────────

  async oauthLogin(provider: 'google' | 'github', profile: {
    id: string; email: string; displayName?: string; avatarUrl?: string
  }, ip: string) {
    const providerField = provider === 'google' ? 'googleId' : 'githubId'

    let user = await this.prisma.user.findFirst({
      where: { OR: [{ [providerField]: profile.id }, { email: profile.email }] },
    })

    if (!user) {
      let alias = generateAlias()
      while (await this.prisma.user.findUnique({ where: { alias } })) {
        alias = generateAlias()
      }

      const encSecret = this.config.get<string>('ENCRYPTION_SECRET', '')
      const firstName = (profile.displayName || 'User').split(' ')[0]

      user = await this.prisma.user.create({
        data: {
          alias,
          email:          profile.email,
          encryptedName:  firstName ? encryptName(firstName, encSecret) : null,
          [providerField]: profile.id,
          avatarUrl:      profile.avatarUrl,
          isVerified:     true,
          role:           'user',
        },
      })
    } else if (!user[providerField]) {
      await this.prisma.user.update({
        where: { id: user.id },
        data:  { [providerField]: profile.id },
      })
    }

    await this.logLogin(user.id, ip, 'oauth', true)
    return this.issueTokens(user)
  }

  // ── Token Management ─────────────────────────────────────────────

  async issueTokens(user: User) {
    const payload = { sub: user.id, alias: user.alias, role: user.role }

    const accessToken = this.jwt.sign(payload, {
      secret:    this.config.get('JWT_SECRET'),
      expiresIn: '15m',
    })

    const refreshToken = this.jwt.sign(payload, {
      secret:    this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    })

    // Store hashed refresh token
    const hashedRefresh = await argon2.hash(refreshToken)
    await this.prisma.user.update({
      where: { id: user.id },
      data:  { refreshToken: hashedRefresh },
    })

    return {
      accessToken,
      refreshToken,
      user: {
        id:        user.id,
        alias:     user.alias,
        role:      user.role,
        avatarUrl: user.avatarUrl,
      },
    }
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user?.refreshToken) throw new UnauthorizedException('Access denied')

    const valid = await argon2.verify(user.refreshToken, refreshToken)
    if (!valid) throw new UnauthorizedException('Invalid refresh token')

    return this.issueTokens(user)
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data:  { refreshToken: null },
    })
    return { message: 'Logged out successfully' }
  }

  // ── MFA Setup ────────────────────────────────────────────────────

  async setupMfa(userId: string) {
    const user   = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } })
    const secret = speakeasy.generateSecret({ name: `CyberWatch:${user.alias}`, length: 32 })

    await this.prisma.user.update({
      where: { id: userId },
      data:  { mfaSecret: secret.base32 },
    })

    const qrDataUrl = await qrcode.toDataURL(secret.otpauth_url!)
    return { secret: secret.base32, qrCode: qrDataUrl }
  }

  async confirmMfa(userId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } })
    if (!user.mfaSecret) throw new BadRequestException('MFA setup not initiated')

    const valid = speakeasy.totp.verify({
      secret:   user.mfaSecret,
      encoding: 'base32',
      token:    code,
      window:   1,
    })

    if (!valid) throw new BadRequestException('Invalid verification code')

    await this.prisma.user.update({
      where: { id: userId },
      data:  { mfaEnabled: true },
    })

    return { message: 'MFA enabled successfully' }
  }

  // ── Helpers ──────────────────────────────────────────────────────

  private async logLogin(userId: string, ip: string, userAgent: string, success: boolean) {
    await this.prisma.loginHistory.create({
      data: {
        userId,
        ip,
        userAgent: userAgent.slice(0, 500),
        device:    this.parseDevice(userAgent),
        browser:   this.parseBrowser(userAgent),
        os:        this.parseOS(userAgent),
        success,
      },
    })
  }

  private parseDevice(ua: string): string {
    if (/mobile|android|iphone/i.test(ua)) return 'mobile'
    if (/tablet|ipad/i.test(ua)) return 'tablet'
    return 'desktop'
  }

  private parseBrowser(ua: string): string {
    if (/chrome/i.test(ua)) return 'Chrome'
    if (/firefox/i.test(ua)) return 'Firefox'
    if (/safari/i.test(ua)) return 'Safari'
    if (/edge/i.test(ua)) return 'Edge'
    return 'Unknown'
  }

  private parseOS(ua: string): string {
    if (/windows/i.test(ua)) return 'Windows'
    if (/mac/i.test(ua)) return 'macOS'
    if (/linux/i.test(ua)) return 'Linux'
    if (/android/i.test(ua)) return 'Android'
    if (/ios|iphone|ipad/i.test(ua)) return 'iOS'
    return 'Unknown'
  }
}
