// server.js — Express static server for Sprint Planner SPA
// Replaces nginx. Runs on port 8080 (OpenShift non-root compatible).
// Serves dist/ built by Vite. /config.json is mounted by ConfigMap.

import express from 'express';
import compression from 'compression';
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST = resolve(__dirname, 'dist');
const PORT = process.env.PORT || 8080;

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(compression());

// Security headers (replaces nginx add_header directives)
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ── Health probe (OpenShift liveness/readiness) ───────────────────────────────
app.get('/healthz', (req, res) => {
  res.status(200).send('OK');
});

// ── Runtime config — no-cache so ConfigMap updates are reflected immediately ──
app.get('/config.json', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  try {
    const config = readFileSync(join(DIST, 'config.json'), 'utf8');
    res.type('application/json').send(config);
  } catch {
    res.status(500).json({ error: 'config.json not found' });
  }
});

// ── Static assets — aggressive cache (Vite content-hashes filenames) ──────────
app.use(
  express.static(DIST, {
    maxAge: '1y',
    immutable: true,
    // config.json handled above — skip static middleware for it
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('config.json')) {
        res.setHeader('Cache-Control', 'no-store');
      }
    },
  })
);

// ── SPA fallback — all unknown routes → index.html ───────────────────────────
app.get('*', (req, res) => {
  res.sendFile(join(DIST, 'index.html'));
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Sprint Planner running on http://0.0.0.0:${PORT}`);
});
