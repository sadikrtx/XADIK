import {
  Bell,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  LogOut,
  QrCode,
  Save,
  Share2,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import { submitPayoutRequest } from '../../services/growthService';
import { updateCustomerProfile } from '../../services/portalService';
import {
  computeWalletSummary,
  generateAffiliateCodeForUid,
  hasOwnerConfiguredReferralRates,
  type AffiliateProfile,
  type PayoutMethod,
  type PayoutRequest,
  type ReferralCommission,
} from '../../types/growthCampaigns';
import type { Order } from '../../types/order';
import type { CustomerNotifyChannels, CustomerProfile } from '../../types/portal';
import { DEFAULT_REFERRAL_SETTINGS } from '../../types/settings';
import { formatOrderDate, formatTaka, isValidOrderPhone, normalizeOrderPhone } from '../../utils/format';

interface PortalProfileTabProps {
  uid: string;
  userEmail: string;
  profile: CustomerProfile | null;
  orders: Order[];
  affiliateProfile: AffiliateProfile | null;
  commissions: ReferralCommission[];
  payouts: PayoutRequest[];
  onCopy: (value: string) => void;
  onOpenLinkOrderModal: () => void;
  onSignOut: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function PortalProfileTab({
  uid,
  userEmail,
  profile,
  affiliateProfile,
  commissions,
  payouts,
  onCopy,
  onOpenLinkOrderModal,
  onSignOut,
  onToast,
}: PortalProfileTabProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [channels, setChannels] = useState<CustomerNotifyChannels>(
    profile?.notifyChannels ?? { whatsapp: true, sms: false, email: true }
  );
  const [saving, setSaving] = useState(false);

  // QR code data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrVisible, setQrVisible] = useState(false);

  const pushConfigured = Boolean(
    settings.pushConfig?.enabled && settings.pushConfig?.vapidPublicKey?.trim()
  );
  const pushSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [pushPermission, setPushPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [requestingPush, setRequestingPush] = useState(false);

  // Payout withdrawal modal
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('bkash');
  const [payoutPhone, setPayoutPhone] = useState(profile?.phone || '');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setPhone(profile.phone || '');
    if (profile.phone && !payoutPhone) setPayoutPhone(profile.phone);
    setChannels(profile.notifyChannels ?? { whatsapp: true, sms: false, email: true });
  }, [profile]);

  const refSettings = settings.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
  const ratesMeta = hasOwnerConfiguredReferralRates(refSettings);

  const referralCode =
    affiliateProfile?.code || profile?.affiliateCode || generateAffiliateCodeForUid(uid);
  const referralUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://xadik-bd.web.app';
    return `${origin}/store?ref=${encodeURIComponent(referralCode)}`;
  }, [referralCode]);

  useEffect(() => {
    if (!qrVisible || !referralUrl) return;
    let active = true;
    void QRCode.toDataURL(referralUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0B0F14', light: '#F4F1EA' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrVisible, referralUrl]);

  const wallet = useMemo(
    () => computeWalletSummary(commissions, payouts, refSettings.minPayoutAmount),
    [commissions, payouts, refSettings.minPayoutAmount]
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await updateCustomerProfile(uid, {
        displayName,
        phone,
        notifyChannels: channels,
      });
      onToast(lang === 'bn' ? 'প্রোফাইল সেভ হয়েছে' : 'Profile saved');
    } catch {
      onToast(lang === 'bn' ? 'সেভ করা যায়নি' : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChannel = async (key: keyof CustomerNotifyChannels) => {
    const next = { ...channels, [key]: !channels[key] };
    setChannels(next);
    try {
      await updateCustomerProfile(uid, { notifyChannels: next });
      onToast(lang === 'bn' ? 'রিমাইন্ডার পছন্দ আপডেট হয়েছে' : 'Notification preference saved');
    } catch {
      setChannels(channels);
    }
  };

  const handleRequestPushOptIn = async () => {
    if (!pushConfigured || !pushSupported || requestingPush) return;
    setRequestingPush(true);
    try {
      const result = await Notification.requestPermission();
      setPushPermission(result);
      if (result === 'granted') {
        onToast(
          lang === 'bn'
            ? 'ব্রাউজার পুশ অনুমতি চালু হয়েছে'
            : 'Browser push notification permission granted'
        );
      } else if (result === 'denied') {
        onToast(
          lang === 'bn'
            ? 'ব্রাউজার থেকে নোটিফিকেশন ব্লক করা আছে — সাইট সেটিংস থেকে অনুমতি দিন'
            : 'Notifications blocked in browser site settings'
        );
      }
    } catch {
      onToast(
        lang === 'bn' ? 'পুশ অনুমতি নেওয়া যায়নি' : 'Could not request push permission'
      );
    } finally {
      setRequestingPush(false);
    }
  };

  const handleOpenPayoutModal = () => {
    setPayoutError(null);
    setPayoutPhone(profile?.phone || phone || '');
    setPayoutAmount(String(wallet.withdrawableBalance));
    setPayoutModalOpen(true);
  };

  const handleSubmitPayout = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingPayout) return;
    setPayoutError(null);

    const cleanedPhone = normalizeOrderPhone(payoutPhone);
    if (!isValidOrderPhone(cleanedPhone)) {
      setPayoutError(
        lang === 'bn'
          ? 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।'
          : 'Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).'
      );
      return;
    }

    const numericAmt = Math.round(Number(payoutAmount) || 0);
    if (numericAmt < wallet.minPayoutAmount || numericAmt > wallet.withdrawableBalance) {
      setPayoutError(
        lang === 'bn'
          ? `পেআউট পরিমাণ ${formatTaka(wallet.minPayoutAmount)} থেকে ${formatTaka(wallet.withdrawableBalance)}-এর মধ্যে হতে হবে।`
          : `Amount must be between ${formatTaka(wallet.minPayoutAmount)} and ${formatTaka(wallet.withdrawableBalance)}.`
      );
      return;
    }

    setSubmittingPayout(true);
    try {
      await submitPayoutRequest({
        uid,
        affiliateCode: referralCode,
        customerName: profile?.displayName || displayName || 'Customer',
        customerEmail: profile?.email || userEmail || '',
        method: payoutMethod,
        accountNumber: cleanedPhone,
        amount: numericAmt,
        withdrawableBalance: wallet.withdrawableBalance,
        minPayoutAmount: wallet.minPayoutAmount,
      });
      setPayoutModalOpen(false);
      onToast(
        lang === 'bn'
          ? 'পেআউট রিকোয়েস্ট জমা হয়েছে — ওনার যাচাই করে পাঠাবেন।'
          : 'Payout request submitted.'
      );
    } catch {
      setPayoutError(
        lang === 'bn'
          ? 'পেআউট রিকোয়েস্ট পাঠানো যায়নি — আবার চেষ্টা করুন।'
          : 'Could not submit payout request.'
      );
    } finally {
      setSubmittingPayout(false);
    }
  };

  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${lang === 'bn' ? 'XADIK ডিজিটাল স্টোর দেখুন:' : 'Check out XADIK Store:'} ${referralUrl}`
  )}`;
  const fbShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    referralUrl
  )}`;

  const statusBadgeClass = (status: string) => {
    if (status === 'paid' || status === 'approved') {
      return 'border-[#2DD4BF]/35 bg-[#2DD4BF]/12 text-[#2DD4BF]';
    }
    if (status === 'reversed' || status === 'rejected') {
      return 'border-[#F87171]/35 bg-[#F87171]/12 text-[#FCA5A5]';
    }
    return 'border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]';
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: Account Form & Notification Channels */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-7"
        >
          <div className="border-b border-white/[0.06] pb-3.5">
            <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
              {lang === 'bn' ? 'অ্যাকাউন্ট তথ্য' : 'Account Details'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'ভবিষ্যতে দ্রুত চেকআউট ও রিমাইন্ডারের জন্য আপনার তথ্য।'
                : 'Used to prefill checkout and send timely renewal notices.'}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-[13.5px] font-medium text-[#F4F1EA]">
              {lang === 'bn' ? 'নাম' : 'Display Name'}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your name'}
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13.5px] font-medium text-[#F4F1EA]">
              {lang === 'bn' ? 'মোবাইল / WhatsApp নম্বর' : 'Mobile / WhatsApp Number'}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13.5px] font-medium text-[#F4F1EA]">
              {lang === 'bn' ? 'ইমেইল (ভেরিফায়েড অ্যাকাউন্ট)' : 'Email (Account)'}
            </label>
            <div className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/60 px-3.5 text-[14px] text-[#9AA7B0]">
              <span className="truncate">{profile?.email || userEmail || '—'}</span>
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-[#0B0F14] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{lang === 'bn' ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}</span>
          </button>
        </form>

        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#2DD4BF]" />
              <h3 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'রিমাইন্ডার চ্যানেল' : 'Notification Channels'}
              </h3>
            </div>
            <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'মেয়াদ শেষ হওয়ার ৭ দিন আগে থেকে কোন মাধ্যমে রিমাইন্ডার চান:'
                : 'Choose how you prefer to receive renewal reminders:'}
            </p>

            <div className="mt-3.5 space-y-2.5">
              {(
                [
                  { key: 'whatsapp', labelBn: 'WhatsApp মেসেজ', labelEn: 'WhatsApp Message' },
                  { key: 'email', labelBn: 'ইমেইল রিমাইন্ডার', labelEn: 'Email Reminder' },
                  { key: 'sms', labelBn: 'SMS নোটিফিকেশন', labelEn: 'SMS Notification' },
                ] as const
              ).map((item) => {
                const on = channels[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => void handleToggleChannel(item.key)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/75 px-3.5 py-2.5 text-left transition-colors hover:border-white/[0.14]"
                  >
                    <span className="text-[13.5px] font-medium text-[#F4F1EA]">
                      {lang === 'bn' ? item.labelBn : item.labelEn}
                    </span>
                    <span
                      className={`inline-flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                        on ? 'bg-[#2DD4BF]' : 'bg-white/[0.12]'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-[#0B0F14] transition-transform ${
                          on ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}

              {pushConfigured && pushSupported && (
                <div className="rounded-[12px] border border-[#2DD4BF]/25 bg-[#0B0F14]/80 px-3.5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#F4F1EA]">
                        {lang === 'bn' ? 'ব্রাউজার পুশ অ্যালার্ট' : 'Browser Push Alerts'}
                      </p>
                      {(settings.pushConfig?.topicLabelBn || settings.pushConfig?.topicLabelEn) && (
                        <p className="mt-0.5 text-[11.5px] text-[#9AA7B0]">
                          {lang === 'bn'
                            ? settings.pushConfig?.topicLabelBn || settings.pushConfig?.topicLabelEn
                            : settings.pushConfig?.topicLabelEn || settings.pushConfig?.topicLabelBn}
                        </p>
                      )}
                    </div>

                    {pushPermission === 'granted' ? (
                      <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
                        {lang === 'bn' ? 'অনুমোদিত' : 'Enabled'}
                      </span>
                    ) : pushPermission === 'denied' ? (
                      <span className="rounded-full border border-[#F87171]/35 bg-[#F87171]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#FCA5A5]">
                        {lang === 'bn' ? 'ব্লক করা' : 'Blocked'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={requestingPush}
                        onClick={() => void handleRequestPushOptIn()}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3 text-[12px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-50"
                      >
                        {requestingPush && <Loader2 className="h-3 w-3 animate-spin" />}
                        <span>{lang === 'bn' ? 'চালু করুন' : 'Enable'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenLinkOrderModal}
              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.1] bg-[#12181F] px-4 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/45"
            >
              <Link2 className="h-4 w-4 text-[#2DD4BF]" />
              <span>{lang === 'bn' ? 'অর্ডার লিংক' : 'Link Order'}</span>
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-[#F87171]/30 bg-[#F87171]/10 px-4 text-[13px] font-semibold text-[#FCA5A5] hover:bg-[#F87171]/15"
            >
              <LogOut className="h-4 w-4" />
              <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Referral & Affiliate Hub */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#2DD4BF]" />
              <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'রেফারেল ও অ্যাফিলিয়েট হাব' : 'Referral & Affiliate Hub'}
              </h2>
            </div>
            <p className="mt-1 text-[13px] text-[#9AA7B0]">
              {!refSettings.enabled
                ? lang === 'bn'
                  ? 'রেফারেল কমিশন সুবিধা বর্তমানে বন্ধ রয়েছে।'
                  : 'Referral commission is currently disabled.'
                : ratesMeta.anyConfigured
                ? lang === 'bn'
                  ? `আপনার রেফারেল লিংক থেকে পেইড অর্ডার হলে ${
                      refSettings.defaultCommissionValue > 0
                        ? refSettings.defaultCommissionType === 'fixed'
                          ? formatTaka(refSettings.defaultCommissionValue)
                          : `${refSettings.defaultCommissionValue}%`
                        : 'নির্ধারিত'
                    } কমিশন পাবেন।`
                  : `Earn commission on confirmed orders via your referral link.`
                : lang === 'bn'
                ? 'লিংক ও ভিজিট/অর্ডার ট্র্যাকিং চালু আছে; ওনার এখনো নির্দিষ্ট কমিশন বা ডিসকাউন্ট হার সেট করেননি।'
                : 'Tracking is active; owner has not configured commission/discount rates yet.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setQrVisible((v) => !v)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
          >
            <QrCode className="h-4 w-4 text-[#2DD4BF]" />
            <span>
              {qrVisible
                ? lang === 'bn'
                  ? 'QR লুকান'
                  : 'Hide QR'
                : lang === 'bn'
                ? 'QR কোড দেখুন'
                : 'Show QR'}
            </span>
          </button>
        </div>

        {/* Link + Code + Share Row */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-[#2DD4BF]/25 bg-[#0B0F14] p-3">
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-[#9AA7B0]">
                  {lang === 'bn' ? 'আপনার রেফারেল কোড' : 'Your Referral Code'}
                </span>
                <span className="font-mono text-[16px] font-bold text-[#2DD4BF]">
                  {referralCode}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onCopy(referralCode)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#12181F] px-3 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
              >
                <Copy className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>{lang === 'bn' ? 'কোড কপি' : 'Copy Code'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-3">
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-[#9AA7B0]">
                  {lang === 'bn' ? 'রেফারেল লিংক' : 'Referral Link'}
                </span>
                <p className="truncate font-mono text-[13px] text-[#F4F1EA]/90">{referralUrl}</p>
              </div>
              <button
                type="button"
                onClick={() => onCopy(referralUrl)}
                className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 text-[12.5px] font-semibold text-[#0B0F14]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'লিংক কপি' : 'Copy Link'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={waShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 text-[13px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={fbShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-4 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/40"
              >
                <Share2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Facebook</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Real Stats Grid */}
          <div className="grid grid-cols-2 gap-2.5 lg:col-span-4">
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-3">
              <span className="text-[11.5px] text-[#9AA7B0]">
                {lang === 'bn' ? 'ভিজিট / ক্লিক' : 'Clicks'}
              </span>
              <p className="font-display mt-1 text-[20px] font-bold text-[#F4F1EA] tabular-nums">
                {(affiliateProfile?.clicks ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-3">
              <span className="text-[11.5px] text-[#9AA7B0]">
                {lang === 'bn' ? 'সাইনআপ' : 'Signups'}
              </span>
              <p className="font-display mt-1 text-[20px] font-bold text-[#F4F1EA] tabular-nums">
                {(affiliateProfile?.signups ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-3">
              <span className="text-[11.5px] text-[#9AA7B0]">
                {lang === 'bn' ? 'পেইড অর্ডার' : 'Paid Orders'}
              </span>
              <p className="font-display mt-1 text-[20px] font-bold text-[#2DD4BF] tabular-nums">
                {(affiliateProfile?.paidOrders ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-3">
              <span className="text-[11.5px] text-[#9AA7B0]">
                {lang === 'bn' ? 'মোট আয়' : 'Total Earned'}
              </span>
              <p className="font-display mt-1 text-[20px] font-bold text-[#E9A426] tabular-nums">
                {formatTaka(affiliateProfile?.totalEarned ?? 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Inline QR Code Panel (only rendered when user toggles Show QR) */}
        {qrVisible && qrDataUrl && (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-[16px] border border-white/[0.08] bg-[#0B0F14] p-4">
            <img
              src={qrDataUrl}
              alt={lang === 'bn' ? 'রেফারেল QR কোড' : 'Referral QR Code'}
              className="h-32 w-32 rounded-[12px] border border-white/[0.1]"
            />
            <div className="space-y-2">
              <p className="text-[13.5px] font-semibold text-[#F4F1EA]">
                {lang === 'bn'
                  ? 'স্ক্যান করলেই আপনার রেফারেল লিংক খুলবে'
                  : 'Scan to open your referral link'}
              </p>
              <a
                href={qrDataUrl}
                download={`xadik-ref-${referralCode}.png`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#12181F] px-3.5 text-[12.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'QR ডাউনলোড' : 'Download QR'}</span>
              </a>
            </div>
          </div>
        )}

        {/* Wallet & Payout Action */}
        <div className="mt-5 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#E9A426]" />
              <h3 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'রেফারেল ওয়ালেট' : 'Referral Wallet'}
              </h3>
            </div>

            <button
              type="button"
              disabled={!wallet.canRequestPayout}
              onClick={handleOpenPayoutModal}
              className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-5 text-[13.5px] font-semibold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>{lang === 'bn' ? 'টাকা তুলুন' : 'Request Payout'}</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[12px] border border-white/[0.05] bg-[#12181F] p-3">
              <span className="text-[12px] text-[#9AA7B0]">
                {lang === 'bn' ? 'পেন্ডিং ব্যালেন্স' : 'Pending Balance'}
              </span>
              <p className="font-display mt-1 text-[18px] font-bold text-[#F4F1EA] tabular-nums">
                {formatTaka(wallet.pendingBalance)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#E9A426]/25 bg-[#12181F] p-3">
              <span className="text-[12px] text-[#9AA7B0]">
                {lang === 'bn' ? 'তোলার যোগ্য' : 'Withdrawable'}
              </span>
              <p className="font-display mt-1 text-[18px] font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(wallet.withdrawableBalance)}
              </p>
            </div>
            <div className="rounded-[12px] border border-white/[0.05] bg-[#12181F] p-3">
              <span className="text-[12px] text-[#9AA7B0]">
                {lang === 'bn' ? 'পেইড আউট' : 'Paid Out'}
              </span>
              <p className="font-display mt-1 text-[18px] font-bold text-[#2DD4BF] tabular-nums">
                {formatTaka(wallet.paidOutBalance)}
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-[12px] text-[#9AA7B0]">
            {lang === 'bn'
              ? `ন্যূনতম পেআউট সীমা: ${formatTaka(wallet.minPayoutAmount)} · পেন্ডিং কমিশন ওনার অনুমোদনের পর তোলার যোগ্য হয়।`
              : `Minimum payout: ${formatTaka(wallet.minPayoutAmount)} · Pending commissions become withdrawable after owner approval.`}
          </p>
        </div>

        {/* Commission & Payout History Lists */}
        {(commissions.length > 0 || payouts.length > 0) && (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {commissions.length > 0 && (
              <div className="rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/75 p-4">
                <h4 className="font-display text-[14px] font-bold text-[#F4F1EA]">
                  {lang === 'bn' ? 'সাম্প্রতিক কমিশন' : 'Recent Commissions'}
                </h4>
                <div className="mt-3 space-y-2">
                  {commissions.slice(0, 6).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-white/[0.05] bg-[#12181F] px-3 py-2 text-[12.5px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#F4F1EA]">{c.productName || c.orderId}</p>
                        <p className="text-[11px] text-[#9AA7B0]">
                          #{c.orderId} · {formatOrderDate(c.createdAt, lang)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#E9A426] tabular-nums">
                          +{formatTaka(c.commissionAmount)}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${statusBadgeClass(c.status)}`}
                        >
                          {c.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {payouts.length > 0 && (
              <div className="rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/75 p-4">
                <h4 className="font-display text-[14px] font-bold text-[#F4F1EA]">
                  {lang === 'bn' ? 'পেআউট হিস্ট্রি' : 'Payout History'}
                </h4>
                <div className="mt-3 space-y-2">
                  {payouts.slice(0, 6).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-white/[0.05] bg-[#12181F] px-3 py-2 text-[12.5px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F4F1EA]">
                          {p.method === 'nagad' ? 'Nagad' : 'bKash'} · {p.accountNumber}
                        </p>
                        <p className="text-[11px] text-[#9AA7B0]">
                          {formatOrderDate(p.createdAt, lang)}
                          {p.adminNote ? ` · ${p.adminNote}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#2DD4BF] tabular-nums">
                          {formatTaka(p.amount)}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${statusBadgeClass(p.status)}`}
                        >
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Payout Withdrawal Popup Modal */}
      {payoutModalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setPayoutModalOpen(false)}
        >
          <div
            className="w-full max-w-[440px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 text-[#F4F1EA] shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <h3 className="font-display text-[17px] font-bold">
                {lang === 'bn' ? 'পেআউট রিকোয়েস্ট পাঠান' : 'Request Affiliate Payout'}
              </h3>
              <button
                type="button"
                onClick={() => setPayoutModalOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitPayout(e)} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payout Method'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['bkash', 'nagad'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayoutMethod(m)}
                      className={`min-h-[42px] cursor-pointer rounded-[12px] border text-[13.5px] font-semibold transition-colors ${
                        payoutMethod === m
                          ? 'border-[#2DD4BF] bg-[#2DD4BF]/12 text-[#2DD4BF]'
                          : 'border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0]'
                      }`}
                    >
                      {m === 'bkash' ? 'bKash' : 'Nagad'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn' ? 'রিসিভার নম্বর (পার্সোনাল)' : 'Receiver Number'}
                </label>
                <input
                  type="tel"
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn'
                    ? `পরিমাণ (৳${wallet.minPayoutAmount} – ৳${wallet.withdrawableBalance})`
                    : `Amount (${formatTaka(wallet.minPayoutAmount)} – ${formatTaka(wallet.withdrawableBalance)})`}
                </label>
                <input
                  type="number"
                  min={wallet.minPayoutAmount}
                  max={wallet.withdrawableBalance}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14.5px] text-[#E9A426] tabular-nums focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>

              {payoutError && (
                <p className="rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/10 px-3 py-2 text-[12.5px] text-[#FCA5A5]">
                  {payoutError}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingPayout}
                className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-[#0B0F14] disabled:opacity-60"
              >
                {submittingPayout && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{lang === 'bn' ? 'পেআউট রিকোয়েস্ট পাঠান' : 'Submit Payout Request'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
