# CyberWatch India — Complete Deployment Guide

## Zero-Cost Production Stack

| Service      | Provider         | Free Tier Limits              | Link                         |
|--------------|------------------|-------------------------------|------------------------------|
| Frontend     | Vercel           | Unlimited deployments         | vercel.com                   |
| Backend      | Render           | 750 hrs/month                 | render.com                   |
| Database     | Neon PostgreSQL  | 3GB storage, 1 compute unit   | neon.tech                    |
| Cache/Queue  | Upstash Redis    | 10K cmds/day, 256MB           | upstash.com                  |
| Storage      | Cloudflare R2    | 10GB/month, 1M req/month      | cloudflare.com/r2            |
| AI           | Anthropic Claude | Pay-per-use (very low cost)   | console.anthropic.com        |

---

## Step 1: Database Setup (Neon)

1. Sign up at https://neon.tech
2. Create project: `cyberwatch`
3. Create database: `cyberwatch`
4. Copy the connection string (pooled):
   ```
   postgresql://user:pass@ep-xxx.neon.tech/cyberwatch?sslmode=require
   ```
5. Run migrations:
   ```bash
   cd backend
   DATABASE_URL="your-neon-url" npx prisma migrate deploy
   DATABASE_URL="your-neon-url" npx ts-node prisma/seed.ts
   ```

---

## Step 2: Redis Setup (Upstash)

1. Sign up at https://upstash.com
2. Create Redis database: `cyberwatch-cache`
3. Select region closest to India (Mumbai/Singapore)
4. Copy REST URL and Token → use as REDIS_URL in backend .env
5. For BullMQ, use the Redis TCP connection details

---

## Step 3: Deploy Backend (Render)

1. Push code to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repository
4. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npx prisma generate && npm run build`
   - **Start Command:** `npm run start:prod`
   - **Node Version:** 20
5. Add environment variables from `backend/.env.example`
6. Deploy → note your Render URL e.g. `https://cyberwatch-api.onrender.com`

---

## Step 4: Deploy Frontend (Vercel)

1. Go to https://vercel.com → New Project
2. Import your GitHub repository
3. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Next.js
4. Add environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://cyberwatch-api.onrender.com
   NEXTAUTH_URL=https://your-app.vercel.app
   NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   GITHUB_CLIENT_ID=...
   GITHUB_CLIENT_SECRET=...
   ```
5. Deploy

---

## Step 5: OAuth Setup

### Google OAuth
1. Go to https://console.cloud.google.com/apis/credentials
2. Create OAuth 2.0 Client ID (Web Application)
3. Authorized redirect URIs:
   - `https://cyberwatch-api.onrender.com/api/v1/auth/google/callback`
4. Copy Client ID + Secret to .env

### GitHub OAuth
1. Go to https://github.com/settings/developers
2. New OAuth App
3. Homepage URL: `https://your-app.vercel.app`
4. Callback URL: `https://cyberwatch-api.onrender.com/api/v1/auth/github/callback`
5. Copy Client ID + Secret to .env

---

## Step 6: Get Free API Keys

### AlienVault OTX (Threat Intelligence)
```
https://otx.alienvault.com/settings
→ API Integration → Copy API Key
Free: unlimited pulse subscriptions
```

### NVD API Key (Faster CVE queries)
```
https://nvd.nist.gov/developers/request-an-api-key
Free: 50 req/30s (vs 5/30s without key)
```

### AbuseIPDB (IP Reputation)
```
https://www.abuseipdb.com/register
Free tier: 1,000 queries/day
```

### GreyNoise Community
```
https://viz.greynoise.io/signup
Free community key: 1,000 queries/day
```

---

## Step 7: Domain (Optional — Free)

### DuckDNS (Free subdomain)
```
https://www.duckdns.org
→ Get: yourname.duckdns.org
→ Point to Render backend IP
```

### Cloudflare (Free CDN + DNS)
```
https://cloudflare.com
→ Add site → Free plan
→ Set CNAME records pointing to Vercel + Render
→ Enables free SSL, DDoS protection, WAF
```

---

## Step 8: Monitoring (Free)

### Uptime monitoring
- **BetterUptime:** https://betteruptime.com (free tier)
- **UptimeRobot:** https://uptimerobot.com (50 monitors free)

### Error tracking
- **Sentry:** https://sentry.io (5K events/month free)
  ```bash
  npm install @sentry/nextjs @sentry/node
  ```

---

## Environment Variables Reference

### Backend (All Required)
```bash
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://your-app.vercel.app
DATABASE_URL=              # Neon connection string
REDIS_HOST=                # Upstash Redis host
REDIS_PASSWORD=            # Upstash Redis password
REDIS_TLS=true
JWT_SECRET=                # openssl rand -base64 64
JWT_REFRESH_SECRET=        # openssl rand -base64 64
ENCRYPTION_SECRET=         # Exactly 32 chars for AES-256
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
ANTHROPIC_API_KEY=
OTX_API_KEY=
NVD_API_KEY=
ABUSEIPDB_API_KEY=
```

---

## Security Checklist

- [ ] All secrets rotated from .env.example values
- [ ] CORS restricted to your frontend domain
- [ ] Rate limiting configured and tested
- [ ] SSL/TLS enabled (automatic on Vercel + Render)
- [ ] Database connection encrypted (sslmode=require)
- [ ] Redis TLS enabled
- [ ] ARGON2ID for password hashing ✅
- [ ] AES-256-GCM for name encryption ✅
- [ ] JWT expiry set to 15 minutes ✅
- [ ] Refresh tokens httpOnly cookies ✅
- [ ] Real names never returned in API responses ✅
- [ ] Anonymous aliases shown publicly ✅
- [ ] Admin audit logging enabled ✅
- [ ] OWASP headers via Helmet ✅
- [ ] Input validation via class-validator ✅

---

## Architecture Diagram

```
Users
  │
  ▼
Vercel (Next.js Frontend)
  │  HTTPS
  ▼
Render (NestJS Backend)
  ├── Neon PostgreSQL (data)
  ├── Upstash Redis (cache + queues)
  └── Cloudflare R2 (files)
      │
      ├── CERT-In RSS
      ├── NVD API
      ├── AlienVault OTX
      ├── AbuseIPDB
      ├── OpenPhish
      ├── BleepingComputer RSS
      ├── The Hacker News RSS
      └── Anthropic Claude AI
```

---

## Development Workflow

```bash
# Start everything locally
docker-compose -f docker/docker-compose.dev.yml up

# Run database migrations
cd backend && npx prisma migrate dev --name your_change

# Seed initial data
cd backend && npm run db:seed

# View database (Prisma Studio)
cd backend && npm run db:studio

# Frontend hot reload
cd frontend && npm run dev

# Run tests
cd backend && npm test
```
