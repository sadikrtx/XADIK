import { doc, getDoc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_ALERT_SETTINGS,
  normalizeAlertSettings,
  type AlertSettings,
  type AlertWebhookPayload,
} from '../types/adminGrowth';

const ALERTS_DOC_PATH = 'settings/alerts';

/**
 * Seeds `settings/alerts` ONLY when the document does not exist yet.
 * Never overwrites existing owner alert settings.
 */
export async function ensureAlertSettingsSeeded(): Promise<AlertSettings> {
  if (!auth.currentUser) return { ...DEFAULT_ALERT_SETTINGS };
  const ref = doc(db, 'settings', 'alerts');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return normalizeAlertSettings(snap.data());
    }
    await setDoc(ref, DEFAULT_ALERT_SETTINGS);
    return { ...DEFAULT_ALERT_SETTINGS };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, ALERTS_DOC_PATH);
    } catch {
      return { ...DEFAULT_ALERT_SETTINGS };
    }
  }
}

export function subscribeToAlertSettings(
  onUpdate: (settings: AlertSettings) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  const ref = doc(db, 'settings', 'alerts');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ ...DEFAULT_ALERT_SETTINGS });
        return;
      }
      onUpdate(normalizeAlertSettings(snap.data()));
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.GET, ALERTS_DOC_PATH);
      } catch {
        onError?.();
      }
    }
  );
}

export async function saveAlertSettings(input: AlertSettings): Promise<AlertSettings> {
  const cleanUrl = input.webhookUrl.trim();
  const safeWebhook = cleanUrl ? sanitizeExternalUrl(cleanUrl) : '';
  if (cleanUrl && !safeWebhook) {
    throw new Error('INVALID_WEBHOOK_URL');
  }

  const payload: AlertSettings = {
    newOrder: Boolean(input.newOrder),
    processingAging: Boolean(input.processingAging),
    agingHours: Math.max(1, Math.min(720, Math.floor(Number(input.agingHours) || 6))),
    lowLicenseKeys: Boolean(input.lowLicenseKeys),
    lowKeyThreshold: Math.max(0, Math.min(1000, Math.floor(Number(input.lowKeyThreshold) || 3))),
    webhookUrl: (safeWebhook ?? '').slice(0, 500),
    emailAlertEnabled: Boolean(input.emailAlertEnabled),
    alertEmail: (input.alertEmail ?? '').trim().slice(0, 160),
    dailySummaryEnabled: Boolean(input.dailySummaryEnabled),
  };

  try {
    const ref = doc(db, 'settings', 'alerts');
    await setDoc(ref, payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ALERTS_DOC_PATH);
  }
}

/**
 * Fire-and-forget webhook notification POST.
 * Never throws and never blocks checkout, delivery, or admin UI actions.
 */
export async function fireAlertWebhook(
  webhookUrl: string,
  payload: AlertWebhookPayload
): Promise<boolean> {
  const safeUrl = sanitizeExternalUrl(webhookUrl.trim());
  if (!safeUrl) return false;
  try {
    const res = await fetch(safeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface WebhookTestResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  error?: string;
}

export async function testAlertWebhook(webhookUrl: string): Promise<WebhookTestResult> {
  const safeUrl = sanitizeExternalUrl(webhookUrl.trim());
  if (!safeUrl) {
    return { ok: false, status: 0, latencyMs: 0, error: 'সঠিক https:// URL দিন' };
  }
  const started = performance.now();
  try {
    const res = await fetch(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'test_alert',
        orderId: 'XD-000000',
        productName: 'XADIK Admin Test',
        amount: 0,
        buyerPhone: '01800000000',
        timestamp: new Date().toISOString(),
      }),
    });
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: res.ok,
      status: res.status,
      latencyMs,
      ...(res.ok ? {} : { error: `HTTP ${res.status}` }),
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: false,
      status: 0,
      latencyMs,
      error: err instanceof Error ? err.message : 'নেটওয়ার্ক বা CORS ত্রুটি',
    };
  }
}
