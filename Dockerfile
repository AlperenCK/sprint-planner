# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install deps first (cache layer)
COPY package*.json ./
RUN npm ci --legacy-peer-deps

# Copy source and build
COPY . .
RUN npm run build

# ─── Stage 2: Serve ───────────────────────────────────────────────────────────
# Use Red Hat UBI nginx image — compatible with OpenShift's restricted SCC
FROM registry.access.redhat.com/ubi9/nginx-120:latest

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config (non-root port 8080)
COPY nginx.conf /etc/nginx/nginx.conf

# Copy runtime config (overridden by ConfigMap mount in OpenShift)
COPY helm/sprint-planner/config.json /usr/share/nginx/html/config.json

# OpenShift runs containers as arbitrary non-root UID
# UBI nginx image already supports this — no USER directive needed

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
