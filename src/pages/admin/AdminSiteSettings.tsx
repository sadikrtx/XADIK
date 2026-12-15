import { Image as ImageIcon, Loader2, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import { getSiteSettingsFresh, saveSiteSettings } from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import {
  DEFAULT_SITE_SETTINGS,
  isValidGaMeasurementId,
  type SiteSettings,
  type SocialPlatform,
} from '../../types/settings';
import { adminInputClass, adminLabelClass } from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminSiteSettingsProps {
  mediaItems: MediaItem[];
  onToast: (message: string) => void;
}

const SOCIAL_FIELDS: { key: SocialPlatform; label: string; placeholder: string }[] = [
  { key: 'whatsapp', label: 'WhatsApp URL', placeholder: 'https://wa.me/8801XXXXXXXXX' },
  { key: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/...' },
  { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@...' },
  { key: 'tiktok', label: 'TikTok URL', placeholder: 'https://tiktok.com/@...' },
  { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...' },
  { key: 'github', label: 'GitHub URL', placeholder: 'https://github.com/...' },
];

function UrlPreview({ url, alt }: { url?: string; alt: string }) {
  const safe = sanitizeExternalUrl(url);
  if (!safe) return null;
  return (
    <div className="mt-2 h-16 w-16 overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#0B0F14]">
      <img
        src={safe}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function AdminSiteSettings({ mediaItems, onToast }: AdminSiteSettingsProps) {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'siteLogoUrl' | 'heroPhotoUrl' | 'aboutPhotoUrl' | null>(
    null
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getSiteSettingsFresh()
      .then((fresh) => {
        if (!active) return;
        setForm(fresh);
      })
      .catch(() => {
        // Fallback already in state
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const trimmedGaId = (form.googleAnalyticsId ?? '').trim().toUpperCase();
  const gaIdInvalid = trimmedGaId.length > 0 && !isValidGaMeasurementId(trimmedGaId);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (gaIdInvalid) {
      onToast('সঠিক Google Analytics ID দিন (যেমন G-XXXXXXXXXX) অথবা খালি রাখুন');
      return;
    }
    setSaving(true);
    try {
      const fresh = await saveSiteSettings({
        ...form,
        googleAnalyticsId: trimmedGaId,
      });
      setForm(fresh);
      onToast('সেভ হয়েছে');
    } catch {
      onToast('সেভ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-12 text-[14px] text-[#9AA7B0]">
        <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
        <span>সাইট সেটিংস লোড হচ্ছে…</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-28 min-[900px]:pb-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">সাইট সেটিংস</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          ব্র্যান্ড, হিরো, পরিসংখ্যান, আমার সম্পর্কে, যোগাযোগ ও ফুটারের লাইভ তথ্য আপডেট করুন
        </p>
      </div>

      {/* Brand Group */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">ব্র্যান্ড</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="site-name" className={adminLabelClass}>
              সাইটের নাম (siteName)
            </label>
            <input
              id="site-name"
              type="text"
              required
              value={form.siteName}
              onChange={(e) => setForm((p) => ({ ...p, siteName: e.target.value }))}
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="site-logo-url" className={adminLabelClass}>
              লোগো ইমেজ URL (খালি রাখলে XADIK ওয়ার্ডমার্ক দেখাবে)
            </label>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                id="site-logo-url"
                type="url"
                value={form.siteLogoUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, siteLogoUrl: e.target.value }))}
                placeholder="https://..."
                className={`${adminInputClass} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => setMediaTarget('siteLogoUrl')}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>মিডিয়া থেকে বেছে নিন</span>
              </button>
            </div>
            <UrlPreview url={form.siteLogoUrl} alt="লোগো প্রিভিউ" />
          </div>
        </div>
      </section>

      {/* Hero Group */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">হিরো সেকশন</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hero-badge-bn" className={adminLabelClass}>
              ব্যাজ (বাংলা)
            </label>
            <input
              id="hero-badge-bn"
              type="text"
              value={form.heroBadge.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroBadge: { ...p.heroBadge, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="hero-badge-en" className={adminLabelClass}>
              Badge (English)
            </label>
            <input
              id="hero-badge-en"
              type="text"
              value={form.heroBadge.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroBadge: { ...p.heroBadge, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="hero-titlea-bn" className={adminLabelClass}>
              শিরোনাম অংশ ১ (বাংলা)
            </label>
            <input
              id="hero-titlea-bn"
              type="text"
              value={form.heroTitleA.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroTitleA: { ...p.heroTitleA, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="hero-titlea-en" className={adminLabelClass}>
              Headline Part 1 (English)
            </label>
            <input
              id="hero-titlea-en"
              type="text"
              value={form.heroTitleA.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroTitleA: { ...p.heroTitleA, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="hero-accent-bn" className={adminLabelClass}>
              হাইলাইট শব্দ (বাংলা)
            </label>
            <input
              id="hero-accent-bn"
              type="text"
              value={form.heroTitleAccent.bn}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  heroTitleAccent: { ...p.heroTitleAccent, bn: e.target.value },
                }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="hero-accent-en" className={adminLabelClass}>
              Highlight Words (English)
            </label>
            <input
              id="hero-accent-en"
              type="text"
              value={form.heroTitleAccent.en}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  heroTitleAccent: { ...p.heroTitleAccent, en: e.target.value },
                }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="hero-sub-bn" className={adminLabelClass}>
              সাবটাইটেল (বাংলা)
            </label>
            <textarea
              id="hero-sub-bn"
              rows={3}
              value={form.heroSubtitle.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroSubtitle: { ...p.heroSubtitle, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="hero-sub-en" className={adminLabelClass}>
              Subtitle (English)
            </label>
            <textarea
              id="hero-sub-en"
              rows={3}
              value={form.heroSubtitle.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroSubtitle: { ...p.heroSubtitle, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="hero-photo-url" className={adminLabelClass}>
              হিরো ছবির URL (খালি রাখলে ডিফল্ট ছবি দেখাবে)
            </label>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                id="hero-photo-url"
                type="url"
                value={form.heroPhotoUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, heroPhotoUrl: e.target.value }))}
                placeholder="https://..."
                className={`${adminInputClass} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => setMediaTarget('heroPhotoUrl')}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>মিডিয়া থেকে বেছে নিন</span>
              </button>
            </div>
            <UrlPreview url={form.heroPhotoUrl} alt="হিরো ছবি প্রিভিউ" />
          </div>
        </div>
      </section>

      {/* Stats (4 rows) */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
          পরিসংখ্যান (Stats)
        </h2>
        <div className="mt-4 space-y-3">
          {form.stats.map((stat, idx) => (
            <div
              key={idx}
              className="grid grid-cols-2 gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-3.5 sm:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-[12px] text-[#9AA7B0]">সংখ্যা #{idx + 1}</label>
                <input
                  type="number"
                  min={0}
                  value={stat.value}
                  onChange={(e) => {
                    const val = Number(e.target.value || 0);
                    setForm((p) => {
                      const next = [...p.stats];
                      next[idx] = { ...next[idx], value: Number.isFinite(val) ? val : 0 };
                      return { ...p, stats: next };
                    });
                  }}
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#9AA7B0]">সাফিক্স (+/%)</label>
                <input
                  type="text"
                  value={stat.suffix}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => {
                      const next = [...p.stats];
                      next[idx] = { ...next[idx], suffix: val };
                      return { ...p, stats: next };
                    });
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#9AA7B0]">লেবেল (বাংলা)</label>
                <input
                  type="text"
                  value={stat.labelBn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => {
                      const next = [...p.stats];
                      next[idx] = { ...next[idx], labelBn: val };
                      return { ...p, stats: next };
                    });
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#9AA7B0]">Label (EN)</label>
                <input
                  type="text"
                  value={stat.labelEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => {
                      const next = [...p.stats];
                      next[idx] = { ...next[idx], labelEn: val };
                      return { ...p, stats: next };
                    });
                  }}
                  className={adminInputClass}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About Group */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">আমার সম্পর্কে</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="about-title-bn" className={adminLabelClass}>
              শিরোনাম (বাংলা)
            </label>
            <input
              id="about-title-bn"
              type="text"
              value={form.aboutTitle.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, aboutTitle: { ...p.aboutTitle, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="about-title-en" className={adminLabelClass}>
              Title (English)
            </label>
            <input
              id="about-title-en"
              type="text"
              value={form.aboutTitle.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, aboutTitle: { ...p.aboutTitle, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="about-text-bn" className={adminLabelClass}>
              বিবরণ (বাংলা)
            </label>
            <textarea
              id="about-text-bn"
              rows={4}
              value={form.aboutText.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, aboutText: { ...p.aboutText, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="about-text-en" className={adminLabelClass}>
              Text (English)
            </label>
            <textarea
              id="about-text-en"
              rows={4}
              value={form.aboutText.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, aboutText: { ...p.aboutText, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="about-photo-url" className={adminLabelClass}>
              About ছবির URL (খালি রাখলে ডিফল্ট ছবি দেখাবে)
            </label>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                id="about-photo-url"
                type="url"
                value={form.aboutPhotoUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, aboutPhotoUrl: e.target.value }))}
                placeholder="https://..."
                className={`${adminInputClass} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => setMediaTarget('aboutPhotoUrl')}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>মিডিয়া থেকে বেছে নিন</span>
              </button>
            </div>
            <UrlPreview url={form.aboutPhotoUrl} alt="About ছবি প্রিভিউ" />
          </div>
        </div>
      </section>

      {/* Contact & Socials */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">যোগাযোগ ও সোশ্যাল</h2>
          <span className="text-[12px] text-[#9AA7B0]">খালি রাখলে আইকন দেখাবে না</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-phone" className={adminLabelClass}>
              ফোন নম্বর
            </label>
            <input
              id="contact-phone"
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="contact-email" className={adminLabelClass}>
              ইমেইল (ঐচ্ছিক)
            </label>
            <input
              id="contact-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
              className={adminInputClass}
            />
          </div>

          {SOCIAL_FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={`social-${field.key}`} className={adminLabelClass}>
                {field.label}
              </label>
              <input
                id={`social-${field.key}`}
                type="url"
                value={form.socials[field.key]}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    socials: { ...p.socials, [field.key]: e.target.value },
                  }))
                }
                placeholder={field.placeholder}
                className={adminInputClass}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">ফুটার</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="footer-bn" className={adminLabelClass}>
              ফুটার পরিচিতি (বাংলা)
            </label>
            <textarea
              id="footer-bn"
              rows={2}
              value={form.footerAbout.bn}
              onChange={(e) =>
                setForm((p) => ({ ...p, footerAbout: { ...p.footerAbout, bn: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="footer-en" className={adminLabelClass}>
              Footer About (English)
            </label>
            <textarea
              id="footer-en"
              rows={2}
              value={form.footerAbout.en}
              onChange={(e) =>
                setForm((p) => ({ ...p, footerAbout: { ...p.footerAbout, en: e.target.value } }))
              }
              className={adminInputClass}
            />
          </div>
        </div>
      </section>

      {/* Optional Real Google Analytics (GA4) */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
            Google Analytics (ঐচ্ছিক)
          </h2>
          <span className="text-[12px] text-[#9AA7B0]">
            খালি রাখলে কোনো ট্র্যাকিং স্ক্রিপ্ট লোড হবে না
          </span>
        </div>

        <div className="mt-4 max-w-md">
          <label htmlFor="site-ga-id" className={adminLabelClass}>
            Google Analytics ID (Measurement ID)
          </label>
          <input
            id="site-ga-id"
            type="text"
            value={form.googleAnalyticsId ?? ''}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                googleAnalyticsId: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
              }))
            }
            placeholder="G-XXXXXXXXXX"
            aria-invalid={gaIdInvalid}
            className={`${adminInputClass} font-mono uppercase ${
              gaIdInvalid ? 'border-[#F87171]/70' : ''
            }`}
          />
          {gaIdInvalid ? (
            <p role="alert" className="mt-1.5 text-[12px] text-[#F87171]">
              সঠিক ফরম্যাট: G-XXXXXXXXXX (উদাহরণ: G-ABC1234567) অথবা সম্পূর্ণ খালি রাখুন।
            </p>
          ) : (
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#9AA7B0]">
              শুধু পাবলিক পেজে লোড হবে। /admin এবং চেকআউট পেমেন্ট প্যানেলে এটি কখনোই চালু হয় না।
            </p>
          )}
        </div>
      </section>

      {/* Single Save Button (sticky on mobile) */}
      <div className="fixed right-0 bottom-[64px] left-0 z-30 border-t border-white/[0.08] bg-[#12181F]/95 px-4 py-3 backdrop-blur-md min-[900px]:static min-[900px]:border-0 min-[900px]:bg-transparent min-[900px]:p-0">
        <button
          type="submit"
          disabled={saving}
          className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-7 py-2.5 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] disabled:opacity-70 min-[900px]:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>সেভ হচ্ছে…</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>সেভ করুন</span>
            </>
          )}
        </button>
      </div>
      <MediaPickerModal
        open={mediaTarget !== null}
        items={mediaItems}
        onSelect={(pickedUrl) => {
          if (!mediaTarget) return;
          setForm((prev) => ({ ...prev, [mediaTarget]: pickedUrl }));
        }}
        onClose={() => setMediaTarget(null)}
      />
    </form>
  );
}
