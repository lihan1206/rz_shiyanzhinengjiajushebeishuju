FROM node:20-alpine AS builder

WORKDIR /app
RUN npm config set registry https://registry.npmmirror.com
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
RUN npm config set registry https://registry.npmmirror.com
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
EXPOSE 8000
CMD ["sh", "-c", "npm run prisma:generate && npx prisma migrate deploy && node dist/utils/seed.js && node dist/server.js"]
