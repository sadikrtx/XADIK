import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  Send,
  Settings2,
  ShoppingBag,
  Webhook,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import { saveAlertSettings, testAlertWebhook } from '../../services/alertsService';
import type { AlertSettings } from '../../types/adminGrowth';
import {
  AdminDirtyBar,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminAlertsProps {
  alertSettings: AlertSettings;
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
}

interface AlertTestLogEntry {
  id: string;
  channel: 'webhook';
  target: string;
  ok: boolean;
  status: number;
  latencyMs: number;
  error?: string;
  timestamp: string;
}

const TEST_LOG_STORAGE_KEY = 'xadik_alert_test_log';

function loadTestLog(): AlertTestLogEntry[] {
  try {
    const raw = window.localStorage.getItem(TEST_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AlertTestLogEntry[]).slice(0, 10) : [];
  } catch {
    return [];
  }
}

function persistTestLog(entries: AlertTestLogEntry[]) {
  try {
    window.localStorage.setItem(TEST_LOG_STORAGE_KEY, JSON.stringify(entries.slice(0, 10)));
  } catch {
    // Ignore localStorage quota issues
  }
}

function isSameAlertSettings(a: AlertSettings, b: AlertSettings): boolean {
  return (
    a.newOrder === b.newOrder &&
    a.processingAging === b.processingAging &&
    a.agingHours === b.agingHours &&
    a.lowLicenseKeys === b.lowLicenseKeys &&
    a.lowKeyThreshold === b.lowKeyThreshold &&
    a.webhookUrl.trim() === b.webhookUrl.trim() &&
    Boolean(a.emailAlertEnabled) === Boolean(b.emailAlertEnabled) &&
    (a.alertEmail ?? '').trim() === (b.alertEmail ?? '').trim() &&
    Boolean(a.dailySummaryEnabled) === Boolean(b.dailySummaryEnabled)
  );
}

export function AdminAlerts({ alertSettings, onDirtyChange, onToast }: AdminAlertsProps) {
  const [form, setForm] = useState<AlertSettings>(alertSettings);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [channelModalOpen, setChannelModalOpen] = useState(false);

  const [testingWebhook, setTestingWebhook] = useState(false);
  const [testLog, setTestLog] = useState<AlertTestLogEntry[]>(() => loadTestLog());

  useEffect(() => {
    setForm(alertSettings);
  }, [alertSettings]);

  const dirty = useMemo(() => !isSameAlertSettings(form, alertSettings), [form, alertSettings]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const hasWebhook = Boolean(sanitizeExternalUrl(form.webhookUrl.trim()));
  const hasEmailChannel = Boolean(
    form.emailAlertEnabled && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((form.alertEmail ?? '').trim())
  );
  const noChannelConfigured = !hasWebhook && !hasEmailChannel;

  const webhookInvalid =
    form.webhookUrl.trim().length > 0 && !sanitizeExternalUrl(form.webhookUrl.trim());
  const emailInvalid =
    Boolean(form.emailAlertEnabled) &&
    (form.alertEmail ?? '').trim().length > 0 &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((form.alertEmail ?? '').trim());

  const handleSave = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (saving || webhookInvalid || emailInvalid) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = await saveAlertSettings(form);
      setForm(saved);
      onToast('অ্যালার্ট সেটিংস সেভ হয়েছে');
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_WEBHOOK_URL') {
        setErrorMsg('সঠিক https:// ওয়েবহুক URL দিন অথবা খালি রাখুন।');
      } else {
        setErrorMsg('সেটিংস সেভ করা যায়নি — আবার চেষ্টা করুন।');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!hasWebhook || testingWebhook) return;
    setTestingWebhook(true);
    try {
      const res = await testAlertWebhook(form.webhookUrl);
      const entry: AlertTestLogEntry = {
        id: `${Date.now()}`,
        channel: 'webhook',
        target: form.webhookUrl.trim(),
        ok: res.ok,
        status: res.status,
        latencyMs: res.latencyMs,
        error: res.error,
        timestamp: new Date().toLocaleTimeString('bn-BD', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
      setTestLog((prev) => {
        const next = [entry, ...prev].slice(0, 10);
        persistTestLog(next);
        return next;
      });
      onToast(
        res.ok
          ? `ওয়েবহুক টেস্ট সফল (HTTP ${res.status}, ${res.latencyMs}ms)`
          : `ওয়েবহুক টেস্ট ব্যর্থ: ${res.error || 'সংযোগ ত্রুটি'}`
      );
    } finally {
      setTestingWebhook(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অ্যালার্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            অর্ডার, দেরি প্রসেসিং ও লাইসেন্স স্টক অ্যালার্টের নিয়ম এবং চ্যানেল পরিচালনা করুন
          </p>
        </div>

        <button
          type="button"
          onClick={() => setChannelModalOpen(true)}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13.5px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
        >
          <Settings2 className="h-4 w-4" aria-hidden="true" />
          <span>চ্যানেল সেটআপ</span>
        </button>
      </div>

      {/* Warning Banner when no external channel is configured */}
      {noChannelConfigured && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E9A426]/40 bg-[#E9A426]/10 px-4 py-3.5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#E9A426]"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13.5px] font-bold text-[#E9A426]">
                কোনো চ্যানেল সেট করা নেই — অ্যালার্ট যাবে না
              </p>
              <p className="mt-0.5 text-[12.5px] text-[#F4F1EA]/80">
                বাহ্যিক নোটিফিকেশন পেতে একটি Webhook URL অথবা ইমেইল অ্যালার্ট সেটআপ করুন। (অ্যাডমিন বেল ভেতরে সচল থাকবে)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setChannelModalOpen(true)}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center rounded-[10px] bg-[#E9A426] px-3.5 py-1.5 text-[12.5px] font-bold text-[#0B0F14]"
          >
            এখন সেটআপ করুন
          </button>
        </div>
      )}

      {/* Channel Summary Cards (List/Summary first — inputs inside modal) */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Webhook Channel Card */}
        <div className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                <Webhook className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                    Webhook চ্যানেল
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                      hasWebhook
                        ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                        : 'border border-white/[0.1] text-[#9AA7B0]'
                    }`}
                  >
                    {hasWebhook ? 'যুক্ত আছে' : 'সেট করা নেই'}
                  </span>
                </div>
                <p className="mt-1 truncate font-mono text-[12px] text-[#9AA7B0]">
                  {hasWebhook ? form.webhookUrl.trim() : 'POST JSON পে-লোড পাঠানোর জন্য URL দিন'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setChannelModalOpen(true)}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
            >
              <span>{hasWebhook ? 'পরিবর্তন করুন' : 'সেটআপ করুন'}</span>
            </button>
            <button
              type="button"
              disabled={!hasWebhook || testingWebhook}
              onClick={() => void handleTestWebhook()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {testingWebhook ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>টেস্ট পাঠান</span>
            </button>
          </div>
        </div>

        {/* Email & Daily Summary Channel Card */}
        <div className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#22D3EE]/12 text-[#22D3EE]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                  ইমেইল ও দৈনিক সারাংশ
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                    hasEmailChannel
                      ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                      : 'border border-white/[0.1] text-[#9AA7B0]'
                  }`}
                >
                  {hasEmailChannel ? 'চালু' : 'বন্ধ'}
                </span>
              </div>
              <p className="mt-1 truncate text-[12.5px] text-[#9AA7B0]">
                {hasEmailChannel
                  ? `${form.alertEmail}${form.dailySummaryEnabled ? ' · দৈনিক সারাংশ চালু' : ''}`
                  : 'ইমেইল অ্যালার্ট ও ডেইলি রিপোর্ট কনফিগার করুন'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setChannelModalOpen(true)}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
            >
              <span>কনফিগার করুন</span>
            </button>
          </div>
        </div>
      </section>

      {/* Alert Rules Toggle List */}
      <section className="divide-y divide-white/[0.06] rounded-[20px] border border-white/[0.06] bg-[#12181F]">
        {/* 1. New Paid Order */}
        <div className="flex items-start justify-between gap-4 p-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                নতুন পেইড অর্ডার অ্যালার্ট
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                অর্ডার পেইড হলে তাৎক্ষণিক অ্যালার্ট পাঠাবে।
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={form.newOrder}
            onChange={(next) => setForm((prev) => ({ ...prev, newOrder: next }))}
            label="নতুন পেইড অর্ডার অ্যালার্ট"
          />
        </div>

        {/* 2. Processing Order Aging */}
        <div className="space-y-3.5 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E9A426]/12 text-[#E9A426]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                  প্রসেসিং অর্ডার দেরি সতর্কতা
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                  কোনো পেইড অর্ডার নির্দিষ্ট ঘণ্টার বেশি প্রসেসিং অবস্থায় থাকলে ড্যাশবোর্ড ও বেল মেনুতে সতর্ক করবে।
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={form.processingAging}
              onChange={(next) => setForm((prev) => ({ ...prev, processingAging: next }))}
              label="প্রসেসিং অর্ডার দেরি সতর্কতা"
            />
          </div>

          {form.processingAging && (
            <div className="pl-0 sm:pl-[54px]">
              <label htmlFor="alert-aging-hours" className={adminLabelClass}>
                সতর্কতার সময়সীমা (ঘণ্টা)
              </label>
              <input
                id="alert-aging-hours"
                type="number"
                min={1}
                max={720}
                value={form.agingHours}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    agingHours: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  }))
                }
                className={`${adminInputClass} max-w-[160px] tabular-nums`}
              />
            </div>
          )}
        </div>

        {/* 3. Low License Keys */}
        <div className="space-y-3.5 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#22D3EE]/12 text-[#22D3EE]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                  লাইসেন্স কী স্টক কম সতর্কতা
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                  যেকোনো লাইসেন্স প্রোডাক্টে অব্যবহৃত কী নির্ধারিত সংখ্যার সমান বা কম হলে সতর্ক করবে।
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={form.lowLicenseKeys}
              onChange={(next) => setForm((prev) => ({ ...prev, lowLicenseKeys: next }))}
              label="লাইসেন্স কী স্টক কম সতর্কতা"
            />
          </div>

          {form.lowLicenseKeys && (
            <div className="pl-0 sm:pl-[54px]">
              <label htmlFor="alert-low-keys" className={adminLabelClass}>
                সর্বনিম্ন কী সংখ্যা (threshold)
              </label>
              <input
                id="alert-low-keys"
                type="number"
                min={0}
                max={1000}
                value={form.lowKeyThreshold}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    lowKeyThreshold: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                  }))
                }
                className={`${adminInputClass} max-w-[160px] tabular-nums`}
              />
            </div>
          )}
        </div>
      </section>

      {/* Delivery / Test Log */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
              ডেলিভারি ও টেস্ট লগ
            </h2>
            <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
              সাম্প্রতিক ওয়েবহুক টেস্টের রেসপন্স ও ল্যাটেন্সি
            </p>
          </div>
          {testLog.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTestLog([]);
                persistTestLog([]);
              }}
              className="cursor-pointer text-[12px] font-medium text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              লগ মুছুন
            </button>
          )}
        </div>

        {testLog.length === 0 ? (
          <p className="mt-3 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/70 px-3.5 py-3 text-[12.5px] text-[#9AA7B0]">
            এখনো কোনো টেস্ট চালানো হয়নি। Webhook সেটআপ করে “টেস্ট পাঠান” বাটনে ক্লিক করুন।
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {testLog.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14] px-3.5 py-2.5 text-[12.5px]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {entry.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                  )}
                  <span className="truncate font-mono text-[#F4F1EA]/90">{entry.target}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[11.5px] tabular-nums">
                  <span className={entry.ok ? 'font-bold text-[#2DD4BF]' : 'font-bold text-[#F87171]'}>
                    {entry.ok ? `HTTP ${entry.status}` : entry.error || 'ব্যর্থ'}
                  </span>
                  <span className="text-[#9AA7B0]">{entry.latencyMs}ms</span>
                  <span className="text-[#9AA7B0]/70">{entry.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#F87171]"
        >
          {errorMsg}
        </p>
      )}

      {/* Channel Configuration Modal */}
      <AdminModal
        open={channelModalOpen}
        title="অ্যালার্ট চ্যানেল সেটআপ"
        subtitle="Webhook URL এবং ইমেইল অ্যালার্ট কনফিগার করুন"
        onClose={() => setChannelModalOpen(false)}
        maxWidthClass="max-w-[540px]"
      >
        <div className="space-y-5">
          <div>
            <label htmlFor="alert-webhook-url" className={adminLabelClass}>
              অ্যালার্ট ওয়েবহুক URL (ঐচ্ছিক)
            </label>
            <input
              id="alert-webhook-url"
              type="url"
              value={form.webhookUrl}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, webhookUrl: e.target.value }));
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="https://your-webhook.example.com/xadik-alerts"
              className={adminInputClass}
            />
            {webhookInvalid && (
              <p className="mt-1.5 text-[12px] text-[#F87171]">
                সঠিক https:// দিয়ে শুরু হওয়া URL দিন অথবা খালি রাখুন
              </p>
            )}
            <div className="mt-2.5 flex items-start gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/70 px-3 py-2 text-[11.5px] text-[#9AA7B0]">
              <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                POST JSON:{' '}
                <code className="font-mono text-[#F4F1EA]/90">
                  {'{ type, orderId, productName, amount, buyerPhone }'}
                </code>
              </span>
            </div>
          </div>

          <div className="space-y-3 border-t border-white/[0.06] pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-[#F4F1EA]">ইমেইল অ্যালার্ট</p>
                <p className="text-[12px] text-[#9AA7B0]">
                  অ্যালার্টের জন্য আপনার ইমেইল ঠিকানা সংরক্ষণ করুন
                </p>
              </div>
              <ToggleSwitch
                checked={Boolean(form.emailAlertEnabled)}
                onChange={(next) => setForm((prev) => ({ ...prev, emailAlertEnabled: next }))}
                label="ইমেইল অ্যালার্ট চালু"
              />
            </div>

            {form.emailAlertEnabled && (
              <div>
                <label htmlFor="alert-email-input" className={adminLabelClass}>
                  অ্যালার্ট ইমেইল ঠিকানা
                </label>
                <input
                  id="alert-email-input"
                  type="email"
                  value={form.alertEmail ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, alertEmail: e.target.value }))}
                  placeholder="you@example.com"
                  className={adminInputClass}
                />
                {emailInvalid && (
                  <p className="mt-1 text-[12px] text-[#F87171]">সঠিক ইমেইল ঠিকানা লিখুন</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-[13.5px] font-semibold text-[#F4F1EA]">দৈনিক সারাংশ (Daily Summary)</p>
                <p className="text-[12px] text-[#9AA7B0]">
                  প্রতিদিনের বিক্রয় ও পেন্ডিং অর্ডারের সংক্ষিপ্ত রিপোর্ট
                </p>
              </div>
              <ToggleSwitch
                checked={Boolean(form.dailySummaryEnabled)}
                onChange={(next) => setForm((prev) => ({ ...prev, dailySummaryEnabled: next }))}
                label="দৈনিক সারাংশ চালু"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setChannelModalOpen(false)}
              className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14]"
            >
              সম্পন্ন
            </button>
          </div>
        </div>
      </AdminModal>

      <AdminDirtyBar
        dirty={dirty}
        saving={saving}
        disabled={webhookInvalid || emailInvalid}
        disabledHint={webhookInvalid ? 'সঠিক https:// ওয়েবহুক URL দিন' : 'সঠিক ইমেইল ঠিকানা দিন'}
        onReset={() => {
          setForm(alertSettings);
          setErrorMsg(null);
        }}
      />
    </form>
  );
}
