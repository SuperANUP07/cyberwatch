# CyberWatch India — Global Cyber Security Intelligence Platform

A production-ready, enterprise-grade cyber security intelligence platform with India focus.
Aggregates global threats, CVEs, scams, APT activity, and security news in real time.

---

## Architecture Overview

```
cyberwatch/
├── frontend/          Next.js 14 + TypeScript + Tailwind + ShadCN
├── backend/           NestJS + Prisma + PostgreSQL + Redis + BullMQ
├── docker/            Docker Compose for local dev + production
└── docs/              API docs, architecture diagrams
```

## Tech Stack

| Layer        | Technology                                      |
|--------------|-------------------------------------------------|
| Frontend     | Next.js 14, React 18, TypeScript, Tailwind CSS  |
| UI Library   | ShadCN UI, Framer Motion, Recharts, D3.js       |
| Backend      | NestJS, Prisma ORM, TypeScript                  |
| Database     | PostgreSQL (Neon serverless)                    |
| Cache        | Redis (Upstash)                                 |
| Auth         | NextAuth.js v5 + JWT + Argon2id                 |
| Job Queue    | BullMQ + Redis                                  |
| Search       | PostgreSQL full-text (upgrade to Elasticsearch) |
| AI           | Anthropic Claude API (summaries, tagging, IOC)  |
| Deployment   | Vercel (frontend) + Render (backend)            |
| Storage      | Cloudflare R2                                   |

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- PostgreSQL or Neon account
- Redis or Upstash account

### 1. Clone & Install

```bash
git clone https://github.com/your-org/cyberwatch
cd cyberwatch

# Frontend
cd frontend && npm install

# Backend
cd ../backend && npm install
```

### 2. Environment Setup

```bash
# Frontend
cp frontend/.env.example frontend/.env.local

# Backend
cp backend/.env.example backend/.env
```

### 3. Database Setup

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Start Development

```bash
# Using Docker Compose (recommended)
docker-compose -f docker/docker-compose.dev.yml up

# Or manually:
# Terminal 1 - Backend
cd backend && npm run start:dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

Frontend: http://localhost:3000
Backend API: http://localhost:4000
API Docs (Swagger): http://localhost:4000/api/docs

---

## Free Deployment Stack

### Frontend → Vercel
```bash
cd frontend
npx vercel --prod
```

### Backend → Render
- Connect GitHub repo
- Set root directory: `backend`
- Build command: `npm run build`
- Start command: `npm run start:prod`

### Database → Neon PostgreSQL
1. Create account at neon.tech
2. Copy connection string to `DATABASE_URL`

### Cache → Upstash Redis
1. Create account at upstash.com
2. Copy REST URL + token

---

## API Sources Integrated

| Source            | Type          | Free Tier |
|-------------------|---------------|-----------|
| NIST NVD v2       | CVE data      | ✅ Free   |
| CERT-In RSS       | Advisories    | ✅ Free   |
| AlienVault OTX    | Threat intel  | ✅ Free   |
| AbuseIPDB         | IP reputation | ✅ 1k/day |
| OpenPhish         | Phishing URLs | ✅ Free   |
| URLHaus           | Malware URLs  | ✅ Free   |
| CIRCL CVE         | CVE API       | ✅ Free   |
| GreyNoise Comm.   | IP context    | ✅ Free   |
| CISA KEV          | Known exploits| ✅ Free   |
| The Hacker News   | RSS Feed      | ✅ Free   |
| BleepingComputer  | RSS Feed      | ✅ Free   |

---

## Security Features

- Argon2id password hashing
- AES-256 real name encryption
- JWT + refresh token rotation
- Rate limiting per IP + user
- OWASP Top 10 protections
- CSP, CSRF, XSS headers
- Input validation (Zod + class-validator)
- Audit logging for all admin actions
- Anonymous posting with alias system

---

## License

MIT License — See LICENSE file
