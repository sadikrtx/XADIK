import { useEffect } from 'react';
import type { BlogPost } from '../types/blog';
import type { Product } from '../types/product';
import type { PortfolioProject } from '../types/project';

/**
 * Pure JSON-LD builder for a digital store product.
 * CRITICAL: includes `offers` / `price` ONLY when `product.price > 0` (never emits 0 or ৳0).
 */
export function buildProductJsonLd(
  product: Product,
  options: { url: string; siteName: string; description: string }
): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: options.description || product.taglineEn || product.taglineBn || product.name,
    url: options.url,
    brand: {
      '@type': 'Brand',
      name: options.siteName || 'XADIK',
    },
  };

  const images = product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];
  if (images.length > 0) {
    schema.image = images;
  }

  if (Number.isFinite(product.price) && product.price > 0) {
    schema.offers = {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: product.price,
      availability: product.active
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: options.url,
    };
  }

  if (product.ratingCount > 0 && product.ratingAvg > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(product.ratingAvg.toFixed(1)),
      reviewCount: product.ratingCount,
    };
  }

  return schema;
}

export function buildArticleJsonLd(
  post: BlogPost,
  options: { url: string; siteName: string; title: string; description: string }
): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: options.title,
    description: options.description,
    url: options.url,
    author: {
      '@type': 'Person',
      name: 'Sadik',
    },
    publisher: {
      '@type': 'Organization',
      name: options.siteName || 'XADIK',
    },
  };

  if (post.coverImageUrl) {
    schema.image = [post.coverImageUrl];
  }
  const pubDate = post.publishedAt ?? post.createdAt;
  if (pubDate) {
    schema.datePublished = pubDate.toISOString();
  }
  if (post.updatedAt) {
    schema.dateModified = post.updatedAt.toISOString();
  }

  return schema;
}

export function buildProjectJsonLd(
  project: PortfolioProject,
  options: { url: string; siteName: string; description: string }
): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.name,
    description: options.description || project.taglineEn || project.taglineBn,
    url: options.url,
    creator: {
      '@type': 'Person',
      name: options.siteName || 'XADIK',
    },
  };

  if (project.imageUrl) {
    schema.image = project.imageUrl;
  }

  return schema;
}

/**
 * Safely injects a JSON-LD `<script type="application/ld+json">` into `<head>` using `textContent`
 * (zero `dangerouslySetInnerHTML`) and removes it on unmount.
 */
export function StructuredData({
  id,
  data,
}: {
  id: string;
  data: Record<string, unknown> | null;
}) {
  useEffect(() => {
    if (!data) return;
    const selector = `script[type="application/ld+json"][data-jsonld-id="${id}"]`;
    let script = document.head.querySelector<HTMLScriptElement>(selector);
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-jsonld-id', id);
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);

    return () => {
      const existing = document.head.querySelector<HTMLScriptElement>(selector);
      if (existing) existing.remove();
    };
  }, [id, data]);

  return null;
}
