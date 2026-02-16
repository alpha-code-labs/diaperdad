# ============================================================
# Backend Dockerfile – Node 20 Alpine
# Multi-stage build: install deps -> build TS -> run
# ============================================================

# ── Stage 1: Install dependencies ───────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

# Install OpenSSL for Prisma engine compatibility on Alpine
RUN apk add --no-cache openssl

COPY package.json package-lock.json* ./
COPY prisma ./prisma/

RUN npm ci --ignore-scripts && \
    npx prisma generate

# ── Stage 2: Build TypeScript ────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build && npx tsc -p tsconfig.seed.json

# ── Stage 3: Production image ───────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl wget && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 expressjs

# Copy only what is needed to run
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --chown=expressjs:nodejs --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json

# Create uploads directory owned by app user
RUN mkdir -p /app/uploads && \
    chown expressjs:nodejs /app/uploads

USER expressjs

EXPOSE 4000

# Run Prisma migrations, seed if empty, then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/index.js"]
