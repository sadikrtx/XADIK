import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, CheckCircle2, Loader2, Quote, Star, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  getActiveProductsForReview,
  submitPendingReview,
  subscribeToApprovedReviews,
} from '../services/reviewsService';
import type { Product } from '../types/product';
import type { Review } from '../types/review';
import { SectionHeader } from './SectionHeader';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const AUTO_ADVANCE_MS = 6000;
const APPROVED_REVIEWS_CACHE_KEY = 'xadik_approved_reviews_cache_v1';

interface CachedReviewsState {
  reviews: Review[];
  hasConfirmedReviews: boolean;
}

function readCachedApprovedReviews(): CachedReviewsState {
  try {
    const raw = window.localStorage.getItem(APPROVED_REVIEWS_CACHE_KEY);
    if (!raw) return { reviews: [], hasConfirmedReviews: false };
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return { reviews: [], hasConfirmedReviews: false };
    const valid: Review[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (rec.status !== 'approved') continue;
      const name = typeof rec.name === 'string' ? rec.name.trim() : '';
      const text = typeof rec.text === 'string' ? rec.text.trim() : '';
      if (!name || !text) continue;
      valid.push({
        id: typeof rec.id === 'string' ? rec.id : `${name}-${valid.length}`,
        name: name.slice(0, 120),
        productId: typeof rec.productId === 'string' ? rec.productId : '',
        productName: typeof rec.productName === 'string' ? rec.productName : '',
        rating:
          typeof rec.rating === 'number' && Number.isFinite(rec.rating)
            ? Math.max(1, Math.min(5, Math.round(rec.rating)))
            : 5,
        text: text.slice(0, 1000),
        status: 'approved',
        ...(typeof rec.featured === 'boolean' ? { featured: rec.featured } : {}),
        ...(typeof rec.reply === 'string' && rec.reply.trim() ? { reply: rec.reply.trim() } : {}),
        ...(typeof rec.verifiedPurchase === 'boolean'
          ? { verifiedPurchase: rec.verifiedPurchase }
          : {}),
        createdAt: typeof rec.createdAt === 'string' ? new Date(rec.createdAt) : null,
      });
    }
    return { reviews: valid, hasConfirmedReviews: valid.length > 0 };
  } catch {
    return { reviews: [], hasConfirmedReviews: false };
  }
}

function writeCachedApprovedReviews(list: Review[]): void {
  try {
    const serialized = list
      .filter((r) => r.status === 'approved')
      .map((r) => ({
        id: r.id,
        name: r.name,
        productId: r.productId,
        productName: r.productName,
        rating: r.rating,
        text: r.text,
        status: 'approved',
        ...(typeof r.featured === 'boolean' ? { featured: r.featured } : {}),
        ...(r.reply ? { reply: r.reply } : {}),
        ...(typeof r.verifiedPurchase === 'boolean' ? { verifiedPurchase: r.verifiedPurchase } : {}),
        createdAt: r.createdAt ? r.createdAt.toISOString() : null,
      }));
    window.localStorage.setItem(APPROVED_REVIEWS_CACHE_KEY, JSON.stringify(serialized));
  } catch {
    // ignore storage errors
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'X';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface ReviewFormErrors {
  name?: 'nameRequired';
  product?: 'productRequired';
  rating?: 'ratingRequired';
  text?: 'textRequired' | 'textMinLength';
}

function StarRatingDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating
              ? 'fill-[#E9A426] text-[#E9A426]'
              : 'fill-transparent text-white/[0.16]'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function Testimonials() {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const [initialCache] = useState<CachedReviewsState>(() => readCachedApprovedReviews());
  const [reviews, setReviews] = useState<Review[]>(initialCache.reviews);
  const [reviewsStatus, setReviewsStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const displayedReviews = reviews;

  const [modalOpen, setModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<ReviewFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeToApprovedReviews(
      (list) => {
        setReviews(list);
        writeCachedApprovedReviews(list);
        setActiveIndex((prev) => (list.length === 0 ? 0 : Math.min(prev, list.length - 1)));
      },
      (status) => {
        setReviewsStatus(status);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load active products when the Write Review modal opens
  useEffect(() => {
    if (!modalOpen) return;
    let active = true;
    void getActiveProductsForReview().then((items) => {
      if (!active) return;
      setProducts(items);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  // Mobile carousel auto-advance every 6s (paused on hover/touch or reduced motion)
  useEffect(() => {
    if (prefersReducedMotion || isPaused || displayedReviews.length <= 1) return;
    const timer = window.setInterval(() => {
      const container = carouselRef.current;
      if (!container || container.clientWidth === 0) return;
      // Only auto-scroll when the horizontal mobile carousel is actually scrollable
      if (container.scrollWidth <= container.clientWidth + 4) return;

      setActiveIndex((prev) => {
        const next = (prev + 1) % displayedReviews.length;
        const targetCard = container.children[next] as HTMLElement | undefined;
        if (targetCard) {
          container.scrollTo({ left: targetCard.offsetLeft, behavior: 'smooth' });
        }
        return next;
      });
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isPaused, displayedReviews.length]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || displayedReviews.length === 0) return;
    const width = container.clientWidth;
    if (width <= 0) return;
    const idx = Math.round(container.scrollLeft / width);
    const bounded = Math.max(0, Math.min(displayedReviews.length - 1, idx));
    if (bounded !== activeIndex) {
      setActiveIndex(bounded);
    }
  };

  const scrollToSlide = (idx: number) => {
    const container = carouselRef.current;
    setActiveIndex(idx);
    if (!container) return;
    const targetCard = container.children[idx] as HTMLElement | undefined;
    if (targetCard) {
      container.scrollTo({ left: targetCard.offsetLeft, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  const resetForm = () => {
    setName('');
    setSelectedProductId('');
    setRating(0);
    setText('');
    setErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: ReviewFormErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'nameRequired';
    }
    if (products.length > 0 && !selectedProductId) {
      nextErrors.product = 'productRequired';
    }
    if (rating < 1 || rating > 5) {
      nextErrors.rating = 'ratingRequired';
    }
    if (!text.trim()) {
      nextErrors.text = 'textRequired';
    } else if (text.trim().length < 10) {
      nextErrors.text = 'textMinLength';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(null);
      return;
    }

    const chosenProduct = products.find((p) => p.id === selectedProductId);
    const productId = chosenProduct ? chosenProduct.id : '';
    const productName = chosenProduct ? chosenProduct.name : 'XADIK';

    setIsSubmitting(true);
    setErrors({});
    setSubmitError(null);

    try {
      await submitPendingReview({
        name,
        productId,
        productName,
        rating,
        text,
      });
      resetForm();
      setModalOpen(false);
      showToast(t.testimonials.successToast);
    } catch {
      setSubmitError(t.testimonials.submitError);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Only show loading skeletons when we already know approved reviews exist from cache;
  // when there are 0 approved reviews (or unconfirmed first visit), stay completely hidden
  // from first paint so visitors never see a heading with nothing under it or a layout shift.
  if (reviewsStatus === 'loading' && displayedReviews.length === 0 && initialCache.hasConfirmedReviews) {
    return (
      <section
        id="reviews"
        aria-busy="true"
        className="relative scroll-mt-20 overflow-x-clip py-12 md:py-16"
      >
        <div className="mx-auto w-full max-w-[1200px] px-5">
          <SectionHeader
            eyebrow={t.testimonials.eyebrow}
            title={t.testimonials.title}
            subtitle={t.testimonials.subtitle}
          />
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex h-[200px] animate-pulse flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6"
              >
                <div className="space-y-3">
                  <div className="h-4 w-24 rounded bg-white/[0.06]" />
                  <div className="h-4 w-full rounded bg-white/[0.05]" />
                  <div className="h-4 w-5/6 rounded bg-white/[0.05]" />
                </div>
                <div className="flex items-center gap-3 border-t border-white/[0.06] pt-4">
                  <div className="h-10 w-10 rounded-full bg-white/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 rounded bg-white/[0.06]" />
                    <div className="h-3 w-16 rounded bg-white/[0.04]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (displayedReviews.length === 0) {
    return null;
  }

  return (
    <section
      id="reviews"
      className="relative scroll-mt-20 overflow-x-clip py-12 md:py-16"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={t.testimonials.eyebrow}
          title={t.testimonials.title}
          subtitle={t.testimonials.subtitle}
        />

        {/* Mobile (< md): swipeable scroll-snap carousel */}
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden"
        >
          {displayedReviews.map((review) => (
            <article
              key={review.id}
              className="flex w-full shrink-0 snap-center flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <StarRatingDisplay rating={review.rating} />
                  <Quote className="h-5 w-5 text-[#2DD4BF]/30" aria-hidden="true" />
                </div>
                <p className="mt-4 text-[15px] leading-[1.75] text-[#F4F1EA]/90">
                  “{review.text}”
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3.5 border-t border-white/[0.06] pt-4">
                <div
                  aria-hidden="true"
                  className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[13px] font-bold text-[#2DD4BF]"
                >
                  {getInitials(review.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-display truncate text-[14px] font-semibold text-[#F4F1EA]">
                      {review.name}
                    </p>
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#2DD4BF]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>যাচাইকৃত ক্রেতা</span>
                      </span>
                    )}
                  </div>
                  {review.productName && (
                    <p className="mt-0.5 truncate text-[12px] font-medium text-[#2DD4BF]">
                      {review.productName}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Desktop (md+): One large featured quote card + smaller cards beside it */}
        <div className="mt-10 hidden md:block">
          {displayedReviews.length === 1 ? (
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_CURVE }}
              className="mx-auto flex max-w-[760px] flex-col justify-between rounded-[20px] border border-[#2DD4BF]/20 bg-[#12181F] p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <StarRatingDisplay rating={displayedReviews[0].rating} />
                  <Quote className="h-7 w-7 text-[#2DD4BF]/35" aria-hidden="true" />
                </div>
                <p className="font-display mt-5 text-[20px] font-semibold leading-[1.6] text-[#F4F1EA]">
                  “{displayedReviews[0].text}”
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3.5 border-t border-white/[0.06] pt-5">
                <div
                  aria-hidden="true"
                  className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/12 text-[14px] font-bold text-[#2DD4BF]"
                >
                  {getInitials(displayedReviews[0].name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                      {displayedReviews[0].name}
                    </p>
                    {displayedReviews[0].verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>যাচাইকৃত ক্রেতা</span>
                      </span>
                    )}
                  </div>
                  {displayedReviews[0].productName && (
                    <p className="mt-0.5 truncate text-[13px] font-medium text-[#2DD4BF]">
                      {displayedReviews[0].productName}
                    </p>
                  )}
                </div>
              </div>
            </motion.article>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Featured Lead Quote Card */}
              <motion.article
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_CURVE }}
                className="flex flex-col justify-between rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-8 lg:col-span-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <StarRatingDisplay rating={displayedReviews[0].rating} />
                    <Quote className="h-8 w-8 text-[#2DD4BF]/35" aria-hidden="true" />
                  </div>
                  <p className="font-display mt-6 text-[20px] font-semibold leading-[1.6] text-[#F4F1EA]">
                    “{displayedReviews[0].text}”
                  </p>
                </div>

                <div className="mt-8 flex items-center gap-3.5 border-t border-white/[0.06] pt-5">
                  <div
                    aria-hidden="true"
                    className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/12 text-[14px] font-bold text-[#2DD4BF]"
                  >
                    {getInitials(displayedReviews[0].name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                        {displayedReviews[0].name}
                      </p>
                      {displayedReviews[0].verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>যাচাইকৃত ক্রেতা</span>
                        </span>
                      )}
                    </div>
                    {displayedReviews[0].productName && (
                      <p className="mt-0.5 truncate text-[13px] font-medium text-[#2DD4BF]">
                        {displayedReviews[0].productName}
                      </p>
                    )}
                  </div>
                </div>
              </motion.article>

              {/* Smaller Cards Beside It */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
                {displayedReviews.slice(1).map((review, index) => (
                  <motion.article
                    key={review.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.5,
                      delay: prefersReducedMotion ? 0 : Math.min((index + 1) * 0.06, 0.3),
                      ease: EASE_CURVE,
                    }}
                    className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 transition-colors duration-200 hover:border-white/[0.12]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StarRatingDisplay rating={review.rating} />
                        <Quote className="h-4 w-4 text-[#2DD4BF]/25" aria-hidden="true" />
                      </div>
                      <p className="mt-3.5 text-[14.5px] leading-[1.7] text-[#F4F1EA]/90">
                        “{review.text}”
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-3 border-t border-white/[0.06] pt-3.5">
                      <div
                        aria-hidden="true"
                        className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[12px] font-bold text-[#2DD4BF]"
                      >
                        {getInitials(review.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-display truncate text-[13.5px] font-semibold text-[#F4F1EA]">
                            {review.name}
                          </p>
                          {review.verifiedPurchase && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#2DD4BF]">
                              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>যাচাইকৃত ক্রেতা</span>
                            </span>
                          )}
                        </div>
                        {review.productName && (
                          <p className="mt-0.5 truncate text-[12px] font-medium text-[#2DD4BF]">
                            {review.productName}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Small pagination dots on mobile only */}
        {displayedReviews.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2 md:hidden" aria-label="Review slides">
            {displayedReviews.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                aria-current={idx === activeIndex ? 'true' : undefined}
                onClick={() => scrollToSlide(idx)}
                className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                  idx === activeIndex ? 'w-5 bg-[#2DD4BF]' : 'w-2 bg-white/[0.18]'
                }`}
              />
            ))}
          </div>
        )}

        {/* Write a Review CTA button */}
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
            className="inline-flex min-h-[46px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.testimonials.writeReviewCta}
          </button>
        </div>
      </div>

      {/* Write a Review Popup Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0B0F14]/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="write-review-modal-title"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: EASE_CURVE }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.65)] sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="write-review-modal-title"
                  className="font-display text-[20px] font-bold text-[#F4F1EA]"
                >
                  {t.testimonials.modalTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label={t.testimonials.closeLabel}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] transition-colors hover:border-white/[0.2] hover:text-[#F4F1EA]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
                {/* Reviewer Name */}
                <div>
                  <label
                    htmlFor="review-name"
                    className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.testimonials.nameLabel}
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name && e.target.value.trim()) {
                        setErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder={t.testimonials.namePlaceholder}
                    className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-3 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.name ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1 text-[13px] text-[#F87171]">
                      {t.testimonials.errors[errors.name]}
                    </p>
                  )}
                </div>

                {/* Product Select */}
                <div>
                  <label
                    htmlFor="review-product"
                    className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.testimonials.productLabel}
                  </label>
                  <select
                    id="review-product"
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      if (errors.product && e.target.value) {
                        setErrors((prev) => ({ ...prev, product: undefined }));
                      }
                    }}
                    className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-3 text-[16px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.product ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  >
                    {products.length > 0 ? (
                      <>
                        <option value="">{t.testimonials.productPlaceholder}</option>
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.name}
                          </option>
                        ))}
                      </>
                    ) : (
                      <option value="">{t.testimonials.generalProductOption}</option>
                    )}
                  </select>
                  {errors.product && (
                    <p role="alert" className="mt-1 text-[13px] text-[#F87171]">
                      {t.testimonials.errors[errors.product]}
                    </p>
                  )}
                </div>

                {/* Rating Stars (5 tappable stars, default 0) */}
                <div>
                  <span className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]">
                    {t.testimonials.ratingLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= rating;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => {
                            setRating(starValue);
                            if (errors.rating) {
                              setErrors((prev) => ({ ...prev, rating: undefined }));
                            }
                          }}
                          aria-label={`${starValue} ${t.testimonials.starAriaLabel}`}
                          aria-pressed={active}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0B0F14] transition-colors hover:border-[#E9A426]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              active
                                ? 'fill-[#E9A426] text-[#E9A426]'
                                : 'fill-transparent text-[#9AA7B0]/50'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                  {errors.rating && (
                    <p role="alert" className="mt-1 text-[13px] text-[#F87171]">
                      {t.testimonials.errors[errors.rating]}
                    </p>
                  )}
                </div>

                {/* Review Text */}
                <div>
                  <label
                    htmlFor="review-text"
                    className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.testimonials.textLabel}
                  </label>
                  <textarea
                    id="review-text"
                    rows={4}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (errors.text && e.target.value.trim().length >= 10) {
                        setErrors((prev) => ({ ...prev, text: undefined }));
                      }
                    }}
                    placeholder={t.testimonials.textPlaceholder}
                    className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-3 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.text ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  />
                  {errors.text && (
                    <p role="alert" className="mt-1 text-[13px] text-[#F87171]">
                      {t.testimonials.errors[errors.text]}
                    </p>
                  )}
                </div>

                {submitError && (
                  <p role="alert" className="text-[13px] text-[#F87171]">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{t.testimonials.submittingButton}</span>
                    </>
                  ) : (
                    <span>{t.testimonials.submitButton}</span>
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submission Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: EASE_CURVE }}
            className="fixed top-[78px] left-1/2 z-[90] flex w-[min(calc(100vw-32px),380px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F]/96 px-4 py-3 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.55)] backdrop-blur-md min-[900px]:top-[88px] sm:right-6 sm:left-auto sm:w-auto sm:translate-x-0"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]">
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
