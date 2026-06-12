# ─────────────────────────────────────────────────────────────────
# CyberWatch Backend — Multi-stage Dockerfile
# ─────────────────────────────────────────────────────────────────

# ── Stage 1: Dependencies ──────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

RUN apk add --no-cache libc6-compat python3 make g++

COPY package*.json ./
RUN npm ci --only=production && \
    cp -r node_modules /tmp/prod_modules && \
    npm ci && \
    npm cache clean --force


# ── Stage 2: Builder ───────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate
RUN npm run build


# ── Stage 3: Production ────────────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

ENV NODE_ENV=production

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nestjs

COPY --from=deps    /tmp/prod_modules    ./node_modules
COPY --from=builder /app/dist            ./dist
COPY --from=builder /app/prisma          ./prisma

# Generate Prisma client for production
RUN npx prisma generate

USER nestjs

EXPOSE 4000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/api/v1/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

CMD ["node", "dist/main"]


# ── Dev Stage ─────────────────────────────────────────────────────
FROM node:20-alpine AS development
WORKDIR /app

RUN apk add --no-cache libc6-compat python3 make g++

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate

EXPOSE 4000
CMD ["npm", "run", "start:dev"]
