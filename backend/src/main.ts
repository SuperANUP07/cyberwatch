import { NestFactory } from '@nestjs/core'
import { ValidationPipe, Logger } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { ConfigService } from '@nestjs/config'
import { WsAdapter } from '@nestjs/platform-ws'
import helmet from 'helmet'
import compression from 'compression'
import { AppModule } from './app.module'

async function bootstrap() {
  const logger = new Logger('Bootstrap')
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  })

  const config = app.get(ConfigService)
  const port    = config.get<number>('PORT', 4000)
  const origin  = config.get<string>('FRONTEND_URL', 'http://localhost:3000')

  // ── Security Middleware ──────────────────────────────────────────
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc:  ["'self'"],
        styleSrc:   ["'self'", "'unsafe-inline'"],
        imgSrc:     ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  }))

  app.use(compression())

  // ── CORS ────────────────────────────────────────────────────────
  app.enableCors({
    origin:      [origin, 'http://localhost:3000'],
    credentials: true,
    methods:     ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })

  // ── Global Prefix ────────────────────────────────────────────────
  app.setGlobalPrefix('api/v1')

  // ── Validation Pipe ──────────────────────────────────────────────
  app.useGlobalPipes(new ValidationPipe({
    whitelist:        true,
    forbidNonWhitelisted: true,
    transform:        true,
    transformOptions: { enableImplicitConversion: true },
  }))

  // ── WebSocket Adapter ────────────────────────────────────────────
  app.useWebSocketAdapter(new WsAdapter(app))

  // ── Swagger API Docs ─────────────────────────────────────────────
  if (config.get('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('CyberWatch India API')
      .setDescription('Global Cyber Security Intelligence Platform API')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth',      'Authentication & authorization')
      .addTag('threats',   'Threat intelligence feed')
      .addTag('cve',       'CVE & vulnerability tracker')
      .addTag('ioc',       'Indicators of Compromise')
      .addTag('scams',     'Scam & fraud reports')
      .addTag('feeds',     'Feed source management')
      .addTag('dashboard', 'Dashboard analytics')
      .addTag('admin',     'Admin panel operations')
      .build()

    const document = SwaggerModule.createDocument(app, swaggerConfig)
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    })
    logger.log(`Swagger docs: http://localhost:${port}/api/docs`)
  }

  await app.listen(port)
  logger.log(`🚀 CyberWatch API running on http://localhost:${port}/api/v1`)
  logger.log(`🌍 Accepting requests from: ${origin}`)
}

bootstrap()
