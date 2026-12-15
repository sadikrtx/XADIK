import type { JSX } from 'react';
import type { SocialLinks, SocialPlatform } from '../types/settings';

interface IconProps {
  className?: string;
}

export function WhatsAppIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.031 2C6.504 2 2.008 6.495 2.008 12.022c0 1.766.462 3.49 1.339 5.01L2 22l5.098-1.336a9.97 9.97 0 0 0 4.933 1.298h.004c5.526 0 10.022-4.496 10.024-10.023A9.96 9.96 0 0 0 19.124 4.93 9.956 9.956 0 0 0 12.031 2Zm5.847 14.165c-.246.693-1.434 1.326-1.99 1.409-.51.076-1.155.108-1.864-.117-.43-.136-.982-.319-1.69-.624-2.974-1.284-4.916-4.294-5.064-4.492-.148-.198-1.209-1.608-1.209-3.068s.764-2.177 1.036-2.474c.271-.296.592-.371.79-.371.197 0 .394.002.567.01.182.009.426-.069.666.508.246.593.838 2.049.912 2.198.074.148.123.321.024.519-.098.198-.148.321-.296.494-.148.173-.312.386-.444.518-.148.148-.303.309-.13.606.173.297.768 1.268 1.65 2.054 1.133 1.01 2.088 1.324 2.384 1.472.296.148.469.123.642-.074.173-.198.74-.865.938-1.161.197-.297.395-.247.666-.148.272.099 1.727.815 2.023.963.296.148.493.222.567.346.074.124.074.716-.172 1.41Z" />
    </svg>
  );
}

export function FacebookIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8.25h2.77l.415-3.22H13.5V8.475c0-.932.259-1.568 1.595-1.568h1.703V4.027A22.84 22.84 0 0 0 14.316 3.9c-2.456 0-4.137 1.499-4.137 4.252v2.378H7.396v3.22h2.783V22h3.321Z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.743l-.002-.001.002.001a2.895 2.895 0 0 1 3.183-4.51v-3.5a6.329 6.329 0 0 0-5.394 10.692 6.33 6.33 0 0 0 10.857-4.424V8.687a8.182 8.182 0 0 0 4.773 1.526V6.79a4.831 4.831 0 0 1-1.003-.104Z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125ZM7.119 20.452H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
    </svg>
  );
}

function GitHubIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const SOCIAL_META: Record<
  SocialPlatform,
  { label: string; Icon: (props: IconProps) => JSX.Element }
> = {
  facebook: { label: 'Facebook', Icon: FacebookIcon },
  whatsapp: { label: 'WhatsApp', Icon: WhatsAppIcon },
  youtube: { label: 'YouTube', Icon: YouTubeIcon },
  tiktok: { label: 'TikTok', Icon: TikTokIcon },
  linkedin: { label: 'LinkedIn', Icon: LinkedInIcon },
  github: { label: 'GitHub', Icon: GitHubIcon },
};

const PLATFORM_ORDER: SocialPlatform[] = [
  'facebook',
  'whatsapp',
  'youtube',
  'tiktok',
  'linkedin',
  'github',
];

export function sanitizeExternalUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface SocialRowProps {
  socials: SocialLinks;
  className?: string;
}

export function SocialRow({ socials, className = '' }: SocialRowProps) {
  const activeItems = PLATFORM_ORDER.map((platform) => ({
    platform,
    url: sanitizeExternalUrl(socials[platform]),
  })).filter((item): item is { platform: SocialPlatform; url: string } => Boolean(item.url));

  if (activeItems.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-3.5 ${className}`} aria-label="Social links">
      {activeItems.map(({ platform, url }) => {
        const { label, Icon } = SOCIAL_META[platform];
        return (
          <a
            key={platform}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.06] bg-[#12181F] text-[#9AA7B0] transition-colors duration-200 hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <Icon className="h-5 w-5" />
          </a>
        );
      })}
    </div>
  );
}
