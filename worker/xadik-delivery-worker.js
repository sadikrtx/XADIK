/**
 * XADIK PayVerify Session & Auto-Delivery Cloudflare Worker
 * Plain JavaScript (ES Module), zero external dependencies, no build step required.
 *
 * Expected Worker Secrets / Vars (NEVER hardcode these values):
 * - PAYVERIFY_BASE_URL        e.g. https://pay-verify.sadikulislam45974.workers.dev
 * - PAYVERIFY_STORE_KEY       Secret store key issued by PayVerify for XADIK
 * - WEBHOOK_SECRET            Shared secret matching PayVerify webhook config
 * - FIREBASE_PROJECT_ID       Google Cloud / Firebase project ID
 * - FIREBASE_SERVICE_ACCOUNT  Service account JSON string (with Firestore read/write role)
 * - ALLOWED_ORIGIN            Exact website origin for CORS (e.g. https://xadik.web.app)
 * - FIREBASE_DATABASE_ID      Optional Firestore database ID (defaults to "(default)")
 */

const VALID_METHODS = new Set(['bkash', 'nagad', 'rocket', 'upay']);
const ORDER_ID_REGEX = /^XD-[0-9]{6}$/;
const SAFE_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const COUPON_CODE_REGEX = /^[A-Z0-9_-]{2,40}$/;

function isCouponExpiredServer(expiresAt) {
  if (typeof expiresAt !== 'string') return false;
  const clean = expiresAt.trim();
  if (!clean) return false;
  const target = /^\d{4}-\d{2}-\d{2}$/.test(clean)
    ? new Date(`${clean}T23:59:59.999+06:00`)
    : new Date(clean);
  if (Number.isNaN(target.getTime())) return false;
  return Date.now() > target.getTime();
}

const REFERRAL_CODE_REGEX = /^REF-[0-9]{4}$/;

function isSelfReferralServer(code, buyerPhone) {
  if (typeof code !== 'string' || typeof buyerPhone !== 'string') return false;
  const cleanCode = code.trim().toUpperCase();
  if (!REFERRAL_CODE_REGEX.test(cleanCode)) return false;
  const digits = buyerPhone.replace(/\D/g, '');
  if (digits.length < 4) return false;
  return digits.slice(-4) === cleanCode.slice(4);
}

function getReferralCodeForPhoneServer(buyerPhone) {
  if (typeof buyerPhone !== 'string') return '';
  const digits = buyerPhone.replace(/\D/g, '');
  if (digits.length < 4) return '';
  return `REF-${digits.slice(-4)}`;
}

/**
 * Computes trusted server-side discount & final BDT price from Firestore coupon + product price.
 * Never trusts browser-supplied amount or discountAmount.
 */
function computeServerCouponDiscount(couponData, basePrice, buyerPhone = '') {
  if (!couponData || couponData.active !== true) {
    return { valid: false, discountAmount: 0, finalPrice: basePrice };
  }
  const code = typeof couponData.code === 'string' ? couponData.code.trim().toUpperCase() : '';
  if ((couponData.isReferral === true || REFERRAL_CODE_REGEX.test(code)) && buyerPhone) {
    if (isSelfReferralServer(code, buyerPhone)) {
      return { valid: false, discountAmount: 0, finalPrice: basePrice };
    }
  }
  const value = Number(couponData.value);
  const type = couponData.type === 'fixed' ? 'fixed' : 'percent';
  const minAmount = Math.max(0, Math.floor(Number(couponData.minAmount) || 0));
  const maxUses = Math.max(0, Math.floor(Number(couponData.maxUses) || 0));
  const usedCount = Math.max(0, Math.floor(Number(couponData.usedCount) || 0));

  if (!Number.isFinite(value) || value < 1) {
    return { valid: false, discountAmount: 0, finalPrice: basePrice };
  }
  if (isCouponExpiredServer(couponData.expiresAt)) {
    return { valid: false, discountAmount: 0, finalPrice: basePrice };
  }
  if (maxUses > 0 && usedCount >= maxUses) {
    return { valid: false, discountAmount: 0, finalPrice: basePrice };
  }
  if (minAmount > 0 && basePrice < minAmount) {
    return { valid: false, discountAmount: 0, finalPrice: basePrice };
  }

  const rawDiscount =
    type === 'percent'
      ? Math.round((basePrice * Math.min(100, value)) / 100)
      : Math.round(value);
  const maxDiscount = Math.max(0, Math.floor(basePrice) - 1);
  const discountAmount = Math.min(Math.max(0, rawDiscount), maxDiscount);
  const finalPrice = Math.max(1, basePrice - discountAmount);

  return { valid: true, discountAmount, finalPrice };
}

/**
 * Single constant matching the website's `account` product auto-delivery text.
 */
const ACCOUNT_ACTIVATION_NOTE =
  'তোমার অ্যাকাউন্ট অ্যাক্টিভ করা হয়েছে — কেনার সময় দেওয়া ইমেইল/নম্বর দিয়ে লগইন করো। সমস্যা হলে WhatsApp-এ মেসেজ করো।';

const GOOGLE_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken = null;
let cachedTokenExpiryMs = 0;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function normalizeOrigin(origin) {
  return typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
}

function buildCorsHeaders(allowedOrigin) {
  const clean = normalizeOrigin(allowedOrigin);
  if (!clean) return {};
  return {
    'Access-Control-Allow-Origin': clean,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function maskBuyerNamePhoneServer(buyerName, buyerPhone) {
  const firstToken = typeof buyerName === 'string' ? buyerName.trim().split(/\s+/)[0] || '' : '';
  const safeFirstName = firstToken.replace(/[0-9০-৯+@]/g, '').trim().slice(0, 24) || 'ক্রেতা';
  const digits = typeof buyerPhone === 'string' ? buyerPhone.replace(/\D/g, '') : '';
  const last4 = digits.length >= 4 ? digits.slice(-4) : '';
  return last4 ? `${safeFirstName} ••••${last4}` : `${safeFirstName} ••••`;
}

function isSafePublicHealthUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    host.startsWith('0.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^\[?(fc|fd|fe80)/i.test(host)
  ) {
    return false;
  }
  return true;
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i += 1) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem) {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleAccessToken(env) {
  const nowMs = Date.now();
  if (cachedToken && nowMs < cachedTokenExpiryMs - 60_000) {
    return cachedToken;
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT) {
    throw new Error('Missing FIREBASE_SERVICE_ACCOUNT');
  }

  const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const clientEmail = serviceAccount.client_email;
  const privateKeyPem = serviceAccount.private_key;
  if (!clientEmail || !privateKeyPem) {
    throw new Error('Invalid service account JSON');
  }

  const iat = Math.floor(nowMs / 1000);
  const exp = iat + 3600;

  const headerSegment = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSegment = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: GOOGLE_TOKEN_URI,
      iat,
      exp,
    })
  );

  const signingInput = `${headerSegment}.${claimSegment}`;
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );

  const jwt = `${signingInput}.${base64UrlEncode(signature)}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error('Google OAuth token exchange failed');
  }

  const tokenJson = await tokenRes.json();
  if (!tokenJson.access_token) {
    throw new Error('Google OAuth token missing');
  }

  cachedToken = tokenJson.access_token;
  cachedTokenExpiryMs = nowMs + (Number(tokenJson.expires_in) || 3600) * 1000;
  return cachedToken;
}

function getFirestoreRoot(env) {
  const projectId = (env.FIREBASE_PROJECT_ID || '').trim();
  const databaseId = (env.FIREBASE_DATABASE_ID || '(default)').trim();
  if (!projectId) {
    throw new Error('Missing FIREBASE_PROJECT_ID');
  }
  const dbPath = `projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents`;
  return {
    dbPath,
    baseUrl: `https://firestore.googleapis.com/v1/${dbPath}`,
  };
}

function fromFirestoreValue(val) {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map(fromFirestoreValue);
  }
  if ('mapValue' in val) {
    return fromFirestoreFields(val.mapValue.fields || {});
  }
  return undefined;
}

function fromFirestoreFields(fields) {
  const out = {};
  if (!fields || typeof fields !== 'object') return out;
  for (const [key, val] of Object.entries(fields)) {
    out[key] = fromFirestoreValue(val);
  }
  return out;
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  return { stringValue: String(val) };
}

async function firestoreGetDoc(env, token, docPath) {
  const { baseUrl } = getFirestoreRoot(env);
  const res = await fetch(`${baseUrl}/${docPath}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore GET failed (${res.status})`);
  }
  const doc = await res.json();
  return {
    name: doc.name,
    updateTime: doc.updateTime,
    data: fromFirestoreFields(doc.fields || {}),
  };
}

async function firestorePatchFields(env, token, docPath, fieldsObj) {
  const { baseUrl } = getFirestoreRoot(env);
  const fieldNames = Object.keys(fieldsObj);
  const params = new URLSearchParams();
  for (const field of fieldNames) {
    params.append('updateMask.fieldPaths', field);
  }
  const fields = {};
  for (const [k, v] of Object.entries(fieldsObj)) {
    fields[k] = toFirestoreValue(v);
  }

  const res = await fetch(`${baseUrl}/${docPath}?${params.toString()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  if (!res.ok) {
    throw new Error(`Firestore PATCH failed (${res.status})`);
  }
  return res.json();
}

async function firestoreFindOldestUnusedLicenseKey(env, token, productId) {
  const { baseUrl } = getFirestoreRoot(env);
  const res = await fetch(`${baseUrl}/products/${encodeURIComponent(productId)}:runQuery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'licenseKeys' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'usedBy' },
            op: 'EQUAL',
            value: { stringValue: '' },
          },
        },
        limit: 25,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Firestore query failed (${res.status})`);
  }

  const rows = await res.json();
  const candidates = [];
  for (const row of rows) {
    if (!row || !row.document) continue;
    const doc = row.document;
    const data = fromFirestoreFields(doc.fields || {});
    const keyText = typeof data.key === 'string' ? data.key.trim() : '';
    const usedBy = typeof data.usedBy === 'string' ? data.usedBy.trim() : '';
    if (!keyText || usedBy !== '') continue;
    const createdAtMs = data.createdAt ? new Date(data.createdAt).getTime() || 0 : 0;
    candidates.push({
      name: doc.name,
      updateTime: doc.updateTime,
      key: keyText,
      createdAtMs,
    });
  }

  candidates.sort((a, b) => a.createdAtMs - b.createdAtMs || a.name.localeCompare(b.name));
  return candidates[0] || null;
}

async function firestoreCommitWrites(env, token, writes) {
  const { baseUrl } = getFirestoreRoot(env);
  const res = await fetch(`${baseUrl}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  });

  if (res.status === 409 || res.status === 412) {
    return { conflict: true };
  }
  if (!res.ok) {
    throw new Error(`Firestore commit failed (${res.status})`);
  }
  return { conflict: false };
}

async function handleCreateSession(request, env) {
  const allowedOrigin = normalizeOrigin(env.ALLOWED_ORIGIN);
  const requestOrigin = normalizeOrigin(request.headers.get('Origin') || '');
  const corsHeaders = buildCorsHeaders(allowedOrigin);

  if (!allowedOrigin || (requestOrigin && requestOrigin !== allowedOrigin)) {
    return jsonResponse({ error: 'Origin not allowed' }, 403, corsHeaders);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
  }

  const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : '';
  const productId = typeof body?.productId === 'string' ? body.productId.trim() : '';
  const method = typeof body?.method === 'string' ? body.method.trim().toLowerCase() : '';

  if (!ORDER_ID_REGEX.test(orderId)) {
    return jsonResponse({ error: 'Invalid orderId' }, 400, corsHeaders);
  }
  if (!SAFE_DOC_ID_REGEX.test(productId)) {
    return jsonResponse({ error: 'Invalid productId' }, 400, corsHeaders);
  }
  if (!VALID_METHODS.has(method)) {
    return jsonResponse({ error: 'Invalid payment method' }, 400, corsHeaders);
  }

  const payBaseUrl = (env.PAYVERIFY_BASE_URL || '').trim().replace(/\/+$/, '');
  const storeKey = (env.PAYVERIFY_STORE_KEY || '').trim();
  if (!payBaseUrl || !storeKey) {
    return jsonResponse({ error: 'Payment gateway not configured' }, 502, corsHeaders);
  }

  try {
    const token = await getGoogleAccessToken(env);

    // 1. Verify order exists, belongs to productId, and is pending
    const orderDoc = await firestoreGetDoc(env, token, `orders/${encodeURIComponent(orderId)}`);
    if (!orderDoc) {
      return jsonResponse({ error: 'Order not found' }, 404, corsHeaders);
    }
    if (orderDoc.data.productId !== productId) {
      return jsonResponse({ error: 'Order does not match product' }, 400, corsHeaders);
    }
    if (orderDoc.data.status !== 'pending') {
      return jsonResponse({ error: 'Order is not pending' }, 409, corsHeaders);
    }

    // 2. Read real price directly from Firestore product (NEVER trust client price)
    const productDoc = await firestoreGetDoc(
      env,
      token,
      `products/${encodeURIComponent(productId)}`
    );
    if (!productDoc || productDoc.data.active !== true) {
      return jsonResponse({ error: 'Product unavailable' }, 400, corsHeaders);
    }

    const price = Number(productDoc.data.price);
    if (!Number.isFinite(price) || price <= 0) {
      return jsonResponse({ error: 'Product price is not set' }, 400, corsHeaders);
    }

    // 2b. Recompute coupon discount server-side from Firestore (NEVER trust browser discount/amount)
    let appliedCouponCode = '';
    let discountAmount = 0;
    let finalPrice = price;

    const rawCouponCode =
      typeof orderDoc.data.couponCode === 'string'
        ? orderDoc.data.couponCode.trim().toUpperCase()
        : '';

    if (rawCouponCode) {
      if (!COUPON_CODE_REGEX.test(rawCouponCode)) {
        return jsonResponse({ error: 'Invalid coupon on order' }, 400, corsHeaders);
      }
      const couponDoc = await firestoreGetDoc(
        env,
        token,
        `coupons/${encodeURIComponent(rawCouponCode)}`
      );
      if (!couponDoc) {
        return jsonResponse({ error: 'Coupon no longer valid' }, 400, corsHeaders);
      }
      const computed = computeServerCouponDiscount(
        couponDoc.data,
        price,
        typeof orderDoc.data.buyerPhone === 'string' ? orderDoc.data.buyerPhone : ''
      );
      if (!computed.valid) {
        return jsonResponse({ error: 'Coupon validation failed' }, 400, corsHeaders);
      }
      appliedCouponCode = rawCouponCode;
      discountAmount = computed.discountAmount;
      finalPrice = computed.finalPrice;
    }

    const amountPaisa = Math.round(finalPrice * 100);

    // 3. Create session server-to-server with PayVerify using Worker secret storeKey
    const pvRes = await fetch(`${payBaseUrl}/session/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-store-key': storeKey,
      },
      body: JSON.stringify({
        orderId,
        amountPaisa,
        method,
        source: 'xadik',
      }),
    });

    if (!pvRes.ok) {
      return jsonResponse({ error: 'Upstream payment session creation failed' }, 502, corsHeaders);
    }

    const pvData = await pvRes.json();
    const sessionId = typeof pvData?.sessionId === 'string' ? pvData.sessionId.trim() : '';
    const number = typeof pvData?.number === 'string' ? pvData.number.trim() : '';
    const payablePaisa = Number(pvData?.payablePaisa);
    const expiresAt = typeof pvData?.expiresAt === 'string' ? pvData.expiresAt : '';

    if (!sessionId || !number || !Number.isFinite(payablePaisa) || payablePaisa <= 0) {
      return jsonResponse({ error: 'Invalid response from payment gateway' }, 502, corsHeaders);
    }

    // 4. Persist sessionId, method, and server-verified amount/discount onto the order
    await firestorePatchFields(env, token, `orders/${encodeURIComponent(orderId)}`, {
      payverifySessionId: sessionId,
      paymentMethod: method,
      amount: finalPrice,
      couponCode: appliedCouponCode,
      discountAmount,
    });

    return jsonResponse(
      {
        sessionId,
        number,
        payablePaisa: Math.round(payablePaisa),
        expiresAt,
      },
      200,
      corsHeaders
    );
  } catch {
    return jsonResponse({ error: 'Unable to create payment session' }, 502, corsHeaders);
  }
}

async function handleWebhook(request, env) {
  const expectedSecret = (env.WEBHOOK_SECRET || '').trim();
  const providedSecret = (request.headers.get('x-webhook-secret') || '').trim();

  if (!expectedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  if (payload?.event !== 'payment.paid') {
    return jsonResponse({ ok: true }, 200);
  }

  const orderId = typeof payload.orderId === 'string' ? payload.orderId.trim() : '';
  if (!ORDER_ID_REGEX.test(orderId)) {
    // Unknown/malformed orderId -> answer 200 so PayVerify does not retry forever
    return jsonResponse({ ok: true }, 200);
  }

  const webhookMethodRaw =
    typeof payload.method === 'string' ? payload.method.trim().toLowerCase() : '';
  const webhookTrxId = typeof payload.trxId === 'string' ? payload.trxId.trim().slice(0, 120) : '';
  const webhookPaidAt =
    typeof payload.paidAt === 'string' && !Number.isNaN(new Date(payload.paidAt).getTime())
      ? new Date(payload.paidAt)
      : new Date();

  try {
    const token = await getGoogleAccessToken(env);
    const { dbPath } = getFirestoreRoot(env);

    // Retry up to 3 times on optimistic concurrency conflict (e.g. concurrent license key claim)
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const orderDoc = await firestoreGetDoc(env, token, `orders/${encodeURIComponent(orderId)}`);
      if (!orderDoc) {
        return jsonResponse({ ok: true }, 200);
      }

      const order = orderDoc.data;
      // Strict idempotency guard: already paid/delivered -> change nothing
      if (order.status === 'delivered' || order.status === 'paid' || order.deliveredAt) {
        return jsonResponse({ ok: true }, 200);
      }

      if (order.status !== 'pending') {
        return jsonResponse({ ok: true }, 200);
      }

      const productId = typeof order.productId === 'string' ? order.productId.trim() : '';
      const deliveryType = typeof order.deliveryType === 'string' ? order.deliveryType : 'manual';
      const productDoc = productId
        ? await firestoreGetDoc(env, token, `products/${encodeURIComponent(productId)}`)
        : null;

      let nextStatus = 'paid';
      let deliveryInfo = '';
      let licenseKeyToClaim = null;

      if (deliveryType === 'download') {
        const fileUrl =
          productDoc && typeof productDoc.data.deliveryFileUrl === 'string'
            ? productDoc.data.deliveryFileUrl.trim()
            : '';
        if (fileUrl) {
          nextStatus = 'delivered';
          deliveryInfo = fileUrl;
        }
      } else if (deliveryType === 'license' && productId) {
        const candidate = await firestoreFindOldestUnusedLicenseKey(env, token, productId);
        if (candidate) {
          nextStatus = 'delivered';
          deliveryInfo = candidate.key;
          licenseKeyToClaim = candidate;
        }
      } else if (deliveryType === 'account') {
        nextStatus = 'delivered';
        deliveryInfo = ACCOUNT_ACTIVATION_NOTE;
      }

      const resolvedMethod = VALID_METHODS.has(webhookMethodRaw)
        ? webhookMethodRaw
        : VALID_METHODS.has(order.paymentMethod)
          ? order.paymentMethod
          : '';
      const resolvedTrxId = webhookTrxId || (typeof order.trxId === 'string' ? order.trxId : '');
      const nowDate = new Date();

      const orderFields = {
        status: toFirestoreValue(nextStatus),
        paymentMethod: toFirestoreValue(resolvedMethod),
        trxId: toFirestoreValue(resolvedTrxId),
        paidAt: toFirestoreValue(webhookPaidAt),
        deliveryInfo: toFirestoreValue(deliveryInfo),
      };
      const orderMaskPaths = ['status', 'paymentMethod', 'trxId', 'paidAt', 'deliveryInfo'];

      if (nextStatus === 'delivered') {
        orderFields.deliveredAt = toFirestoreValue(nowDate);
        orderMaskPaths.push('deliveredAt');
      }

      const writes = [
        {
          update: {
            name: orderDoc.name,
            fields: orderFields,
          },
          updateMask: { fieldPaths: orderMaskPaths },
          currentDocument: { updateTime: orderDoc.updateTime },
        },
      ];

      if (productDoc) {
        writes.push({
          transform: {
            document: `${dbPath}/products/${encodeURIComponent(productId)}`,
            fieldTransforms: [
              {
                fieldPath: 'salesCount',
                increment: { integerValue: '1' },
              },
            ],
          },
        });
      }

      if (licenseKeyToClaim) {
        writes.push({
          update: {
            name: licenseKeyToClaim.name,
            fields: {
              usedBy: toFirestoreValue(orderId),
              usedAt: toFirestoreValue(nowDate),
            },
          },
          updateMask: { fieldPaths: ['usedBy', 'usedAt'] },
          currentDocument: { updateTime: licenseKeyToClaim.updateTime },
        });
      }

      const orderCouponCode =
        typeof order.couponCode === 'string' ? order.couponCode.trim().toUpperCase() : '';
      if (orderCouponCode && COUPON_CODE_REGEX.test(orderCouponCode)) {
        const couponDoc = await firestoreGetDoc(
          env,
          token,
          `coupons/${encodeURIComponent(orderCouponCode)}`
        );
        if (couponDoc) {
          writes.push({
            transform: {
              document: `${dbPath}/coupons/${encodeURIComponent(orderCouponCode)}`,
              fieldTransforms: [
                {
                  fieldPath: 'usedCount',
                  increment: { integerValue: '1' },
                },
              ],
            },
          });
        }
      }

      const commitResult = await firestoreCommitWrites(env, token, writes);
      if (!commitResult.conflict) {
        // Idempotently ensure buyer's personal 5% referral coupon exists on delivery
        if (nextStatus === 'delivered' && typeof order.buyerPhone === 'string') {
          try {
            const refCode = getReferralCodeForPhoneServer(order.buyerPhone);
            if (refCode) {
              const existingRef = await firestoreGetDoc(
                env,
                token,
                `coupons/${encodeURIComponent(refCode)}`
              );
              if (!existingRef) {
                await firestorePatchFields(env, token, `coupons/${encodeURIComponent(refCode)}`, {
                  code: refCode,
                  type: 'percent',
                  value: 5,
                  minAmount: 0,
                  maxUses: 0,
                  usedCount: 0,
                  expiresAt: '',
                  active: true,
                  isReferral: true,
                  ownerOrderId: orderId,
                  createdAt: new Date(),
                });
              }
            }
          } catch {
            // Non-fatal
          }
        }

        // Sync strictly masked Payment Proof projection (never exposes full phone or full name)
        try {
          const existingProof = await firestoreGetDoc(
            env,
            token,
            `paymentProofs/${encodeURIComponent(orderId)}`
          );
          const preserveHidden = existingProof?.data?.hidden === true;
          const proofAmount = Math.max(1, Math.round(Number(order.amount) || 0));
          await firestorePatchFields(env, token, `paymentProofs/${encodeURIComponent(orderId)}`, {
            orderId,
            productName: typeof order.productName === 'string' ? order.productName.slice(0, 140) : '',
            productSlug: typeof order.productSlug === 'string' ? order.productSlug.slice(0, 100) : '',
            amount: proofAmount,
            paymentMethod: resolvedMethod,
            maskedBuyer: maskBuyerNamePhoneServer(order.buyerName, order.buyerPhone),
            paidAt: webhookPaidAt,
            hidden: preserveHidden,
          });
          if (nextStatus === 'delivered') {
            const metricsDoc = await firestoreGetDoc(env, token, 'publicStats/metrics');
            const prevTotal = Math.max(0, Math.floor(Number(metricsDoc?.data?.totalOrders) || 0));
            const prevDelivered = Math.max(
              0,
              Math.floor(Number(metricsDoc?.data?.deliveredOrders) || 0)
            );
            await firestorePatchFields(env, token, 'publicStats/metrics', {
              totalOrders: Math.max(prevTotal, prevDelivered + 1),
              deliveredOrders: prevDelivered + 1,
              updatedAt: new Date(),
            });
          }
        } catch {
          // Non-fatal proof wall / metrics sync
        }

        // Fire-and-forget optional owner alert webhook when enabled in settings/alerts
        try {
          const alertsDoc = await firestoreGetDoc(env, token, 'settings/alerts');
          const alerts = alertsDoc?.data;
          const webhookUrl = typeof alerts?.webhookUrl === 'string' ? alerts.webhookUrl.trim() : '';
          if (alerts?.newOrder === true && /^https?:\/\//i.test(webhookUrl)) {
            await fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'new_order',
                orderId,
                productName: typeof order.productName === 'string' ? order.productName : '',
                amount: Number(order.amount) || 0,
                buyerPhone: typeof order.buyerPhone === 'string' ? order.buyerPhone : '',
              }),
            });
          }
        } catch {
          // Never fail payment delivery if owner's optional alert webhook is unreachable
        }
        return jsonResponse({ ok: true }, 200);
      }
    }

    return jsonResponse({ ok: true }, 200);
  } catch {
    return jsonResponse({ error: 'Webhook processing failed' }, 502);
  }
}

async function firestoreListCollection(env, token, collectionName) {
  const { baseUrl } = getFirestoreRoot(env);
  const res = await fetch(`${baseUrl}/${encodeURIComponent(collectionName)}?pageSize=50`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Firestore list failed (${res.status})`);
  }
  const json = await res.json();
  const docs = Array.isArray(json.documents) ? json.documents : [];
  return docs.map((doc) => ({
    id: String(doc.name || '').split('/').pop() || '',
    data: fromFirestoreFields(doc.fields || {}),
  }));
}

async function pingServiceUrl(healthUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  const startedAt = Date.now();
  try {
    const res = await fetch(healthUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'XADIK-StatusMonitor/1.0' },
    });
    const latencyMs = Math.max(0, Date.now() - startedAt);
    if (res.status >= 200 && res.status < 400) {
      return {
        status: latencyMs > 2500 ? 'slow' : 'up',
        latencyMs,
      };
    }
    return { status: 'down', latencyMs };
  } catch {
    return { status: 'down', latencyMs: Math.max(0, Date.now() - startedAt) };
  } finally {
    clearTimeout(timer);
  }
}

async function runScheduledHealthChecks(env) {
  const token = await getGoogleAccessToken(env);
  const docs = await firestoreListCollection(env, token, 'serviceStatus');
  let checkedCount = 0;

  for (const item of docs) {
    const healthUrl = typeof item.data.healthUrl === 'string' ? item.data.healthUrl.trim() : '';
    if (!item.id || !SAFE_DOC_ID_REGEX.test(item.id) || !isSafePublicHealthUrl(healthUrl)) {
      continue;
    }
    const result = await pingServiceUrl(healthUrl);
    const prevTotal = Math.max(0, Math.floor(Number(item.data.totalChecks30d) || 0));
    const prevUp = Math.max(0, Math.min(prevTotal, Math.floor(Number(item.data.upChecks30d) || 0)));
    // Rolling 30-day cap (8640 checks at 5-minute intervals)
    const maxWindow = 8640;
    const isReachable = result.status === 'up' || result.status === 'slow';
    let nextTotal = prevTotal + 1;
    let nextUp = prevUp + (isReachable ? 1 : 0);
    if (nextTotal > maxWindow) {
      const ratio = prevUp / Math.max(1, prevTotal);
      nextTotal = maxWindow;
      nextUp = Math.max(0, Math.min(maxWindow, Math.round(ratio * (maxWindow - 1)) + (isReachable ? 1 : 0)));
    }
    const uptime30d = Math.round((nextUp / Math.max(1, nextTotal)) * 10000) / 100;

    await firestorePatchFields(env, token, `serviceStatus/${encodeURIComponent(item.id)}`, {
      status: result.status,
      latencyMs: result.latencyMs,
      lastCheckedAt: new Date(),
      totalChecks30d: nextTotal,
      upChecks30d: nextUp,
      uptime30d,
    });
    checkedCount += 1;
  }

  return checkedCount;
}

async function verifyAdminBearerToken(env, bearerToken) {
  if (!bearerToken || bearerToken.length < 20) return false;
  try {
    const { baseUrl } = getFirestoreRoot(env);
    // Firestore verifies the Firebase ID token signature AND evaluates settings/admin allow get: if isAdmin()
    const res = await fetch(`${baseUrl}/settings/admin`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function handleManualHealthCheck(request, env) {
  const allowedOrigin = normalizeOrigin(env.ALLOWED_ORIGIN);
  const requestOrigin = normalizeOrigin(request.headers.get('Origin') || '');
  const corsHeaders = buildCorsHeaders(allowedOrigin);

  if (!allowedOrigin || (requestOrigin && requestOrigin !== allowedOrigin)) {
    return jsonResponse({ error: 'Origin not allowed' }, 403, corsHeaders);
  }

  const authHeader = (request.headers.get('Authorization') || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const isAuthorized = await verifyAdminBearerToken(env, bearer);
  if (!isAuthorized) {
    return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
  }

  try {
    const checked = await runScheduledHealthChecks(env);
    return jsonResponse({ ok: true, checked }, 200, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Health check failed' }, 502, corsHeaders);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS' && (path === '/create-session' || path === '/health-check')) {
      const allowedOrigin = normalizeOrigin(env.ALLOWED_ORIGIN);
      const requestOrigin = normalizeOrigin(request.headers.get('Origin') || '');
      if (!allowedOrigin || requestOrigin !== allowedOrigin) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(allowedOrigin),
      });
    }

    if (request.method === 'GET' && path === '/health') {
      return jsonResponse({ ok: true }, 200);
    }

    if (request.method === 'POST' && path === '/create-session') {
      return handleCreateSession(request, env);
    }

    if (request.method === 'POST' && path === '/webhook') {
      return handleWebhook(request, env);
    }

    if (request.method === 'POST' && path === '/health-check') {
      return handleManualHealthCheck(request, env);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runScheduledHealthChecks(env));
  },
};
