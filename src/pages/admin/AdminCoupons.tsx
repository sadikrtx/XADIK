import { Copy, Loader2, Plus, Ticket, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
import { formatTaka } from '../../utils/format';
import {
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  copyAdminText,
  ToggleSwitch,
} from './adminUi';

interface AdminCouponsProps {
  coupons: Coupon[];
  onToast: (message: string) => void;
}

export function AdminCoupons({ coupons, onToast }: AdminCouponsProps) {
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('percent');
  const [value, setValue] = useState('10');
  const [minAmount, setMinAmount] = useState('0');
  const [maxUses, setMaxUses] = useState('0');
  const [expiresAt, setExpiresAt] = useState('');

  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [togglingCode, setTogglingCode] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;

    const cleanCode = normalizeCouponCode(code);
    const valNum = Math.floor(Number(value));
    const minNum = Math.max(0, Math.floor(Number(minAmount) || 0));
    const maxNum = Math.max(0, Math.floor(Number(maxUses) || 0));

    if (!cleanCode || cleanCode.length < 2) {
      setFormError('কমপক্ষে ২ অক্ষরের কুপন কোড লিখুন (যেমন: EID20)।');
      return;
    }
    if (!/^[A-Z0-9_-]{2,40}$/.test(cleanCode)) {
      setFormError('কুপন কোডে শুধু ইংরেজি অক্ষর, সংখ্যা, - এবং _ ব্যবহার করা যাবে।');
      return;
    }
    if (coupons.some((c) => c.code === cleanCode)) {
      setFormError(`"${cleanCode}" কুপন কোডটি ইতিমধ্যে তৈরি করা আছে।`);
      return;
    }
    if (!Number.isFinite(valNum) || valNum < 1 || (type === 'percent' && valNum > 100)) {
      setFormError(
        type === 'percent'
          ? 'শতাংশ মান 1 থেকে 100-এর মধ্যে দিন।'
          : 'ফিক্সড ছাড়ের পরিমাণ কমপক্ষে ৳1 দিন।'
      );
      return;
    }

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
      });
      setCode('');
      setValue(type === 'percent' ? '10' : '100');
      setMinAmount('0');
      setMaxUses('0');
      setExpiresAt('');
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
      onToast(nextActive ? `${coupon.code} চালু করা হয়েছে` : `${coupon.code} বন্ধ করা হয়েছে`);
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
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">কুপন</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          ডিসকাউন্ট কুপন তৈরি ও নিয়ন্ত্রণ করুন — চেকআউটে স্বয়ংক্রিয়ভাবে যাচাই হয়
        </p>
      </div>

      {/* Compact Top Creation Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">নতুন কুপন তৈরি করুন</h2>
          <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-1">
            <button
              type="button"
              onClick={() => setType('percent')}
              className={`min-h-[34px] cursor-pointer rounded-[9px] px-3 text-[12px] font-bold transition-colors ${
                type === 'percent'
                  ? 'bg-[#2DD4BF] text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              % শতাংশ
            </button>
            <button
              type="button"
              onClick={() => setType('fixed')}
              className={`min-h-[34px] cursor-pointer rounded-[9px] px-3 text-[12px] font-bold transition-colors ${
                type === 'fixed'
                  ? 'bg-[#2DD4BF] text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              ৳ ফিক্সড
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="coupon-code" className={adminLabelClass}>
              কুপন কোড *
            </label>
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
              className={`${adminInputClass} font-mono uppercase tracking-wider`}
            />
          </div>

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
              ন্যূনতম অর্ডার (৳, 0 = নেই)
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
              সর্বোচ্চ ব্যবহার (0 = ∞)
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
            <label htmlFor="coupon-expiry" className={adminLabelClass}>
              মেয়াদ (ঐচ্ছিক)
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
            className="mt-3 rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] text-[#F87171]"
          >
            {formError}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.25)] disabled:opacity-65 sm:w-auto"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>তৈরি হচ্ছে…</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>কুপন তৈরি করুন</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Ticket-Style Coupon Cards Grid */}
      {coupons.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.04] text-[#9AA7B0]">
            <Ticket className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] text-[#9AA7B0]">
            এখনো কোনো কুপন তৈরি করা হয়নি। উপর থেকে প্রথম কুপন তৈরি করুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {coupons.map((coupon) => {
            const expired = isCouponExpired(coupon.expiresAt);
            const exhausted = coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses;
            const discountBadge =
              coupon.type === 'percent' ? `-${coupon.value}%` : `-${formatTaka(coupon.value)}`;

            return (
              <div
                key={coupon.code}
                className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
              >
                {/* Ticket Header with Dashed Code Box */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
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
                  </div>

                  <span className="font-display rounded-full border border-[#E9A426]/35 bg-[#E9A426]/14 px-3 py-1 text-[14px] font-extrabold text-[#E9A426] tabular-nums">
                    {discountBadge}
                  </span>
                </div>

                {/* Metadata Row */}
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[#9AA7B0] tabular-nums">
                  <span>
                    ব্যবহৃত {coupon.usedCount}/{coupon.maxUses > 0 ? coupon.maxUses : '∞'}
                  </span>
                  {coupon.minAmount > 0 && (
                    <>
                      <span className="text-white/20">·</span>
                      <span>ন্যূনতম {formatTaka(coupon.minAmount)}</span>
                    </>
                  )}
                  <span className="text-white/20">·</span>
                  <span className={expired ? 'font-semibold text-[#F87171]' : ''}>
                    {coupon.expiresAt
                      ? expired
                        ? `মেয়াদ শেষ (${coupon.expiresAt})`
                        : `মেয়াদ: ${coupon.expiresAt}`
                      : 'মেয়াদ সীমা নেই'}
                  </span>
                  {exhausted && (
                    <>
                      <span className="text-white/20">·</span>
                      <span className="font-semibold text-[#F87171]">ব্যবহার শেষ</span>
                    </>
                  )}
                </div>

                {/* Controls Footer */}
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
