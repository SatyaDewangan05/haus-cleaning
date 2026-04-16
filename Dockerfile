# Stage 1 – build
FROM node:20-slim AS builder
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .

# Generate Prisma client and build Next.js
ENV DATABASE_URL="file:/tmp/build.db"
RUN npm run build

# Stage 2 – runner
FROM node:20-slim AS runner
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/src/generated ./src/generated
COPY --from=builder /app/public ./public

# Data directory for SQLite (mount a volume here in production)
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3000

CMD ["sh", "-c", "DATABASE_URL=${DATABASE_URL:-file:/app/data/haus.db} npx prisma migrate deploy && npm start"]
