import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { isValidGaMeasurementId } from '../types/settings';

type PanelListener = (active: boolean) => void;
const panelListeners = new Set<PanelListener>();
let paymentPanelActiveGlobal = false;

/**
 * Called by CheckoutPage whenever the embedded PayVerify payment panel (`step === 'panel'`)
 * opens or closes, guaranteeing GA4 never loads or fires during the active payment panel.
 */
export function setPaymentPanelActive(active: boolean): void {
  if (paymentPanelActiveGlobal === active) return;
  paymentPanelActiveGlobal = active;
  panelListeners.forEach((listener) => listener(active));
}

/**
 * Pure gating decision shared across tests and the runtime loader:
 * - Empty or invalid GA ID -> NEVER load.
 * - `/admin` or `/admin/*` -> NEVER load.
 * - Checkout payment panel open -> NEVER load / NEVER send pageview.
 */
export function shouldEnableAnalytics(
  measurementId: string | undefined,
  pathname: string,
  paymentPanelOpen: boolean
): boolean {
  const cleanId = (measurementId ?? '').trim().toUpperCase();
  if (!cleanId || !isValidGaMeasurementId(cleanId)) {
    return false;
  }
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return false;
  }
  if (paymentPanelOpen) {
    return false;
  }
  return true;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_SCRIPT_SELECTOR = 'script[data-xadik-ga4="true"]';

export function GoogleAnalyticsLoader() {
  const location = useLocation();
  const { settings } = useSettings();
  const [paymentPanelOpen, setPaymentPanelOpen] = useState(paymentPanelActiveGlobal);

  useEffect(() => {
    const listener: PanelListener = (active) => setPaymentPanelOpen(active);
    panelListeners.add(listener);
    return () => {
      panelListeners.delete(listener);
    };
  }, []);

  const measurementId = (settings.googleAnalyticsId ?? '').trim().toUpperCase();
  const enabled = shouldEnableAnalytics(measurementId, location.pathname, paymentPanelOpen);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const existing = document.head.querySelector<HTMLScriptElement>(GA_SCRIPT_SELECTOR);
    if (!existing) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag('js', new Date());

      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      script.setAttribute('data-xadik-ga4', 'true');
      script.setAttribute('data-ga-id', measurementId);
      document.head.appendChild(script);
    }

    if (typeof window.gtag === 'function') {
      window.gtag('config', measurementId, {
        page_path: location.pathname,
      });
    }
  }, [enabled, measurementId, location.pathname]);

  return null;
}
