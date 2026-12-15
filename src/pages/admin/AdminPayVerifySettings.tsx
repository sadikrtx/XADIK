import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  Lock,
  Radio,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  getPayVerifySettingsFresh,
  savePayVerifySettings,
} from '../../services/adminService';
import type { Order } from '../../types/order';
import { DEFAULT_PAYVERIFY_SETTINGS, type PayVerifySettings } from '../../types/payverify';
import { formatOrderDate, formatTaka } from '../../utils/format';
import {
  AdminCopyChip,
  AdminDirtyBar,
  adminInputClass,
  adminLabelClass,
  OrderStatusPill,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminPayVerifySettingsProps {
  orders?: Order[];
  onPayVerifySaved?: (next: PayVerifySettings) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
}

interface WorkerHealthTest {
  status: 'idle' | 'testing' | 'ok' | 'error';
  httpCode?: number;
  latencyMs?: number;
  message?: string;
}

export function AdminPayVerifySettings({
  orders = [],
  onPayVerifySaved,
  onDirtyChange,
  onToast,
}: AdminPayVerifySettingsProps) {
  const [form, setForm] = useState<PayVerifySettings>(DEFAULT_PAYVERIFY_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(
    JSON.stringify(DEFAULT_PAYVERIFY_SETTINGS)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [healthTest, setHealthTest] = useState<WorkerHealthTest>({ status: 'idle' });

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getPayVerifySettingsFresh()
      .then((fresh) => {
        if (!active) return;
        setForm(fresh);
        setSavedSnapshot(JSON.stringify(fresh));
        onPayVerifySaved?.(fresh);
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
  }, [onPayVerifySaved]);

  const dirty = useMemo(() => {
    if (loading) return false;
    return JSON.stringify(form) !== savedSnapshot;
  }, [form, savedSnapshot, loading]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const cleanWorkerUrl = form.deliveryWorkerUrl.trim().replace(/\/+$/, '');
  const workerUrlSafe = cleanWorkerUrl ? sanitizeExternalUrl(cleanWorkerUrl) : null;
  const workerMissing = !cleanWorkerUrl;
  const workerInvalid = cleanWorkerUrl.length > 0 && !workerUrlSafe;
  const webhookUrl = workerUrlSafe ? `${workerUrlSafe.replace(/\/+$/, '')}/webhook` : '';

  const recentGatewayOrders = useMemo(
    () =>
      orders
        .filter((o) => Boolean(o.payverifySessionId?.trim() || o.trxId?.trim()))
        .slice(0, 5),
    [orders]
  );

  const handleTestConnection = async () => {
    if (!workerUrlSafe || healthTest.status === 'testing') return;
    setHealthTest({ status: 'testing' });
    const started = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const target = `${workerUrlSafe.replace(/\/+$/, '')}/health`;
      const res = await fetch(target, {
        method: 'GET',
        signal: controller.signal,
      });
      const latencyMs = Math.round(performance.now() - started);
      if (res.ok) {
        setHealthTest({
          status: 'ok',
          httpCode: res.status,
          latencyMs,
          message: `কানেক্টেড (HTTP ${res.status} · ${latencyMs}ms)`,
        });
        onToast(`Worker কানেক্টেড (${latencyMs}ms)`);
      } else {
        setHealthTest({
          status: 'error',
          httpCode: res.status,
          latencyMs,
          message: `সার্ভার থেকে HTTP ${res.status} রেসপন্স এসেছে`,
        });
        onToast(`কানেকশন ত্রুটি (HTTP ${res.status})`);
      }
    } catch {
      const latencyMs = Math.round(performance.now() - started);
      setHealthTest({
        status: 'error',
        httpCode: 0,
        latencyMs,
        message: 'Worker-এ পৌঁছানো যায়নি (URL, CORS বা নেটওয়ার্ক চেক করুন)',
      });
      onToast('Worker কানেকশন ব্যর্থ হয়েছে');
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || workerInvalid) return;
    if (form.enabled && workerMissing) {
      onToast('PayVerify চালু করতে আগে Delivery Worker URL বসান');
      return;
    }
    setSaving(true);
    try {
      const fresh = await savePayVerifySettings({
        ...form,
        enabled: workerMissing ? false : form.enabled,
      });
      setForm(fresh);
      setSavedSnapshot(JSON.stringify(fresh));
      onPayVerifySaved?.(fresh);
      onToast('PayVerify সেটিংস সেভ হয়েছে');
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

  const steps = [
    {
      num: '১',
      label: 'Worker URL',
      done: Boolean(workerUrlSafe),
    },
    {
      num: '২',
      label: 'কানেকশন টেস্ট',
      done: healthTest.status === 'ok',
    },
    {
      num: '৩',
      label: 'চালু করুন',
      done: form.enabled && Boolean(workerUrlSafe),
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-5 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            PayVerify সেটিংস
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            অনলাইন পেমেন্ট কানেকশন ও Cloudflare Delivery Worker কনফিগার করুন
          </p>
        </div>

        {/* Health Status Pill */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold ${
            healthTest.status === 'ok'
              ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-[#2DD4BF]'
              : healthTest.status === 'error'
                ? 'border-[#F87171]/40 bg-[#F87171]/12 text-[#F87171]'
                : 'border-white/[0.1] bg-[#12181F] text-[#9AA7B0]'
          }`}
        >
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {healthTest.status === 'ok'
              ? `কানেক্টেড (${healthTest.latencyMs}ms)`
              : healthTest.status === 'error'
                ? 'কানেকশন ত্রুটি'
                : 'পরীক্ষা হয়নি'}
          </span>
        </span>
      </div>

      {/* Guided 3-Step Setup Bar */}
      <section className="grid grid-cols-3 gap-2 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-3.5">
        {steps.map((step) => (
          <div
            key={step.num}
            className={`flex items-center gap-2 rounded-[12px] border px-3 py-2.5 text-[12.5px] font-semibold ${
              step.done
                ? 'border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                : 'border-white/[0.06] bg-[#0B0F14]/70 text-[#9AA7B0]'
            }`}
          >
            {step.done ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-[#9AA7B0]/50" aria-hidden="true" />
            )}
            <span className="truncate">
              {step.num}. {step.label}
            </span>
          </div>
        ))}
      </section>

      {/* Big Enable Toggle Card (Strictly blocked if Worker URL is empty) */}
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
              PayVerify পেমেন্ট চালু
            </p>
            <p className="mt-1 text-[13px] text-[#9AA7B0]">
              বন্ধ থাকলে চেকআউটে অর্ডার সেভ হয়ে WhatsApp ফলো-আপ কার্ড দেখাবে।
            </p>
          </div>
          <ToggleSwitch
            checked={form.enabled && !workerMissing}
            disabled={workerMissing || workerInvalid}
            onChange={(next) => {
              if (next && (workerMissing || workerInvalid)) {
                onToast('আগে সঠিক Delivery Worker URL বসান');
                return;
              }
              setForm((p) => ({ ...p, enabled: next }));
            }}
            label="PayVerify পেমেন্ট চালু"
          />
        </div>

        {workerMissing && (
          <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3.5 py-2.5 text-[12.5px] font-medium text-[#E9A426]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>আগে নিচে Delivery Worker URL বসান — তারপর PayVerify চালু করা যাবে।</span>
          </div>
        )}
      </div>

      {/* Connection URLs + Test Connection */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="space-y-4">
          <div>
            <label htmlFor="pv-store-name" className={adminLabelClass}>
              স্টোরের নাম (storeName) *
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
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="pv-worker-url"
                type="url"
                value={form.deliveryWorkerUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    deliveryWorkerUrl: val,
                    enabled: val.trim() ? p.enabled : false,
                  }));
                  if (healthTest.status !== 'idle') setHealthTest({ status: 'idle' });
                }}
                placeholder="https://xadik-delivery.your-account.workers.dev"
                className={`${adminInputClass} flex-1`}
              />
              <button
                type="button"
                disabled={!workerUrlSafe || healthTest.status === 'testing'}
                onClick={() => void handleTestConnection()}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {healthTest.status === 'testing' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Activity className="h-4 w-4" aria-hidden="true" />
                )}
                <span>কানেকশন টেস্ট</span>
              </button>
            </div>

            {workerInvalid && (
              <p className="mt-1.5 text-[12px] text-[#F87171]">
                সঠিক https:// দিয়ে শুরু হওয়া Worker URL দিন।
              </p>
            )}

            {healthTest.status === 'ok' && healthTest.message && (
              <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-[#2DD4BF]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{healthTest.message}</span>
              </p>
            )}
            {healthTest.status === 'error' && healthTest.message && (
              <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-[#F87171]">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{healthTest.message}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <span className="text-[13px] font-medium text-[#E9A426]">আগে Worker URL বসান</span>
          )}
        </div>
      </section>

      {/* Recent Payment / Webhook Event Log (from real orders) */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
          সাম্প্রতিক পেমেন্ট ইভেন্ট লগ
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#9AA7B0]">
          PayVerify সেশন বা TrxID যুক্ত সর্বশেষ ৫টি অর্ডার
        </p>

        {recentGatewayOrders.length === 0 ? (
          <p className="mt-3 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/70 px-3.5 py-3 text-[12.5px] text-[#9AA7B0]">
            এখনো কোনো PayVerify পেমেন্ট ইভেন্ট রেকর্ড হয়নি।
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {recentGatewayOrders.map((order) => (
              <div
                key={order.orderId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14] px-3.5 py-2.5 text-[12.5px]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#2DD4BF]">{order.orderId}</span>
                    <OrderStatusPill status={order.status} />
                    <span className="font-bold text-[#E9A426] tabular-nums">
                      {formatTaka(order.amount)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-[#9AA7B0]">
                    {order.productName}
                    {order.trxId ? ` · Trx: ${order.trxId}` : ''}
                    {!order.trxId && order.payverifySessionId
                      ? ` · Session: ${order.payverifySessionId.slice(0, 14)}…`
                      : ''}
                  </p>
                </div>
                <span className="shrink-0 text-[11.5px] text-[#9AA7B0] tabular-nums">
                  {formatOrderDate(order.paidAt || order.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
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

      <AdminDirtyBar
        dirty={dirty}
        saving={saving}
        disabled={workerInvalid || !form.storeName.trim()}
        disabledHint={
          workerInvalid ? 'সঠিক https:// Worker URL দিন' : 'স্টোরের নাম খালি রাখা যাবে না'
        }
        onReset={() => {
          try {
            setForm(JSON.parse(savedSnapshot) as PayVerifySettings);
          } catch {
            // Ignore
          }
        }}
      />
    </form>
  );
}
