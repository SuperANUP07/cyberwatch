import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { ScheduleModule } from '@nestjs/schedule'
import { BullModule } from '@nestjs/bull'
import { CacheModule } from '@nestjs/cache-manager'
import * as redisStore from 'cache-manager-redis-store'

import { PrismaModule }        from './common/prisma/prisma.module'
import { AuthModule }          from './modules/auth/auth.module'
import { UsersModule }         from './modules/users/users.module'
import { ThreatsModule }       from './modules/threats/threats.module'
import { CveModule }           from './modules/cve/cve.module'
import { IocModule }           from './modules/ioc/ioc.module'
import { ScamsModule }         from './modules/scams/scams.module'
import { FeedsModule }         from './modules/feeds/feeds.module'
import { DashboardModule }     from './modules/dashboard/dashboard.module'
import { AdminModule }         from './modules/admin/admin.module'
import { AiModule }            from './modules/ai/ai.module'
import { NotificationsModule } from './modules/notifications/notifications.module'

@Module({
  imports: [
    // ── Config ────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal:   true,
      envFilePath: '.env',
    }),

    // ── Rate Limiting ─────────────────────────────────────────────
    ThrottlerModule.forRoot([
      { name: 'short',  ttl: 1000,  limit: 10  },   // 10/sec
      { name: 'medium', ttl: 10000, limit: 50  },   // 50/10s
      { name: 'long',   ttl: 60000, limit: 200 },   // 200/min
    ]),

    // ── Cron Jobs ─────────────────────────────────────────────────
    ScheduleModule.forRoot(),

    // ── Redis Queue ───────────────────────────────────────────────
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        redis: {
          host:     cfg.get('REDIS_HOST', 'localhost'),
          port:     cfg.get<number>('REDIS_PORT', 6379),
          password: cfg.get('REDIS_PASSWORD'),
          tls:      cfg.get('REDIS_TLS') === 'true' ? {} : undefined,
        },
      }),
    }),

    // ── Redis Cache ───────────────────────────────────────────────
    CacheModule.registerAsync({
      isGlobal: true,
      inject:   [ConfigService],
      useFactory: async (cfg: ConfigService) => ({
        store:    redisStore,
        host:     cfg.get('REDIS_HOST', 'localhost'),
        port:     cfg.get<number>('REDIS_PORT', 6379),
        password: cfg.get('REDIS_PASSWORD'),
        ttl:      300, // 5 min default
      }),
    }),

    // ── Core ──────────────────────────────────────────────────────
    PrismaModule,

    // ── Feature Modules ───────────────────────────────────────────
    AuthModule,
    UsersModule,
    ThreatsModule,
    CveModule,
    IocModule,
    ScamsModule,
    FeedsModule,
    DashboardModule,
    AdminModule,
    AiModule,
    NotificationsModule,
  ],
})
export class AppModule {}
