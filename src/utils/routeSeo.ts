import { SEED_PRODUCTS } from '../types/product';
import { SEED_PROJECTS } from '../types/project';

export interface RouteSeoMeta {
  title: string;
  description?: string;
  noindex?: boolean;
}

const DEFAULT_HOME_DESCRIPTION =
  'XADIK — AI agents, payment automation and modern web apps for businesses in Bangladesh, plus a digital product store.';

export function formatSlugFallback(rawSlug: string): string {
  const cleaned = decodeURIComponent(rawSlug.split('/')[0] || '').trim();
  if (!cleaned) return '';
  return cleaned
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function resolveProductSlugTitle(rawSlug: string): string {
  const slug = decodeURIComponent(rawSlug.split('/')[0] || '').trim();
  if (!slug) return '';
  const known = SEED_PRODUCTS.find((p) => p.slug === slug);
  if (known) return known.name;
  return formatSlugFallback(slug);
}

export function resolveProjectSlugTitle(rawSlug: string): string {
  const slug = decodeURIComponent(rawSlug.split('/')[0] || '').trim();
  if (!slug) return '';
  const known = SEED_PROJECTS.find((p) => p.slug === slug);
  if (known) return known.name;
  return formatSlugFallback(slug);
}

/**
 * Single centralized route-title & meta resolver used synchronously on route changes
 * (matching the inline head script in index.html 1:1) so every route renders its exact
 * title and description on first paint with zero generic home-title flash.
 */
export function resolveRouteSeo(
  pathname: string,
  lang: 'bn' | 'en',
  siteName: string
): RouteSeoMeta | null {
  const p = (pathname || '/').replace(/\/+$/, '') || '/';
  const brand = siteName.trim() || 'XADIK';
  const bn = lang === 'bn';

  if (p === '/') {
    return {
      title: `${brand} — AI Tools & Web Apps`,
      description: DEFAULT_HOME_DESCRIPTION,
    };
  }

  if (p === '/store') {
    return {
      title: bn ? `ডিজিটাল প্রোডাক্ট স্টোর — ${brand}` : `Digital Product Store — ${brand}`,
      description: bn
        ? 'আমার নিজস্ব তৈরি ডিজিটাল প্রোডাক্ট এবং জনপ্রিয় AI ও ক্রিয়েটিভ সাবস্ক্রিপশন।'
        : 'Explore my own digital products alongside popular AI and creator subscriptions.',
    };
  }

  if (p.startsWith('/product/')) {
    const label = resolveProductSlugTitle(p.slice('/product/'.length));
    return {
      title: label
        ? `${label} — ${brand}`
        : bn
          ? `প্রোডাক্ট বিস্তারিত — ${brand}`
          : `Product Details — ${brand}`,
    };
  }

  if (p === '/compare/payverify') {
    return {
      title: `ম্যানুয়াল চেক বনাম PayVerify BD — Manual Payment Check vs PayVerify | ${brand}`,
      description:
        'বাংলাদেশের অনলাইন ব্যবসার জন্য ম্যানুয়াল bKash/Nagad TrxID চেক বনাম PayVerify BD অটো-ভেরিফিকেশন তুলনা — সময়, ভুল TrxID ঝুঁকি, রাতের অর্ডার ও খরচ। Compare manual payment checks vs PayVerify BD.',
    };
  }

  if (p === '/compare/xadik-ai') {
    return {
      title: `হিউম্যান মডারেটর বনাম XADIK AI — Human Moderator vs XADIK AI | ${brand}`,
      description:
        '২৪/৭ সাপোর্ট, খরচ, রিপ্লাই গতি এবং ছুটি — হিউম্যান মডারেটর বনাম XADIK AI কাস্টমার এজেন্টের বাস্তব ও সৎ তুলনা। Compare human moderator vs XADIK AI.',
    };
  }

  if (p === '/status') {
    return {
      title: bn ? `সিস্টেম স্ট্যাটাস — ${brand}` : `System Status — ${brand}`,
      description: bn
        ? `${brand}-এর নিজস্ব প্রোডাক্টগুলোর রিয়েল-টাইম সার্ভার স্ট্যাটাস, ৩০ দিনের আপটাইম ও ইনসিডেন্ট হিস্ট্রি।`
        : `Real server-checked status, 30-day uptime, and incident history for ${brand} products.`,
    };
  }

  if (p === '/changelog') {
    return {
      title: bn ? `নতুন যা এলো ও রোডম্যাপ — ${brand}` : `Changelog & Roadmap — ${brand}`,
    };
  }

  if (p === '/affiliate') {
    return {
      title: bn
        ? `অ্যাফিলিয়েট ও রেফারেল প্রোগ্রাম — ${brand}`
        : `Affiliate & Referral Program — ${brand}`,
      description: bn
        ? `${brand} ডিজিটাল প্রোডাক্ট শেয়ার করে রেফারেল আয় ও ওয়ালেট পেআউট নিন।`
        : `Share ${brand} digital products and track referrals in your client portal.`,
    };
  }

  if (p === '/about') {
    return {
      title: bn ? `আমার গল্প ও মিডিয়া কিট — ${brand}` : `My Story & Media Kit — ${brand}`,
    };
  }

  if (p === '/privacy') {
    return {
      title: bn ? `প্রাইভেসি পলিসি — ${brand}` : `Privacy Policy — ${brand}`,
      description: bn
        ? `${brand}-এর প্রাইভেসি পলিসি — কীভাবে আপনার তথ্য, পেমেন্ট ও প্রজেক্ট ডেটা সুরক্ষিত রাখা হয়।`
        : `${brand} Privacy Policy — how your personal information, payments, and project data are protected.`,
    };
  }

  if (p === '/terms') {
    return {
      title: bn ? `শর্তাবলি — ${brand}` : `Terms & Conditions — ${brand}`,
      description: bn
        ? `${brand}-এর সার্ভিস, ডিজিটাল প্রোডাক্ট ডেলিভারি, পেমেন্ট ও রিফান্ড শর্তাবলি।`
        : `${brand} Terms & Conditions covering custom development, digital product delivery, payments, and refunds.`,
    };
  }

  if (p === '/refund-policy') {
    return {
      title: bn ? `রিফান্ড ও রিপ্লেসমেন্ট পলিসি — ${brand}` : `Refund & Replacement Policy — ${brand}`,
      description: bn
        ? `${brand}-এর ডিজিটাল প্রোডাক্ট, সাবস্ক্রিপশন রিপ্লেসমেন্ট ও কাস্টম সার্ভিসের রিফান্ড ও সাপোর্ট নীতিমালা।`
        : `${brand} Refund & Replacement Policy for digital products, subscriptions, and custom development services.`,
    };
  }

  if (p === '/checkout') {
    return {
      title: bn ? `চেকআউট — ${brand}` : `Checkout — ${brand}`,
    };
  }

  if (p.startsWith('/checkout/')) {
    const label = resolveProductSlugTitle(p.slice('/checkout/'.length));
    return {
      title: label ? `${label} — ${brand}` : bn ? `চেকআউট — ${brand}` : `Checkout — ${brand}`,
    };
  }

  if (p.startsWith('/order-success/')) {
    const orderId = decodeURIComponent(p.slice('/order-success/'.length).split('/')[0] || '').trim();
    return {
      title: orderId ? `${orderId} — ${brand}` : `Order — ${brand}`,
    };
  }

  if (p === '/my-purchases' || p === '/portal') {
    return {
      title: bn ? `ক্লায়েন্ট পোর্টাল ও অর্ডার — ${brand}` : `Client Portal & Purchases — ${brand}`,
    };
  }

  if (p === '/admin' || p.startsWith('/admin/')) {
    return {
      title: `Admin — ${brand}`,
      description: `${brand} Admin Panel`,
      noindex: true,
    };
  }

  if (p === '/blog') {
    return {
      title: bn ? `লেখা ও কেস স্টাডি — ${brand}` : `Articles & Case Studies — ${brand}`,
      description: bn
        ? 'বাস্তব প্রজেক্টের গল্প, টেকনিক্যাল গাইড এবং নতুন আপডেট — সরাসরি অভিজ্ঞতা থেকে।'
        : 'Real project breakdowns, practical guides, and updates from building digital products.',
    };
  }

  if (p.startsWith('/blog/')) {
    const label = formatSlugFallback(p.slice('/blog/'.length));
    return {
      title: label ? `${label} — ${brand}` : bn ? `লেখা ও কেস স্টাডি — ${brand}` : `Blog — ${brand}`,
    };
  }

  if (p === '/wishlist') {
    return {
      title: bn ? `পছন্দের তালিকা — ${brand}` : `Wishlist — ${brand}`,
      description: bn
        ? 'তোমার ব্রাউজারে সেভ করা প্রোডাক্টগুলো — বর্তমান দাম ও স্ট্যাটাসসহ।'
        : 'Products saved in this browser with live prices and availability.',
    };
  }

  if (p === '/sitemap') {
    return {
      title: bn ? `সাইটের সব পেজ — ${brand}` : `All Site Pages — ${brand}`,
      description: bn
        ? `${brand}-এর সব পাবলিক পেজ, ডিজিটাল প্রোডাক্ট, পোর্টফোলিও প্রজেক্ট এবং প্রকাশিত লেখা এক নজরে।`
        : `Browse all public ${brand} pages, digital products, portfolio projects, and published articles.`,
    };
  }

  if (p.startsWith('/project/')) {
    const label = resolveProjectSlugTitle(p.slice('/project/'.length));
    return {
      title: label ? `${label} — ${brand}` : `Portfolio — ${brand}`,
    };
  }

  if (p.startsWith('/lp/')) {
    const label = formatSlugFallback(p.slice('/lp/'.length));
    return {
      title: label ? `${label} — ${brand}` : `${brand} — AI Tools & Web Apps`,
    };
  }

  return null;
}

function upsertHeadMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content);
  }
}

export function applyDocumentSeo(meta: RouteSeoMeta): void {
  if (typeof document === 'undefined') return;
  const cleanTitle = meta.title.trim();
  if (cleanTitle && document.title !== cleanTitle) {
    document.title = cleanTitle;
  }
  if (cleanTitle) {
    upsertHeadMeta('property', 'og:title', cleanTitle);
    upsertHeadMeta('name', 'twitter:title', cleanTitle);
  }
  if (meta.description) {
    const cleanDescription = meta.description.trim().slice(0, 260);
    upsertHeadMeta('name', 'description', cleanDescription);
    upsertHeadMeta('property', 'og:description', cleanDescription);
    upsertHeadMeta('name', 'twitter:description', cleanDescription);
  }
  if (meta.noindex) {
    upsertHeadMeta('name', 'robots', 'noindex, nofollow');
  } else {
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (robots) robots.remove();
  }
}
