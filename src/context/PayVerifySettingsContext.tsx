import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  ensurePayVerifySettingsSeeded,
  subscribeToPayVerifySettings,
} from '../services/payverifySettingsService';
import { DEFAULT_PAYVERIFY_SETTINGS, type PayVerifySettings } from '../types/payverify';

interface PayVerifySettingsContextValue {
  payverify: PayVerifySettings;
  loaded: boolean;
}

const PayVerifySettingsContext = createContext<PayVerifySettingsContextValue | null>(null);

export function PayVerifySettingsProvider({ children }: { children: ReactNode }) {
  const [payverify, setPayverify] = useState<PayVerifySettings>(DEFAULT_PAYVERIFY_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    void ensurePayVerifySettingsSeeded().then((seeded) => {
      if (active) {
        setPayverify(seeded);
        setLoaded(true);
      }
    });

    const unsubscribe = subscribeToPayVerifySettings((next) => {
      if (active) {
        setPayverify(next);
        setLoaded(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <PayVerifySettingsContext.Provider value={{ payverify, loaded }}>
      {children}
    </PayVerifySettingsContext.Provider>
  );
}

export function usePayVerifySettings(): PayVerifySettingsContextValue {
  const ctx = useContext(PayVerifySettingsContext);
  if (!ctx) {
    throw new Error('usePayVerifySettings must be used inside PayVerifySettingsProvider');
  }
  return ctx;
}
