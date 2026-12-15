import { Bell, Clock, KeyRound, Loader2, Save, ShoppingBag, Webhook } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { saveAlertSettings } from '../../services/alertsService';
import type { AlertSettings } from '../../types/adminGrowth';
import { adminInputClass, adminLabelClass, ToggleSwitch } from './adminUi';

interface AdminAlertsProps {
  alertSettings: AlertSettings;
  onToast: (message: string) => void;
}

export function AdminAlerts({ alertSettings, onToast }: AdminAlertsProps) {
  const [form, setForm] = useState<AlertSettings>(alertSettings);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(alertSettings);
  }, [alertSettings]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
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

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-28 min-[900px]:pb-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অ্যালার্ট</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          অ্যাডমিন বেল নোটিফিকেশন, ড্যাশবোর্ড সতর্কতা ও ঐচ্ছিক ওয়েবহুক সেটআপ করুন
        </p>
      </div>

      {/* Alert Rules Toggle List */}
      <section className="divide-y divide-white/[0.06] rounded-[20px] border border-white/[0.06] bg-[#12181F]">
        {/* 1. New Paid Order */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                নতুন পেইড অর্ডার অ্যালার্ট
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                অর্ডার পেইড হলে ওয়েবহুক URL-এ তাৎক্ষণিক POST নোটিফিকেশন পাঠাবে।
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
        <div className="space-y-4 p-5 sm:p-6">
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

          <div className="pl-0 sm:pl-[54px]">
            <label htmlFor="alert-aging-hours" className={adminLabelClass}>
              সতর্কতার সময়সীমা (ঘণ্টা)
            </label>
            <input
              id="alert-aging-hours"
              type="number"
              min={1}
              max={720}
              disabled={!form.processingAging}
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
        </div>

        {/* 3. Low License Keys */}
        <div className="space-y-4 p-5 sm:p-6">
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

          <div className="pl-0 sm:pl-[54px]">
            <label htmlFor="alert-low-keys" className={adminLabelClass}>
              সর্বনিম্ন কী সংখ্যা (threshold)
            </label>
            <input
              id="alert-low-keys"
              type="number"
              min={0}
              max={1000}
              disabled={!form.lowLicenseKeys}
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
        </div>
      </section>

      {/* Optional Alert Webhook URL */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/[0.06] text-[#F4F1EA]">
            <Webhook className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <label htmlFor="alert-webhook-url" className="font-display block text-[15px] font-bold text-[#F4F1EA]">
              অ্যালার্ট ওয়েবহুক URL (ঐচ্ছিক)
            </label>
            <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
              URL দিলে নতুন অর্ডার/প্রসেসিং অ্যালার্ট এই ঠিকানায় পাঠানো হবে (POST)। খালি থাকলে শুধু Admin-এর ভেতরেই দেখাবে।
            </p>

            <input
              id="alert-webhook-url"
              type="url"
              value={form.webhookUrl}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, webhookUrl: e.target.value }));
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="https://your-webhook.example.com/xadik-alerts"
              className={`${adminInputClass} mt-3`}
            />

            <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/70 px-3.5 py-2.5 text-[12px] text-[#9AA7B0]">
              <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                JSON পে-লোড ফরম্যাট:{' '}
                <code className="font-mono text-[#F4F1EA]/90">
                  {'{ type, orderId, productName, amount, buyerPhone }'}
                </code>
              </span>
            </div>
          </div>
        </div>
      </section>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#F87171]"
        >
          {errorMsg}
        </p>
      )}

      {/* Save Bar */}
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
    </form>
  );
}
