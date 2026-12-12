import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { injectSeoHtml, resolveRouteSeo, STATIC_SITEMAP_PAGES } from '../../src/lib/seoData.ts';

const template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');

describe('SEO metadata, canonicals, and Schema.org structured data', () => {
  it('injects route-specific keywords, canonical URL, and max-image-preview robots on public pages', () => {
    const html = injectSeoHtml(template, '/rooms', 'https://oasisresortskardu.com');
    expect(html).toContain('<title>Rooms &amp; Heated Glass Desert Huts — Oasis Resort Skardu</title>');
    expect(html).toContain('<link rel="canonical" href="https://oasisresortskardu.com/rooms" />');
    expect(html).toContain('Katpana glass huts');
    expect(html).toContain('index, follow, max-image-preview:large');
    expect(html).toContain('"@type":"BreadcrumbList"');
  });

  it('canonicalizes alias routes /stay -> /rooms and /journal -> /blog to prevent duplicate indexing', () => {
    const stayHtml = injectSeoHtml(template, '/stay', 'https://oasisresortskardu.com');
    expect(stayHtml).toContain('<link rel="canonical" href="https://oasisresortskardu.com/rooms" />');

    const journalHtml = injectSeoHtml(template, '/journal', 'https://oasisresortskardu.com');
    expect(journalHtml).toContain('<link rel="canonical" href="https://oasisresortskardu.com/blog" />');
  });

  it('marks /admin and transactional booking pages as noindex, nofollow', () => {
    for (const pathName of ['/admin', '/admin/reservations', '/booking', '/confirmed', '/login']) {
      const html = injectSeoHtml(template, pathName, 'https://oasisresortskardu.com');
      expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
      expect(html).not.toContain('id="oasis-route-schema"');
    }
  });

  it('emits FAQPage Schema.org JSON-LD on /faq and BlogPosting schema on article routes', () => {
    const faqHtml = injectSeoHtml(template, '/faq', 'https://oasisresortskardu.com');
    expect(faqHtml).toContain('"@type":"FAQPage"');
    expect(faqHtml).toContain('Are the huts heated in winter?');

    const articleHtml = injectSeoHtml(template, '/blog/the-huts', 'https://oasisresortskardu.com');
    expect(articleHtml).toContain('"@type":"BlogPosting"');
    expect(articleHtml).toContain('"@type":"BreadcrumbList"');
  });

  it('excludes private, transactional, and duplicate routes from STATIC_SITEMAP_PAGES', () => {
    const paths = new Set(STATIC_SITEMAP_PAGES.map((p) => p.path));
    expect(paths.has('/')).toBe(true);
    expect(paths.has('/rooms')).toBe(true);
    expect(paths.has('/faq')).toBe(true);
    expect(paths.has('/around/katpana')).toBe(true);
    expect(paths.has('/admin')).toBe(false);
    expect(paths.has('/booking')).toBe(false);
    expect(paths.has('/confirmed')).toBe(false);
    expect(paths.has('/login')).toBe(false);
    expect(paths.has('/stay')).toBe(false);
    expect(paths.has('/journal')).toBe(false);
  });

  it('keeps route titles concise and descriptions within SEO best-practice bounds', () => {
    for (const entry of STATIC_SITEMAP_PAGES) {
      const meta = resolveRouteSeo(entry.path);
      expect(meta.title.length).toBeGreaterThanOrEqual(20);
      expect(meta.title.length).toBeLessThanOrEqual(75);
      expect(meta.description.length).toBeGreaterThanOrEqual(75);
      expect(meta.description.length).toBeLessThanOrEqual(175);
    }
  });
});
