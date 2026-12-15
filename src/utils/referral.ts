import type { Language } from '../types/settings';
import { normalizeOrderPhone } from './format';

export const REFERRAL_CODE_REGEX = /^REF-([0-9]{4})$/;
export const REFERRAL_DISCOUNT_PERCENT = 5;

/**
 * Computes the personal referral code `REF-<last 4 digits>` from a buyer phone number.
 */
export function getReferralCodeForPhone(rawPhone: string): string {
  const normalized = normalizeOrderPhone(rawPhone);
  const digits = normalized.replace(/\D/g, '');
  if (digits.length < 4) return '';
  return `REF-${digits.slice(-4)}`;
}

export function isReferralCodeFormat(code: string): boolean {
  return REFERRAL_CODE_REGEX.test(code.trim().toUpperCase());
}

/**
 * Returns true if the buyer is trying to use their own referral code
 * (normalized phone's last 4 digits match `REF-XXXX`).
 */
export function isSelfReferral(code: string, rawBuyerPhone: string): boolean {
  const cleanCode = code.trim().toUpperCase();
  const match = REFERRAL_CODE_REGEX.exec(cleanCode);
  if (!match) return false;
  const normalizedPhone = normalizeOrderPhone(rawBuyerPhone);
  const digits = normalizedPhone.replace(/\D/g, '');
  if (digits.length < 4) return false;
  return digits.slice(-4) === match[1];
}

export function buildReferralShareText(
  code: string,
  productName: string,
  siteOrigin: string,
  lang: Language
): string {
  const storeUrl = `${siteOrigin.replace(/\/+$/, '')}/store`;
  if (lang === 'en') {
    return `I just got ${productName} from XADIK. Use my referral code ${code} at checkout for 5% off: ${storeUrl}`;
  }
  return `আমি XADIK থেকে ${productName} নিয়েছি। চেকআউটে আমার রেফারেল কোড ${code} ব্যবহার করলে ৫% ছাড় পাবে: ${storeUrl}`;
}

export function buildReferralWhatsAppUrl(
  code: string,
  productName: string,
  siteOrigin: string,
  lang: Language
): string {
  const text = buildReferralShareText(code, productName, siteOrigin, lang);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
