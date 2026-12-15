import { Copy, Dices, Loader2, Plus, Ticket, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createCoupon,
  deleteCoupon,
  toggleCouponActive,
} from '../../services/couponsService';
import {
  isCouponExpired,
  normalizeCouponCode,
  type Coupon,
  type CouponType,
} from '../../types/adminGrowth';
import type { Order } from '../../types/order';
import { PRODUCT_CATEGORIES, type Product } from '../../types/product';
import { formatTaka } from '../../utils/format';
import {
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  copyAdminText,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminCouponsProps {
  coupons: Coupon[];
  orders?: Order[];
  products?: Product[];
  initialOpenCreate?: boolean;
  onConsumeInitialCreate?: () => void;
  onToast: (payload: AdminToastPayload) => void;
}

function generateRandomCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `XADIK-${suffix}`;
}

export function AdminCoupons({
  coupons,
  orders = [],
  products = [],
  initialOpenCreate,
  onConsumeInitialCreate,
  onToast,
}: AdminCouponsProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('percent');
  const [value, setValue] = useState('10');
  const [minAmount, setMinAmount] = useState('0');
  const [maxUses, setMaxUses] = useState('0');
  const [perCustomerLimit, setPerCustomerLimit] = useState('0');
  const [restrictedProductSlug, setRestrictedProductSlug] = useState('');
  const [restrictedCategory, setRestrictedCategory] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openModal = () => {
    setCode('');
    setType('percent');
    setValue('10');
    setMinAmount('0');
    setMaxUses('0');
    setPerCustomerLimit('0');
    setRestrictedProductSlug('');
    setRestrictedCategory('');
    setExpiresAt('');
    setFormError(null);
    setModalOpen(true);
  };

  useEffect(() => {
    if (!initialOpenCreate) return;
    openModal();
    onConsumeInitialCreate?.();
  }, [initialOpenCreate]);

  // Compute real coupon redemption count & generated revenue from orders
  const couponStatsMap = useMemo(() => {
    const map = new Map<string, { ordersCount: number; revenue: number; discountGiven: number }>();
    for (const order of orders) {
      if (order.status !== 'paid' && order.status !== 'delivered') continue;
      const usedCode = normalizeCouponCode(order.couponCode || '');
      if (!usedCode) continue;
      const cur = map.get(usedCode) ?? { ordersCount: 0, revenue: 0, discountGiven: 0 };
      cur.ordersCount += 1;
      cur.revenue += Number.isFinite(order.amount) ? order.amount : 0;
      cur.discountGiven += Number.isFinite(order.discountAmount) ? order.discountAmount : 0;
      map.set(usedCode, cur);
    }
    return map;
  }, [orders]);

  const cleanCode = normalizeCouponCode(code);
  const valNum = Math.floor(Number(value));
  const validationHint = !cleanCode || cleanCode.length < 2
    ? 'কমপক্ষে ২ অক্ষরের কুপন কোড দিন'
    : !/^[A-Z0-9_-]{2,40}$/.test(cleanCode)
      ? 'শুধু ইংরেজি অক্ষর, সংখ্যা, - এবং _ ব্যবহার করুন'
      : coupons.some((c) => c.code === cleanCode)
        ? `"${cleanCode}" ইতিমধ্যে তৈরি আছে`
        : !Number.isFinite(valNum) || valNum < 1 || (type === 'percent' && valNum > 100)
          ? type === 'percent'
            ? 'শতাংশ মান ১–১০০ এর মধ্যে দিন'
            : 'ছাড়ের পরিমাণ কমপক্ষে ৳১ দিন'
          : null;

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating || validationHint) return;

    const minNum = Math.max(0, Math.floor(Number(minAmount) || 0));
    const maxNum = Math.max(0, Math.floor(Number(maxUses) || 0));
    const perCustNum = Math.max(0, Math.floor(Number(perCustomerLimit) || 0));

    setCreating(true);
    setFormError(null);
    try {
      await createCoupon({
        code: cleanCode,
        type,
        value: valNum,
        minAmount: minNum,
        maxUses: maxNum,
        expiresAt,
        restrictedProductSlug,
        restrictedCategory,
        perCustomerLimit: perCustNum,
      });
      setModalOpen(false);
      onToast(`কুপন ${cleanCode} তৈরি হয়েছে`);
    } catch (error) {
      if (error instanceof Error && error.message === 'DUPLICATE_COUPON') {
        setFormError(`"${cleanCode}" কুপন কোডটি ইতিমধ্যে তৈরি করা আছে।`);
      } else if (error instanceof Error && error.message === 'INVALID_CODE_FORMAT') {
        setFormError('কুপন কোডের ফরম্যাট সঠিক নয়।');
      } else {
        setFormError('কুপন তৈরি করা যায়নি — আবার চেষ্টা করুন।');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (coupon: Coupon, nextActive: boolean) => {
    setTogglingCode(coupon.code);
    try {
      await toggleCouponActive(coupon.code, nextActive);
      onToast({
        message: nextActive ? `${coupon.code} চালু করা হয়েছে` : `${coupon.code} বন্ধ করা হয়েছে`,
        undoLabel: 'আনডু',
        onUndo: () => {
          void toggleCouponActive(coupon.code, !nextActive);
        },
      });
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setTogglingCode(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteCoupon(deleteTarget.code);
      onToast(`কুপন ${deleteTarget.code} মুছে ফেলা হয়েছে`);
      setDeleteTarget(null);
    } catch {
      onToast('কুপন মোছা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">কুপন</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            ডিসকাউন্ট কুপন পরিচালনা ও ব্যবহার-আয় ট্র্যাক করুন ({coupons.length}টি)
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.25)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন কুপন</span>
        </button>
      </div>

      {/* List-First Ticket Cards Grid */}
      {coupons.length === 0 ? (
        <AdminEmptyState
          icon={Ticket}
          title="এখনো কোনো কুপন তৈরি করা হয়নি"
          description="প্রচারণা বা বিশেষ অফারের জন্য ডিসকাউন্ট কুপন তৈরি করুন — চেকআউটে স্বয়ংক্রিয়ভাবে যাচাই হবে।"
          actionLabel="নতুন কুপন তৈরি করুন"
          onAction={openModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {coupons.map((coupon) => {
            const expired = isCouponExpired(coupon.expiresAt);
            const exhausted = coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses;
            const discountBadge =
              coupon.type === 'percent' ? `-${coupon.value}%` : `-${formatTaka(coupon.value)}`;
            const orderStats = couponStatsMap.get(coupon.code);

            return (
              <div
                key={coupon.code}
                className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-[12px] border border-dashed border-[#2DD4BF]/45 bg-[#0B0F14] px-3.5 py-2">
                    <span className="font-mono text-[15px] font-bold tracking-wider text-[#F4F1EA]">
                      {coupon.code}
                    </span>
                    <button
                      type="button"
                      aria-label={`${coupon.code} কপি করুন`}
                      onClick={async () => {
                        if (await copyAdminText(coupon.code)) {
                          onToast(`${coupon.code} কপি হয়েছে`);
                        }
                      }}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#9AA7B0] transition-colors hover:bg-white/[0.06] hover:text-[#2DD4BF]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <span className="font-display rounded-full border border-[#E9A426]/35 bg-[#E9A426]/14 px-3 py-1 text-[14px] font-extrabold text-[#E9A426] tabular-nums">
                    {discountBadge}
                  </span>
                </div>

                {/* Live Redemption & Revenue Strip */}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 px-3 py-2.5 text-[12px] tabular-nums">
                  <div>
                    <p className="text-[#9AA7B0]">ব্যবহার</p>
                    <p className="mt-0.5 font-display font-bold text-[#F4F1EA]">
                      {Math.max(coupon.usedCount, orderStats?.ordersCount ?? 0)} /{' '}
                      {coupon.maxUses > 0 ? coupon.maxUses : '∞'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#9AA7B0]">কুপন থেকে বিক্রি</p>
                    <p className="mt-0.5 font-display font-bold text-[#E9A426]">
                      {formatTaka(orderStats?.revenue ?? 0)}
                    </p>
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#9AA7B0] tabular-nums">
                  {coupon.minAmount > 0 && <span>ন্যূনতম {formatTaka(coupon.minAmount)}</span>}
                  {coupon.perCustomerLimit && coupon.perCustomerLimit > 0 ? (
                    <span>· জনপ্রতি {coupon.perCustomerLimit} বার</span>
                  ) : null}
                  {coupon.restrictedProductSlug && (
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-[#2DD4BF]">
                      প্রোডাক্ট: {coupon.restrictedProductSlug}
                    </span>
                  )}
                  {coupon.restrictedCategory && (
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-[#22D3EE]">
                      ক্যাটাগরি: {coupon.restrictedCategory}
                    </span>
                  )}
                  <span className={expired ? 'font-semibold text-[#F87171]' : ''}>
                    {coupon.expiresAt
                      ? expired
                        ? `মেয়াদ শেষ (${coupon.expiresAt})`
                        : `মেয়াদ: ${coupon.expiresAt}`
                      : 'মেয়াদ সীমা নেই'}
                  </span>
                  {exhausted && <span className="font-semibold text-[#F87171]">· ব্যবহার শেষ</span>}
                </div>

                {/* Footer Controls */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center gap-2.5">
                    <ToggleSwitch
                      checked={coupon.active}
                      disabled={togglingCode === coupon.code}
                      onChange={(next) => void handleToggle(coupon, next)}
                      label={`${coupon.code} চালু/বন্ধ`}
                    />
                    <span className="text-[12px] font-medium text-[#9AA7B0]">
                      {coupon.active ? 'চালু আছে' : 'বন্ধ'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(coupon)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#F87171]/25 bg-[#F87171]/10 px-3 py-1.5 text-[12px] font-semibold text-[#F87171] transition-colors hover:bg-[#F87171]/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মুছুন</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Coupon Modal (Closed by default) */}
      <AdminModal
        open={modalOpen}
        title="নতুন কুপন তৈরি করুন"
        subtitle="কোড, ছাড়ের ধরন ও ঐচ্ছিক সীমা সেট করুন"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#9AA7B0]">ছাড়ের ধরন</span>
            <div className="inline-flex rounded-[10px] border border-white/[0.08] bg-[#0B0F14] p-1">
              <button
                type="button"
                onClick={() => setType('percent')}
                className={`min-h-[32px] cursor-pointer rounded-[8px] px-3 text-[12px] font-bold transition-colors ${
                  type === 'percent' ? 'bg-[#2DD4BF] text-[#0B0F14]' : 'text-[#9AA7B0]'
                }`}
              >
                % শতাংশ
              </button>
              <button
                type="button"
                onClick={() => setType('fixed')}
                className={`min-h-[32px] cursor-pointer rounded-[8px] px-3 text-[12px] font-bold transition-colors ${
                  type === 'fixed' ? 'bg-[#2DD4BF] text-[#0B0F14]' : 'text-[#9AA7B0]'
                }`}
              >
                ৳ ফিক্সড
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="coupon-code" className={adminLabelClass}>
              কুপন কোড *
            </label>
            <div className="flex items-center gap-2">
              <input
                id="coupon-code"
                type="text"
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (formError) setFormError(null);
                }}
                placeholder="XADIK10"
                className={`${adminInputClass} flex-1 font-mono uppercase tracking-wider`}
              />
              <button
                type="button"
                onClick={() => setCode(generateRandomCouponCode())}
                title="র‍্যান্ডম কোড তৈরি"
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/50"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>অটো কোড</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="coupon-value" className={adminLabelClass}>
                {type === 'percent' ? 'ছাড় (%) *' : 'ছাড় (৳) *'}
              </label>
              <input
                id="coupon-value"
                type="number"
                min={1}
                max={type === 'percent' ? 100 : 10000000}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="coupon-min" className={adminLabelClass}>
                ন্যূনতম অর্ডার (৳, ০ = নেই)
              </label>
              <input
                id="coupon-min"
                type="number"
                min={0}
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="coupon-max-uses" className={adminLabelClass}>
                সর্বোচ্চ ব্যবহার (০ = ∞)
              </label>
              <input
                id="coupon-max-uses"
                type="number"
                min={0}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="coupon-per-cust" className={adminLabelClass}>
                জনপ্রতি সীমা (০ = ∞)
              </label>
              <input
                id="coupon-per-cust"
                type="number"
                min={0}
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="coupon-product" className={adminLabelClass}>
                নির্দিষ্ট প্রোডাক্ট (ঐচ্ছিক)
              </label>
              <select
                id="coupon-product"
                value={restrictedProductSlug}
                onChange={(e) => setRestrictedProductSlug(e.target.value)}
                className={adminInputClass}
              >
                <option value="">সব প্রোডাক্টে চলবে</option>
                {products.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="coupon-cat" className={adminLabelClass}>
                নির্দিষ্ট ক্যাটাগরি (ঐচ্ছিক)
              </label>
              <select
                id="coupon-cat"
                value={restrictedCategory}
                onChange={(e) => setRestrictedCategory(e.target.value)}
                className={adminInputClass}
              >
                <option value="">সব ক্যাটাগরিতে চলবে</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.labelBn}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="coupon-expiry" className={adminLabelClass}>
                মেয়াদ শেষের তারিখ (ঐচ্ছিক)
              </label>
              <input
                id="coupon-expiry"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] text-[#F87171]"
            >
              {formError}
            </p>
          )}

          {validationHint && !formError && (
            <p className="text-[12px] text-[#E9A426]">{validationHint}</p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 text-[13px] font-semibold text-[#9AA7B0]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={creating || Boolean(validationHint)}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] px-5 text-[13px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{creating ? 'তৈরি হচ্ছে…' : 'কুপন তৈরি করুন'}</span>
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="কুপন মুছে ফেলবেন?"
        description={
          deleteTarget
            ? `"${deleteTarget.code}" কুপনটি স্থায়ীভাবে মুছে ফেলা হবে। পুরোনো অর্ডারের তথ্য ঠিক থাকবে।`
            : ''
        }
        confirmLabel="মুছুন"
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
