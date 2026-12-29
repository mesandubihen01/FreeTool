import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { screenSubmissionContent } from './src/lib/security.ts';
import {
  clearAdminLockouts,
  getAdminSecurityStatus,
  verifyAdminEntryAttempt,
  verifyAdminGateToken,
} from './server/adminGate.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Simple in-memory sliding window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'freetool-api',
      scannerConfigured: Boolean(process.env.VIRUSTOTAL_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // Dynamic XML Sitemap for public pages
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl =
      process.env.APP_URL ||
      `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const publicPaths = [
      '/',
      '/explore',
      '/ai-tools',
      '/software',
      '/apps',
      '/web-apps',
      '/open-source',
      '/community',
      '/categories',
      '/trending',
      '/latest',
      '/featured',
      '/popular',
      '/about',
      '/help',
      '/faq',
      '/guidelines',
      '/privacy',
      '/terms',
      '/copyright',
      '/security',
    ];

    const urls = publicPaths
      .map(
        (p) =>
          `  <url>\n    <loc>${baseUrl.replace(/\/$/, '')}${p}</loc>\n    <changefreq>daily</changefreq>\n  </url>`
      )
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
  });

  // Server-side Submission Screening (Spam, Disallowed Terms, Suspicious URLs)
  app.post('/api/security/screen-submission', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`screen:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
      return;
    }
    const { name, shortDesc, longDesc, urls } = req.body || {};
    if (typeof name !== 'string' || typeof shortDesc !== 'string' || typeof longDesc !== 'string') {
      res.status(400).json({ error: 'Invalid submission payload' });
      return;
    }
    const screening = screenSubmissionContent({
      name,
      shortDesc,
      longDesc,
      urls: Array.isArray(urls) ? urls : [],
    });
    res.json(screening);
  });

  // Server-side Malware Scanning Adapter (Quarantine-first; never fakes a clean scan)
  app.post('/api/security/scan-file', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`scan:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded for file scanning.' });
      return;
    }

    const { fileName, sizeBytes, sha256 } = req.body || {};
    if (typeof fileName !== 'string' || typeof sizeBytes !== 'number') {
      res.status(400).json({ error: 'fileName and sizeBytes are required.' });
      return;
    }

    const normalizedHash =
      typeof sha256 === 'string' && /^[a-fA-F0-9]{64}$/.test(sha256)
        ? sha256.toLowerCase()
        : null;

    const vtKey = process.env.VIRUSTOTAL_API_KEY;
    if (!vtKey) {
      // Honest quarantine fallback when external malware scanner is not configured
      res.json({
        scanState: 'manual_review',
        provider: 'unconfigured_quarantine_queue',
        sha256: normalizedHash,
        details:
          'Automated malware scanner API key is not configured. File remains quarantined for manual administrator review.',
      });
      return;
    }

    if (!normalizedHash) {
      res.json({
        scanState: 'manual_review',
        provider: 'virustotal_hash_required',
        details: 'Missing SHA-256 hash; file remains quarantined pending manual review.',
      });
      return;
    }

    try {
      const vtResp = await fetch(
        `https://www.virustotal.com/api/v3/files/${normalizedHash}`,
        {
          headers: { 'x-apikey': vtKey },
        }
      );

      if (vtResp.status === 404) {
        res.json({
          scanState: 'manual_review',
          provider: 'virustotal_v3',
          sha256: normalizedHash,
          details:
            'Hash not yet indexed by VirusTotal. File remains quarantined pending moderator review.',
        });
        return;
      }

      if (!vtResp.ok) {
        res.json({
          scanState: 'manual_review',
          provider: 'virustotal_v3',
          sha256: normalizedHash,
          details: `Scanner returned HTTP ${vtResp.status}. File remains quarantined.`,
        });
        return;
      }

      const vtJson = (await vtResp.json()) as {
        data?: { attributes?: { last_analysis_stats?: { malicious?: number; suspicious?: number } } };
      };
      const stats = vtJson.data?.attributes?.last_analysis_stats;
      const malicious = stats?.malicious || 0;
      const suspicious = stats?.suspicious || 0;

      if (malicious > 0 || suspicious > 1) {
        res.json({
          scanState: 'flagged',
          provider: 'virustotal_v3',
          sha256: normalizedHash,
          details: `Flagged by scanner (${malicious} malicious, ${suspicious} suspicious detections). Download blocked.`,
        });
        return;
      }

      res.json({
        scanState: 'clean',
        provider: 'virustotal_v3',
        sha256: normalizedHash,
        details:
          'VirusTotal hash lookup completed with 0 malicious detections. Scanning reduces risk but cannot guarantee complete safety.',
      });
    } catch {
      res.json({
        scanState: 'manual_review',
        provider: 'virustotal_v3_error',
        sha256: normalizedHash,
        details: 'Scanner request failed; file remains quarantined for moderator review.',
      });
    }
  });

  // Validated Contact / Takedown Inquiry Endpoint
  app.post('/api/contact', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`contact:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many inquiries sent. Please try again later.' });
      return;
    }
    const { name, email, subject, message, category } = req.body || {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof message !== 'string' ||
      message.trim().length < 10
    ) {
      res.status(400).json({ error: 'Please complete all required fields with a valid email.' });
      return;
    }
    const ticketId = `FT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    res.json({
      received: true,
      ticketId,
      category: typeof category === 'string' ? category : 'general',
      subject: typeof subject === 'string' ? subject.slice(0, 120) : 'Inquiry',
    });
  });

  // Hidden Admin Entry Code Verification (Rate-limited + Lockout protected)
  app.post('/api/admin/verify-entry-code', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-gate-burst:${ip}`, 20, 60_000)) {
      res.status(429).json({
        verified: false,
        locked: true,
        retryAfterSeconds: 60,
        error: 'Too many requests from this address. Please wait a minute.',
      });
      return;
    }

    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const result = verifyAdminEntryAttempt(ip, code);

    if (result.locked) {
      res.status(429).json(result);
      return;
    }
    if (!result.verified) {
      res.status(401).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/admin/verify-gate-token', (req: Request, res: Response) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    res.json({ valid: verifyAdminGateToken(token) });
  });

  app.get('/api/admin/security-status', (_req: Request, res: Response) => {
    res.json(getAdminSecurityStatus());
  });

  app.post('/api/admin/clear-lockouts', (req: Request, res: Response) => {
    const token = req.get('x-admin-gate-token') || '';
    const authHeader = req.get('authorization') || '';
    if (!verifyAdminGateToken(token) && !authHeader.startsWith('Bearer ')) {
      res.status(403).json({ error: 'Authorized administrator session required.' });
      return;
    }
    clearAdminLockouts();
    res.json({ cleared: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FREETOOL server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
