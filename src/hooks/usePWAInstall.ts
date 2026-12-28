import { useCallback, useEffect, useState } from 'react';
import { subscribeScroll } from '../utils/scrollHub';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = 'xadik_pwa_install_dismissed_v1';
const VISIT_COUNT_STORAGE_KEY = 'xadik_visit_count_v1';
const SESSION_COUNTED_KEY = 'xadik_visit_counted_session_v1';
const FIRST_VISIT_DELAY_MS = 30_000;

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    'standalone' in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return displayStandalone || iosStandalone;
}

function detectIOSSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIOSDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/.test(ua);
  return isIOSDevice && isSafari;
}

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function incrementAndReadVisitCount(): number {
  try {
    const alreadyCounted = window.sessionStorage.getItem(SESSION_COUNTED_KEY) === '1';
    const raw = window.localStorage.getItem(VISIT_COUNT_STORAGE_KEY);
    const current = raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    if (alreadyCounted) return Math.max(1, current);
    const next = current + 1;
    window.localStorage.setItem(VISIT_COUNT_STORAGE_KEY, String(next));
    window.sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
    return next;
  } catch {
    return 1;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [isDismissed, setIsDismissed] = useState<boolean>(() => readDismissed());
  const [isIOS] = useState<boolean>(() => detectIOSSafari());
  const [isEligibleByEngagement, setIsEligibleByEngagement] = useState<boolean>(false);

  useEffect(() => {
    const visitCount = incrementAndReadVisitCount();
    const delayMs = visitCount >= 2 ? 12_000 : FIRST_VISIT_DELAY_MS;
    let revealed = false;
    let unsubscribe = () => {};

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setIsEligibleByEngagement(true);
      unsubscribe();
      window.clearTimeout(timer);
    };

    const timer = window.setTimeout(reveal, delayMs);
    unsubscribe = subscribeScroll((snap) => {
      if (snap.y > 420) {
        reveal();
      }
    }, false);

    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
    } else {
      dismiss();
    }
    return outcome;
  }, [deferredPrompt, dismiss]);

  const canPromptNative = deferredPrompt !== null && !isInstalled;
  const canShowIOSGuide = isIOS && !isInstalled && !canPromptNative;
  const shouldShow =
    !isInstalled &&
    !isDismissed &&
    isEligibleByEngagement &&
    (canPromptNative || canShowIOSGuide);

  return {
    canPromptNative,
    canShowIOSGuide,
    isInstalled,
    shouldShow,
    install,
    dismiss,
  };
}
