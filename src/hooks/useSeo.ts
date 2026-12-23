import { useLayoutEffect } from 'react';

export interface SeoConfig {
  title: string;
  description?: string;
  image?: string;
  ogType?: 'website' | 'article' | 'product';
  noindex?: boolean;
}

const DEFAULT_DESCRIPTION =
  'XADIK — AI agents, payment automation and modern web apps for businesses in Bangladesh, plus a digital product store.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertHreflang(hreflang: 'bn' | 'en' | 'x-default', href: string): void {
  const selector = `link[rel="alternate"][hreflang="${hreflang}"]`;
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function removeHreflangs(): void {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]');
  links.forEach((link) => link.remove());
}

export function getCanonicalUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

/**
 * Dynamically updates document title, description, OpenGraph, Twitter, canonical URL,
 * hreflang alternates, and robots meta per route (setting `noindex, nofollow` strictly on `/admin`).
 */
export function useSeo({
  title,
  description,
  image,
  ogType = 'website',
  noindex = false,
}: SeoConfig): void {
  useLayoutEffect(() => {
    const cleanTitle = title.trim() || 'XADIK — AI Tools & Web Apps';
    const cleanDescription = (description || DEFAULT_DESCRIPTION).trim().slice(0, 260);
    const canonicalUrl = getCanonicalUrl();

    document.title = cleanTitle;
    upsertMeta('name', 'description', cleanDescription);
    upsertMeta('property', 'og:title', cleanTitle);
    upsertMeta('property', 'og:description', cleanDescription);
    upsertMeta('property', 'og:type', ogType);

    if (canonicalUrl) {
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertCanonical(canonicalUrl);
      if (!noindex) {
        upsertHreflang('bn', canonicalUrl);
        upsertHreflang('en', canonicalUrl);
        upsertHreflang('x-default', canonicalUrl);
      } else {
        removeHreflangs();
      }
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', cleanTitle);
    upsertMeta('name', 'twitter:description', cleanDescription);

    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://xadik-bd.web.app';
    const defaultOgImage = `${origin}/og-image.png`;
    const rawImage = image?.trim() || '';
    const resolvedImage = rawImage
      ? rawImage.startsWith('/') && !rawImage.startsWith('//')
        ? `${origin}${rawImage}`
        : rawImage
      : defaultOgImage;

    upsertMeta('property', 'og:image', resolvedImage);
    upsertMeta('name', 'twitter:image', resolvedImage);

    if (resolvedImage === defaultOgImage) {
      upsertMeta('property', 'og:image:width', '1200');
      upsertMeta('property', 'og:image:height', '630');
    } else {
      removeMeta('property', 'og:image:width');
      removeMeta('property', 'og:image:height');
    }

    if (noindex) {
      upsertMeta('name', 'robots', 'noindex, nofollow');
    } else {
      removeMeta('name', 'robots');
    }

    return () => {
      if (noindex) {
        removeMeta('name', 'robots');
      }
    };
  }, [title, description, image, ogType, noindex]);
}
