import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { sanitizeExternalUrl, SocialRow } from '../../components/SocialIcons';
import { getSiteSettingsFresh, saveSiteSettings } from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import {
  DEFAULT_FIRST_ORDER_COUPON_SETTINGS,
  DEFAULT_QUOTE_SETTINGS,
  DEFAULT_REFERRAL_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  hasCustomQuotePricing,
  isValidGaMeasurementId,
  normalizeFirstOrderCouponSettings,
  normalizeQuoteSettings,
  normalizeReferralSettings,
  type QuoteFeatureOption,
  type QuoteProjectType,
  type ServicePackage,
  type SiteSettings,
  type SocialPlatform,
} from '../../types/settings';
import {
  DEFAULT_RENEWAL_SETTINGS,
  normalizeRenewalSettings,
} from '../../types/portal';
import { normalizeMetricsVisibilityConfig } from '../../types/proofAndUpdates';
import { normalizePushConfig } from '../../types/brandSeoAnalytics';
import { AdminSecurityCard } from './AdminSecurityCard';
import {
  AdminDirtyBar,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

type SettingsSectionId =
  | 'brand'
  | 'hero'
  | 'stats'
  | 'about'
  | 'contact'
  | 'footer'
  | 'packages'
  | 'proof-tools'
  | 'ai-chat'
  | 'quote-settings'
  | 'renewal-channels'
  | 'referral-settings'
  | 'blog-nav'
  | 'refund'
  | 'analytics'
  | 'push'
  | 'backup'
  | 'security';

const SECTION_STORAGE_KEY = 'xadik_admin_settings_section';

const VALID_SECTIONS: SettingsSectionId[] = [
  'brand',
  'hero',
  'stats',
  'about',
  'contact',
  'footer',
  'packages',
  'proof-tools',
  'ai-chat',
  'quote-settings',
  'renewal-channels',
  'referral-settings',
  'blog-nav',
  'refund',
  'analytics',
  'push',
  'backup',
  'security',
];

const SECTION_META: Array<{ id: SettingsSectionId; label: string; subtitle: string }> = [
  { id: 'brand', label: 'ব্র্যান্ড ও মেটা', subtitle: 'সাইটের নাম, লোগো, ফ্যাভিকন, OG ছবি ও মেইনটেন্যান্স' },
  { id: 'hero', label: 'হিরো সেকশন', subtitle: 'ব্যাজ, শিরোনাম, সাবটাইটেল ও হিরো ছবি' },
  { id: 'stats', label: 'পরিসংখ্যান (Stats)', subtitle: 'হোম পেজের ৪টি পরিসংখ্যান সারি' },
  { id: 'about', label: 'আমার সম্পর্কে', subtitle: 'পরিচিতি শিরোনাম, বিবরণ ও ছবি' },
  { id: 'contact', label: 'যোগাযোগ ও সোশ্যাল', subtitle: 'ফোন, ইমেইল ও সোশ্যাল প্রোফাইল লিংক' },
  { id: 'footer', label: 'ফুটার', subtitle: 'বাংলা ও ইংরেজি ফুটার পরিচিতি' },
  { id: 'packages', label: 'সার্ভিস প্যাকেজ', subtitle: 'কাস্টম সার্ভিস প্যাকেজ ও মূল্য' },
  { id: 'proof-tools', label: 'ভয়েস ডেমো ও ক্যালকুলেটর', subtitle: 'Xona ভয়েস ডেমো URL এবং ROI ক্যালকুলেটর সেটিংস' },
  { id: 'ai-chat', label: 'AI চ্যাট', subtitle: 'XADIK AI চ্যাট এন্ডপয়েন্ট ও পাবলিক উইজেট কী' },
  { id: 'quote-settings', label: 'কোট সেটিংস', subtitle: 'প্রজেক্ট বেস দাম, অ্যাড-অন ফিচার ও জরুরি মাল্টিপ্লায়ার' },
  { id: 'renewal-channels', label: 'রিনিউয়াল চ্যানেল', subtitle: 'WhatsApp কিউ, SMS (SendX) ও Email রিমাইন্ডার' },
  { id: 'referral-settings', label: 'রেফারেল ও অ্যাফিলিয়েট', subtitle: 'কমিশন হার, বায়ার ডিসকাউন্ট ও মিনিমাম পেআউট' },
  { id: 'blog-nav', label: 'ব্লগ নেভিগেশন', subtitle: 'নেভবারে ব্লগ লিংক প্রদর্শন' },
  { id: 'refund', label: 'রিফান্ড পলিসি', subtitle: '/refund-policy পেজের নিয়মাবলী' },
  { id: 'analytics', label: 'Google Analytics', subtitle: 'ঐচ্ছিক GA4 Measurement ID' },
  { id: 'push', label: 'ওয়েব পুশ নোটিফিকেশন', subtitle: 'VAPID পাবলিক কী ও পোর্টাল পুশ অপ্ট-ইন গেট' },
  { id: 'backup', label: 'ব্যাকআপ ও ইমপোর্ট', subtitle: 'JSON এক্সপোর্ট, রিমাইন্ডার ও পুনরুদ্ধার' },
  { id: 'security', label: 'অ্যাকাউন্ট সুরক্ষা', subtitle: 'পাসওয়ার্ড ও ২-ধাপ সুরক্ষা (2FA)' },
];

const QUOTE_BASE_FIELDS: Array<{ key: QuoteProjectType; label: string }> = [
  { key: 'website', label: 'ওয়েবসাইট বেস দাম (৳)' },
  { key: 'ecommerce', label: 'ই-কমার্স বেস দাম (৳)' },
  { key: 'app', label: 'অ্যাপ বেস দাম (৳)' },
  { key: 'ai-chatbot', label: 'AI চ্যাটবট বেস দাম (৳)' },
  { key: 'other', label: 'অন্য প্রজেক্ট বেস দাম (৳)' },
];

interface AdminSiteSettingsProps {
  user: User | null;
  securityRevision: number;
  onSecurityUpdated: () => Promise<void>;
  mediaItems: MediaItem[];
  focusSection?: string | null;
  onConsumeFocusSection?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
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

function SettingsAccordion({
  id,
  title,
  subtitle,
  badge,
  open,
  onToggle,
  children,
}: {
  id: SettingsSectionId;
  title: string;
  subtitle: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section
      id={`settings-sec-${id}`}
      className="scroll-mt-4 rounded-[20px] border border-white/[0.06] bg-[#12181F]"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">{title}</h2>
            {badge && (
              <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0] tabular-nums">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-[#9AA7B0]">{subtitle}</p>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9AA7B0] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#2DD4BF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && <div className="border-t border-white/[0.06] px-5 pt-4 pb-5">{children}</div>}
    </section>
  );
}

export function AdminSiteSettings({
  user,
  securityRevision,
  onSecurityUpdated,
  mediaItems,
  focusSection,
  onConsumeFocusSection,
  onDirtyChange,
  onToast,
}: AdminSiteSettingsProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(
    JSON.stringify(DEFAULT_SITE_SETTINGS)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quoteEditUnlocked, setQuoteEditUnlocked] = useState(false);

  const [openSection, setOpenSection] = useState<SettingsSectionId | null>(() => {
    try {
      const saved = window.sessionStorage.getItem(SECTION_STORAGE_KEY);
      if (saved && VALID_SECTIONS.includes(saved as SettingsSectionId)) {
        return saved as SettingsSectionId;
      }
    } catch {
      // Ignore storage restrictions
    }
    return null;
  });

  const [mediaTarget, setMediaTarget] = useState<
    'siteLogoUrl' | 'heroPhotoUrl' | 'aboutPhotoUrl' | 'faviconUrl' | 'ogImageUrl' | null
  >(null);

  const [confirmMaintenance, setConfirmMaintenance] = useState(false);
  const [pendingImport, setPendingImport] = useState<SiteSettings | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getSiteSettingsFresh()
      .then((fresh) => {
        if (!active) return;
        setForm(fresh);
        setSavedSnapshot(JSON.stringify(fresh));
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

  // Deep-link section focus from Dashboard checklist / Analytics / Blog banner
  useEffect(() => {
    if (!focusSection) return;
    if (VALID_SECTIONS.includes(focusSection as SettingsSectionId)) {
      const target = focusSection as SettingsSectionId;
      setOpenSection(target);
      try {
        window.sessionStorage.setItem(SECTION_STORAGE_KEY, target);
      } catch {
        // Ignore storage restrictions
      }
      window.setTimeout(() => {
        document.getElementById(`settings-sec-${target}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
    onConsumeFocusSection?.();
  }, [focusSection, onConsumeFocusSection]);

  const selectSection = (id: SettingsSectionId, allowCollapse = false) => {
    setOpenSection((prev) => {
      const next = allowCollapse && prev === id ? null : id;
      try {
        if (next) {
          window.sessionStorage.setItem(SECTION_STORAGE_KEY, next);
        } else {
          window.sessionStorage.removeItem(SECTION_STORAGE_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
    if (!allowCollapse) {
      window.setTimeout(() => {
        document.getElementById(`settings-sec-${id}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 40);
    }
  };

  const dirty = useMemo(() => {
    if (loading) return false;
    return JSON.stringify(form) !== savedSnapshot;
  }, [form, savedSnapshot, loading]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const trimmedGaId = (form.googleAnalyticsId ?? '').trim().toUpperCase();
  const gaIdInvalid = trimmedGaId.length > 0 && !isValidGaMeasurementId(trimmedGaId);
  const siteNameInvalid = !form.siteName.trim();

  // Real completion meters per section
  const completionMeters = useMemo<Record<SettingsSectionId, string>>(() => {
    const brandDone = [
      Boolean(form.siteName.trim()),
      Boolean(form.siteLogoUrl?.trim()),
      Boolean(form.faviconUrl?.trim()),
      Boolean(form.ogImageUrl?.trim()),
    ].filter(Boolean).length;

    const heroDone = [
      Boolean(form.heroBadge.bn.trim()),
      Boolean(form.heroTitleA.bn.trim()),
      Boolean(form.heroSubtitle.bn.trim()),
      Boolean(form.heroPhotoUrl?.trim()),
    ].filter(Boolean).length;

    const statsDone = form.stats.filter((s) => s.labelBn.trim() || s.labelEn.trim()).length;

    const aboutDone = [
      Boolean(form.aboutTitle.bn.trim()),
      Boolean(form.aboutText.bn.trim()),
      Boolean(form.aboutPhotoUrl?.trim()),
    ].filter(Boolean).length;

    const socialFilled = Object.values(form.socials).filter((v) =>
      Boolean(sanitizeExternalUrl(v))
    ).length;
    const contactDone =
      (form.contactPhone.trim() ? 1 : 0) + (form.contactEmail.trim() ? 1 : 0) + socialFilled;

    const footerDone = [
      Boolean(form.footerAbout.bn.trim()),
      Boolean(form.footerAbout.en.trim()),
    ].filter(Boolean).length;

    const pkgCount = (form.servicePackages ?? []).length;
    const refundDone =
      ((form.refundPolicyBn ?? '').trim() ? 1 : 0) + ((form.refundPolicyEn ?? '').trim() ? 1 : 0);

    const proofToolsDone = [
      Boolean((form.voiceDemoUrl ?? '').trim()),
      Number(form.calcHourlyValue ?? 0) > 0,
      Number(form.calcAiAutomationPercent ?? 0) > 0,
    ].filter(Boolean).length;

    const quoteConfig = normalizeQuoteSettings(form.quoteSettings);
    const quotePricedCount =
      Object.values(quoteConfig.basePrices).filter((v) => v > 0).length +
      quoteConfig.features.filter((f) => f.price > 0).length;

    const renewalConfig = normalizeRenewalSettings(form.renewalSettings);
    const renewalActiveChannels = [
      renewalConfig.whatsappManualEnabled,
      renewalConfig.smsEnabled && Boolean(renewalConfig.smsEndpoint),
      renewalConfig.emailEnabled && Boolean(renewalConfig.emailEndpoint),
    ].filter(Boolean).length;

    const refConfig = normalizeReferralSettings(form.referralSettings);
    const refConfigured =
      refConfig.enabled &&
      (refConfig.defaultCommissionValue > 0 ||
        Object.values(refConfig.categoryCommissions).some((r) => r.value > 0) ||
        (refConfig.buyerDiscountType !== 'none' && refConfig.buyerDiscountValue > 0));

    return {
      brand: `${brandDone}/4 পূরণ`,
      hero: `${heroDone}/4 পূরণ`,
      stats: `${statsDone}/${form.stats.length} পূরণ`,
      about: `${aboutDone}/3 পূরণ`,
      contact: `${contactDone}/8 পূরণ`,
      footer: `${footerDone}/2 পূরণ`,
      packages: `${pkgCount}টি প্যাকেজ`,
      'proof-tools': proofToolsDone > 0 ? `${proofToolsDone}/3 সেট` : 'ঐচ্ছিক',
      'ai-chat': (form.aiChatEndpoint ?? '').trim() ? 'যুক্ত আছে' : 'FAQ মোড',
      'quote-settings': quotePricedCount > 0 ? `${quotePricedCount} দাম সেট` : 'WhatsApp মোড',
      'renewal-channels': `${renewalActiveChannels}/3 সক্রিয়`,
      'referral-settings': !refConfig.enabled ? 'বন্ধ' : refConfigured ? 'হার সেট আছে' : 'ট্র্যাকিং অনলি',
      'blog-nav': form.showBlogInNav ? 'টপ নেভ চালু' : 'শুধু ফুটার',
      refund: refundDone > 0 ? `${refundDone}/2 ভাষা` : 'ডিফল্ট চালু',
      analytics: trimmedGaId && !gaIdInvalid ? 'যুক্ত আছে' : 'যুক্ত নয়',
      push:
        form.pushConfig?.enabled && form.pushConfig?.vapidPublicKey?.trim() ? 'চালু' : 'নিষ্ক্রিয়',
      backup: form.lastBackupAt ? 'ব্যাকআপ আছে' : 'JSON',
      security: 'সক্রিয়',
    };
  }, [form, trimmedGaId, gaIdInvalid]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || gaIdInvalid || siteNameInvalid) {
      if (gaIdInvalid) {
        onToast('সঠিক Google Analytics ID দিন (যেমন G-XXXXXXXXXX) অথবা খালি রাখুন');
      }
      return;
    }
    setSaving(true);
    try {
      const cleanedPackages: ServicePackage[] = (form.servicePackages ?? [])
        .map((pkg, idx) => ({
          id: pkg.id.trim() || `pkg-${idx + 1}`,
          nameBn: pkg.nameBn.trim().slice(0, 100),
          nameEn: pkg.nameEn.trim().slice(0, 100),
          startingPrice: Math.max(
            0,
            Math.min(10000000, Math.round(Number(pkg.startingPrice) || 0))
          ),
          featuresBn: pkg.featuresBn
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 10),
          featuresEn: pkg.featuresEn
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 10),
          popular: Boolean(pkg.popular),
          ctaBn: pkg.ctaBn.trim().slice(0, 80),
          ctaEn: pkg.ctaEn.trim().slice(0, 80),
        }))
        .filter((pkg) => pkg.nameBn.length > 0 || pkg.nameEn.length > 0)
        .slice(0, 6);

      const latestRemote = await getSiteSettingsFresh();
      const fresh = await saveSiteSettings({
        ...latestRemote,
        ...form,
        ...(latestRemote.storyTimeline ? { storyTimeline: latestRemote.storyTimeline } : {}),
        ...(latestRemote.storyValues ? { storyValues: latestRemote.storyValues } : {}),
        ...(latestRemote.currentFocus ? { currentFocus: latestRemote.currentFocus } : {}),
        ...(latestRemote.mediaKitBio ? { mediaKitBio: latestRemote.mediaKitBio } : {}),
        ...(latestRemote.abHeroConfig ? { abHeroConfig: latestRemote.abHeroConfig } : {}),
        faviconUrl: (form.faviconUrl ?? '').trim(),
        ogImageUrl: (form.ogImageUrl ?? '').trim(),
        maintenanceMode: Boolean(form.maintenanceMode),
        googleAnalyticsId: trimmedGaId,
        showBlogInNav: Boolean(form.showBlogInNav),
        refundPolicyBn: (form.refundPolicyBn ?? '').trim().slice(0, 8000),
        refundPolicyEn: (form.refundPolicyEn ?? '').trim().slice(0, 8000),
        servicePackages: cleanedPackages,
        voiceDemoUrl: (form.voiceDemoUrl ?? '').trim().slice(0, 1000),
        calcHourlyValue: Math.max(
          0,
          Math.min(100000, Math.round(Number(form.calcHourlyValue) || 0))
        ),
        calcAiAutomationPercent: Math.max(
          0,
          Math.min(100, Math.round(Number(form.calcAiAutomationPercent) || 0))
        ),
        aiChatEndpoint: (form.aiChatEndpoint ?? '').trim().slice(0, 1000),
        aiChatWidgetKey: (form.aiChatWidgetKey ?? '').trim().slice(0, 200),
        ...(hasCustomQuotePricing(form.quoteSettings)
          ? { quoteSettings: normalizeQuoteSettings(form.quoteSettings) }
          : {}),
        ...(typeof form.paymentProofWallEnabled === 'boolean'
          ? { paymentProofWallEnabled: form.paymentProofWallEnabled }
          : {}),
        metricsConfig: normalizeMetricsVisibilityConfig(form.metricsConfig),
        renewalSettings: normalizeRenewalSettings(form.renewalSettings),
        referralSettings: normalizeReferralSettings(form.referralSettings),
        firstOrderCouponSettings: normalizeFirstOrderCouponSettings(
          form.firstOrderCouponSettings ?? DEFAULT_FIRST_ORDER_COUPON_SETTINGS
        ),
        pushConfig: normalizePushConfig(form.pushConfig),
        backupReminderDays: Math.max(
          1,
          Math.min(90, Math.round(Number(form.backupReminderDays) || 14))
        ),
        ...(typeof form.lastBackupAt === 'number' && Number.isFinite(form.lastBackupAt)
          ? { lastBackupAt: form.lastBackupAt }
          : {}),
      });
      setForm(fresh);
      setSavedSnapshot(JSON.stringify(fresh));
      setQuoteEditUnlocked(false);
      onToast('সাইট সেটিংস সেভ হয়েছে');
    } catch {
      onToast('সেভ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = async () => {
    const nowMs = Date.now();
    const exportPayload = { ...form, lastBackupAt: nowMs };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xadik-site-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setForm((prev) => ({ ...prev, lastBackupAt: nowMs }));
    if (!dirty) {
      try {
        const latest = await getSiteSettingsFresh();
        const saved = await saveSiteSettings({ ...latest, lastBackupAt: nowMs });
        setForm(saved);
        setSavedSnapshot(JSON.stringify(saved));
      } catch {
        // Best-effort timestamp save
      }
    }
    onToast('সেটিংস ব্যাকআপ ডাউনলোড হয়েছে');
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SiteSettings>;
      if (!parsed || typeof parsed !== 'object' || typeof parsed.siteName !== 'string') {
        onToast('সঠিক XADIK সেটিংস JSON ফাইল নয়');
        return;
      }
      const merged: SiteSettings = {
        ...DEFAULT_SITE_SETTINGS,
        ...form,
        ...parsed,
        heroBadge: { ...form.heroBadge, ...(parsed.heroBadge ?? {}) },
        heroTitleA: { ...form.heroTitleA, ...(parsed.heroTitleA ?? {}) },
        heroTitleAccent: { ...form.heroTitleAccent, ...(parsed.heroTitleAccent ?? {}) },
        heroSubtitle: { ...form.heroSubtitle, ...(parsed.heroSubtitle ?? {}) },
        aboutTitle: { ...form.aboutTitle, ...(parsed.aboutTitle ?? {}) },
        aboutText: { ...form.aboutText, ...(parsed.aboutText ?? {}) },
        footerAbout: { ...form.footerAbout, ...(parsed.footerAbout ?? {}) },
        socials: { ...form.socials, ...(parsed.socials ?? {}) },
        stats: Array.isArray(parsed.stats) && parsed.stats.length > 0 ? parsed.stats : form.stats,
      };
      setPendingImport(merged);
    } catch {
      onToast('JSON ফাইল পড়া যায়নি — সঠিক ব্যাকআপ ফাইল দিন');
    }
  };

  const addServicePackage = () => {
    setForm((prev) => {
      const current = prev.servicePackages ?? [];
      if (current.length >= 6) return prev;
      const nextPkg: ServicePackage = {
        id: `pkg-${Date.now().toString(36)}`,
        nameBn: '',
        nameEn: '',
        startingPrice: 0,
        featuresBn: [],
        featuresEn: [],
        popular: false,
        ctaBn: '',
        ctaEn: '',
      };
      return { ...prev, servicePackages: [...current, nextPkg] };
    });
  };

  const updateServicePackage = (idx: number, patch: Partial<ServicePackage>) => {
    setForm((prev) => {
      const current = [...(prev.servicePackages ?? [])];
      if (!current[idx]) return prev;
      current[idx] = { ...current[idx], ...patch };
      return { ...prev, servicePackages: current };
    });
  };

  const moveServicePackage = (idx: number, dir: -1 | 1) => {
    setForm((prev) => {
      const current = [...(prev.servicePackages ?? [])];
      const target = idx + dir;
      if (target < 0 || target >= current.length) return prev;
      const [item] = current.splice(idx, 1);
      current.splice(target, 0, item);
      return { ...prev, servicePackages: current };
    });
  };

  const removeServicePackage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      servicePackages: (prev.servicePackages ?? []).filter((_, i) => i !== idx),
    }));
  };

  const savedQuoteCustom = useMemo(() => {
    try {
      const parsed = JSON.parse(savedSnapshot) as SiteSettings;
      return hasCustomQuotePricing(parsed.quoteSettings);
    } catch {
      return false;
    }
  }, [savedSnapshot]);

  const quoteInputsLocked = savedQuoteCustom && !quoteEditUnlocked;

  const currentQuoteSettings = useMemo(
    () =>
      hasCustomQuotePricing(form.quoteSettings)
        ? normalizeQuoteSettings(form.quoteSettings)
        : normalizeQuoteSettings(DEFAULT_QUOTE_SETTINGS),
    [form.quoteSettings]
  );

  const getEditableQuote = (raw?: SiteSettings['quoteSettings']) =>
    hasCustomQuotePricing(raw)
      ? normalizeQuoteSettings(raw)
      : normalizeQuoteSettings(DEFAULT_QUOTE_SETTINGS);

  const updateQuoteBasePrice = (key: QuoteProjectType, value: number) => {
    setForm((prev) => {
      const q = getEditableQuote(prev.quoteSettings);
      return {
        ...prev,
        quoteSettings: {
          ...q,
          basePrices: {
            ...q.basePrices,
            [key]: Number.isFinite(value) && value >= 0 ? Math.min(10000000, Math.round(value)) : 0,
          },
        },
      };
    });
  };

  const updateQuoteFeature = (idx: number, patch: Partial<QuoteFeatureOption>) => {
    setForm((prev) => {
      const q = getEditableQuote(prev.quoteSettings);
      const nextFeatures = [...q.features];
      if (!nextFeatures[idx]) return prev;
      nextFeatures[idx] = { ...nextFeatures[idx], ...patch };
      return {
        ...prev,
        quoteSettings: {
          ...q,
          features: nextFeatures,
        },
      };
    });
  };

  const addQuoteFeature = () => {
    setForm((prev) => {
      const q = getEditableQuote(prev.quoteSettings);
      if (q.features.length >= 12) return prev;
      return {
        ...prev,
        quoteSettings: {
          ...q,
          features: [
            ...q.features,
            {
              id: `feat-${Date.now().toString(36)}`,
              labelBn: '',
              labelEn: '',
              price: 0,
            },
          ],
        },
      };
    });
  };

  const removeQuoteFeature = (idx: number) => {
    setForm((prev) => {
      const q = getEditableQuote(prev.quoteSettings);
      return {
        ...prev,
        quoteSettings: {
          ...q,
          features: q.features.filter((_, i) => i !== idx),
        },
      };
    });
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
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">সাইট সেটিংস</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          প্রয়োজনীয় সেকশন খুলে তথ্য আপডেট করুন — পরিবর্তনের পর নিচের সেভ বাটনে ক্লিক করুন
        </p>
      </div>

      {form.maintenanceMode && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E9A426]/45 bg-[#E9A426]/12 px-4 py-3 text-[13px] text-[#E9A426]"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>মেইনটেন্যান্স মোড চালু আছে — সেভ করলে পাবলিক ভিজিটররা সতর্কবার্তা দেখবে।</span>
          </div>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, maintenanceMode: false }))}
            className="cursor-pointer rounded-[10px] border border-[#E9A426]/50 px-3 py-1 text-[12px] font-bold text-[#E9A426] hover:bg-[#E9A426]/15"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_1fr] lg:items-start">
        {/* Desktop Sticky Left Sub-Nav */}
        <aside className="hidden lg:sticky lg:top-4 lg:block">
          <nav
            aria-label="সেটিংস সেকশন"
            className="admin-no-scrollbar max-h-[82vh] space-y-1 overflow-y-auto rounded-[18px] border border-white/[0.06] bg-[#12181F] p-2"
          >
            {SECTION_META.map((sec) => {
              const active = openSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => selectSection(sec.id, false)}
                  className={`flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-[13px] transition-colors ${
                    active
                      ? 'bg-[#2DD4BF]/14 font-bold text-[#2DD4BF]'
                      : 'font-medium text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="truncate">{sec.label}</span>
                  <span className="shrink-0 text-[10.5px] opacity-80 tabular-nums">
                    {completionMeters[sec.id].split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Accordion Stack */}
        <form onSubmit={handleSave} className="min-w-0 space-y-3">
          {/* 1. Brand & Meta */}
          <SettingsAccordion
            id="brand"
            title="ব্র্যান্ড ও মেটা"
            subtitle="সাইটের নাম, লোগো, ফ্যাভিকন, শেয়ার OG ছবি ও মেইনটেন্যান্স মোড"
            badge={completionMeters.brand}
            open={openSection === 'brand'}
            onToggle={() => selectSection('brand', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="site-name" className={adminLabelClass}>
                  সাইটের নাম (siteName) *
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
                  লোগো ইমেজ URL (খালি রাখলে XADIK ওয়ার্ডমার্ক)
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
                    <span>মিডিয়া</span>
                  </button>
                </div>
                <UrlPreview url={form.siteLogoUrl} alt="লোগো প্রিভিউ" />
              </div>

              <div>
                <label htmlFor="site-favicon-url" className={adminLabelClass}>
                  ফ্যাভিকন URL (ঐচ্ছিক)
                </label>
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    id="site-favicon-url"
                    type="url"
                    value={form.faviconUrl || ''}
                    onChange={(e) => setForm((p) => ({ ...p, faviconUrl: e.target.value }))}
                    placeholder="https://.../favicon.png"
                    className={`${adminInputClass} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => setMediaTarget('faviconUrl')}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মিডিয়া</span>
                  </button>
                </div>
                <UrlPreview url={form.faviconUrl} alt="ফ্যাভিকন প্রিভিউ" />
              </div>

              <div>
                <label htmlFor="site-og-url" className={adminLabelClass}>
                  শেয়ার প্রিভিউ OG ছবি (1200×630)
                </label>
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    id="site-og-url"
                    type="url"
                    value={form.ogImageUrl || ''}
                    onChange={(e) => setForm((p) => ({ ...p, ogImageUrl: e.target.value }))}
                    placeholder="https://.../og-cover.png"
                    className={`${adminInputClass} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => setMediaTarget('ogImageUrl')}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মিডিয়া</span>
                  </button>
                </div>
                <UrlPreview url={form.ogImageUrl} alt="OG ছবি প্রিভিউ" />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-[14px] border border-white/[0.08] bg-[#0B0F14]/75 px-4 py-3.5 sm:col-span-2">
                <div>
                  <p className="text-[14px] font-bold text-[#F4F1EA]">মেইনটেন্যান্স মোড</p>
                  <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                    জরুরি আপডেটের সময় চালু করুন (অ্যাডমিন প্যানেল সবসময় সচল থাকবে)
                  </p>
                </div>
                <ToggleSwitch
                  checked={Boolean(form.maintenanceMode)}
                  onChange={(next) => {
                    if (next) {
                      setConfirmMaintenance(true);
                    } else {
                      setForm((p) => ({ ...p, maintenanceMode: false }));
                    }
                  }}
                  label="মেইনটেন্যান্স মোড"
                />
              </div>
            </div>
          </SettingsAccordion>

          {/* 2. Hero */}
          <SettingsAccordion
            id="hero"
            title="হিরো সেকশন"
            subtitle="হোম পেজের শীর্ষ ব্যাজ, শিরোনাম, সাবটাইটেল ও হিরো ছবি"
            badge={completionMeters.hero}
            open={openSection === 'hero'}
            onToggle={() => selectSection('hero', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    setForm((p) => ({
                      ...p,
                      heroSubtitle: { ...p.heroSubtitle, bn: e.target.value },
                    }))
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
                    setForm((p) => ({
                      ...p,
                      heroSubtitle: { ...p.heroSubtitle, en: e.target.value },
                    }))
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
          </SettingsAccordion>

          {/* 3. Stats */}
          <SettingsAccordion
            id="stats"
            title="পরিসংখ্যান (Stats)"
            subtitle="হোম পেজে প্রদর্শিত বাস্তব পরিসংখ্যান সারি"
            badge={completionMeters.stats}
            open={openSection === 'stats'}
            onToggle={() => selectSection('stats', true)}
          >
            <div className="space-y-4">
              {/* Live Firestore Counters Visibility Toggles */}
              <div className="rounded-[16px] border border-[#2DD4BF]/20 bg-[#0B0F14]/80 p-4">
                <p className="text-[14px] font-bold text-[#F4F1EA]">
                  হোম পেজ লাইভ কাউন্টার (Firestore রিয়েল ডেটা)
                </p>
                <p className="mt-1 text-[12px] text-[#9AA7B0]">
                  কোন কাউন্টারগুলো হোম পেজে দেখাবে তা নিয়ন্ত্রণ করুন। শূন্য সেলস কাউন্টার ডিফল্টভাবে লুকানো থাকে।
                </p>
                {(() => {
                  const cfg = normalizeMetricsVisibilityConfig(form.metricsConfig);
                  const updateCfg = (patch: Partial<typeof cfg>) =>
                    setForm((p) => ({
                      ...p,
                      metricsConfig: {
                        ...normalizeMetricsVisibilityConfig(p.metricsConfig),
                        ...patch,
                      },
                    }));
                  return (
                    <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3.5 py-2.5">
                        <span className="text-[13px] font-medium text-[#F4F1EA]">মোট অর্ডার</span>
                        <ToggleSwitch
                          checked={cfg.showTotalOrders}
                          onChange={(next) => updateCfg({ showTotalOrders: next })}
                          label="মোট অর্ডার কাউন্টার"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3.5 py-2.5">
                        <span className="text-[13px] font-medium text-[#F4F1EA]">ডেলিভারি সম্পন্ন</span>
                        <ToggleSwitch
                          checked={cfg.showDeliveredOrders}
                          onChange={(next) => updateCfg({ showDeliveredOrders: next })}
                          label="ডেলিভারি সম্পন্ন কাউন্টার"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3.5 py-2.5">
                        <span className="text-[13px] font-medium text-[#F4F1EA]">প্রোডাক্ট</span>
                        <ToggleSwitch
                          checked={cfg.showProducts}
                          onChange={(next) => updateCfg({ showProducts: next })}
                          label="প্রোডাক্ট কাউন্টার"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3.5 py-2.5">
                        <span className="text-[13px] font-medium text-[#F4F1EA]">প্রজেক্ট</span>
                        <ToggleSwitch
                          checked={cfg.showProjects}
                          onChange={(next) => updateCfg({ showProjects: next })}
                          label="প্রজেক্ট কাউন্টার"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2.5 sm:col-span-2">
                        <div>
                          <p className="text-[13px] font-semibold text-[#F4F1EA]">
                            শূন্য সেলস কাউন্টার লুকান (প্রস্তাবিত)
                          </p>
                          <p className="text-[11.5px] text-[#9AA7B0]">
                            অর্ডার বা ডেলিভারি ০ থাকলে সেই কাউন্টার লুকিয়ে রাখবে; প্রথম অর্ডারের পর স্বয়ংক্রিয়ভাবে দেখাবে।
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={cfg.hideZeroSales}
                          onChange={(next) => updateCfg({ hideZeroSales: next })}
                          label="শূন্য সেলস কাউন্টার লুকান"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3">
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
            </div>
          </SettingsAccordion>

          {/* 4. About */}
          <SettingsAccordion
            id="about"
            title="আমার সম্পর্কে"
            subtitle="হোম পেজের পরিচিতি শিরোনাম, বিবরণ ও ছবি"
            badge={completionMeters.about}
            open={openSection === 'about'}
            onToggle={() => selectSection('about', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </SettingsAccordion>

          {/* 5. Contact & Socials */}
          <SettingsAccordion
            id="contact"
            title="যোগাযোগ ও সোশ্যাল"
            subtitle="খালি রাখলে পাবলিক সাইটে কোনো ফাঁকা আইকন দেখাবে না"
            badge={completionMeters.contact}
            open={openSection === 'contact'}
            onToggle={() => selectSection('contact', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

              {SOCIAL_FIELDS.map((field) => {
                const connected = Boolean(sanitizeExternalUrl(form.socials[field.key]));
                return (
                  <div key={field.key}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor={`social-${field.key}`}
                        className="text-[13px] font-medium text-[#F4F1EA]"
                      >
                        {field.label}
                      </label>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          connected
                            ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                            : 'border border-white/[0.08] text-[#9AA7B0]/70'
                        }`}
                      >
                        {connected ? 'যুক্ত' : 'খালি'}
                      </span>
                    </div>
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
                );
              })}
            </div>

            <div className="mt-5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-4">
              <p className="text-[12px] font-medium text-[#9AA7B0]">
                লাইভ প্রিভিউ (Footer, Contact ও About-এ যেগুলো দেখাবে):
              </p>
              {form.contactEmail.trim() ||
              Object.values(form.socials).some((v) => Boolean(sanitizeExternalUrl(v))) ? (
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <SocialRow socials={form.socials} />
                  {form.contactEmail.trim() && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#12181F] px-3 py-1.5 text-[12.5px] text-[#F4F1EA]">
                      <Mail className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{form.contactEmail.trim()}</span>
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[12.5px] text-[#9AA7B0]/70">
                  কোনো সোশ্যাল লিংক বা ইমেইল দেওয়া নেই — পাবলিক সাইটে কোনো খালি আইকন দেখাবে না।
                </p>
              )}
            </div>
          </SettingsAccordion>

          {/* 6. Footer */}
          <SettingsAccordion
            id="footer"
            title="ফুটার"
            subtitle="সাইটের নিচের অংশে প্রদর্শিত সংক্ষিপ্ত পরিচিতি"
            badge={completionMeters.footer}
            open={openSection === 'footer'}
            onToggle={() => selectSection('footer', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </SettingsAccordion>

          {/* 7. Service Packages */}
          <SettingsAccordion
            id="packages"
            title="সার্ভিস প্যাকেজ (Service Packages)"
            subtitle="প্যাকেজ না থাকলে হোম পেজের এই অংশটি সম্পূর্ণ লুকানো থাকবে"
            badge={completionMeters.packages}
            open={openSection === 'packages'}
            onToggle={() => selectSection('packages', true)}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12.5px] text-[#9AA7B0]">
                দাম ০ রাখলে “আলোচনা সাপেক্ষে” দেখাবে (সর্বোচ্চ ৬টি প্যাকেজ)।
              </p>
              <button
                type="button"
                disabled={(form.servicePackages ?? []).length >= 6}
                onClick={addServicePackage}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-2 text-[12.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>নতুন প্যাকেজ যোগ করুন</span>
              </button>
            </div>

            {(form.servicePackages ?? []).length > 0 && (
              <div className="mt-4 space-y-4">
                {(form.servicePackages ?? []).map((pkg, idx) => (
                  <div
                    key={pkg.id || idx}
                    className="rounded-[16px] border border-white/[0.08] bg-[#0B0F14]/75 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                      <span className="font-display text-[14px] font-bold text-[#F4F1EA]">
                        প্যাকেজ #{idx + 1}{' '}
                        {pkg.nameBn || pkg.nameEn ? `— ${pkg.nameBn || pkg.nameEn}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <label className="mr-2 inline-flex items-center gap-2 text-[12.5px] text-[#E9A426]">
                          <ToggleSwitch
                            checked={pkg.popular}
                            onChange={(next) => updateServicePackage(idx, { popular: next })}
                            label="জনপ্রিয় ব্যাজ"
                          />
                          <span>জনপ্রিয়</span>
                        </label>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveServicePackage(idx, -1)}
                          aria-label="উপরে তুলুন"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === (form.servicePackages ?? []).length - 1}
                          onClick={() => moveServicePackage(idx, 1)}
                          aria-label="নিচে নামান"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeServicePackage(idx)}
                          aria-label="প্যাকেজ মুছুন"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#F87171]/50 hover:text-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className={adminLabelClass}>প্যাকেজের নাম (বাংলা)</label>
                        <input
                          type="text"
                          value={pkg.nameBn}
                          onChange={(e) => updateServicePackage(idx, { nameBn: e.target.value })}
                          placeholder="যেমন: স্টার্টার ওয়েবসাইট"
                          className={adminInputClass}
                        />
                      </div>
                      <div>
                        <label className={adminLabelClass}>Package Name (EN)</label>
                        <input
                          type="text"
                          value={pkg.nameEn}
                          onChange={(e) => updateServicePackage(idx, { nameEn: e.target.value })}
                          placeholder="e.g. Starter Website"
                          className={adminInputClass}
                        />
                      </div>
                      <div>
                        <label className={adminLabelClass}>শুরুর মূল্য ৳ (০ = আলোচনা সাপেক্ষে)</label>
                        <input
                          type="number"
                          min={0}
                          value={pkg.startingPrice}
                          onChange={(e) =>
                            updateServicePackage(idx, {
                              startingPrice: Math.max(0, Number(e.target.value || 0)),
                            })
                          }
                          className={`${adminInputClass} tabular-nums`}
                        />
                      </div>

                      <div>
                        <label className={adminLabelClass}>ফিচার — বাংলা (প্রতি লাইনে একটি)</label>
                        <textarea
                          rows={3}
                          value={pkg.featuresBn.join('\n')}
                          onChange={(e) =>
                            updateServicePackage(idx, { featuresBn: e.target.value.split('\n') })
                          }
                          placeholder={'মোবাইল-ফার্স্ট ডিজাইন\nঅ্যাডমিন প্যানেল'}
                          className={adminInputClass}
                        />
                      </div>
                      <div>
                        <label className={adminLabelClass}>Features — English (one per line)</label>
                        <textarea
                          rows={3}
                          value={pkg.featuresEn.join('\n')}
                          onChange={(e) =>
                            updateServicePackage(idx, { featuresEn: e.target.value.split('\n') })
                          }
                          placeholder={'Mobile-first design\nAdmin panel'}
                          className={adminInputClass}
                        />
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className={adminLabelClass}>বাটন টেক্সট (বাংলা, ঐচ্ছিক)</label>
                          <input
                            type="text"
                            value={pkg.ctaBn}
                            onChange={(e) => updateServicePackage(idx, { ctaBn: e.target.value })}
                            placeholder="প্যাকেজটি নিয়ে কথা বলুন"
                            className={adminInputClass}
                          />
                        </div>
                        <div>
                          <label className={adminLabelClass}>Button Label (EN, optional)</label>
                          <input
                            type="text"
                            value={pkg.ctaEn}
                            onChange={(e) => updateServicePackage(idx, { ctaEn: e.target.value })}
                            placeholder="Discuss This Package"
                            className={adminInputClass}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SettingsAccordion>

          {/* 7b. Voice Demo & ROI Calculator Settings */}
          <SettingsAccordion
            id="proof-tools"
            title="ভয়েস ডেমো ও ROI ক্যালকুলেটর"
            subtitle="Xona ভয়েস ডেমো এন্ডপয়েন্ট এবং ক্যালকুলেটরের ঐচ্ছিক মান — খালি বা ০ রাখলে কোনো অনুমান দেখানো হবে না"
            badge={completionMeters['proof-tools']}
            open={openSection === 'proof-tools'}
            onToggle={() => selectSection('proof-tools', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="site-voice-demo-url" className={adminLabelClass}>
                  ভয়েস ডেমো URL (Xona — https:// বা wss://)
                </label>
                <input
                  id="site-voice-demo-url"
                  type="url"
                  value={form.voiceDemoUrl ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, voiceDemoUrl: e.target.value }))}
                  placeholder="https://voice.xadik.com/session বা wss://..."
                  className={adminInputClass}
                />
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                  খালি রাখলে ভিজিটররা “ভয়েস ডেমো বুক করুন” বাটন দেখবে এবং সরাসরি ডেমো বুকিং ফর্ম খুলবে (কোনো ফেক ভয়েস চালানো হয় না)।
                </p>
              </div>

              <div>
                <label htmlFor="site-calc-hourly" className={adminLabelClass}>
                  PayVerify ঘণ্টাপ্রতি মূল্য (৳, ঐচ্ছিক)
                </label>
                <input
                  id="site-calc-hourly"
                  type="number"
                  min={0}
                  max={100000}
                  step="10"
                  value={form.calcHourlyValue ?? 0}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setForm((p) => ({
                      ...p,
                      calcHourlyValue: Number.isFinite(parsed) && parsed >= 0 ? Math.min(100000, Math.round(parsed)) : 0,
                    }));
                  }}
                  className={`${adminInputClass} tabular-nums`}
                />
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                  ০ রাখলে ক্যালকুলেটর শুধু বাঁচানো ঘণ্টা দেখাবে, কোনো টাকার অংক নয়।
                </p>
              </div>

              <div>
                <label htmlFor="site-calc-ai-pct" className={adminLabelClass}>
                  XADIK AI অটোমেশন হার (%, ঐচ্ছিক)
                </label>
                <input
                  id="site-calc-ai-pct"
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  value={form.calcAiAutomationPercent ?? 0}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setForm((p) => ({
                      ...p,
                      calcAiAutomationPercent:
                        Number.isFinite(parsed) && parsed >= 0 ? Math.min(100, Math.round(parsed)) : 0,
                    }));
                  }}
                  className={`${adminInputClass} tabular-nums`}
                />
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                  ০ রাখলে কোনো % দাবি দেখানো হবে না — শুধু সময়ের হিসাব দেখাবে।
                </p>
              </div>
            </div>
          </SettingsAccordion>

          {/* 7c. AI Chat Widget Settings */}
          <SettingsAccordion
            id="ai-chat"
            title="AI চ্যাট (XADIK AI Widget)"
            subtitle="নিজস্ব XADIK AI এন্ডপয়েন্ট যুক্ত করুন — খালি রাখলে সৎ FAQ মোডে চলবে"
            badge={completionMeters['ai-chat']}
            open={openSection === 'ai-chat'}
            onToggle={() => selectSection('ai-chat', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="site-ai-chat-endpoint" className={adminLabelClass}>
                  XADIK AI চ্যাট এন্ডপয়েন্ট URL (https://)
                </label>
                <input
                  id="site-ai-chat-endpoint"
                  type="url"
                  value={form.aiChatEndpoint ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, aiChatEndpoint: e.target.value }))}
                  placeholder="https://api.xadik.com/ai-chat"
                  className={adminInputClass}
                />
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                  খালি রাখলে উইজেটটি লাইভ Firestore ডাটা থেকে সৎ FAQ ও গাইডেড উত্তর দেখাবে (কোনো ফেক AI বা অনুমান করা দাম দেখানো হয় না)।
                </p>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="site-ai-chat-key" className={adminLabelClass}>
                  পাবলিক উইজেট কী (Public Widget Key — ঐচ্ছিক)
                </label>
                <input
                  id="site-ai-chat-key"
                  type="text"
                  value={form.aiChatWidgetKey ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, aiChatWidgetKey: e.target.value }))}
                  placeholder="wk_public_..."
                  className={`${adminInputClass} font-mono`}
                />
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                  শুধু পাবলিক উইজেট আইডি বা ডোমেইন-স্কোপড পাবলিক কী দিন। কোনো প্রাইভেট API সিক্রেট এখানে রাখবেন না — সিক্রেট সবসময় আপনার সার্ভারেই থাকবে।
                </p>
              </div>
            </div>
          </SettingsAccordion>

          {/* 7d. Instant Quote Builder Settings */}
          <SettingsAccordion
            id="quote-settings"
            title="কোট সেটিংস (Instant Quote Builder)"
            subtitle="হোম পেজের “আপনার প্রজেক্টের দাম জানুন” উইজার্ডের বেস দাম, ফিচার অ্যাড-অন ও জরুরি মাল্টিপ্লায়ার"
            badge={completionMeters['quote-settings']}
            open={openSection === 'quote-settings'}
            onToggle={() => selectSection('quote-settings', true)}
          >
            <div className="space-y-5">
              {!savedQuoteCustom ? (
                <div className="flex items-start gap-2.5 rounded-[14px] border border-[#E9A426]/40 bg-[#E9A426]/10 px-4 py-3 text-[12.5px] leading-relaxed text-[#F4F1EA]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[#E9A426]">
                      placeholder, change করুন — নিচের দামগুলো শুধু উদাহরণ
                    </p>
                    <p className="mt-0.5 text-[#F4F1EA]/85">
                      আপনার আসল বেস দাম, ফিচার দাম ও জরুরি মাল্টিপ্লায়ার বসিয়ে Save করুন। সেভ করার পর এগুলো লক হয়ে যাবে (চাইলে Edit চাপিয়ে আবার বদলাতে পারবেন)।
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.08] px-4 py-2.5">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#2DD4BF]">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {quoteInputsLocked
                        ? 'আপনার সেভ করা দাম চালু ও লক করা আছে।'
                        : 'এডিট মোড চালু — পরিবর্তন করে Save করুন।'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuoteEditUnlocked((v) => !v)}
                    className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/45 bg-[#0B0F14]/80 px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{quoteInputsLocked ? 'Edit / পরিবর্তন করুন' : 'লক করুন'}</span>
                  </button>
                </div>
              )}

              <p className="text-[12.5px] leading-relaxed text-[#9AA7B0]">
                হিসাব সূত্র: আনুমানিক মোট = (বেস + অ্যাড-অন ফিচার) × মাল্টিপ্লায়ার। চূড়ান্ত দাম সবসময় আলোচনায় ঠিক হবে।
              </p>

              {/* Base Prices */}
              <div>
                <h3 className="font-display text-[13.5px] font-bold text-[#F4F1EA]">
                  ১. প্রজেক্ট টাইপ অনুযায়ী বেস দাম (৳)
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {QUOTE_BASE_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label htmlFor={`quote-base-${field.key}`} className={adminLabelClass}>
                        {field.label}
                      </label>
                      <input
                        id={`quote-base-${field.key}`}
                        type="number"
                        min={0}
                        max={10000000}
                        step="500"
                        disabled={quoteInputsLocked}
                        value={currentQuoteSettings.basePrices[field.key]}
                        onChange={(e) => updateQuoteBasePrice(field.key, Number(e.target.value || 0))}
                        className={`${adminInputClass} tabular-nums disabled:cursor-not-allowed disabled:opacity-60`}
                      />
                    </div>
                  ))}
                  <div>
                    <label htmlFor="quote-urgent-mult" className={adminLabelClass}>
                      জরুরি ডেলিভারি মাল্টিপ্লায়ার (যেমন 1.25)
                    </label>
                    <input
                      id="quote-urgent-mult"
                      type="number"
                      min={1}
                      max={5}
                      step="0.05"
                      disabled={quoteInputsLocked}
                      value={currentQuoteSettings.urgentMultiplier}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        setForm((prev) => {
                          const q = getEditableQuote(prev.quoteSettings);
                          return {
                            ...prev,
                            quoteSettings: {
                              ...q,
                              urgentMultiplier:
                                Number.isFinite(parsed) && parsed >= 1 && parsed <= 5
                                  ? Math.round(parsed * 100) / 100
                                  : 1.25,
                            },
                          };
                        });
                      }}
                      className={`${adminInputClass} tabular-nums disabled:cursor-not-allowed disabled:opacity-60`}
                    />
                  </div>
                </div>
              </div>

              {/* Feature Add-ons */}
              <div className="border-t border-white/[0.06] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-[13.5px] font-bold text-[#F4F1EA]">
                    ২. অ্যাড-অন ফিচার তালিকা (সর্বোচ্চ ১২টি)
                  </h3>
                  <button
                    type="button"
                    disabled={quoteInputsLocked || currentQuoteSettings.features.length >= 12}
                    onClick={addQuoteFeature}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3 py-1.5 text-[12px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ফিচার যোগ করুন</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {currentQuoteSettings.features.map((feat, idx) => (
                    <div
                      key={feat.id || idx}
                      className="grid grid-cols-1 items-end gap-2.5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-3 sm:grid-cols-[1fr_1fr_130px_auto]"
                    >
                      <div>
                        <label className="mb-1 block text-[11.5px] text-[#9AA7B0]">
                          ফিচার নাম (বাংলা)
                        </label>
                        <input
                          type="text"
                          disabled={quoteInputsLocked}
                          value={feat.labelBn}
                          onChange={(e) => updateQuoteFeature(idx, { labelBn: e.target.value })}
                          placeholder="যেমন: অ্যাডমিন প্যানেল"
                          className={`${adminInputClass} disabled:cursor-not-allowed disabled:opacity-60`}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-[#9AA7B0]">
                          Feature Label (EN)
                        </label>
                        <input
                          type="text"
                          disabled={quoteInputsLocked}
                          value={feat.labelEn}
                          onChange={(e) => updateQuoteFeature(idx, { labelEn: e.target.value })}
                          placeholder="e.g. Admin Panel"
                          className={`${adminInputClass} disabled:cursor-not-allowed disabled:opacity-60`}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11.5px] text-[#9AA7B0]">
                          অ্যাড-অন দাম (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10000000}
                          step="500"
                          disabled={quoteInputsLocked}
                          value={feat.price}
                          onChange={(e) =>
                            updateQuoteFeature(idx, {
                              price: Math.max(0, Math.round(Number(e.target.value || 0))),
                            })
                          }
                          className={`${adminInputClass} tabular-nums disabled:cursor-not-allowed disabled:opacity-60`}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={quoteInputsLocked}
                        onClick={() => removeQuoteFeature(idx)}
                        aria-label="ফিচার মুছুন"
                        className="inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#F87171]/50 hover:text-[#F87171] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SettingsAccordion>

          {/* 7b. Renewal Reminder Channels */}
          <SettingsAccordion
            id="renewal-channels"
            title="রিনিউয়াল রিমাইন্ডার চ্যানেল"
            subtitle="কাস্টমার রিনিউয়াল কিউ থেকে WhatsApp, SMS (SendX) ও Email নোটিফিকেশন কনফিগারেশন"
            badge={completionMeters['renewal-channels']}
            open={openSection === 'renewal-channels'}
            onToggle={() => selectSection('renewal-channels', true)}
          >
            {(() => {
              const rs = normalizeRenewalSettings(form.renewalSettings ?? DEFAULT_RENEWAL_SETTINGS);
              const updateRenewal = (patch: Partial<typeof rs>) =>
                setForm((p) => ({
                  ...p,
                  renewalSettings: {
                    ...normalizeRenewalSettings(p.renewalSettings ?? DEFAULT_RENEWAL_SETTINGS),
                    ...patch,
                  },
                }));

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4">
                    <div>
                      <p className="text-[14px] font-bold text-[#F4F1EA]">
                        WhatsApp ম্যানুয়াল রিমাইন্ডার কিউ
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                        কাস্টমার → রিনিউয়াল কিউ থেকে এক ক্লিকে প্রি-ফিলড WhatsApp রিমাইন্ডার পাঠান
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={rs.whatsappManualEnabled}
                      onChange={(next) => updateRenewal({ whatsappManualEnabled: next })}
                      label="WhatsApp ম্যানুয়াল কিউ"
                    />
                  </div>

                  <div className="space-y-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-bold text-[#F4F1EA]">
                            SMS রিমাইন্ডার (SendX)
                          </p>
                          <span className="rounded-full border border-white/[0.08] bg-[#12181F] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0]">
                            {rs.smsEnabled && rs.smsEndpoint.trim()
                              ? 'কনফিগার করা'
                              : 'কনফিগার করা নেই — কিউ অনলি'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                          নিজের SendX বা SMS গেটওয়ে ওয়ার্কার URL থাকলে যুক্ত করুন — খালি থাকলে কিউ-অনলি থাকবে
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={rs.smsEnabled}
                        onChange={(next) => updateRenewal({ smsEnabled: next })}
                        label="SMS রিমাইন্ডার"
                      />
                    </div>
                    <input
                      type="url"
                      value={rs.smsEndpoint}
                      onChange={(e) => updateRenewal({ smsEndpoint: e.target.value })}
                      placeholder="https://worker.example.com/send-sms"
                      className={adminInputClass}
                    />
                  </div>

                  <div className="space-y-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-bold text-[#F4F1EA]">
                            Email রিমাইন্ডার ও ইনভয়েস নোটিফিকেশন
                          </p>
                          <span className="rounded-full border border-white/[0.08] bg-[#12181F] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0]">
                            {rs.emailEnabled && rs.emailEndpoint.trim()
                              ? 'কনফিগার করা'
                              : 'কনফিগার করা নেই — কিউ অনলি'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                          নিজের Email অটোমেশন ওয়ার্কার URL থাকলে যুক্ত করুন — কখনো ভুয়া ইমেইল পাঠানো হয় না
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={rs.emailEnabled}
                        onChange={(next) => updateRenewal({ emailEnabled: next })}
                        label="Email রিমাইন্ডার"
                      />
                    </div>
                    <input
                      type="url"
                      value={rs.emailEndpoint}
                      onChange={(e) => updateRenewal({ emailEndpoint: e.target.value })}
                      placeholder="https://worker.example.com/send-email"
                      className={adminInputClass}
                    />
                  </div>
                </div>
              );
            })()}
          </SettingsAccordion>

          {/* 7c. Referral & Affiliate Program Settings */}
          <SettingsAccordion
            id="referral-settings"
            title="রেফারেল ও অ্যাফিলিয়েট প্রোগ্রাম"
            subtitle="কমিশন হার, বায়ার ডিসকাউন্ট, ক্যাটাগরি ওভাররাইড ও মিনিমাম পেআউট — ০ রাখলে কোনো ভুয়া হার দেখানো হবে না"
            badge={completionMeters['referral-settings']}
            open={openSection === 'referral-settings'}
            onToggle={() => selectSection('referral-settings', true)}
          >
            {(() => {
              const refCfg = normalizeReferralSettings(
                form.referralSettings ?? DEFAULT_REFERRAL_SETTINGS
              );
              const updateRef = (patch: Partial<typeof refCfg>) =>
                setForm((p) => ({
                  ...p,
                  referralSettings: {
                    ...normalizeReferralSettings(p.referralSettings ?? DEFAULT_REFERRAL_SETTINGS),
                    ...patch,
                  },
                }));

              const ownOverride = refCfg.categoryCommissions.own ?? {
                type: refCfg.defaultCommissionType,
                value: 0,
              };
              const subOverride = refCfg.categoryCommissions.subscription ?? {
                type: refCfg.defaultCommissionType,
                value: 0,
              };

              const updateCategoryRule = (
                cat: 'own' | 'subscription',
                nextType: 'percent' | 'fixed',
                nextValue: number
              ) => {
                const nextMap = { ...refCfg.categoryCommissions };
                if (nextValue <= 0) {
                  delete nextMap[cat];
                } else {
                  nextMap[cat] = { type: nextType, value: nextValue };
                }
                updateRef({ categoryCommissions: nextMap });
              };

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4">
                    <div>
                      <p className="text-[14px] font-bold text-[#F4F1EA]">
                        রেফারেল ট্র্যাকিং ও লিংক সিস্টেম
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                        বন্ধ করলে পাবলিক পেজে কমিশন/ছাড় বন্ধ থাকবে
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={refCfg.enabled}
                      onChange={(next) => updateRef({ enabled: next })}
                      label="রেফারেল প্রোগ্রাম চালু"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="ref-buyer-type" className={adminLabelClass}>
                        নতুন ক্রেতার ছাড়ের ধরন
                      </label>
                      <select
                        id="ref-buyer-type"
                        value={refCfg.buyerDiscountType}
                        onChange={(e) =>
                          updateRef({
                            buyerDiscountType:
                              e.target.value === 'percent' || e.target.value === 'fixed'
                                ? e.target.value
                                : 'none',
                          })
                        }
                        className={adminInputClass}
                      >
                        <option value="none">কোনো ছাড় নয় (০)</option>
                        <option value="percent">শতাংশ (%)</option>
                        <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ref-buyer-val" className={adminLabelClass}>
                        ক্রেতা ছাড়ের পরিমাণ
                      </label>
                      <input
                        id="ref-buyer-val"
                        type="number"
                        min={0}
                        disabled={refCfg.buyerDiscountType === 'none'}
                        value={refCfg.buyerDiscountValue}
                        onChange={(e) =>
                          updateRef({
                            buyerDiscountValue: Math.max(0, Math.round(Number(e.target.value || 0))),
                          })
                        }
                        className={`${adminInputClass} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label htmlFor="ref-min-payout" className={adminLabelClass}>
                        মিনিমাম পেআউট (৳)
                      </label>
                      <input
                        id="ref-min-payout"
                        type="number"
                        min={50}
                        max={100000}
                        value={refCfg.minPayoutAmount}
                        onChange={(e) =>
                          updateRef({
                            minPayoutAmount: Math.max(50, Math.round(Number(e.target.value || 500))),
                          })
                        }
                        className={`${adminInputClass} tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ref-comm-type" className={adminLabelClass}>
                        ডিফল্ট অ্যাফিলিয়েট কমিশনের ধরন
                      </label>
                      <select
                        id="ref-comm-type"
                        value={refCfg.defaultCommissionType}
                        onChange={(e) =>
                          updateRef({
                            defaultCommissionType:
                              e.target.value === 'fixed' ? 'fixed' : 'percent',
                          })
                        }
                        className={adminInputClass}
                      >
                        <option value="percent">শতাংশ (%)</option>
                        <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ref-comm-val" className={adminLabelClass}>
                        ডিফল্ট কমিশন হার (০ = শুধু ট্র্যাকিং)
                      </label>
                      <input
                        id="ref-comm-val"
                        type="number"
                        min={0}
                        max={refCfg.defaultCommissionType === 'percent' ? 90 : 1000000}
                        value={refCfg.defaultCommissionValue}
                        onChange={(e) =>
                          updateRef({
                            defaultCommissionValue: Math.max(
                              0,
                              Math.round(Number(e.target.value || 0))
                            ),
                          })
                        }
                        className={`${adminInputClass} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label htmlFor="ref-own-val" className={adminLabelClass}>
                        নিজস্ব প্রোডাক্ট (own) কমিশন ওভাররাইড (০ = ডিফল্ট)
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="own ক্যাটাগরি কমিশন ধরন"
                          value={ownOverride.type}
                          onChange={(e) =>
                            updateCategoryRule(
                              'own',
                              e.target.value === 'fixed' ? 'fixed' : 'percent',
                              ownOverride.value
                            )
                          }
                          className={`${adminInputClass} w-[125px]`}
                        >
                          <option value="percent">%</option>
                          <option value="fixed">৳</option>
                        </select>
                        <input
                          id="ref-own-val"
                          type="number"
                          min={0}
                          value={ownOverride.value}
                          onChange={(e) =>
                            updateCategoryRule(
                              'own',
                              ownOverride.type,
                              Math.max(0, Math.round(Number(e.target.value || 0)))
                            )
                          }
                          className={`${adminInputClass} flex-1 tabular-nums`}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ref-sub-val" className={adminLabelClass}>
                        সাবস্ক্রিপশন কমিশন ওভাররাইড (০ = ডিফল্ট)
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="subscription ক্যাটাগরি কমিশন ধরন"
                          value={subOverride.type}
                          onChange={(e) =>
                            updateCategoryRule(
                              'subscription',
                              e.target.value === 'fixed' ? 'fixed' : 'percent',
                              subOverride.value
                            )
                          }
                          className={`${adminInputClass} w-[125px]`}
                        >
                          <option value="percent">%</option>
                          <option value="fixed">৳</option>
                        </select>
                        <input
                          id="ref-sub-val"
                          type="number"
                          min={0}
                          value={subOverride.value}
                          onChange={(e) =>
                            updateCategoryRule(
                              'subscription',
                              subOverride.type,
                              Math.max(0, Math.round(Number(e.target.value || 0)))
                            )
                          }
                          className={`${adminInputClass} flex-1 tabular-nums`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </SettingsAccordion>

          {/* 8. Blog Nav */}
          <SettingsAccordion
            id="blog-nav"
            title="ব্লগ নেভিগেশন (Navbar)"
            subtitle="টপ নেভিগেশন বারে ব্লগ লিংক দেখানোর সেটিংস"
            badge={completionMeters['blog-nav']}
            open={openSection === 'blog-nav'}
            onToggle={() => selectSection('blog-nav', true)}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-xl text-[13px] leading-relaxed text-[#9AA7B0]">
                ডিফল্টভাবে ব্লগ লিংক শুধু ফুটারে থাকে (অন্তত ১টি পোস্ট প্রকাশিত থাকলে)। চালু করলে টপ নেভিগেশন বারেও দেখাবে।
              </p>
              <label className="inline-flex items-center gap-3 text-[14px] font-medium text-[#F4F1EA]">
                <ToggleSwitch
                  checked={Boolean(form.showBlogInNav)}
                  onChange={(next) => setForm((p) => ({ ...p, showBlogInNav: next }))}
                  label="নেভিগেশন বারে ব্লগ লিংক দেখান"
                />
                <span>{form.showBlogInNav ? 'টপ নেভ + ফুটার' : 'শুধু ফুটার (ডিফল্ট)'}</span>
              </label>
            </div>
          </SettingsAccordion>

          {/* 9. Refund Policy */}
          <SettingsAccordion
            id="refund"
            title="রিফান্ড ও রিপ্লেসমেন্ট পলিসি (/refund-policy)"
            subtitle="খালি রাখলে ডিফল্ট পরিষ্কার পলিসি দেখাবে"
            badge={completionMeters.refund}
            open={openSection === 'refund'}
            onToggle={() => selectSection('refund', true)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="refund-policy-bn" className={adminLabelClass}>
                  পলিসি টেক্সট (বাংলা — ঐচ্ছিক)
                </label>
                <textarea
                  id="refund-policy-bn"
                  rows={5}
                  value={form.refundPolicyBn ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, refundPolicyBn: e.target.value }))}
                  placeholder="আপনার নিজের রিফান্ড ও রিপ্লেসমেন্ট নিয়ম লিখুন..."
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="refund-policy-en" className={adminLabelClass}>
                  Refund &amp; Replacement Policy (English — optional)
                </label>
                <textarea
                  id="refund-policy-en"
                  rows={5}
                  value={form.refundPolicyEn ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, refundPolicyEn: e.target.value }))}
                  placeholder="Write your custom refund and replacement rules..."
                  className={adminInputClass}
                />
              </div>
            </div>
          </SettingsAccordion>

          {/* 10. Google Analytics */}
          <SettingsAccordion
            id="analytics"
            title="Google Analytics (ঐচ্ছিক)"
            subtitle="খালি রাখলে কোনো ট্র্যাকিং স্ক্রিপ্ট লোড হবে না"
            badge={completionMeters.analytics}
            open={openSection === 'analytics'}
            onToggle={() => selectSection('analytics', true)}
          >
            <div className="max-w-md">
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
          </SettingsAccordion>

          {/* 11. Web Push Notifications (Optional — Gated by VAPID Key) */}
          <SettingsAccordion
            id="push"
            title="ওয়েব পুশ নোটিফিকেশন (ঐচ্ছিক)"
            subtitle="VAPID কী সেট করলেই কেবল ক্লায়েন্ট পোর্টালে ব্রাউজার পুশ অপ্ট-ইন দেখাবে"
            badge={completionMeters.push}
            open={openSection === 'push'}
            onToggle={() => selectSection('push', true)}
          >
            {(() => {
              const pushCfg = form.pushConfig ?? { enabled: false, vapidPublicKey: '' };
              const updatePush = (patch: Partial<typeof pushCfg>) =>
                setForm((p) => ({
                  ...p,
                  pushConfig: {
                    enabled: p.pushConfig?.enabled ?? false,
                    vapidPublicKey: p.pushConfig?.vapidPublicKey ?? '',
                    ...(p.pushConfig?.topicLabelBn ? { topicLabelBn: p.pushConfig.topicLabelBn } : {}),
                    ...(p.pushConfig?.topicLabelEn ? { topicLabelEn: p.pushConfig.topicLabelEn } : {}),
                    ...patch,
                  },
                }));

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4 rounded-[14px] border border-white/[0.08] bg-[#0B0F14]/75 px-4 py-3">
                    <div>
                      <p className="text-[14px] font-bold text-[#F4F1EA]">
                        পোর্টাল পুশ অপ্ট-ইন চালু করুন
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                        VAPID পাবলিক কী খালি থাকলে পোর্টালে কোনো ভুয়া বাটন দেখাবে না।
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(pushCfg.enabled)}
                      onChange={(next) => updatePush({ enabled: next })}
                      label="ওয়েব পুশ অপ্ট-ইন"
                    />
                  </div>

                  <div>
                    <label htmlFor="push-vapid-key" className={adminLabelClass}>
                      Web Push VAPID Public Key
                    </label>
                    <input
                      id="push-vapid-key"
                      type="text"
                      value={pushCfg.vapidPublicKey ?? ''}
                      onChange={(e) => updatePush({ vapidPublicKey: e.target.value })}
                      placeholder="BEl62iUYgUivxIkv69yViEuiBIa..."
                      className={`${adminInputClass} font-mono text-[13px]`}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="push-topic-bn" className={adminLabelClass}>
                        অপ্ট-ইন বিবরণ (বাংলা — ঐচ্ছিক)
                      </label>
                      <input
                        id="push-topic-bn"
                        type="text"
                        value={pushCfg.topicLabelBn ?? ''}
                        onChange={(e) => updatePush({ topicLabelBn: e.target.value })}
                        placeholder="যেমন: রিনিউয়াল ও সাপোর্ট আপডেট"
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="push-topic-en" className={adminLabelClass}>
                        Opt-in Description (English — optional)
                      </label>
                      <input
                        id="push-topic-en"
                        type="text"
                        value={pushCfg.topicLabelEn ?? ''}
                        onChange={(e) => updatePush({ topicLabelEn: e.target.value })}
                        placeholder="e.g. Renewal and support ticket alerts"
                        className={adminInputClass}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}
          </SettingsAccordion>

          {/* 12. JSON Backup & Import */}
          <SettingsAccordion
            id="backup"
            title="ব্যাকআপ ও ইমপোর্ট (JSON)"
            subtitle="বর্তমান সাইট সেটিংস ব্যাকআপ রাখুন, রিমাইন্ডার দিন সেট করুন এবং প্রয়োজনে পুনরুদ্ধার করুন"
            badge={completionMeters.backup}
            open={openSection === 'backup'}
            onToggle={() => selectSection('backup', true)}
          >
            {(() => {
              const reminderDays = form.backupReminderDays ?? 14;
              const lastMs = form.lastBackupAt ?? 0;
              const isOverdue = lastMs > 0 && Date.now() - lastMs > reminderDays * 86_400_000;
              const lastStr = lastMs
                ? new Intl.DateTimeFormat('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }).format(new Date(lastMs))
                : 'এখনো নেওয়া হয়নি';

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 px-4 py-3">
                    <div>
                      <p className="text-[12.5px] text-[#9AA7B0]">সর্বশেষ JSON ব্যাকআপ</p>
                      <p className="mt-0.5 text-[14px] font-bold text-[#F4F1EA] tabular-nums">
                        {lastStr}
                      </p>
                      {isOverdue && (
                        <p className="mt-1 text-[12px] font-semibold text-[#E9A426]">
                          ব্যাকআপ রিমাইন্ডার: {reminderDays} দিনের বেশি হয়ে গেছে — নতুন ব্যাকআপ ডাউনলোড করুন।
                        </p>
                      )}
                    </div>

                    <div className="w-44">
                      <label htmlFor="backup-reminder-days" className="mb-1 block text-[11.5px] font-medium text-[#9AA7B0]">
                        রিমাইন্ডার ব্যবধান (দিন)
                      </label>
                      <select
                        id="backup-reminder-days"
                        value={reminderDays}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            backupReminderDays: Number(e.target.value) || 14,
                          }))
                        }
                        className={adminInputClass}
                      >
                        <option value={7}>প্রতি ৭ দিন</option>
                        <option value={14}>প্রতি ১৪ দিন</option>
                        <option value={30}>প্রতি ৩০ দিন</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleExportJson()}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>JSON ব্যাকআপ ডাউনলোড</span>
                    </button>

                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={(e) => void handleImportFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>JSON ইমপোর্ট করুন</span>
                    </button>
                  </div>
                  <p className="text-[12px] text-[#9AA7B0]">
                    ইমপোর্ট করলে প্রথমে ফর্মে প্রিভিউ লোড হবে — নিচের “পরিবর্তন সংরক্ষণ করুন” বাটনে ক্লিক না করা পর্যন্ত লাইভ ডেটা বদলাবে না।
                  </p>
                </div>
              );
            })()}
          </SettingsAccordion>

          {/* 12. Account Security (Preserves Prompt 13 v2 AdminSecurityCard) */}
          <SettingsAccordion
            id="security"
            title="অ্যাকাউন্ট সুরক্ষা"
            subtitle="ইমেইল-পাসওয়ার্ড, Google লিংক ও Authenticator অ্যাপ ২-ধাপ সুরক্ষা"
            badge={completionMeters.security}
            open={openSection === 'security'}
            onToggle={() => selectSection('security', true)}
          >
            <AdminSecurityCard
              user={user}
              securityRevision={securityRevision}
              onSecurityUpdated={onSecurityUpdated}
              onToast={(msg) => onToast(msg)}
            />
          </SettingsAccordion>

          {/* Sticky Dirty Save Bar (only appears when unsaved changes exist) */}
          <AdminDirtyBar
            dirty={dirty}
            saving={saving}
            disabled={gaIdInvalid || siteNameInvalid}
            disabledHint={
              siteNameInvalid
                ? 'সাইটের নাম খালি রাখা যাবে না'
                : 'সঠিক Google Analytics ID দিন (G-XXXXXXXXXX)'
            }
            onReset={() => {
              try {
                setForm(JSON.parse(savedSnapshot) as SiteSettings);
              } catch {
                // Ignore
              }
            }}
          />
        </form>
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

      <ConfirmDialog
        open={confirmMaintenance}
        title="মেইনটেন্যান্স মোড চালু করবেন?"
        description="সেভ করার পর পাবলিক ভিজিটররা সাইট মেইনটেন্যান্সে আছে বলে দেখতে পাবে। অ্যাডমিন প্যানেল যথারীতি চালু থাকবে।"
        confirmLabel="চালু করুন"
        onConfirm={() => {
          setForm((p) => ({ ...p, maintenanceMode: true }));
          setConfirmMaintenance(false);
        }}
        onCancel={() => setConfirmMaintenance(false)}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="JSON ব্যাকআপ ফর্মে লোড করবেন?"
        description="বর্তমান ফর্মের মানগুলো ব্যাকআপ ফাইলের মান দিয়ে প্রতিস্থাপিত হবে। লাইভ করতে এরপর সেভ বাটনে ক্লিক করুন।"
        confirmLabel="লোড করুন"
        onConfirm={() => {
          if (pendingImport) {
            setForm(pendingImport);
            onToast('ব্যাকআপ লোড হয়েছে — লাইভ করতে সেভ করুন');
          }
          setPendingImport(null);
        }}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
}
