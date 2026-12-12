import {
  buildRouteSchema,
  resolveRouteSeo,
  serializeJsonLd,
  SITE_NAME,
  type RouteSeoMeta,
} from '@/src/lib/seoData';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

let lastTrackedUrl = '';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertRouteSchemas(schemas: Array<Record<string, unknown>>) {
  document.head.querySelectorAll('script[data-oasis-route-schema="true"], script#oasis-route-schema').forEach((n) => n.remove());
  for (const schema of schemas) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-oasis-route-schema', 'true');
    script.textContent = serializeJsonLd(schema);
    document.head.appendChild(script);
  }
}

export function pushDataLayerEvent(event: string, payload: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...payload });
}

export function applyDocumentSeo(pathname: string, override?: Partial<RouteSeoMeta>) {
  const base = resolveRouteSeo(pathname);
  const seo: RouteSeoMeta = {
    ...base,
    ...(override?.title ? { title: override.title } : {}),
    ...(override?.description ? { description: override.description } : {}),
    ...(override?.keywords ? { keywords: override.keywords } : {}),
    ...(override?.image ? { image: override.image } : {}),
    ...(override?.imageAlt ? { imageAlt: override.imageAlt } : {}),
    ...(override?.type ? { type: override.type } : {}),
    ...(override?.canonicalPath ? { canonicalPath: override.canonicalPath } : {}),
    ...(override?.noindex !== undefined ? { noindex: override.noindex } : {}),
    ...(override?.publishedAt ? { publishedAt: override.publishedAt } : {}),
    ...(override?.authorName ? { authorName: override.authorName } : {}),
    ...(override?.jsonLd ? { jsonLd: override.jsonLd } : {}),
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const canonicalPath = seo.canonicalPath || cleanPath;
  const canonicalUrl = `${origin}${canonicalPath === '/' ? '/' : canonicalPath}`;
  const imageUrl = seo.image.startsWith('http') ? seo.image : `${origin}${seo.image}`;
  const isAdminRoute = cleanPath === '/admin' || cleanPath.startsWith('/admin/');
  const isNoIndex = isAdminRoute || Boolean(seo.noindex);

  document.title = seo.title;
  upsertCanonical(canonicalUrl);
  upsertMeta(
    'name',
    'robots',
    isNoIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  );
  upsertMeta('name', 'description', seo.description);
  if (seo.keywords) {
    upsertMeta('name', 'keywords', seo.keywords);
  }

  upsertMeta('property', 'og:locale', 'en_US');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:type', seo.type || 'website');
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'og:image:alt', seo.imageAlt);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', imageUrl);
  upsertMeta('name', 'twitter:image:alt', seo.imageAlt);

  const schemas = !isNoIndex ? buildRouteSchema(canonicalPath, origin, seo, imageUrl, canonicalUrl) : [];
  upsertRouteSchemas(schemas);

  if (typeof window !== 'undefined' && !isAdminRoute && lastTrackedUrl !== canonicalUrl) {
    lastTrackedUrl = canonicalUrl;
    pushDataLayerEvent('page_view', {
      page_path: cleanPath,
      page_title: seo.title,
      page_location: canonicalUrl,
    });
  }
}
