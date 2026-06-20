# ─── Stage 1: Build React SPA ─────────────────────────────────────────────────
FROM image-registry.gen.ep.local/devops/base/nodejs:252-latest AS builder

WORKDIR /app

# Leverage layer cache — install deps before copying source
COPY package*.json ./
RUN npm ci --legacy-peer-deps

# Build production bundle
COPY . .
RUN npm run build

# ─── Stage 2: Serve with Express ──────────────────────────────────────────────
FROM image-registry.gen.ep.local/devops/base/nodejs:252-latest

WORKDIR /app

# Production deps only (express + compression)
COPY package*.json ./
RUN npm ci --legacy-peer-deps --omit=dev

# Copy built SPA from builder stage
COPY --from=builder /app/dist ./dist

# Copy Express server
COPY server.js ./

# Copy runtime config (overridden by ConfigMap mount in OpenShift)
COPY helm/sprint-planner/config.json ./dist/config.json

# OpenShift restricted SCC — non-root arbitrary UID
USER 1001

EXPOSE 8080

CMD ["node", "server.js"]
