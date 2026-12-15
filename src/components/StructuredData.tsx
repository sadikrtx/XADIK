import { useEffect } from 'react';
import type { BlogPost } from '../types/blog';
import type { Product } from '../types/product';
import type { PortfolioProject } from '../types/project';

/**
 * Pure JSON-LD builder for a digital store product.
 * CRITICAL: returns `null` unless `product.price > 0` (never emits 0, ৳0, or invented offers/ratings).
 */
export function buildProductJsonLd(
  product: Product,
  options: {
    url: string;
    siteName: string;
    description: string;
    realRatingAvg?: number;
    realRatingCount?: number;
  }
): Record<string, unknown> | null {
  if (!(Number.isFinite(product.price) && product.price > 0)) {
    return null;
  }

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
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: product.price,
      availability: product.active
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: options.url,
    },
  };

  const images =
    product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];
  if (images.length > 0) {
    schema.image = images;
  }

  const count = options.realRatingCount ?? 0;
  const avg = options.realRatingAvg ?? 0;
  if (count > 0 && avg > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: count,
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

  const leadImage = project.imageUrl || project.galleryImages?.[0] || '';
  if (leadImage) {
    schema.image = leadImage;
  }

  return schema;
}

export function buildFaqJsonLd(
  items: { question: string; answer: string }[]
): Record<string, unknown> | null {
  const valid = items.filter((item) => item.question.trim() && item.answer.trim());
  if (valid.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((item) => ({
      '@type': 'Question',
      name: item.question.trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer.trim(),
      },
    })),
  };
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
