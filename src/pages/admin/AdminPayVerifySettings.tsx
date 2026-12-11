import { Loader2, Lock, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  getPayVerifySettingsFresh,
  savePayVerifySettings,
} from '../../services/adminService';
import { DEFAULT_PAYVERIFY_SETTINGS, type PayVerifySettings } from '../../types/payverify';
import { AdminCopyChip, adminInputClass, adminLabelClass, ToggleSwitch } from './adminUi';

interface AdminPayVerifySettingsProps {
  onToast: (message: string) => void;
}

export function AdminPayVerifySettings({ onToast }: AdminPayVerifySettingsProps) {
  const [form, setForm] = useState<PayVerifySettings>(DEFAULT_PAYVERIFY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getPayVerifySettingsFresh()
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

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const fresh = await savePayVerifySettings(form);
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
        <span>PayVerify সেটিংস লোড হচ্ছে…</span>
      </div>
    );
  }

  const cleanWorkerUrl = form.deliveryWorkerUrl.trim().replace(/\/+$/, '');
  const webhookUrl = cleanWorkerUrl ? `${cleanWorkerUrl}/webhook` : '';

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-28 min-[900px]:pb-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
          PayVerify সেটিংস
        </h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          অনলাইন পেমেন্ট কানেকশন ও ডেলিভারি Worker কনফিগার করুন
        </p>
      </div>

      {/* Big Enable Toggle Card */}
      <div className="flex items-center justify-between gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div>
          <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
            PayVerify পেমেন্ট চালু
          </p>
          <p className="mt-1 text-[13px] text-[#9AA7B0]">
            বন্ধ থাকলে চেকআউটে অর্ডার সেভ হয়ে WhatsApp ফলো-আপ কার্ড দেখাবে।
          </p>
        </div>
        <ToggleSwitch
          checked={form.enabled}
          onChange={(next) => setForm((p) => ({ ...p, enabled: next }))}
          label="PayVerify পেমেন্ট চালু"
        />
      </div>

      {/* Connection URLs */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="space-y-4">
          <div>
            <label htmlFor="pv-store-name" className={adminLabelClass}>
              স্টোরের নাম (storeName)
            </label>
            <input
              id="pv-store-name"
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm((p) => ({ ...p, storeName: e.target.value }))}
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="pv-worker-url" className={adminLabelClass}>
              Delivery Worker URL (deliveryWorkerUrl)
            </label>
            <input
              id="pv-worker-url"
              type="url"
              value={form.deliveryWorkerUrl}
              onChange={(e) => setForm((p) => ({ ...p, deliveryWorkerUrl: e.target.value }))}
              placeholder="https://xadik-delivery.your-account.workers.dev"
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="pv-base-url" className={adminLabelClass}>
              PayVerify API Base URL (payBaseUrl)
            </label>
            <input
              id="pv-base-url"
              type="url"
              value={form.payBaseUrl}
              onChange={(e) => setForm((p) => ({ ...p, payBaseUrl: e.target.value }))}
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="pv-web-url" className={adminLabelClass}>
              PayVerify Hosted Web URL (payWebUrl)
            </label>
            <input
              id="pv-web-url"
              type="url"
              value={form.payWebUrl}
              onChange={(e) => setForm((p) => ({ ...p, payWebUrl: e.target.value }))}
              className={adminInputClass}
            />
          </div>
        </div>
      </section>

      {/* Read-only Webhook URL Box */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <p className="font-display text-[15px] font-bold text-[#F4F1EA]">Webhook URL (Read-only)</p>
        <p className="mt-1 text-[13px] text-[#9AA7B0]">
          PayVerify মার্চেন্ট ড্যাশবোর্ডে এই URL-টি Webhook হিসেবে বসান।
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] px-4 py-3">
          {webhookUrl ? (
            <>
              <code className="break-all font-mono text-[13px] text-[#2DD4BF]">{webhookUrl}</code>
              <AdminCopyChip
                value={webhookUrl}
                onCopied={() => onToast('Webhook URL কপি হয়েছে')}
              />
            </>
          ) : (
            <span className="text-[13px] font-medium text-[#E9A426]">আগে Worker URL বসাও</span>
          )}
        </div>
      </section>

      {/* Locked Secrets Note Card (NO secret input fields!) */}
      <section className="rounded-[20px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.06] p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-[15px] font-bold text-[#F4F1EA]">
              Store Key ও Webhook Secret নিরাপদে লক করা
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
              নিরাপত্তার জন্য Store Key এবং Webhook Secret কখনো ব্রাউজার বা Firestore-এ রাখা হয় না।
              এগুলো শুধুমাত্র Cloudflare Delivery Worker-এর Secrets-এ সেট করা থাকে (
              <code className="text-[#F4F1EA]">PAYVERIFY_STORE_KEY</code> ও{' '}
              <code className="text-[#F4F1EA]">PAYVERIFY_WEBHOOK_SECRET</code>)।
            </p>
          </div>
        </div>
      </section>

      {/* Save Button */}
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
