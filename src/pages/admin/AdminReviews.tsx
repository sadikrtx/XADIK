import {
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Loader2,
  MessageSquareReply,
  Pin,
  RotateCcw,
  Send,
  Square,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  deleteReview,
  updateReviewFields,
  updateReviewStatus,
} from '../../services/adminService';
import { markOrderReviewReminderSentAdmin } from '../../services/growthService';
import {
  buildReviewReminderWhatsAppUrl,
  getReviewRequestQueue,
} from '../../types/growthCampaigns';
import type { Order } from '../../types/order';
import type { Review } from '../../types/review';
import { formatOrderDate } from '../../utils/format';
import {
  AdminCollapsible,
  AdminEmptyState,
  adminInputClass,
  ConfirmDialog,
  type AdminToastPayload,
} from './adminUi';

type ReviewFilter = 'pending' | 'approved' | 'featured' | 'all';

interface AdminReviewsProps {
  reviews: Review[];
  orders?: Order[];
  onToast: (payload: AdminToastPayload) => void;
}

export function AdminReviews({ reviews, orders = [], onToast }: AdminReviewsProps) {
  const [filter, setFilter] = useState<ReviewFilter>('pending');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reminderBusyOrderId, setReminderBusyOrderId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const pendingCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedCount = reviews.filter((r) => r.status === 'approved').length;
  const featuredCount = reviews.filter((r) => Boolean(r.featured)).length;

  const reviewQueue = useMemo(() => getReviewRequestQueue(orders, reviews), [orders, reviews]);
  const overdueQueueCount = useMemo(
    () => reviewQueue.filter((item) => item.isOverdue3d).length,
    [reviewQueue]
  );

  const handleMarkReminderSent = async (orderId: string) => {
    if (reminderBusyOrderId) return;
    setReminderBusyOrderId(orderId);
    try {
      await markOrderReviewReminderSentAdmin(orderId);
      onToast(`অর্ডার #${orderId} রিভিউ রিমাইন্ডার লগ সংরক্ষণ হয়েছে`);
    } catch {
      onToast('রিমাইন্ডার লগ সেভ করা যায়নি');
    } finally {
      setReminderBusyOrderId(null);
    }
  };

  const ratingSummary = useMemo(() => {
    const counts = [0, 0, 0, 0, 0]; // index 0 = 1★, index 4 = 5★
    let sum = 0;
    for (const r of reviews) {
      const clamped = Math.max(1, Math.min(5, Math.round(r.rating || 5)));
      counts[clamped - 1] += 1;
      sum += clamped;
    }
    const avg = reviews.length > 0 ? sum / reviews.length : 0;
    return { avg, counts };
  }, [reviews]);

  const filtered = useMemo(() => {
    if (filter === 'all') return reviews;
    if (filter === 'featured') return reviews.filter((r) => Boolean(r.featured));
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  const filteredIds = useMemo(() => filtered.map((r) => r.id), [filtered]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.has(id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredIds));
    }
  };

  const handleStatusChange = async (review: Review, nextStatus: 'pending' | 'approved') => {
    const previousStatus = review.status;
    setBusyId(review.id);
    try {
      await updateReviewStatus(review.id, nextStatus);
      onToast({
        message: nextStatus === 'approved' ? 'রিভিউ অনুমোদন হয়েছে' : 'রিভিউ পেন্ডিং-এ সরানো হয়েছে',
        undoLabel: 'আনডু',
        onUndo: () => {
          void updateReviewStatus(review.id, previousStatus);
        },
      });
    } catch {
      onToast('আপডেট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (review: Review) => {
    const nextFeatured = !review.featured;
    setBusyId(review.id);
    try {
      await updateReviewFields(review.id, { featured: nextFeatured });
      onToast(nextFeatured ? 'রিভিউ ফিচার্ড হিসেবে পিন হয়েছে' : 'ফিচার্ড থেকে সরানো হয়েছে');
    } catch {
      onToast('আপডেট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveReply = async (review: Review) => {
    const text = (replyDrafts[review.id] ?? review.reply ?? '').trim();
    setBusyId(review.id);
    try {
      await updateReviewFields(review.id, { reply: text });
      setOpenReplyId(null);
      onToast(text ? 'অ্যাডমিন রিপ্লাই সেভ হয়েছে' : 'অ্যাডমিন রিপ্লাই মুছে ফেলা হয়েছে');
    } catch {
      onToast('রিপ্লাই সেভ করা যায়নি');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteReview(deleteTarget.id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      onToast('রিভিউ মুছে ফেলা হয়েছে');
    } catch {
      onToast('মুছে ফেলা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkStatus = async (nextStatus: 'approved' | 'pending') => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      await Promise.all(ids.map((id) => updateReviewStatus(id, nextStatus)));
      setSelectedIds(new Set());
      onToast(
        nextStatus === 'approved'
          ? `${ids.length}টি রিভিউ অনুমোদন হয়েছে`
          : `${ids.length}টি রিভিউ পেন্ডিং করা হয়েছে`
      );
    } catch {
      onToast('সবগুলো আপডেট করা যায়নি');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      await Promise.all(ids.map((id) => deleteReview(id)));
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      onToast(`${ids.length}টি রিভিউ মুছে ফেলা হয়েছে`);
    } catch {
      onToast('সবগুলো মুছে ফেলা যায়নি');
    } finally {
      setBulkBusy(false);
    }
  };

  const chips: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'pending', label: 'পেন্ডিং', count: pendingCount },
    { id: 'approved', label: 'অনুমোদিত', count: approvedCount },
    { id: 'featured', label: 'ফিচার্ড', count: featuredCount },
    { id: 'all', label: 'সব', count: reviews.length },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">রিভিউ</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          অনুমোদন করা রিভিউগুলো হোম পেজে দেখাবে — সেরা রিভিউ পিন ও রিপ্লাই করুন
        </p>
      </div>

      {/* Real Average Rating Summary */}
      {reviews.length > 0 && (
        <section className="grid grid-cols-1 gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:grid-cols-12 sm:items-center">
          <div className="flex items-center gap-4 sm:col-span-4">
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-[16px] border border-[#E9A426]/30 bg-[#E9A426]/10">
              <span className="font-display text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                {ratingSummary.avg.toFixed(1)}
              </span>
              <span className="text-[10px] font-semibold text-[#9AA7B0]">/ 5.0</span>
            </div>
            <div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= Math.round(ratingSummary.avg)
                        ? 'fill-[#E9A426] text-[#E9A426]'
                        : 'fill-transparent text-white/[0.14]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[13px] text-[#F4F1EA] tabular-nums">
                মোট {reviews.length}টি রিভিউ
              </p>
              <p className="text-[11.5px] text-[#9AA7B0] tabular-nums">
                {approvedCount}টি লাইভ · {featuredCount}টি ফিচার্ড
              </p>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-8">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = ratingSummary.counts[star - 1];
              const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-[12px]">
                  <span className="w-8 shrink-0 font-semibold text-[#9AA7B0] tabular-nums">
                    {star}★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0B0F14]">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#E9A426] transition-[width] duration-200"
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right text-[#9AA7B0] tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Collapsed-by-default Review Request Queue */}
      <AdminCollapsible
        title="রিভিউ রিকোয়েস্ট কিউ"
        subtitle="ডেলিভারি সম্পন্ন হওয়া যেসব অর্ডারে এখনো রিভিউ আসেনি (৩+ দিনে লাল/সোনালি হাইলাইট)"
        badge={
          overdueQueueCount > 0
            ? `${reviewQueue.length}টি বাকি · ${overdueQueueCount}টি ৩+ দিন`
            : `${reviewQueue.length}টি বাকি`
        }
        defaultOpen={false}
      >
        {reviewQueue.length === 0 ? (
          <p className="text-[13px] text-[#9AA7B0]">
            সব ডেলিভার্ড অর্ডার রিভিউ পেয়েছে অথবা এখনো ডেলিভারি বাকি।
          </p>
        ) : (
          <div className="space-y-2.5">
            {reviewQueue.map(({ order, daysSinceDelivery, isOverdue3d }) => {
              const waUrl = buildReviewReminderWhatsAppUrl(order);
              const remBusy = reminderBusyOrderId === order.orderId;
              return (
                <div
                  key={order.orderId}
                  className={`flex flex-col gap-3 rounded-[16px] border p-4 sm:flex-row sm:items-center sm:justify-between ${
                    isOverdue3d
                      ? 'border-[#E9A426]/40 bg-[#E9A426]/[0.06]'
                      : 'border-white/[0.06] bg-[#0B0F14]/75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[13px] font-bold text-[#F4F1EA]">
                        #{order.orderId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                          isOverdue3d
                            ? 'bg-[#E9A426]/20 text-[#E9A426]'
                            : 'bg-white/[0.08] text-[#9AA7B0]'
                        }`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>ডেলিভারির {daysSinceDelivery} দিন</span>
                      </span>
                      {(order.reviewReminderCount ?? 0) > 0 && (
                        <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF] tabular-nums">
                          রিমাইন্ডার {order.reviewReminderCount} বার
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13.5px] font-semibold text-[#F4F1EA]">
                      {order.productName} · {order.buyerName}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                      {order.buyerPhone} · ডেলিভারি: {formatOrderDate(order.deliveredAt || order.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gradient-accent inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-[12.5px] font-bold text-[#0B0F14]"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      <span>রিভিউ রিমাইন্ডার</span>
                    </a>
                    <button
                      type="button"
                      disabled={remBusy}
                      onClick={() => void handleMarkReminderSent(order.orderId)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#12181F] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{remBusy ? 'সেভ হচ্ছে…' : 'পাঠানো হয়েছে'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCollapsible>

      {/* Filter Chips + Select All */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="admin-no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {chips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setFilter(chip.id);
                  setSelectedIds(new Set());
                }}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-white/[0.08] text-[#F4F1EA]'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3 py-1.5 text-[12.5px] font-medium text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            {allFilteredSelected ? (
              <CheckSquare className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            ) : (
              <Square className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{allFilteredSelected ? 'নির্বাচন বাতিল' : 'সব নির্বাচন'}</span>
          </button>
        )}
      </div>

      {/* Bulk Toolbar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#2DD4BF]/35 bg-[#12181F] px-4 py-3">
          <span className="text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
            {selectedIds.size}টি রিভিউ নির্বাচিত
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkStatus('approved')}
              className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-[12.5px] font-bold text-[#0B0F14] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>সব অনুমোদন</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkStatus('pending')}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#E9A426]/50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>পেন্ডিং করুন</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setConfirmBulkDelete(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/12 px-3 py-1.5 text-[12.5px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>মুছুন</span>
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={Star}
          title="এই তালিকায় কোনো রিভিউ নেই"
          description="ক্রেতারা রিভিউ দিলে এখানে অনুমোদন, পিন ও রিপ্লাই করতে পারবেন।"
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((review) => {
            const isBusy = busyId === review.id;
            const isSelected = selectedIds.has(review.id);
            const isReplyOpen = openReplyId === review.id;
            const replyDraft = replyDrafts[review.id] ?? review.reply ?? '';

            return (
              <article
                key={review.id}
                className={`rounded-[20px] border bg-[#12181F] p-5 transition-colors ${
                  isSelected ? 'border-[#2DD4BF]/50' : 'border-white/[0.06]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleSelect(review.id)}
                      aria-label="রিভিউ নির্বাচন করুন"
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#9AA7B0] hover:text-[#2DD4BF]"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4.5 w-4.5 text-[#2DD4BF]" aria-hidden="true" />
                      ) : (
                        <Square className="h-4.5 w-4.5" aria-hidden="true" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[15px] font-bold text-[#F4F1EA]">
                          {review.name}
                        </span>
                        {review.status === 'approved' ? (
                          <span className="rounded-full bg-[#2DD4BF] px-2.5 py-0.5 text-[11px] font-bold text-[#0B0F14]">
                            অনুমোদিত
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                            পেন্ডিং
                          </span>
                        )}
                        {review.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#E9A426]/45 bg-[#E9A426]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            <span>ফিচার্ড</span>
                          </span>
                        )}
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>যাচাইকৃত ক্রেতা{review.orderId ? ` · #${review.orderId}` : ''}</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] text-[#2DD4BF]">
                        {review.productName || 'XADIK'} ·{' '}
                        <span className="text-[#9AA7B0] tabular-nums">
                          {formatOrderDate(review.createdAt)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Marigold stars */}
                  <div className="flex items-center gap-0.5" aria-label={`${review.rating}/5`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= review.rating
                            ? 'fill-[#E9A426] text-[#E9A426]'
                            : 'fill-transparent text-white/[0.14]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-[14px] leading-relaxed text-[#F4F1EA]/90">{review.text}</p>

                {/* Existing Owner Reply */}
                {review.reply && !isReplyOpen && (
                  <div className="mt-3 rounded-[14px] border border-[#2DD4BF]/25 bg-[#0B0F14] px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold text-[#2DD4BF]">আপনার রিপ্লাই</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#F4F1EA]/85">
                      {review.reply}
                    </p>
                  </div>
                )}

                {/* Collapsible Owner Reply Composer */}
                {isReplyOpen && (
                  <div className="mt-3 space-y-2.5 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-3.5">
                    <label
                      htmlFor={`review-reply-${review.id}`}
                      className="block text-[12px] font-medium text-[#9AA7B0]"
                    >
                      রিভিউ-এর উত্তর লিখুন (খালি রেখে সেভ করলে রিপ্লাই মুছে যাবে)
                    </label>
                    <textarea
                      id={`review-reply-${review.id}`}
                      rows={2}
                      value={replyDraft}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))
                      }
                      placeholder="ধন্যবাদ! আপনার মতামত আমাদের অনুপ্রাণিত করে…"
                      className={adminInputClass}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenReplyId(null)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.1] px-3 py-1.5 text-[12px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveReply(review)}
                        className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-4 py-1.5 text-[12.5px] font-bold text-[#0B0F14] disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>সেভ করুন</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                  {review.status === 'pending' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(review, 'approved')}
                      className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 py-2 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>অনুমোদন</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(review, 'pending')}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#E9A426]/50 hover:text-[#E9A426] disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>সরান</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleFeatured(review)}
                    className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                      review.featured
                        ? 'border-[#E9A426]/45 bg-[#E9A426]/14 text-[#E9A426]'
                        : 'border-white/[0.12] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#E9A426]'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{review.featured ? 'পিন সরান' : 'ফিচার্ড পিন'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      if (isReplyOpen) {
                        setOpenReplyId(null);
                      } else {
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [review.id]: prev[review.id] ?? review.reply ?? '',
                        }));
                        setOpenReplyId(review.id);
                      }
                    }}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:opacity-60"
                  >
                    <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{review.reply ? 'রিপ্লাই এডিট' : 'রিপ্লাই'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(review)}
                    className="ml-auto inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-60"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="রিভিউ মুছে ফেলবেন?"
        description="এই রিভিউটি স্থায়ীভাবে মুছে ফেলা হবে এবং আর ফিরিয়ে আনা যাবে না।"
        confirmLabel="মুছুন"
        danger
        busy={busyId !== null}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        title={`${selectedIds.size}টি রিভিউ মুছে ফেলবেন?`}
        description="নির্বাচিত সব রিভিউ স্থায়ীভাবে মুছে ফেলা হবে।"
        confirmLabel="সব মুছুন"
        danger
        busy={bulkBusy}
        onConfirm={() => void handleBulkDelete()}
        onCancel={() => setConfirmBulkDelete(false)}
      />
    </div>
  );
}
