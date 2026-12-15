import type { SaveProductPayload } from '../services/adminService';
import { normalizeOnboardingSteps, type OnboardingStep } from '../types/portal';
import type { DeliveryType } from '../types/product';

export type ProductFieldErrorKey =
  | 'name'
  | 'slug'
  | 'price'
  | 'oldPrice'
  | 'sortOrder'
  | 'deliveryFileUrl'
  | 'planName'
  | 'duration'
  | 'accountType'
  | 'deliveryMethod'
  | 'warranty'
  | 'taglineBn'
  | 'taglineEn'
  | 'descriptionBn'
  | 'descriptionEn'
  | 'featuresBn'
  | 'featuresEn'
  | 'images'
  | 'demoUrl'
  | 'demoPosterUrl'
  | 'onboardingSteps';

export interface ProductStepFieldErrors {
  title?: string;
  linkUrl?: string;
  videoUrl?: string;
}

export interface ProductFormInput {
  id: string;
  name: string;
  slug: string;
  taglineBn: string;
  taglineEn: string;
  descriptionBn: string;
  descriptionEn: string;
  featuresBnText: string;
  featuresEnText: string;
  category: string;
  price: string;
  oldPrice: string;
  deliveryType: DeliveryType;
  images: string[];
  deliveryFileUrl: string;
  featured: boolean;
  sortOrder: string;
  active: boolean;
  salesCount: number;
  planName: string;
  duration: string;
  accountType: string;
  deliveryMethod: string;
  warranty: string;
  demoUrl: string;
  demoPosterUrl: string;
  onboardingSteps: OnboardingStep[];
}

export interface ProductValidationSuccess {
  ok: true;
  payload: SaveProductPayload;
}

export interface ProductValidationFailure {
  ok: false;
  fieldErrors: Partial<Record<ProductFieldErrorKey, string>>;
  imageErrors: Record<number, string>;
  stepErrors: Record<number, ProductStepFieldErrors>;
  summaryMessage: string;
  firstErrorField: ProductFieldErrorKey;
  openSections: {
    specs: boolean;
    demo: boolean;
    onboarding: boolean;
  };
}

export type ProductValidationResult = ProductValidationSuccess | ProductValidationFailure;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_RELATIVE_PATH_REGEX = /^\/(?!\/)[^\s"'<>\\`]+$/;
const BARE_IMAGE_ASSET_REGEX =
  /^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*\.(?:png|jpe?g|webp|svg|ico|gif|avif)(?:\?[a-zA-Z0-9_=&%-]+)?$/i;

export function toProductSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

/**
 * Validates and normalizes product image URLs & demo poster paths.
 * Accepts:
 *  - empty string (optional)
 *  - valid http:// or https:// URL (max 1000 chars)
 *  - root-relative asset path starting with '/' (e.g. '/favicon.svg', '/og-image.png')
 *  - bare image asset filename (e.g. 'favicon.ico', 'favicon.png') -> normalized to '/favicon.ico'
 */
export function normalizeProductImageUrlInput(
  raw: string,
  fieldLabel = 'ছবির URL'
): { value: string; error?: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: '' };

  if (trimmed.length > 1000) {
    return {
      value: trimmed,
      error: `${fieldLabel} সর্বোচ্চ ১০০০ অক্ষরের মধ্যে হতে হবে।`,
    };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return {
      value: trimmed,
      error: `${fieldLabel}-এ অনিরাপদ লিংক ব্যবহার করা যাবে না — https://... অথবা /image.png দিন।`,
    };
  }

  if (SAFE_RELATIVE_PATH_REGEX.test(trimmed)) {
    return { value: trimmed };
  }

  if (BARE_IMAGE_ASSET_REGEX.test(trimmed)) {
    return { value: `/${trimmed.replace(/^\/+/, '')}` };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { value: trimmed };
    }
  } catch {
    // Fall through to Bangla error
  }

  return {
    value: trimmed,
    error: `${fieldLabel} সঠিক নয় — https://... অথবা সাইটের পাথ (যেমন /favicon.svg বা favicon.png) দিন।`,
  };
}

export function validateExternalOrEmptyUrl(
  raw: string,
  fieldLabel: string,
  options?: { allowRelative?: boolean; example?: string }
): { value: string; error?: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: '' };

  if (trimmed.length > 1000) {
    return {
      value: trimmed,
      error: `${fieldLabel} সর্বোচ্চ ১০০০ অক্ষরের মধ্যে হতে হবে।`,
    };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return {
      value: trimmed,
      error: `${fieldLabel}-এ অনিরাপদ স্কিম ব্যবহার করা যাবে না।`,
    };
  }

  if (options?.allowRelative && SAFE_RELATIVE_PATH_REGEX.test(trimmed)) {
    return { value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { value: trimmed };
    }
  } catch {
    // Fall through to Bangla error
  }

  const exampleHint = options?.example ? ` (যেমন: ${options.example})` : '';
  return {
    value: trimmed,
    error: `${fieldLabel} অবশ্যই https:// বা http:// দিয়ে শুরু হতে হবে${exampleHint}।`,
  };
}

function parseNonNegativeNumberInput(
  raw: string,
  fieldLabel: string,
  max: number
): { value: number; error?: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: 0 };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return {
      value: 0,
      error: `${fieldLabel} ০ বা তার বেশি সঠিক সংখ্যা হতে হবে।`,
    };
  }
  if (parsed > max) {
    return {
      value: parsed,
      error: `${fieldLabel} সর্বোচ্চ ${max.toLocaleString('en-US')} হতে পারবে।`,
    };
  }
  return { value: parsed };
}

export function validateAndBuildProductPayload(
  input: ProductFormInput,
  isNew: boolean
): ProductValidationResult {
  const fieldErrors: Partial<Record<ProductFieldErrorKey, string>> = {};
  const imageErrors: Record<number, string> = {};
  const stepErrors: Record<number, ProductStepFieldErrors> = {};
  const orderedKeys: ProductFieldErrorKey[] = [];

  const setFieldError = (key: ProductFieldErrorKey, message: string) => {
    if (!fieldErrors[key]) {
      fieldErrors[key] = message;
      orderedKeys.push(key);
    }
  };

  const cleanName = (input.name ?? '').trim();
  if (!cleanName) {
    setFieldError('name', 'প্রোডাক্টের নাম লিখুন।');
  } else if (cleanName.length > 140) {
    setFieldError('name', `প্রোডাক্টের নাম সর্বোচ্চ ১৪০ অক্ষরের মধ্যে রাখুন (এখন ${cleanName.length})।`);
  }

  const cleanSlug = toProductSlug(input.slug ?? '');
  if (!cleanSlug || !SLUG_REGEX.test(cleanSlug)) {
    setFieldError(
      'slug',
      'স্লাগ (URL) সঠিক নয় — শুধু ছোট হাতের ইংরেজি অক্ষর (a-z), সংখ্যা (0-9) ও হাইফেন (-) ব্যবহার করুন।'
    );
  }

  const priceCheck = parseNonNegativeNumberInput(input.price, 'দাম (৳)', 10000000);
  if (priceCheck.error) {
    setFieldError('price', priceCheck.error);
  } else if (input.active && priceCheck.value <= 0) {
    setFieldError('price', 'দাম ০ টাকা থাকলে প্রোডাক্ট চালু করা যাবে না — আগে দাম সেট করুন অথবা বন্ধ রাখুন।');
  }

  const oldPriceCheck = parseNonNegativeNumberInput(input.oldPrice, 'পুরোনো দাম (৳)', 10000000);
  if (oldPriceCheck.error) {
    setFieldError('oldPrice', oldPriceCheck.error);
  }

  const sortOrderCheck = parseNonNegativeNumberInput(input.sortOrder, 'ক্রম নম্বর', 10000);
  if (sortOrderCheck.error) {
    setFieldError('sortOrder', sortOrderCheck.error);
  }

  const deliveryFileCheck = validateExternalOrEmptyUrl(
    input.deliveryFileUrl,
    'ডাউনলোড ফাইল URL',
    { example: 'https://drive.google.com/...' }
  );
  if (deliveryFileCheck.error) {
    setFieldError('deliveryFileUrl', deliveryFileCheck.error);
  }

  const specChecks: Array<[keyof Pick<ProductFormInput, 'planName' | 'duration' | 'accountType' | 'deliveryMethod' | 'warranty'>, string]> = [
    ['planName', 'প্ল্যানের নাম'],
    ['duration', 'মেয়াদ'],
    ['accountType', 'অ্যাকাউন্টের ধরন'],
    ['deliveryMethod', 'ডেলিভারি পদ্ধতি'],
    ['warranty', 'ওয়ারেন্টি ও সাপোর্ট'],
  ];
  for (const [key, label] of specChecks) {
    const val = (input[key] ?? '').trim();
    if (val.length > 160) {
      setFieldError(key, `${label} সর্বোচ্চ ১৬০ অক্ষরের মধ্যে রাখুন (এখন ${val.length})।`);
    }
  }

  const taglineBn = (input.taglineBn ?? '').trim();
  if (taglineBn.length > 300) {
    setFieldError('taglineBn', `বাংলা ট্যাগলাইন সর্বোচ্চ ৩০০ অক্ষরের মধ্যে রাখুন (এখন ${taglineBn.length})।`);
  }
  const taglineEn = (input.taglineEn ?? '').trim();
  if (taglineEn.length > 300) {
    setFieldError('taglineEn', `ইংরেজি Tagline সর্বোচ্চ ৩০০ অক্ষরের মধ্যে রাখুন (এখন ${taglineEn.length})।`);
  }

  const descriptionBn = (input.descriptionBn ?? '').trim();
  if (descriptionBn.length > 3000) {
    setFieldError('descriptionBn', `বাংলা বিবরণ সর্বোচ্চ ৩,০০০ অক্ষরের মধ্যে রাখুন (এখন ${descriptionBn.length})।`);
  }
  const descriptionEn = (input.descriptionEn ?? '').trim();
  if (descriptionEn.length > 3000) {
    setFieldError('descriptionEn', `ইংরেজি Description সর্বোচ্চ ৩,০০০ অক্ষরের মধ্যে রাখুন (এখন ${descriptionEn.length})।`);
  }

  const featuresBn = (input.featuresBnText ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (featuresBn.length > 20) {
    setFieldError('featuresBn', `বাংলা ফিচার সর্বোচ্চ ২০টি লাইন হতে পারবে (এখন ${featuresBn.length}টি)।`);
  } else {
    const longIdx = featuresBn.findIndex((line) => line.length > 200);
    if (longIdx !== -1) {
      setFieldError(
        'featuresBn',
        `বাংলা ফিচার লাইন #${longIdx + 1} সর্বোচ্চ ২০০ অক্ষরের বেশি হয়েছে (${featuresBn[longIdx].length} অক্ষর)।`
      );
    }
  }

  const featuresEn = (input.featuresEnText ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (featuresEn.length > 20) {
    setFieldError('featuresEn', `ইংরেজি Features সর্বোচ্চ ২০টি লাইন হতে পারবে (এখন ${featuresEn.length}টি)।`);
  } else {
    const longIdx = featuresEn.findIndex((line) => line.length > 200);
    if (longIdx !== -1) {
      setFieldError(
        'featuresEn',
        `ইংরেজি Feature লাইন #${longIdx + 1} সর্বোচ্চ ২০০ অক্ষরের বেশি হয়েছে (${featuresEn[longIdx].length} অক্ষর)।`
      );
    }
  }

  const normalizedImages: string[] = [];
  const rawImages = Array.isArray(input.images) ? input.images : [];
  rawImages.forEach((rawUrl, idx) => {
    const trimmed = (rawUrl ?? '').trim();
    if (!trimmed) return;
    const check = normalizeProductImageUrlInput(trimmed, `ছবি #${idx + 1}`);
    if (check.error) {
      imageErrors[idx] = check.error;
      setFieldError('images', check.error);
    } else if (normalizedImages.length < 10) {
      normalizedImages.push(check.value);
    }
  });
  if (rawImages.filter((u) => (u ?? '').trim().length > 0).length > 10) {
    setFieldError('images', 'সর্বোচ্চ ১০টি প্রোডাক্ট ছবি যোগ করা যাবে।');
  }

  const demoUrlCheck = validateExternalOrEmptyUrl(input.demoUrl, 'ডেমো URL', {
    example: 'https://pay-verify-bd.web.app',
  });
  if (demoUrlCheck.error) {
    setFieldError('demoUrl', demoUrlCheck.error);
  }

  const demoPosterCheck = normalizeProductImageUrlInput(
    input.demoPosterUrl,
    'ডেমো পোস্টার ছবির URL'
  );
  if (demoPosterCheck.error) {
    setFieldError('demoPosterUrl', demoPosterCheck.error);
  }

  const rawSteps = Array.isArray(input.onboardingSteps) ? input.onboardingSteps : [];
  if (rawSteps.length > 12) {
    setFieldError('onboardingSteps', 'অনবোর্ডিং ধাপ সর্বোচ্চ ১২টি হতে পারবে।');
  }
  const cleanedSteps: OnboardingStep[] = [];
  rawSteps.slice(0, 12).forEach((step, idx) => {
    const titleBn = (step.titleBn ?? '').trim();
    const titleEn = (step.titleEn ?? '').trim();
    const linkCheck = validateExternalOrEmptyUrl(
      step.linkUrl ?? '',
      `ধাপ #${idx + 1}-এর গাইড লিংক`,
      { allowRelative: true, example: 'https://docs...' }
    );
    const videoCheck = validateExternalOrEmptyUrl(
      step.videoUrl ?? '',
      `ধাপ #${idx + 1}-এর ভিডিও URL`,
      { example: 'https://youtube.com/...' }
    );

    const stepErr: ProductStepFieldErrors = {};
    if (!titleBn && !titleEn) {
      stepErr.title = `ধাপ #${idx + 1}-এর শিরোনাম লিখুন অথবা খালি ধাপটি মুছে ফেলুন।`;
    }
    if (linkCheck.error) stepErr.linkUrl = linkCheck.error;
    if (videoCheck.error) stepErr.videoUrl = videoCheck.error;

    if (stepErr.title || stepErr.linkUrl || stepErr.videoUrl) {
      stepErrors[idx] = stepErr;
      setFieldError(
        'onboardingSteps',
        stepErr.title || stepErr.linkUrl || stepErr.videoUrl || 'অনবোর্ডিং ধাপের তথ্য যাচাই করুন।'
      );
    } else {
      cleanedSteps.push({
        id: step.id,
        titleBn: titleBn || titleEn,
        titleEn: titleEn || titleBn,
        ...(linkCheck.value ? { linkUrl: linkCheck.value } : {}),
        ...(videoCheck.value ? { videoUrl: videoCheck.value } : {}),
        ...(step.isExample === true ? { isExample: true } : {}),
      });
    }
  });

  if (orderedKeys.length > 0) {
    const firstKey = orderedKeys[0];
    return {
      ok: false,
      fieldErrors,
      imageErrors,
      stepErrors,
      summaryMessage: fieldErrors[firstKey] || 'তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।',
      firstErrorField: firstKey,
      openSections: {
        specs: Boolean(
          fieldErrors.planName ||
            fieldErrors.duration ||
            fieldErrors.accountType ||
            fieldErrors.deliveryMethod ||
            fieldErrors.warranty
        ),
        demo: Boolean(fieldErrors.demoUrl || fieldErrors.demoPosterUrl),
        onboarding: Boolean(fieldErrors.onboardingSteps),
      },
    };
  }

  return {
    ok: true,
    payload: {
      id: isNew ? cleanSlug : input.id || cleanSlug,
      slug: cleanSlug,
      name: cleanName,
      taglineBn,
      taglineEn,
      descriptionBn,
      descriptionEn,
      featuresBn,
      featuresEn,
      category: (input.category ?? '').trim().slice(0, 40) || 'ai-tools',
      price: Number(priceCheck.value),
      oldPrice: oldPriceCheck.value > 0 ? Number(oldPriceCheck.value) : null,
      images: normalizedImages,
      deliveryType: input.deliveryType,
      deliveryFileUrl: deliveryFileCheck.value,
      featured: Boolean(input.featured),
      sortOrder: Number(sortOrderCheck.value),
      active: Boolean(input.active),
      salesCount: Number.isFinite(input.salesCount) ? Math.max(0, Math.floor(input.salesCount)) : 0,
      planName: (input.planName ?? '').trim().slice(0, 160),
      duration: (input.duration ?? '').trim().slice(0, 160),
      accountType: (input.accountType ?? '').trim().slice(0, 160),
      deliveryMethod: (input.deliveryMethod ?? '').trim().slice(0, 160),
      warranty: (input.warranty ?? '').trim().slice(0, 160),
      demoUrl: demoUrlCheck.value,
      demoPosterUrl: demoPosterCheck.value,
      onboardingSteps: normalizeOnboardingSteps(cleanedSteps),
    },
  };
}

export type ProductSaveErrorKind =
  | 'slug_exists'
  | 'permission'
  | 'unauthenticated'
  | 'validation'
  | 'network'
  | 'reload'
  | 'unknown';

export function classifyProductSaveError(error: unknown): {
  kind: ProductSaveErrorKind;
  messageBn: string;
} {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');

  if (rawMessage === 'SLUG_ALREADY_EXISTS') {
    return {
      kind: 'slug_exists',
      messageBn: 'এই স্লাগ (URL) দিয়ে ইতিমধ্যে একটি প্রোডাক্ট আছে — অন্য স্লাগ দিন।',
    };
  }

  if (rawMessage === 'RELOAD_FAILED') {
    return {
      kind: 'reload',
      messageBn:
        'প্রোডাক্ট ডাটাবেসে পাঠানো হয়েছে, কিন্তু পুনরায় পড়ে যাচাই করা যায়নি — পেজ রিফ্রেশ করে দেখুন।',
    };
  }

  let innerMessage = rawMessage;
  let emailVerified: boolean | null | undefined;
  let userId: string | null | undefined;
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: unknown;
      authInfo?: { emailVerified?: boolean | null; userId?: string | null };
    };
    if (parsed && typeof parsed.error === 'string') {
      innerMessage = parsed.error;
      emailVerified = parsed.authInfo?.emailVerified;
      userId = parsed.authInfo?.userId;
    }
  } catch {
    // Plain error message
  }

  const lower = innerMessage.toLowerCase();

  if (
    lower.includes('unauthenticated') ||
    lower.includes('auth/user-token-expired') ||
    lower.includes('requires authentication') ||
    userId === null ||
    userId === undefined && rawMessage.includes('"userId":null')
  ) {
    return {
      kind: 'unauthenticated',
      messageBn: 'অ্যাডমিন সেশন শেষ হয়ে গেছে — অনুগ্রহ করে পুনরায় Google দিয়ে লগইন করুন।',
    };
  }

  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('insufficient permissions')
  ) {
    if (emailVerified === false) {
      return {
        kind: 'permission',
        messageBn:
          'আপনার অ্যাডমিন ইমেইল ভেরিফাইড নয় — ভেরিফাইড Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
      };
    }
    return {
      kind: 'permission',
      messageBn:
        'Firestore পারমিশন প্রত্যাখ্যান করেছে (permission-denied) — প্রোডাক্টের কোনো ফিল্ড বা Firestore রুলস অনুমোদন পায়নি।',
    };
  }

  if (
    lower.includes('invalid-argument') ||
    lower.includes('unsupported field value') ||
    lower.includes('exceeds the maximum allowed size')
  ) {
    return {
      kind: 'validation',
      messageBn:
        'ডাটাবেস ফরম্যাট ত্রুটি (invalid-argument) — কোনো ফিল্ডে অবৈধ মান বা অতিরিক্ত বড় লেখা রয়েছে।',
    };
  }

  if (
    lower.includes('unavailable') ||
    lower.includes('client is offline') ||
    lower.includes('offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('deadline-exceeded')
  ) {
    return {
      kind: 'network',
      messageBn:
        'নেটওয়ার্ক সংযোগ সমস্যায় প্রোডাক্ট সেভ করা যায়নি — ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।',
    };
  }

  return {
    kind: 'unknown',
    messageBn: 'নেটওয়ার্ক বা সার্ভার সমস্যায় সেভ করা যায়নি — অনুগ্রহ করে আবার চেষ্টা করুন।',
  };
}
