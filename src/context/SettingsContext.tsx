import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ensureSiteSettingsSeeded, subscribeToSiteSettings } from '../services/settingsService';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '../types/settings';

interface SettingsContextValue {
  settings: SiteSettings;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SITE_SETTINGS,
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;

    void ensureSiteSettingsSeeded().then((initial) => {
      if (active) {
        setSettings(initial);
      }
    });

    const unsubscribe = subscribeToSiteSettings((nextSettings) => {
      if (active) {
        setSettings(nextSettings);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const brand = settings.siteName?.trim() || DEFAULT_SITE_SETTINGS.siteName;
    document.title = `${brand} — AI Tools & Web Apps`;
  }, [settings.siteName]);

  return <SettingsContext.Provider value={{ settings }}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
