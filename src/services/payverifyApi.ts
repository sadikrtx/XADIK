import type { PaymentMethod, PayVerifySession, PayVerifyStatusResponse } from '../types/order';

function normalizeBaseUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Calls the owner's delivery Worker to create a PayVerify session.
 * The browser sends ONLY `{ orderId, productId, method }` — never price and never any secret key.
 */
export async function createWorkerSession(
  deliveryWorkerUrl: string,
  payload: {
    orderId: string;
    productId: string;
    method: PaymentMethod;
  }
): Promise<PayVerifySession> {
  const baseUrl = normalizeBaseUrl(deliveryWorkerUrl);
  if (!baseUrl) {
    throw new Error('Delivery worker URL is not configured.');
  }

  const response = await fetch(`${baseUrl}/create-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      orderId: payload.orderId,
      productId: payload.productId,
      method: payload.method,
    }),
  });

  if (!response.ok) {
    throw new Error(`Session creation failed (${response.status})`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  const sessionId = typeof data.sessionId === 'string' ? data.sessionId.trim() : '';
  const number = typeof data.number === 'string' ? data.number.trim() : '';
  const payablePaisa =
    typeof data.payablePaisa === 'number' && Number.isFinite(data.payablePaisa)
      ? Math.round(data.payablePaisa)
      : 0;
  const expiresAt = typeof data.expiresAt === 'string' ? data.expiresAt : '';

  if (!sessionId || !number || payablePaisa <= 0) {
    throw new Error('Invalid PayVerify session response.');
  }

  return {
    sessionId,
    number,
    payablePaisa,
    method: payload.method,
    expiresAt,
  };
}

/**
 * Polls PayVerify's public session status endpoint.
 * Safe for browser use — requires no secret key.
 */
export async function fetchSessionStatus(
  payBaseUrl: string,
  sessionId: string,
  signal?: AbortSignal
): Promise<PayVerifyStatusResponse> {
  const baseUrl = normalizeBaseUrl(payBaseUrl);
  if (!baseUrl || !sessionId.trim()) {
    throw new Error('PayVerify base URL or sessionId is missing.');
  }

  const response = await fetch(
    `${baseUrl}/session/${encodeURIComponent(sessionId.trim())}/status`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(`Status poll failed (${response.status})`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  const statusRaw = typeof data.status === 'string' ? data.status.toLowerCase().trim() : 'pending';
  const status: PayVerifyStatusResponse['status'] =
    statusRaw === 'paid' ||
    statusRaw === 'confirmed' ||
    statusRaw === 'expired' ||
    statusRaw === 'failed'
      ? statusRaw
      : 'pending';

  return {
    status,
    method: typeof data.method === 'string' ? data.method : undefined,
    number: typeof data.number === 'string' ? data.number : undefined,
    payablePaisa: typeof data.payablePaisa === 'number' ? data.payablePaisa : undefined,
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : undefined,
    trxId: typeof data.trxId === 'string' ? data.trxId : undefined,
  };
}

/**
 * Optional TrxID claim helper.
 * A claim NEVER confirms payment by itself — confirmation comes strictly from status/webhook.
 */
export async function claimSessionTrxId(
  payBaseUrl: string,
  sessionId: string,
  trxId: string
): Promise<boolean> {
  const baseUrl = normalizeBaseUrl(payBaseUrl);
  const cleanTrx = trxId.trim();
  if (!baseUrl || !sessionId.trim() || !cleanTrx) {
    return false;
  }

  const response = await fetch(
    `${baseUrl}/session/${encodeURIComponent(sessionId.trim())}/claim`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ trxId: cleanTrx }),
    }
  );

  return response.ok;
}

/**
 * Builds the hosted PayVerify fallback page URL `{payWebUrl}/pay/{sessionId}`.
 */
export function getHostedPayUrl(payWebUrl: string, sessionId: string): string | null {
  const baseUrl = normalizeBaseUrl(payWebUrl);
  if (!baseUrl || !sessionId.trim()) return null;
  return `${baseUrl}/pay/${encodeURIComponent(sessionId.trim())}`;
}
