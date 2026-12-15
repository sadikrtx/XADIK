import { useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { sanitizeExternalUrl } from './SocialIcons';

const SCRIPT_ID = 'xadik-home-jsonld';

/**
 * Injects structured JSON-LD (Person + WebSite) on the Home page using live `settings/site`.
 * Safely cleans up on unmount when navigating to inner routes.
 */
export function HomeJsonLd() {
  const { settings } = useSettings();

  useEffect(() => {
    const siteName = settings.siteName?.trim() || 'XADIK';
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://xadik-bd.web.app';

    const sameAs = Object.values(settings.socials)
      .map((raw) => sanitizeExternalUrl(raw))
      .filter((url): url is string => Boolean(url));

    const logoUrl = sanitizeExternalUrl(settings.siteLogoUrl);
    const contactEmail = settings.contactEmail?.trim();
    const contactPhone = settings.contactPhone?.trim();

    const payload = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: siteName,
          url: origin,
          description: settings.heroSubtitle.en || settings.footerAbout.en,
        },
        {
          '@type': 'Organization',
          name: siteName,
          url: origin,
          ...(logoUrl ? { logo: logoUrl } : {}),
          ...(sameAs.length > 0 ? { sameAs } : {}),
          ...(contactEmail || contactPhone
            ? {
                contactPoint: {
                  '@type': 'ContactPoint',
                  contactType: 'customer support',
                  ...(contactEmail ? { email: contactEmail } : {}),
                  ...(contactPhone ? { telephone: contactPhone } : {}),
                },
              }
            : {}),
        },
        {
          '@type': 'Person',
          name: siteName,
          alternateName: 'Sadik',
          url: origin,
          jobTitle: settings.heroBadge.en || 'AI Tools & Web App Builder',
          ...(sameAs.length > 0 ? { sameAs } : {}),
        },
      ],
    };

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(payload);

    return () => {
      const existing = document.getElementById(SCRIPT_ID);
      if (existing) existing.remove();
    };
  }, [settings]);

  return null;
}
