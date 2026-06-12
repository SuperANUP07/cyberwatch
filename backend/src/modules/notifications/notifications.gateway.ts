import {
  WebSocketGateway, WebSocketServer,
  OnGatewayConnection, OnGatewayDisconnect,
  SubscribeMessage, MessageBody,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { Logger } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'

export type WSEventType =
  | 'new_threat'
  | 'new_cve'
  | 'new_breach'
  | 'india_alert'
  | 'ticker_update'
  | 'feed_status'
  | 'stats_update'

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/ws',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server

  private readonly logger = new Logger(NotificationsGateway.name)
  private connectedClients = new Map<string, { userId?: string; rooms: string[] }>()

  constructor(
    private readonly jwt:    JwtService,
    private readonly config: ConfigService,
  ) {}

  // ── Connection Lifecycle ──────────────────────────────────────────

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token || client.handshake.query?.token as string

    let userId: string | undefined
    if (token) {
      try {
        const payload = this.jwt.verify(token, {
          secret: this.config.get('JWT_SECRET'),
        }) as any
        userId = payload.sub
      } catch {
        // Unauthenticated — OK for public feeds
      }
    }

    this.connectedClients.set(client.id, { userId, rooms: [] })

    // Auto-join global room
    await client.join('global')

    this.logger.debug(`Client connected: ${client.id} (user: ${userId || 'guest'})`)
    client.emit('connected', {
      clientId: client.id,
      message:  'Connected to CyberWatch live feed',
    })
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id)
    this.logger.debug(`Client disconnected: ${client.id}`)
  }

  // ── Client Subscriptions ──────────────────────────────────────────

  @SubscribeMessage('subscribe')
  async handleSubscribe(
    client: Socket,
    @MessageBody() rooms: string[],
  ) {
    const validRooms = ['india', 'critical', 'ransomware', 'cve', 'breaches'].filter(
      (r) => rooms.includes(r)
    )

    for (const room of validRooms) {
      await client.join(room)
    }

    const meta = this.connectedClients.get(client.id)
    if (meta) meta.rooms = validRooms

    return { subscribed: validRooms }
  }

  // ── Broadcast Methods (called by other services) ──────────────────

  broadcastNewThreat(article: any) {
    const payload = {
      type:      'new_threat' as WSEventType,
      payload:   article,
      timestamp: new Date().toISOString(),
    }

    // Broadcast to global
    this.server.to('global').emit('event', payload)

    // Targeted broadcasts
    if (article.country === 'IN') {
      this.server.to('india').emit('india_alert', payload)
    }
    if (article.severity === 'critical') {
      this.server.to('critical').emit('event', payload)
    }
    if (article.threatType === 'ransomware') {
      this.server.to('ransomware').emit('event', payload)
    }

    this.logger.debug(`📡 Broadcast: new_threat — ${article.title?.slice(0, 50)}`)
  }

  broadcastNewCve(cve: any) {
    const payload = {
      type:      'new_cve' as WSEventType,
      payload:   cve,
      timestamp: new Date().toISOString(),
    }
    this.server.to('global').emit('event', payload)
    this.server.to('cve').emit('event', payload)
  }

  broadcastTickerUpdate(items: string[]) {
    this.server.to('global').emit('ticker', { items })
  }

  broadcastStatsUpdate(stats: any) {
    this.server.to('global').emit('stats', stats)
  }

  broadcastFeedStatus(feedId: string, status: string) {
    this.server.to('global').emit('feed_status', { feedId, status })
  }

  // ── Connection Count ──────────────────────────────────────────────

  getConnectionCount(): number {
    return this.connectedClients.size
  }
}
