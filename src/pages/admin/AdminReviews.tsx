import { Check, RotateCcw, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteReview, updateReviewStatus } from '../../services/adminService';
import type { Review } from '../../types/review';
import { formatOrderDate } from '../../utils/format';
import { ConfirmDialog } from './adminUi';

type ReviewFilter = 'pending' | 'approved' | 'all';

interface AdminReviewsProps {
  reviews: Review[];
  onToast: (message: string) => void;
}

export function AdminReviews({ reviews, onToast }: AdminReviewsProps) {
  const [filter, setFilter] = useState<ReviewFilter>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);

  const pendingCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedCount = reviews.filter((r) => r.status === 'approved').length;

  const filtered = reviews.filter((r) => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const handleStatusChange = async (review: Review, nextStatus: 'pending' | 'approved') => {
    setBusyId(review.id);
    try {
      await updateReviewStatus(review.id, nextStatus);
      onToast(nextStatus === 'approved' ? 'রিভিউ অনুমোদন হয়েছে' : 'রিভিউ সরানো হয়েছে');
    } catch {
      onToast('আপডেট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteReview(deleteTarget.id);
      setDeleteTarget(null);
      onToast('রিভিউ মুছে ফেলা হয়েছে');
    } catch {
      onToast('মুছে ফেলা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusyId(null);
    }
  };

  const chips: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'pending', label: 'পেন্ডিং', count: pendingCount },
    { id: 'approved', label: 'অনুমোদিত', count: approvedCount },
    { id: 'all', label: 'সব', count: reviews.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">রিভিউ</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          অনুমোদন করা রিভিউগুলো হোম পেজে দেখাবে
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <span>{chip.label}</span>
              <span className="tabular-nums opacity-80">({chip.count})</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 text-center text-[14px] text-[#9AA7B0]">
          এই তালিকায় কোনো রিভিউ নেই।
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((review) => {
            const isBusy = busyId === review.id;
            return (
              <article
                key={review.id}
                className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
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
                    </div>
                    <p className="mt-1 text-[12px] text-[#2DD4BF]">
                      {review.productName || 'XADIK'} ·{' '}
                      <span className="text-[#9AA7B0] tabular-nums">
                        {formatOrderDate(review.createdAt)}
                      </span>
                    </p>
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

                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-4">
                  {review.status === 'pending' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(review, 'approved')}
                      className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 py-2 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>অনুমোদন</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(review, 'pending')}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#E9A426]/50 hover:text-[#E9A426] disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>সরান</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(review)}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-4 py-2 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-60"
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
    </div>
  );
}
