import { useEffect, useId, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { sanitizeExternalUrl } from './SocialIcons';

interface BrandWordmarkProps {
  variant: 'navbar' | 'footer';
}

function sanitizeLogoUrl(raw: string | undefined): string | null {
  const external = sanitizeExternalUrl(raw);
  if (external) return external;
  const trimmed = raw?.trim();
  if (trimmed && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return null;
}

export function BrandWordmark({ variant }: BrandWordmarkProps) {
  const { settings } = useSettings();
  const uid = useId().replace(/:/g, '');

  const brandName = (settings.siteName?.trim() || 'XADIK').toUpperCase();
  const safeLogoUrl = sanitizeLogoUrl(settings.siteLogoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeLogoUrl]);

  if (safeLogoUrl && !imgFailed) {
    return (
      <img
        src={safeLogoUrl}
        alt={brandName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`block w-auto shrink-0 object-contain ${
          variant === 'navbar' ? 'h-8' : 'h-7'
        }`}
      />
    );
  }

  // Bespoke sculpted architectural XADIK logotype (anodized teal-cyan interlocking X + brushed ivory-platinum ADIK)
  if (brandName === 'XADIK') {
    const sizeClass =
      variant === 'navbar'
        ? 'h-[28px] min-[900px]:h-[34px] w-auto'
        : 'h-[27px] w-auto';

    return (
      <span
        className="inline-flex shrink-0 items-center whitespace-nowrap select-none"
        aria-label={brandName}
      >
        <svg
          viewBox="0 0 148 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={brandName}
          className={`brand-wordmark-svg block shrink-0 overflow-visible ${sizeClass}`}
        >
          <defs>
            {/* Primary X blade: glossy anodized teal-to-cyan gradient */}
            <linearGradient id={`x-main-${uid}`} x1="6%" y1="0%" x2="94%" y2="100%">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="24%" stopColor="#2DD4BF" />
              <stop offset="70%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#0891B2" />
            </linearGradient>

            {/* Upper-right X wing: crisp specular cyan-crystal catch */}
            <linearGradient id={`x-upper-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ECFEFF" />
              <stop offset="22%" stopColor="#67E8F9" />
              <stop offset="68%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#0E9FB3" />
            </linearGradient>

            {/* Lower-left X leg: deeper anodized teal for physical overlap depth */}
            <linearGradient id={`x-lower-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="56%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>

            {/* Glass specular bevel overlay on primary X blade */}
            <linearGradient id={`x-sheen-${uid}`} x1="0%" y1="0%" x2="62%" y2="54%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
              <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0.1" />
              <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Inlaid teal prism accent inside A */}
            <linearGradient id={`a-inlay-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="52%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>

            {/* Brushed platinum-ivory satin metallic finish for ADIK */}
            <linearGradient id={`adik-metal-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="34%" stopColor="#F4F1EA" />
              <stop offset="62%" stopColor="#D6D1C5" />
              <stop offset="84%" stopColor="#E9E5DB" />
              <stop offset="100%" stopColor="#AEBAC2" />
            </linearGradient>

            {/* Delicate machined top-rim light catch for ADIK */}
            <linearGradient id={`adik-rim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0B0F14" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Sculpted Interlocking Monogram X */}
          <g className="brand-logo-x">
            {/* Lower-left tucked leg */}
            <path
              d="M 2.5 36 L 11.7 36 L 17.6 27.8 L 13.0 21.4 Z"
              fill={`url(#x-lower-${uid})`}
            />
            {/* Upper-right specular wing */}
            <path
              d="M 26.3 4 L 35.5 4 L 25.0 18.6 L 20.4 12.2 Z"
              fill={`url(#x-upper-${uid})`}
            />
            {/* Primary forward diagonal blade */}
            <path
              d="M 2.5 4 L 11.9 4 L 35.5 36 L 26.1 36 Z"
              fill={`url(#x-main-${uid})`}
            />
            {/* Specular glass-metal sheen */}
            <path
              d="M 2.5 4 L 11.9 4 L 35.5 36 L 26.1 36 Z"
              fill={`url(#x-sheen-${uid})`}
            />
            {/* Crisp leading-edge micro bevel catch */}
            <path
              d="M 3.4 4.65 L 11.55 4.65 L 22.0 18.8"
              stroke="#FFFFFF"
              strokeOpacity="0.42"
              strokeWidth="0.65"
              strokeLinecap="round"
            />
          </g>

          {/* Custom Machined Architectural ADIK Letterforms */}
          <g
            fill={`url(#adik-metal-${uid})`}
            stroke={`url(#adik-rim-${uid})`}
            strokeWidth="0.35"
            strokeLinejoin="miter"
          >
            {/* A */}
            <path d="M 38.2 36 L 48.2 12 L 54.4 12 L 64.4 36 L 58.6 36 L 51.3 17.6 L 44.0 36 Z" />
            {/* D */}
            <path
              fillRule="evenodd"
              d="M 71.0 12 L 82.4 12 C 90.6 12 95.6 16.6 95.6 24 C 95.6 31.4 90.6 36 82.4 36 L 71.0 36 Z M 76.5 16.7 L 76.5 31.3 L 82.1 31.3 C 87.3 31.3 89.9 28.8 89.9 24 C 89.9 19.2 87.3 16.7 82.1 16.7 Z"
            />
            {/* I (with signature top-left architectural chamfer) */}
            <path d="M 102.6 14.4 L 105.0 12 L 108.1 12 L 108.1 36 L 102.6 36 Z" />
            {/* K (stem + precision-notched diagonal chevron echoing X) */}
            <path d="M 116.2 12 L 121.7 12 L 121.7 36 L 116.2 36 Z" />
            <path d="M 135.4 12 L 142.6 12 L 130.9 23.5 L 143.4 36 L 136.0 36 L 123.8 23.6 Z" />
          </g>

          {/* Floating teal-cyan inlaid prism crossbar inside A */}
          <path
            d="M 48.78 27.6 L 53.82 27.6 L 55.32 31.4 L 47.28 31.4 Z"
            fill={`url(#a-inlay-${uid})`}
            className="brand-logo-inlay"
          />
        </svg>
      </span>
    );
  }

  const firstChar = brandName.charAt(0);
  const restChars = brandName.slice(1);

  const xSizeClass =
    variant === 'navbar'
      ? 'text-[28px] min-[900px]:text-[34px]'
      : 'text-[29px]';

  const restSizeClass =
    variant === 'navbar'
      ? 'text-[22px] min-[900px]:text-[27px]'
      : 'text-[23px]';

  return (
    <span
      className="font-display inline-flex shrink-0 items-baseline whitespace-nowrap font-extrabold uppercase leading-none tracking-[0.04em] select-none"
      aria-label={brandName}
    >
      <span className={`brand-x-glossy ${xSizeClass}`}>{firstChar}</span>
      {restChars && (
        <span className={`brand-ivory-metallic ${restSizeClass}`}>{restChars}</span>
      )}
    </span>
  );
}
