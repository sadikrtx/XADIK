import {
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import { getSiteSettingsFresh, saveSiteSettings } from '../../services/adminService';
import {
  deleteCampaignAdmin,
  saveCampaignAdmin,
  toggleCampaignActiveAdmin,
  updateAbandonedCheckoutStatusAdmin,
} from '../../services/growthService';
import {
  buildAbandonedCheckoutWhatsAppUrl,
  getEligibleAbandonedCheckouts,
  type AbandonedCheckout,
  type Campaign,
} from '../../types/growthCampaigns';
import type { Product } from '../../types/product';
import {
  DEFAULT_FIRST_ORDER_COUPON_SETTINGS,
  normalizeFirstOrderCouponSettings,
  type FirstOrderCouponSettings,
  type SiteSettings,
} from '../../types/settings';
import { formatOrderDate, formatTaka } from '../../utils/format';
import {
  AdminCollapsible,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminCampaignsProps {
  campaigns: Campaign[];
  products: Product[];
  abandonedCheckouts: AbandonedCheckout[];
  settings: SiteSettings;
  initialOpenCreate?: boolean;
  onConsumeInitialCreate?: () => void;
  onToast: (payload: AdminToastPayload) => void;
}

interface CampaignDraft {
  id?: string;
  type: 'flash_sale' | 'bundle';
  titleBn: string;
  titleEn: string;
  active: boolean;
  targetScope: 'product' | 'category' | 'all';
  productSlug: string;
  productCategory: 'own' | 'subscription';
  discountPercent: number;
  startAtStr: string;
  endAtStr: string;
  bundleProductSlugs: string[];
  bundlePrice: number;
}

function toDatetimeLocalValue(d: Date | null): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function defaultEndDatetimeLocal(hoursAhead = 24): string {
  return toDatetimeLocalValue(new Date(Date.now() + hoursAhead * 3_600_000));
}

function makeEmptyDraft(products: Product[]): CampaignDraft {
  return {
    type: 'flash_sale',
    titleBn: '',
    titleEn: '',
    active: true,
    targetScope: 'product',
    productSlug: products[0]?.slug ?? '',
    productCategory: 'own',
    discountPercent: 15,
    startAtStr: toDatetimeLocalValue(new Date()),
    endAtStr: defaultEndDatetimeLocal(24),
    bundleProductSlugs: [],
    bundlePrice: 0,
  };
}

function getCampaignStatusBadge(c: Campaign, nowMs: number) {
  if (!c.active) {
    return (
      <span className="rounded-full border border-white/[0.1] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0]">
        বন্ধ
      </span>
    );
  }
  if (c.endAt && c.endAt.getTime() <= nowMs) {
    return (
      <span className="rounded-full border border-[#F87171]/35 bg-[#F87171]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#F87171]">
        মেয়াদ শেষ
      </span>
    );
  }
  if (c.startAt && c.startAt.getTime() > nowMs) {
    return (
      <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
        শিডিউলড
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
      সক্রিয়
    </span>
  );
}

export function AdminCampaigns({
  campaigns,
  products,
  abandonedCheckouts,
  settings,
  initialOpenCreate = false,
  onConsumeInitialCreate,
  onToast,
}: AdminCampaignsProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<CampaignDraft>(() => makeEmptyDraft(products));
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Campaign | null>(null);

  const [firstOrderForm, setFirstOrderForm] = useState<FirstOrderCouponSettings>(() =>
    normalizeFirstOrderCouponSettings(
      settings.firstOrderCouponSettings ?? DEFAULT_FIRST_ORDER_COUPON_SETTINGS
    )
  );
  const [savingFirstOrder, setSavingFirstOrder] = useState(false);
  const [showRemindedQueue, setShowRemindedQueue] = useState(false);

  useEffect(() => {
    setFirstOrderForm(
      normalizeFirstOrderCouponSettings(
        settings.firstOrderCouponSettings ?? DEFAULT_FIRST_ORDER_COUPON_SETTINGS
      )
    );
  }, [settings.firstOrderCouponSettings]);

  useEffect(() => {
    if (!initialOpenCreate) return;
    setDraft(makeEmptyDraft(products));
    setModalOpen(true);
    onConsumeInitialCreate?.();
  }, [initialOpenCreate, products, onConsumeInitialCreate]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products]
  );

  const selectedBundleOriginalTotal = useMemo(() => {
    const slugSet = new Set(draft.bundleProductSlugs);
    return products
      .filter((p) => slugSet.has(p.slug))
      .reduce((sum, p) => sum + (Number.isFinite(p.price) && p.price > 0 ? p.price : 0), 0);
  }, [draft.bundleProductSlugs, products]);

  const eligibleAbandoned = useMemo(
    () => getEligibleAbandonedCheckouts(abandonedCheckouts, new Date(), 60),
    [abandonedCheckouts]
  );

  const visibleAbandoned = useMemo(() => {
    if (!showRemindedQueue) return eligibleAbandoned;
    const reminded = abandonedCheckouts.filter(
      (item) => item.consent === true && item.status === 'reminded'
    );
    return [...eligibleAbandoned, ...reminded];
  }, [eligibleAbandoned, abandonedCheckouts, showRemindedQueue]);

  const openCreateModal = () => {
    setDraft(makeEmptyDraft(products));
    setModalOpen(true);
  };

  const openEditModal = (c: Campaign) => {
    setDraft({
      id: c.id,
      type: c.type,
      titleBn: c.titleBn,
      titleEn: c.titleEn,
      active: c.active,
      targetScope: c.targetScope,
      productSlug: c.productSlug || products[0]?.slug || '',
      productCategory: c.productCategory === 'subscription' ? 'subscription' : 'own',
      discountPercent: c.discountPercent || 10,
      startAtStr: toDatetimeLocalValue(c.startAt),
      endAtStr: toDatetimeLocalValue(c.endAt),
      bundleProductSlugs: [...c.bundleProductSlugs],
      bundlePrice: c.bundlePrice || 0,
    });
    setModalOpen(true);
  };

  const handleSaveCampaign = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingCampaign) return;

    const startAt = draft.startAtStr ? new Date(draft.startAtStr) : null;
    const endAt = draft.endAtStr ? new Date(draft.endAtStr) : null;
    if (startAt && Number.isNaN(startAt.getTime())) {
      onToast('সঠিক শুরুর সময় দিন');
      return;
    }
    if (endAt && Number.isNaN(endAt.getTime())) {
      onToast('সঠিক শেষের সময় দিন');
      return;
    }

    if (draft.type === 'flash_sale') {
      if (!endAt) {
        onToast('ফ্ল্যাশ সেলের শেষের সময় নির্ধারণ করুন');
        return;
      }
      if (startAt && endAt.getTime() <= startAt.getTime()) {
        onToast('শেষের সময় শুরুর সময়ের পরে হতে হবে');
        return;
      }
      if (draft.discountPercent < 1 || draft.discountPercent > 90) {
        onToast('ডিসকাউন্ট ১% থেকে ৯০% এর মধ্যে দিন');
        return;
      }
      if (draft.targetScope === 'product' && !draft.productSlug) {
        onToast('একটি প্রোডাক্ট নির্বাচন করুন');
        return;
      }
    } else {
      if (draft.bundleProductSlugs.length < 2) {
        onToast('বান্ডেলের জন্য কমপক্ষে ২টি প্রোডাক্ট নির্বাচন করুন');
        return;
      }
      if (draft.bundlePrice <= 0) {
        onToast('বান্ডেলের মোট মূল্য ০ টাকার বেশি দিন');
        return;
      }
    }

    setSavingCampaign(true);
    try {
      await saveCampaignAdmin({
        ...(draft.id ? { id: draft.id } : {}),
        type: draft.type,
        titleBn: draft.titleBn,
        titleEn: draft.titleEn,
        active: draft.active,
        targetScope: draft.targetScope,
        productSlug: draft.targetScope === 'product' ? draft.productSlug : '',
        productCategory: draft.targetScope === 'category' ? draft.productCategory : '',
        discountPercent: draft.type === 'flash_sale' ? draft.discountPercent : 0,
        startAt,
        endAt,
        bundleProductSlugs: draft.type === 'bundle' ? draft.bundleProductSlugs : [],
        bundlePrice: draft.type === 'bundle' ? draft.bundlePrice : 0,
      });
      setModalOpen(false);
      onToast(draft.id ? 'ক্যাম্পেইন আপডেট হয়েছে' : 'নতুন ক্যাম্পেইন তৈরি হয়েছে');
    } catch {
      onToast('ক্যাম্পেইন সংরক্ষণ করা যায়নি');
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleToggleActive = async (c: Campaign) => {
    if (busyId) return;
    setBusyId(c.id);
    try {
      await toggleCampaignActiveAdmin(c.id, !c.active);
      onToast(!c.active ? 'ক্যাম্পেইন চালু হয়েছে' : 'ক্যাম্পেইন বন্ধ হয়েছে');
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete || busyId) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteCampaignAdmin(confirmDelete.id);
      setConfirmDelete(null);
      onToast('ক্যাম্পেইন মুছে ফেলা হয়েছে');
    } catch {
      onToast('ক্যাম্পেইন মোছা যায়নি');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveFirstOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingFirstOrder) return;
    setSavingFirstOrder(true);
    try {
      const fresh = await getSiteSettingsFresh();
      await saveSiteSettings({
        ...fresh,
        firstOrderCouponSettings: normalizeFirstOrderCouponSettings(firstOrderForm),
      });
      onToast('প্রথম অর্ডার কুপন সেটিংস সেভ হয়েছে');
    } catch {
      onToast('সেভ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSavingFirstOrder(false);
    }
  };

  const handleAbandonedAction = async (
    id: string,
    status: 'reminded' | 'dismissed'
  ) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await updateAbandonedCheckoutStatusAdmin(id, status);
      onToast(
        status === 'reminded'
          ? 'রিমাইন্ডার পাঠানো হিসেবে চিহ্নিত'
          : 'কিউ থেকে সরানো হয়েছে'
      );
    } catch {
      onToast('আপডেট করা যায়নি');
    } finally {
      setBusyId(null);
    }
  };

  const nowMs = Date.now();

  return (
    <div className="space-y-5">
      {/* Header + Create Button */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            ক্যাম্পেইন, ফ্ল্যাশ সেল ও ফলো-আপ
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            রিয়েল ফ্ল্যাশ সেল টাইমার, প্রোডাক্ট বান্ডেল, প্রথম অর্ডার কুপন ও অপ্ট-ইন ফলো-আপ কিউ
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] px-4 py-2 text-[13.5px] font-bold text-[#0B0F14]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন ক্যাম্পেইন</span>
        </button>
      </div>

      {/* Campaigns Grid / Empty State */}
      {campaigns.length === 0 ? (
        <AdminEmptyState
          icon={Flame}
          title="এখনো কোনো ফ্ল্যাশ সেল বা বান্ডেল নেই"
          description="টাইমড ফ্ল্যাশ সেল বা ২+ প্রোডাক্টের বান্ডেল তৈরি করলে স্টোর ও প্রোডাক্ট পেজে লাইভ কাউন্টডাউন সহ দেখাবে। মেয়াদ শেষ হলে স্বয়ংক্রিয়ভাবে আসল দামে ফিরে যাবে।"
          actionLabel="প্রথম ক্যাম্পেইন তৈরি করুন"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((c) => {
            const isFlash = c.type === 'flash_sale';
            const targetSummary = isFlash
              ? c.targetScope === 'all'
                ? 'সব প্রোডাক্ট'
                : c.targetScope === 'category'
                  ? `ক্যাটাগরি: ${c.productCategory}`
                  : `প্রোডাক্ট: ${c.productSlug}`
              : `${c.bundleProductSlugs.length}টি প্রোডাক্টের বান্ডেল`;

            return (
              <article
                key={c.id}
                className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        {isFlash ? (
                          <Flame className="h-3 w-3 text-[#E9A426]" aria-hidden="true" />
                        ) : (
                          <Layers className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                        )}
                        <span>{isFlash ? 'ফ্ল্যাশ সেল' : 'বান্ডেল অফার'}</span>
                      </span>
                      {getCampaignStatusBadge(c, nowMs)}
                    </div>

                    <ToggleSwitch
                      checked={c.active}
                      disabled={busyId === c.id}
                      onChange={() => void handleToggleActive(c)}
                      label={`${c.titleBn || c.id} চালু বা বন্ধ`}
                    />
                  </div>

                  <h2 className="font-display mt-3 text-[16.5px] font-bold text-[#F4F1EA]">
                    {c.titleBn || c.titleEn || targetSummary}
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[#9AA7B0]">{targetSummary}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px] tabular-nums">
                    {isFlash ? (
                      <span className="font-display font-bold text-[#E9A426]">
                        -{c.discountPercent}% ছাড়
                      </span>
                    ) : (
                      <span className="font-display font-bold text-[#E9A426]">
                        বান্ডেল মূল্য {formatTaka(c.bundlePrice)}
                      </span>
                    )}
                    {c.endAt && (
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#9AA7B0]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>শেষ: {formatOrderDate(c.endAt)}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>এডিট</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => setConfirmDelete(c)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#F87171]/25 bg-[#F87171]/10 px-3 py-1.5 text-[12.5px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মুছুন</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Collapsed-by-default: First-Order Auto Coupon Settings */}
      <AdminCollapsible
        title="প্রথম অর্ডার ওয়েলকাম কুপন (Auto Coupon)"
        subtitle="নতুন মোবাইল নম্বর চেকআউটে দিলে এক-ট্যাপ ওয়েলকাম ছাড় দেখাবে (০ রাখলে বন্ধ)"
        badge={
          firstOrderForm.enabled && firstOrderForm.value > 0
            ? firstOrderForm.type === 'percent'
              ? `চালু (${firstOrderForm.value}%)`
              : `চালু (${formatTaka(firstOrderForm.value)})`
            : 'বন্ধ'
        }
        defaultOpen={false}
      >
        <form onSubmit={handleSaveFirstOrder} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <div>
                <p className="text-[14px] font-bold text-[#F4F1EA]">
                  প্রথম অর্ডার ওয়েলকাম কুপন চালু
                </p>
                <p className="text-[12px] text-[#9AA7B0]">
                  প্রতিটি মোবাইল নম্বরে মাত্র একবার (ONE-TIME) কাজ করবে
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={firstOrderForm.enabled}
              onChange={(next) => setFirstOrderForm((p) => ({ ...p, enabled: next }))}
              label="প্রথম অর্ডার কুপন চালু"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="fo-type" className={adminLabelClass}>
                ছাড়ের ধরন
              </label>
              <select
                id="fo-type"
                value={firstOrderForm.type}
                onChange={(e) =>
                  setFirstOrderForm((p) => ({
                    ...p,
                    type: e.target.value === 'fixed' ? 'fixed' : 'percent',
                  }))
                }
                className={adminInputClass}
              >
                <option value="percent">শতাংশ (%)</option>
                <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
              </select>
            </div>

            <div>
              <label htmlFor="fo-value" className={adminLabelClass}>
                মান {firstOrderForm.type === 'percent' ? '(%)' : '(৳)'}
              </label>
              <input
                id="fo-value"
                type="number"
                min={0}
                max={firstOrderForm.type === 'percent' ? 90 : 100000}
                value={firstOrderForm.value}
                onChange={(e) =>
                  setFirstOrderForm((p) => ({
                    ...p,
                    value: Math.max(0, Math.round(Number(e.target.value || 0))),
                  }))
                }
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="fo-min" className={adminLabelClass}>
                মিনিমাম অর্ডার (৳)
              </label>
              <input
                id="fo-min"
                type="number"
                min={0}
                value={firstOrderForm.minAmount}
                onChange={(e) =>
                  setFirstOrderForm((p) => ({
                    ...p,
                    minAmount: Math.max(0, Math.round(Number(e.target.value || 0))),
                  }))
                }
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="fo-days" className={adminLabelClass}>
                মেয়াদ (দিন)
              </label>
              <input
                id="fo-days"
                type="number"
                min={1}
                max={365}
                value={firstOrderForm.validDays}
                onChange={(e) =>
                  setFirstOrderForm((p) => ({
                    ...p,
                    validDays: Math.max(1, Math.min(365, Math.round(Number(e.target.value || 7)))),
                  }))
                }
                className={`${adminInputClass} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingFirstOrder}
              className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[12px] px-4 py-2 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              {savingFirstOrder ? 'সংরক্ষণ হচ্ছে...' : 'প্রথম অর্ডার সেটিংস সেভ করুন'}
            </button>
          </div>
        </form>
      </AdminCollapsible>

      {/* Collapsed-by-default: Opt-In Abandoned Checkout Follow-Up Queue */}
      <AdminCollapsible
        title="অসম্পূর্ণ চেকআউট ফলো-আপ কিউ (Opt-In)"
        subtitle="যেসব ক্রেতা চেকআউটে রিমাইন্ডার সম্মতি দিয়েছেন এবং ১+ ঘণ্টা পরেও অর্ডার করেননি"
        badge={
          eligibleAbandoned.length > 0 ? `${eligibleAbandoned.length}টি বাকি` : '০ বাকি'
        }
        defaultOpen={false}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] text-[#9AA7B0]">
              শুধুমাত্র opt-in সম্মতি দেওয়া মোবাইল নম্বরগুলোই এখানে প্রদর্শিত হয়।
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[#9AA7B0]">
              <input
                type="checkbox"
                checked={showRemindedQueue}
                onChange={(e) => setShowRemindedQueue(e.target.checked)}
                className="h-4 w-4 accent-[#2DD4BF]"
              />
              <span>আগে পাঠানো আইটেমও দেখান</span>
            </label>
          </div>

          {visibleAbandoned.length === 0 ? (
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14] px-4 py-6 text-center text-[13px] text-[#9AA7B0]">
              ১+ ঘণ্টা পেরোনো কোনো পেন্ডিং অপ্ট-ইন চেকআউট নেই।
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleAbandoned.map((item) => {
                const waUrl = buildAbandonedCheckoutWhatsAppUrl(item);
                const isReminded = item.status === 'reminded';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[14px] font-bold text-[#F4F1EA]">
                          {item.productName}
                        </span>
                        <span className="font-display text-[13px] font-bold text-[#E9A426] tabular-nums">
                          {formatTaka(item.amount)}
                        </span>
                        {isReminded && (
                          <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#2DD4BF]">
                            রিমাইন্ডার পাঠানো
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12.5px] text-[#9AA7B0] tabular-nums">
                        {item.buyerName || 'ক্রেতা'} · {item.buyerPhone} ·{' '}
                        {formatOrderDate(item.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-gradient-accent inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-bold text-[#0B0F14]"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                      {!isReminded && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleAbandonedAction(item.id, 'reminded')}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.12] bg-[#12181F] px-2.5 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>পাঠানো হয়েছে</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleAbandonedAction(item.id, 'dismissed')}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.1] bg-[#12181F] px-2.5 py-1.5 text-[12px] font-semibold text-[#9AA7B0] hover:text-[#F87171] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdminCollapsible>

      {/* Create / Edit Campaign Modal (starts closed) */}
      <AdminModal
        open={modalOpen}
        title={draft.id ? 'ক্যাম্পেইন এডিট করুন' : 'নতুন ফ্ল্যাশ সেল বা বান্ডেল'}
        subtitle="মেয়াদ শেষ হলে স্বয়ংক্রিয়ভাবে রেগুলার দামে ফিরে যাবে"
        onClose={() => {
          if (!savingCampaign) setModalOpen(false);
        }}
      >
        <form onSubmit={handleSaveCampaign} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, type: 'flash_sale' }))}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border px-3 text-[13px] font-bold transition-colors ${
                draft.type === 'flash_sale'
                  ? 'border-[#E9A426] bg-[#E9A426]/15 text-[#E9A426]'
                  : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0]'
              }`}
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>ফ্ল্যাশ সেল</span>
            </button>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, type: 'bundle' }))}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border px-3 text-[13px] font-bold transition-colors ${
                draft.type === 'bundle'
                  ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                  : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0]'
              }`}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>বান্ডেল অফার</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="cmp-title-bn" className={adminLabelClass}>
                শিরোনাম (বাংলা)
              </label>
              <input
                id="cmp-title-bn"
                type="text"
                value={draft.titleBn}
                onChange={(e) => setDraft((p) => ({ ...p, titleBn: e.target.value }))}
                placeholder="যেমন: উইকেন্ড ফ্ল্যাশ সেল"
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="cmp-title-en" className={adminLabelClass}>
                Title (English)
              </label>
              <input
                id="cmp-title-en"
                type="text"
                value={draft.titleEn}
                onChange={(e) => setDraft((p) => ({ ...p, titleEn: e.target.value }))}
                placeholder="e.g. Weekend Flash Sale"
                className={adminInputClass}
              />
            </div>
          </div>

          {draft.type === 'flash_sale' ? (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="cmp-scope" className={adminLabelClass}>
                    কোথায় প্রযোজ্য
                  </label>
                  <select
                    id="cmp-scope"
                    value={draft.targetScope}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        targetScope:
                          e.target.value === 'all' || e.target.value === 'category'
                            ? e.target.value
                            : 'product',
                      }))
                    }
                    className={adminInputClass}
                  >
                    <option value="product">নির্দিষ্ট প্রোডাক্ট</option>
                    <option value="category">নির্দিষ্ট ক্যাটাগরি</option>
                    <option value="all">সব প্রোডাক্ট</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cmp-discount" className={adminLabelClass}>
                    ছাড় (%) — ১ থেকে ৯০
                  </label>
                  <input
                    id="cmp-discount"
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={draft.discountPercent}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        discountPercent: Math.max(0, Math.min(90, Math.round(Number(e.target.value || 0)))),
                      }))
                    }
                    className={`${adminInputClass} tabular-nums`}
                  />
                </div>
              </div>

              {draft.targetScope === 'product' && (
                <div>
                  <label htmlFor="cmp-product" className={adminLabelClass}>
                    প্রোডাক্ট নির্বাচন করুন
                  </label>
                  <select
                    id="cmp-product"
                    value={draft.productSlug}
                    onChange={(e) => setDraft((p) => ({ ...p, productSlug: e.target.value }))}
                    className={adminInputClass}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.slug}>
                        {p.name} ({formatTaka(p.price)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {draft.targetScope === 'category' && (
                <div>
                  <label htmlFor="cmp-category" className={adminLabelClass}>
                    ক্যাটাগরি নির্বাচন করুন
                  </label>
                  <select
                    id="cmp-category"
                    value={draft.productCategory}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        productCategory: e.target.value === 'subscription' ? 'subscription' : 'own',
                      }))
                    }
                    className={adminInputClass}
                  >
                    <option value="own">নিজস্ব প্রোডাক্ট (own)</option>
                    <option value="subscription">সাবস্ক্রিপশন (subscription)</option>
                  </select>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div>
                <p className={adminLabelClass}>
                  বান্ডেলের প্রোডাক্ট (কমপক্ষে ২টি নির্বাচন করুন)
                </p>
                <div className="admin-no-scrollbar max-h-44 space-y-1.5 overflow-y-auto rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-3">
                  {activeProducts.map((p) => {
                    const checked = draft.bundleProductSlugs.includes(p.slug);
                    return (
                      <label
                        key={p.slug}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13px] text-[#F4F1EA] hover:bg-white/[0.04]"
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                bundleProductSlugs: e.target.checked
                                  ? [...prev.bundleProductSlugs, p.slug]
                                  : prev.bundleProductSlugs.filter((s) => s !== p.slug),
                              }))
                            }
                            className="h-4 w-4 accent-[#2DD4BF]"
                          />
                          <span>{p.name}</span>
                        </span>
                        <span className="text-[12px] text-[#9AA7B0] tabular-nums">
                          {p.price > 0 ? formatTaka(p.price) : '—'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                  <label htmlFor="cmp-bundle-price" className="font-medium text-[#F4F1EA]">
                    বান্ডেল মূল্য (৳)
                  </label>
                  {selectedBundleOriginalTotal > 0 && (
                    <span className="text-[#2DD4BF] tabular-nums">
                      আলাদা দাম: {formatTaka(selectedBundleOriginalTotal)}
                    </span>
                  )}
                </div>
                <input
                  id="cmp-bundle-price"
                  type="number"
                  min={1}
                  required
                  value={draft.bundlePrice}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bundlePrice: Math.max(0, Math.round(Number(e.target.value || 0))),
                    }))
                  }
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="cmp-start" className={adminLabelClass}>
                শুরুর সময় (ঐচ্ছিক)
              </label>
              <input
                id="cmp-start"
                type="datetime-local"
                value={draft.startAtStr}
                onChange={(e) => setDraft((p) => ({ ...p, startAtStr: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="cmp-end" className={adminLabelClass}>
                শেষের সময় {draft.type === 'flash_sale' ? '(আবশ্যক)' : '(ঐচ্ছিক)'}
              </label>
              <input
                id="cmp-end"
                type="datetime-local"
                required={draft.type === 'flash_sale'}
                value={draft.endAtStr}
                onChange={(e) => setDraft((p) => ({ ...p, endAtStr: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[12px] border border-white/[0.06] bg-[#0B0F14] px-4 py-3">
            <span className="text-[13.5px] font-semibold text-[#F4F1EA]">ক্যাম্পেইন চালু রাখুন</span>
            <ToggleSwitch
              checked={draft.active}
              onChange={(next) => setDraft((p) => ({ ...p, active: next }))}
              label="ক্যাম্পেইন চালু"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={savingCampaign}
              onClick={() => setModalOpen(false)}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.12] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingCampaign}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[12px] px-5 py-2 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              {savingCampaign ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={confirmDelete !== null}
        title="ক্যাম্পেইন মুছে ফেলবেন?"
        description="এটি মুছলে স্টোর থেকে অফারটি সাথে সাথে সরে যাবে এবং রেগুলার মূল্য প্রযোজ্য হবে।"
        confirmLabel="মুছে ফেলুন"
        danger
        busy={busyId !== null}
        onConfirm={() => void handleDeleteConfirmed()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
