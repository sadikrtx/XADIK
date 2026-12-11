/**
 * Public PayVerify connection configuration stored in Firestore `settings/payverify`.
 * Contains NO secret keys (storeKey and webhookSecret live exclusively inside the Cloudflare Worker).
 */
export interface PayVerifySettings {
  enabled: boolean;
  payBaseUrl: string;
  payWebUrl: string;
  deliveryWorkerUrl: string;
  storeName: string;
}

export const DEFAULT_PAYVERIFY_SETTINGS: PayVerifySettings = {
  enabled: false,
  payBaseUrl: 'https://pay-verify.sadikulislam45974.workers.dev',
  payWebUrl: 'https://pay-verify-bd.web.app',
  deliveryWorkerUrl: '',
  storeName: 'XADIK',
};

function sanitizeUrlString(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  return raw.trim().replace(/\/+$/, '');
}

export function normalizePayVerifySettings(raw: unknown): PayVerifySettings {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_PAYVERIFY_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_PAYVERIFY_SETTINGS.enabled,
    payBaseUrl: sanitizeUrlString(obj.payBaseUrl, DEFAULT_PAYVERIFY_SETTINGS.payBaseUrl),
    payWebUrl: sanitizeUrlString(obj.payWebUrl, DEFAULT_PAYVERIFY_SETTINGS.payWebUrl),
    deliveryWorkerUrl: sanitizeUrlString(
      obj.deliveryWorkerUrl,
      DEFAULT_PAYVERIFY_SETTINGS.deliveryWorkerUrl
    ),
    storeName:
      typeof obj.storeName === 'string' && obj.storeName.trim().length > 0
        ? obj.storeName.trim()
        : DEFAULT_PAYVERIFY_SETTINGS.storeName,
  };
}
