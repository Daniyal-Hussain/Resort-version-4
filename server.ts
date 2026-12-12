import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { injectSeoHtml } from './src/lib/seoData.ts';

const ENTRY_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.basename(ENTRY_DIR) === 'dist' ? path.resolve(ENTRY_DIR, '..') : ENTRY_DIR;
const hasDistBuild = fs.existsSync(path.join(ROOT, 'dist', 'index.html'));
const isCompiledEntry = path.basename(ENTRY_DIR) === 'dist' && hasDistBuild;

if (isCompiledEntry && !process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// Ensure persistent SQLite storage defaults before backend modules initialize
const dataDir = String(process.env.DATA_DIR || process.env.OASIS_DATA_DIR || '').trim();
process.env.DB_DIALECT ||= 'sqlite';
process.env.DB_STORAGE ||= dataDir ? path.resolve(dataDir, 'oasis.sqlite') : path.resolve(ROOT, 'oasis.sqlite');

if (process.env.DB_DIALECT === 'sqlite' && process.env.DB_STORAGE !== ':memory:') {
  fs.mkdirSync(path.dirname(path.resolve(process.env.DB_STORAGE)), { recursive: true });
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const importBackend = <T = any>(relPath: string): Promise<T> =>
  import(/* @vite-ignore */ pathToFileURL(path.resolve(ROOT, relPath)).href);

async function startServer() {
  const { initBackendSentry, captureBackendException } = await importBackend('backend/src/services/sentry.js');
  const { createHttpLogger, logger } = await importBackend('backend/src/services/logger.js');
  const { startBackupScheduler, stopBackupScheduler } = await importBackend('backend/src/services/backup.js');
  const { sendUptimeAlert, startUptimeWatchdog, stopUptimeWatchdog } = await importBackend('backend/src/services/monitoring.js');

  initBackendSentry();

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled Promise Rejection');
    captureBackendException(reason instanceof Error ? reason : new Error(String(reason)));
    sendUptimeAlert({
      key: 'unhandled_rejection',
      severity: 'critical',
      title: 'Unhandled Promise Rejection',
      message: reason instanceof Error ? reason.message : String(reason),
    }).catch(() => {});
  });

  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught Exception');
    captureBackendException(err);
  });

  const { bootstrapBackend } = await importBackend('backend/src/bootstrap.js');
  const { errorHandler, notFoundHandler } = await importBackend('backend/src/middleware/error.js');
  const { createCorsMiddleware, createHelmetMiddleware, verifyCookieCsrf } = await importBackend('backend/src/middleware/security.js');
  const { UPLOAD_DIR } = await importBackend('backend/src/middleware/upload.js');
  const { disconnectDb, sequelize } = await importBackend('backend/src/config/db.js');
  const { default: adminRoutes } = await importBackend('backend/src/routes/admin/index.js');
  const { default: authRoutes } = await importBackend('backend/src/routes/auth.js');
  const { default: blogRoutes } = await importBackend('backend/src/routes/blog.js');
  const { default: guestRestaurantRoutes } = await importBackend('backend/src/routes/guestRestaurant.js');
  const { default: paymentClaimsRoutes } = await importBackend('backend/src/routes/paymentClaims.js');
  const { default: publicRoutes } = await importBackend('backend/src/routes/public.js');
  const { default: BlogPost } = await importBackend('backend/src/models/BlogPost.js');
  const { default: Settings } = await importBackend('backend/src/models/Settings.js');
  const { STATIC_SITEMAP_PAGES } = await import('./src/lib/seoData.ts');

  await bootstrapBackend();
  logger.info('Oasis Resort database initialized and seeded');

  startUptimeWatchdog();
  startBackupScheduler();

  // Background iCal sync every 15 minutes when enabled inbound feeds exist
  const { syncAllIcalSources } = await importBackend('backend/src/services/ical.js');
  const icalTimer = setInterval(() => {
    syncAllIcalSources({ onlyAuto: true }).catch((err: unknown) => {
      logger.error({ err }, 'Background iCal auto-sync failed');
    });
  }, 15 * 60 * 1000).unref();

  const app = express();
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
  app.disable('x-powered-by');
  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(createHttpLogger());
  app.use(cookieParser());
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    }),
  );
  app.use(verifyCookieCsrf);

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOAD_DIR, {
    maxAge: '30d',
    setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
  }));

  app.get('/api/health/live', (_req, res) => {
    res.status(200).json({ ok: true, uptimeSeconds: Math.round(process.uptime()) });
  });

  app.get('/api/health', async (_req, res) => {
    const start = Date.now();
    const db = await sequelize.authenticate().then(() => 'connected', () => 'disconnected');
    res.status(db === 'connected' ? 200 : 503).json({
      ok: db === 'connected',
      db,
      latencyMs: Date.now() - start,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public/restaurant', guestRestaurantRoutes);
  app.use('/api/public/blog', blogRoutes);
  app.use('/api/public/payments', paymentClaimsRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', notFoundHandler);
  app.use('/uploads', notFoundHandler);

  const getBaseUrl = (req: express.Request) => {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
    const safeHost = String(req.get('host') || 'localhost:3000').replace(/[^a-zA-Z0-9.:-]/g, '');
    const safeProto = req.protocol === 'https' ? 'https' : 'http';
    return `${safeProto}://${safeHost}`;
  };

  const escapeXml = (str: string) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const safeSeoImage = (raw?: string | null) => {
    const val = String(raw || '').trim();
    if (!val || val.startsWith('data:')) return undefined;
    if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/')) return val;
    return `/uploads/${val.replace(/^\/+/, '')}`;
  };

  const renderSeoHtml = async (template: string, reqPath: string, baseUrl: string) => {
    const clean = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
    let override: Record<string, unknown> | undefined;

    try {
      if (clean.startsWith('/blog/') || clean.startsWith('/journal/')) {
        const slug = clean.split('/')[2]?.toLowerCase();
        if (slug) {
          const post = await BlogPost.findOne({ where: { slug, status: 'published' } });
          if (post) {
            override = {
              title: `${post.title} — Oasis Resort Skardu`,
              description: post.excerpt || `${post.title} — travel story from Oasis Resort Skardu at Katpana Cold Desert.`,
              image: safeSeoImage(post.image),
              imageAlt: post.title,
              type: 'article',
              canonicalPath: `/blog/${post.slug}`,
              authorName: post.authorName || 'Oasis Resort Skardu',
              publishedAt: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
            };
          }
        }
      } else if (clean.startsWith('/experiences/')) {
        const slug = clean.split('/')[2]?.toLowerCase();
        if (slug) {
          const settings = await Settings.current();
          const exp = (settings.experiences || []).find((x: any) => x.slug === slug && x.active !== false);
          if (exp) {
            override = {
              title: `${exp.title} — Katpana Experience | Oasis Resort Skardu`,
              description: exp.summary || `${exp.title} at Oasis Resort Skardu on the Katpana Cold Desert.`,
              image: safeSeoImage(exp.image),
              imageAlt: exp.title,
              type: 'article',
            };
          }
        }
      }
    } catch {
      // Fallback safely to static route SEO map
    }

    return injectSeoHtml(template, reqPath, baseUrl, override);
  };

  // Google Search Console verification file & crawl helpers
  app.get('/google4b4884c913b24aa5.html', (_req, res) => {
    res.type('text/html').send('google-site-verification: google4b4884c913b24aa5.html');
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api',
        'Disallow: /booking',
        'Disallow: /confirmed',
        'Disallow: /login',
        'Disallow: /uploads/payment-proofs',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n') + '\n',
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const entryMap = new Map<string, { loc: string; lastmod: string; changefreq: string; priority: string }>();

    for (const page of STATIC_SITEMAP_PAGES) {
      const loc = `${baseUrl}${page.path === '/' ? '/' : page.path}`;
      entryMap.set(loc, {
        loc,
        lastmod: today,
        changefreq: page.changefreq,
        priority: page.priority,
      });
    }

    try {
      const [posts, settings] = await Promise.all([
        BlogPost.findAll({
          where: { status: 'published' },
          order: [['publishedAt', 'DESC']],
          limit: 500,
        }),
        Settings.current(),
      ]);

      for (const post of posts) {
        if (!post.slug) continue;
        const loc = `${baseUrl}/blog/${encodeURIComponent(post.slug)}`;
        const updated = post.updatedAt || post.publishedAt;
        entryMap.set(loc, {
          loc,
          lastmod: updated ? new Date(updated).toISOString().slice(0, 10) : today,
          changefreq: 'monthly',
          priority: '0.80',
        });
      }

      for (const exp of settings?.experiences || []) {
        if (!exp?.slug || exp.active === false) continue;
        const loc = `${baseUrl}/experiences/${encodeURIComponent(exp.slug)}`;
        if (!entryMap.has(loc)) {
          entryMap.set(loc, {
            loc,
            lastmod: today,
            changefreq: 'weekly',
            priority: '0.75',
          });
        }
      }
    } catch (err) {
      logger.warn({ err }, 'Dynamic sitemap query fallback to static routes');
    }

    const urls = Array.from(entryMap.values())
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
      )
      .join('\n');

    res
      .set('Cache-Control', 'public, max-age=900')
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  const server = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production' || isCompiledEntry;
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: { server },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || path.extname(req.path)) return next();
      try {
        const rawTemplate = fs.readFileSync(path.resolve(ROOT, 'index.html'), 'utf-8');
        const seoTemplate = await renderSeoHtml(rawTemplate, req.path, getBaseUrl(req));
        const html = await vite.transformIndexHtml(req.originalUrl, seoTemplate);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(ROOT, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      throw new Error('Production frontend build not found at dist/index.html. Run "npm run build" first.');
    }
    const distTemplate = fs.readFileSync(distIndex, 'utf-8');
    app.use('/server.mjs', notFoundHandler);
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'manifest.webmanifest' || base.startsWith('workbox-')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      }),
    );
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || path.extname(req.path)) return next();
      try {
        const html = await renderSeoHtml(distTemplate, req.path, getBaseUrl(req));
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.use(errorHandler);

  server.listen(PORT, HOST, () => {
    console.log(`Oasis Resort Skardu server running on http://${HOST}:${PORT}`);
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.error({ port: PORT }, `Port ${PORT} is already in use`);
    } else {
      logger.error({ err: error }, 'HTTP server error');
    }
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down Oasis Resort server');
    clearInterval(icalTimer);
    stopBackupScheduler();
    stopUptimeWatchdog();
    server.close(async () => {
      await disconnectDb().catch(() => {});
      process.exit(0);
    });
    server.closeAllConnections?.();
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start Oasis Resort server:', err);
  process.exit(1);
});
