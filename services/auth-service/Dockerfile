# Stage 1: Build application

FROM node:24-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npm run build

RUN npm prune --omit=dev


# Stage 2: Production runtime

FROM node:24-bookworm-slim AS production

ENV NODE_ENV=production
ENV PORT=3001

WORKDIR /app

COPY --from=builder --chown=node:node /app/package.json ./

COPY --from=builder --chown=node:node /app/node_modules ./node_modules

COPY --from=builder --chown=node:node /app/dist ./dist

USER node

EXPOSE 3001

HEALTHCHECK --interval=30s \
    --timeout=5s \
    --start-period=30s \
    --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3001/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/main.js"]