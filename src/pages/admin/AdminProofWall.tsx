import { Eye, EyeOff, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { saveSiteSettings } from '../../services/adminService';
import {
  setPaymentProofHidden,
  syncAllPaidOrdersAndMetrics,
} from '../../services/proofMetricsService';
import type { Order } from '../../types/order';
import {
  formatRelativeTimeLocalized,
  maskBuyerNamePhone,
  type PaymentProof,
} from '../../types/proofAndUpdates';
import type { SiteSettings } from '../../types/settings';
import { formatTaka } from '../../utils/format';
import { AdminEmptyState, ToggleSwitch } from './adminUi';

interface AdminProofWallProps {
  orders: Order[];
  proofs: PaymentProof[];
  settings: SiteSettings;
  onToast: (message: string) => void;
}

export function AdminProofWall({ orders, proofs, settings, onToast }: AdminProofWallProps) {
  const [savingMaster, setSavingMaster] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const wallEnabled = settings.paymentProofWallEnabled !== false;

  const paidOrders = useMemo(
    () => orders.filter((o) => o.status === 'paid' || o.status === 'delivered'),
    [orders]
  );

  const proofById = useMemo(() => {
    const map = new Map<string, PaymentProof>();
    for (const p of proofs) {
      map.set(p.orderId, p);
    }
    return map;
  }, [proofs]);

  const visibleCount = paidOrders.filter((o) => {
    const p = proofById.get(o.orderId);
    return p ? !p.hidden : false;
  }).length;

  const handleToggleMaster = async (next: boolean) => {
    if (savingMaster) return;
    setSavingMaster(true);
    try {
      await saveSiteSettings({
        ...settings,
        paymentProofWallEnabled: next,
      });
      onToast(next ? 'পেমেন্ট প্রমাণ ওয়াল চালু হয়েছে' : 'পেমেন্ট প্রমাণ ওয়াল বন্ধ করা হয়েছে');
    } catch {
      onToast('সেটিংস সেভ করা যায়নি');
    } finally {
      setSavingMaster(false);
    }
  };

  const handleSyncAll = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await syncAllPaidOrdersAndMetrics(orders, proofs);
      onToast(`${res.syncedProofs}টি পেইড অর্ডার ও লাইভ কাউন্টার সিঙ্ক হয়েছে`);
    } catch {
      onToast('সিঙ্ক করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleOrderHidden = async (order: Order, nextHidden: boolean) => {
    if (togglingId) return;
    setTogglingId(order.orderId);
    try {
      await setPaymentProofHidden(order.orderId, nextHidden, order);
      onToast(nextHidden ? 'অর্ডারটি ওয়াল থেকে লুকানো হয়েছে' : 'অর্ডারটি ওয়ালে দেখানো হবে');
    } catch {
      onToast('আপডেট করা যায়নি');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#F4F1EA]">
            পেমেন্ট প্রমাণ ওয়াল
          </h2>
          <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
            আসল পেইড ও ডেলিভার্ড অর্ডার থেকে স্বয়ংক্রিয় মাস্কড কার্ড — কখনো সম্পূর্ণ ফোন নম্বর প্রকাশ হয় না
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSyncAll()}
          disabled={syncing}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2 text-[13px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{syncing ? 'সিঙ্ক হচ্ছে...' : 'অর্ডার থেকে সিঙ্ক করুন'}</span>
        </button>
      </div>

      {/* Master Show/Hide Toggle Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div className="min-w-0 flex-1">
          <p className="font-display text-[16px] font-bold text-[#F4F1EA]">
            হোম ও স্টোরে প্রমাণ ওয়াল দেখান
          </p>
          <p className="mt-1 text-[13px] text-[#9AA7B0]">
            পেইড অর্ডার ০টি থাকলে চালু থাকলেও সেকশনটি স্বয়ংক্রিয়ভাবে লুকানো থাকে। বর্তমানে দৃশ্যমান কার্ড: {visibleCount}টি।
          </p>
        </div>
        <ToggleSwitch
          checked={wallEnabled}
          disabled={savingMaster}
          onChange={(next) => void handleToggleMaster(next)}
          label="পেমেন্ট প্রমাণ ওয়াল চালু/বন্ধ"
        />
      </div>

      {/* Privacy Guarantee Banner */}
      <div className="flex items-start gap-2.5 rounded-[16px] border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] px-4 py-3 text-[12.5px] text-[#9AA7B0]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
        <span>
          পাবলিক কালেকশনে শুধু প্রথম নাম ও নম্বরের শেষ ৪ ডিজিট (যেমন: <strong className="text-[#F4F1EA]">রাহিম ••••1234</strong>) সেভ হয়। সম্পূর্ণ নম্বর বা ইমেইল কখনো পাবলিক পেজে যায় না।
        </span>
      </div>

      {/* Paid Orders List */}
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <h3 className="font-display text-[16px] font-bold text-[#F4F1EA]">
          পেইড ও ডেলিভার্ড অর্ডারসমূহ ({paidOrders.length})
        </h3>

        {paidOrders.length === 0 ? (
          <div className="mt-4">
            <AdminEmptyState
              icon={ShieldCheck}
              title="এখনো কোনো পেইড অর্ডার নেই"
              description="প্রথম পেইড বা ডেলিভার্ড অর্ডার সম্পন্ন হলেই এখানে মাস্কড কার্ড চলে আসবে এবং হোম/স্টোরে দেখাবে।"
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/60">
            {paidOrders.map((order) => {
              const proof = proofById.get(order.orderId);
              const isHidden = proof ? proof.hidden : false;
              const maskedPreview = proof?.maskedBuyer || maskBuyerNamePhone(order.buyerName, order.buyerPhone);

              return (
                <div
                  key={order.orderId}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-[#9AA7B0]">{order.orderId}</span>
                      <span className="font-display text-[14.5px] font-bold text-[#F4F1EA]">
                        {order.productName}
                      </span>
                      <span className="font-display text-[14px] font-extrabold tabular-nums text-[#E9A426]">
                        {formatTaka(order.amount)}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
                      পাবলিক প্রিভিউ: <strong className="text-[#F4F1EA]">{maskedPreview}</strong>
                      {order.paymentMethod ? ` · ${order.paymentMethod.toUpperCase()}` : ''} ·{' '}
                      {formatRelativeTimeLocalized(order.paidAt || order.createdAt, 'bn')}
                      {!proof && ' · (সিঙ্ক বাকি)'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={togglingId === order.orderId}
                    onClick={() => void handleToggleOrderHidden(order, !isHidden)}
                    className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      isHidden
                        ? 'border-white/[0.1] bg-[#12181F] text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]'
                        : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/15'
                    }`}
                  >
                    {isHidden ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>লুকানো</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>দৃশ্যমান</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
