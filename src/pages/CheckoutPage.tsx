import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  Flame,
  KeyRound,
  Layers,
  Loader2,
  PackageCheck,
  RefreshCw,
  Sparkles,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmbeddedPaymentPanel } from '../components/EmbeddedPaymentPanel';
import { setPaymentPanelActive } from '../components/GoogleAnalyticsLoader';
import { SceneBackdrop } from '../components/PageSceneShell';
import { ProjectMedia } from '../components/ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { useGrowth } from '../context/GrowthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { auth } from '../firebase';
import { useSeo } from '../hooks/useSeo';
import { resolveProductSlugTitle } from '../utils/routeSeo';
import { trackPublicEvent } from '../services/brandSeoService';
import { getCouponByCode } from '../services/couponsService';
import { deliverConfirmedOrder } from '../services/deliveryService';
import {
  checkFirstOrderClaimed,
  getStoredReferralCode,
  markAbandonedCheckoutConverted,
  prepareFirstOrderWelcomeCoupon,
  resolveAffiliateProfile,
  saveOptInAbandonedCheckout,
} from '../services/growthService';
import {
  attachSessionToOrder,
  CheckoutOrderError,
  createPendingOrder,
} from '../services/ordersService';
import { createWorkerSession } from '../services/payverifyApi';
import {
  subscribeCustomerAuth,
  subscribeCustomerProfile,
} from '../services/portalService';
import { getProductBySlugFresh, getSeedProductBySlug } from '../services/productsService';
import {
  normalizeCouponCode,
  validateCouponForAmount,
  type Coupon,
  type CouponInvalidReason,
} from '../types/adminGrowth';
import {
  computeReferralBuyerDiscount,
  formatFlashCountdown,
  getActiveBundles,
  getActiveFlashSaleForProduct,
  isSelfReferralMatch,
  normalizeAffiliateCodeInput,
  type AffiliateProfile,
} from '../types/growthCampaigns';
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  type PayVerifySession,
} from '../types/order';
import type { DeliveryType, Product } from '../types/product';
import {
  buildWhatsAppLink,
  computeDiscountPercent,
  formatTaka,
  isValidEmail,
  isValidOrderPhone,
  normalizeOrderPhone,
} from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type FormErrorKey =
  | 'nameRequired'
  | 'phoneRequired'
  | 'phoneInvalid'
  | 'emailRequired'
  | 'emailInvalid'
  | 'methodRequired';

interface CheckoutFieldErrors {
  name?: FormErrorKey;
  phone?: FormErrorKey;
  email?: FormErrorKey;
  method?: FormErrorKey;
}

type CheckoutStep = 'form' | 'panel' | 'fallback';

function DeliveryTypeIcon({ type }: { type: DeliveryType }) {
  switch (type) {
    case 'download':
      return <Download className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />;
    case 'license':
      return <KeyRound className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />;
    case 'account':
      return <UserCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />;
    case 'manual':
    default:
      return <PackageCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />;
  }
}

async function copyTextSafe(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CheckoutPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const rawRenewFrom = (searchParams.get('renewFrom') || '').trim().toUpperCase();
  const renewFromOrderId = /^XD-[0-9]{6}$/.test(rawRenewFrom) ? rawRenewFrom : '';
  const bundleId = (searchParams.get('bundle') || '').trim();
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const { payverify } = usePayVerifySettings();
  const { campaigns, now } = useGrowth();
  const prefersReducedMotion = useReducedMotion();

  const initialMatch =
    products.find((p) => p.slug === slug || p.id === slug) ?? getSeedProductBySlug(slug);

  const [product, setProduct] = useState<Product | null>(initialMatch);
  const [loading, setLoading] = useState(!initialMatch);
  const siteName = settings.siteName?.trim() || 'XADIK';

  const activeBundle = useMemo(
    () =>
      bundleId
        ? getActiveBundles(campaigns, products, now).find((b) => b.campaign.id === bundleId) ?? null
        : null,
    [bundleId, campaigns, products, now]
  );

  const slugFallbackTitle = resolveProductSlugTitle(slug);
  useSeo({
    title: product
      ? `${product.name} — ${siteName}`
      : slugFallbackTitle
        ? `${slugFallbackTitle} — ${siteName}`
        : lang === 'bn'
          ? `চেকআউট — ${siteName}`
          : `Checkout — ${siteName}`,
    description: product
      ? lang === 'bn'
        ? product.taglineBn || product.descriptionBn
        : product.taglineEn || product.descriptionEn
      : undefined,
    image: product?.imageUrl || undefined,
  });

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('bkash');
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [step, setStep] = useState<CheckoutStep>('form');
  const [savedOrderId, setSavedOrderId] = useState<string>('');
  const [activeSession, setActiveSession] = useState<PayVerifySession | null>(null);
  const [isRetryingSession, setIsRetryingSession] = useState(false);

  // Optional coupon state
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    coupon: Coupon;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<{
    reason: CouponInvalidReason;
    minAmount?: number;
  } | null>(null);

  // Referral code state (auto-captured silently from localStorage or explicit input)
  const [referralInput, setReferralInput] = useState('');
  const [applyingReferral, setApplyingReferral] = useState(false);
  const [appliedAffiliate, setAppliedAffiliate] = useState<AffiliateProfile | null>(null);
  const [explicitReferral, setExplicitReferral] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);

  // First-order welcome coupon & opt-in abandoned checkout tracking
  const [firstOrderEligible, setFirstOrderEligible] = useState(false);
  const [applyingFirstOrder, setApplyingFirstOrder] = useState(false);
  const [abandonedConsent, setAbandonedConsent] = useState(false);
  const abandonedCheckoutIdRef = useRef<string>('');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    const prehydrated =
      products.find((p) => p.slug === slug || p.id === slug) ?? getSeedProductBySlug(slug);
    setProduct(prehydrated);
    setLoading(!prehydrated);
    setStep('form');
    setSavedOrderId('');
    setActiveSession(null);
    setSubmitError(null);
    setCouponInput('');
    setAppliedCoupon(null);
    setCouponError(null);
    abandonedCheckoutIdRef.current = '';

    void getProductBySlugFresh(slug).then((found) => {
      if (!active) return;
      if (found) {
        setProduct(found);
      } else if (!prehydrated) {
        setProduct(null);
      }
      setLoading(false);
    });

    const storedRef = getStoredReferralCode();
    if (storedRef) {
      void resolveAffiliateProfile(storedRef).then((prof) => {
        if (!active || !prof) return;
        const currentUid = auth.currentUser?.uid || '';
        const selfRef = isSelfReferralMatch({
          referralCode: prof.code,
          referrerUid: prof.ownerUid,
          referrerEmail: prof.ownerEmail,
          referrerPhone: prof.ownerPhone,
          buyerUid: currentUid,
        });
        if (!selfRef) {
          setAppliedAffiliate(prof);
          setExplicitReferral(false);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = subscribeCustomerAuth((user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (!user) return;
      if (user.displayName) {
        setBuyerName((prev) => prev || user.displayName || '');
      }
      if (user.email) {
        setBuyerEmail((prev) => prev || user.email || '');
      }
      unsubProfile = subscribeCustomerProfile(user.uid, (prof) => {
        if (!prof) return;
        if (prof.displayName) setBuyerName((prev) => prev || prof.displayName);
        if (prof.phone) setBuyerPhone((prev) => prev || prof.phone);
        if (prof.email) setBuyerEmail((prev) => prev || prof.email);
      });
    });
    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  useEffect(() => {
    setPaymentPanelActive(step === 'panel');
    return () => {
      setPaymentPanelActive(false);
    };
  }, [step]);

  const flashMatch = useMemo(
    () =>
      !activeBundle && product && product.price > 0
        ? getActiveFlashSaleForProduct(product, campaigns, now)
        : null,
    [activeBundle, product, campaigns, now]
  );

  const baseAfterCampaign = activeBundle
    ? activeBundle.bundlePrice
    : flashMatch
      ? flashMatch.effectivePrice
      : product?.price ?? 0;

  const referralDiscountAmount = appliedAffiliate
    ? computeReferralBuyerDiscount(baseAfterCampaign, settings.referralSettings)
    : 0;
  const baseAfterReferral = Math.max(1, baseAfterCampaign - referralDiscountAmount);

  // Guard self-referral reactively as buyer enters phone/email
  useEffect(() => {
    if (!appliedAffiliate) return;
    const currentUid = auth.currentUser?.uid || '';
    const selfRef = isSelfReferralMatch({
      referralCode: appliedAffiliate.code,
      referrerUid: appliedAffiliate.ownerUid,
      referrerEmail: appliedAffiliate.ownerEmail,
      referrerPhone: appliedAffiliate.ownerPhone,
      buyerUid: currentUid,
      buyerEmail,
      buyerPhone,
    });
    if (selfRef) {
      setAppliedAffiliate(null);
      if (explicitReferral) {
        setReferralError(t.checkout.coupon.errors.selfReferral);
      }
    }
  }, [appliedAffiliate, buyerPhone, buyerEmail, explicitReferral, t.checkout.coupon.errors.selfReferral]);

  // Re-validate applied coupon whenever phone or baseAfterReferral changes (e.g. flash sale expiry)
  useEffect(() => {
    if (!appliedCoupon || !product || baseAfterCampaign <= 0) return;
    const check = validateCouponForAmount(
      appliedCoupon.coupon,
      baseAfterReferral,
      now,
      buyerPhone,
      { productSlug: product.slug, category: product.category }
    );
    if (!check.ok) {
      setAppliedCoupon(null);
      setCouponError({ reason: check.reason, minAmount: check.minAmount });
      return;
    }
    if (check.discountAmount !== appliedCoupon.discountAmount) {
      setAppliedCoupon({ coupon: check.coupon, discountAmount: check.discountAmount });
    }
  }, [buyerPhone, baseAfterReferral, baseAfterCampaign, appliedCoupon, product, now]);

  // Check first-order welcome coupon eligibility when buyer enters a valid BD phone
  useEffect(() => {
    const firstSettings = settings.firstOrderCouponSettings;
    if (
      step !== 'form' ||
      !firstSettings?.enabled ||
      firstSettings.value <= 0 ||
      appliedCoupon ||
      baseAfterCampaign <= 0 ||
      baseAfterReferral < firstSettings.minAmount ||
      !isValidOrderPhone(buyerPhone)
    ) {
      setFirstOrderEligible(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      void checkFirstOrderClaimed(buyerPhone).then((claimed) => {
        if (active) setFirstOrderEligible(!claimed);
      });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    step,
    settings.firstOrderCouponSettings,
    appliedCoupon,
    baseAfterCampaign,
    baseAfterReferral,
    buyerPhone,
  ]);

  // Opt-in abandoned checkout recording once user consents & provides valid phone
  useEffect(() => {
    if (
      step !== 'form' ||
      !abandonedConsent ||
      !product ||
      baseAfterCampaign <= 0 ||
      !isValidOrderPhone(buyerPhone) ||
      abandonedCheckoutIdRef.current
    ) {
      return;
    }
    let active = true;
    const finalAmt = Math.max(1, baseAfterReferral - (appliedCoupon?.discountAmount || 0));
    const timer = window.setTimeout(() => {
      void saveOptInAbandonedCheckout({
        productId: product.id,
        productSlug: product.slug,
        productName: activeBundle
          ? activeBundle.campaign.titleBn || activeBundle.campaign.titleEn || product.name
          : product.name,
        amount: finalAmt,
        buyerName,
        buyerPhone: normalizeOrderPhone(buyerPhone),
        buyerEmail,
        consent: true,
      }).then((savedId) => {
        if (active && savedId) {
          abandonedCheckoutIdRef.current = savedId;
        }
      });
    }, 800);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    step,
    abandonedConsent,
    product,
    activeBundle,
    baseAfterCampaign,
    baseAfterReferral,
    appliedCoupon,
    buyerName,
    buyerPhone,
    buyerEmail,
  ]);

  const handleApplyCoupon = async () => {
    if (!product || baseAfterCampaign <= 0 || applyingCoupon) return;
    const normalized = normalizeCouponCode(couponInput);
    if (!normalized) {
      setAppliedCoupon(null);
      setCouponError({ reason: 'invalid' });
      return;
    }

    setApplyingCoupon(true);
    setCouponError(null);
    try {
      const found = await getCouponByCode(normalized);
      const result = validateCouponForAmount(found, baseAfterReferral, new Date(), buyerPhone, {
        productSlug: product.slug,
        category: product.category,
      });
      if (!result.ok) {
        setAppliedCoupon(null);
        setCouponError({ reason: result.reason, minAmount: result.minAmount });
        return;
      }
      setAppliedCoupon({
        coupon: result.coupon,
        discountAmount: result.discountAmount,
      });
      setCouponInput(result.coupon.code);
      setCouponError(null);
    } catch {
      setAppliedCoupon(null);
      setCouponError({ reason: 'invalid' });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput('');
  };

  const handleApplyFirstOrderWelcome = async () => {
    const firstSettings = settings.firstOrderCouponSettings;
    if (!product || !firstSettings?.enabled || applyingFirstOrder) return;
    setApplyingFirstOrder(true);
    setCouponError(null);
    try {
      const code = await prepareFirstOrderWelcomeCoupon({
        phone: buyerPhone,
        settings: firstSettings,
      });
      const found = await getCouponByCode(code);
      const result = validateCouponForAmount(found, baseAfterReferral, new Date(), buyerPhone, {
        productSlug: product.slug,
        category: product.category,
      });
      if (result.ok) {
        setAppliedCoupon({ coupon: result.coupon, discountAmount: result.discountAmount });
        setCouponInput(result.coupon.code);
        setFirstOrderEligible(false);
      }
    } catch {
      setFirstOrderEligible(false);
    } finally {
      setApplyingFirstOrder(false);
    }
  };

  const handleApplyReferral = async () => {
    if (applyingReferral) return;
    const clean = normalizeAffiliateCodeInput(referralInput);
    if (clean.length < 4) {
      setReferralError(lang === 'bn' ? 'সঠিক রেফারেল কোড লিখুন।' : 'Enter a valid referral code.');
      return;
    }
    setApplyingReferral(true);
    setReferralError(null);
    try {
      const prof = await resolveAffiliateProfile(clean);
      if (!prof) {
        setAppliedAffiliate(null);
        setReferralError(lang === 'bn' ? 'রেফারেল কোডটি পাওয়া যায়নি।' : 'Referral code not found.');
        return;
      }
      const currentUid = auth.currentUser?.uid || '';
      if (
        isSelfReferralMatch({
          referralCode: prof.code,
          referrerUid: prof.ownerUid,
          referrerEmail: prof.ownerEmail,
          referrerPhone: prof.ownerPhone,
          buyerUid: currentUid,
          buyerEmail,
          buyerPhone,
        })
      ) {
        setAppliedAffiliate(null);
        setReferralError(t.checkout.coupon.errors.selfReferral);
        return;
      }
      setAppliedAffiliate(prof);
      setExplicitReferral(true);
      setReferralInput(prof.code);
      setReferralError(null);
    } finally {
      setApplyingReferral(false);
    }
  };

  const handleRemoveReferral = () => {
    setAppliedAffiliate(null);
    setExplicitReferral(false);
    setReferralInput('');
    setReferralError(null);
  };

  const validateForm = (): CheckoutFieldErrors => {
    const next: CheckoutFieldErrors = {};

    if (!buyerName.trim()) {
      next.name = 'nameRequired';
    }
    if (!buyerPhone.trim()) {
      next.phone = 'phoneRequired';
    } else if (!isValidOrderPhone(buyerPhone)) {
      next.phone = 'phoneInvalid';
    }
    if (!buyerEmail.trim()) {
      next.email = 'emailRequired';
    } else if (!isValidEmail(buyerEmail)) {
      next.email = 'emailInvalid';
    }
    if (!selectedMethod) {
      next.method = 'methodRequired';
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || !product) return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      // Step 1: Always create the pending order in Firestore FIRST (reading product, campaign & coupon fresh)
      const created = await createPendingOrder({
        productSlug: product.slug,
        buyerName,
        buyerPhone,
        buyerEmail,
        couponCode: appliedCoupon?.coupon.code || undefined,
        ...(renewFromOrderId ? { renewedFromOrderId: renewFromOrderId } : {}),
        ...(activeBundle
          ? {
              campaignId: activeBundle.campaign.id,
              bundleProductSlugs: activeBundle.products.map((p) => p.slug),
            }
          : {}),
        ...(appliedAffiliate
          ? explicitReferral
            ? { explicitReferralCode: appliedAffiliate.code }
            : { referralCode: appliedAffiliate.code }
          : {}),
      });

      setProduct(created.product);
      setSavedOrderId(created.orderId);
      void trackPublicEvent({
        eventType: 'checkout_start',
        pagePath: `/checkout/${created.product.slug}`,
        targetId: created.product.slug,
        targetLabel: created.product.name,
      });
      if (abandonedCheckoutIdRef.current) {
        void markAbandonedCheckoutConverted(abandonedCheckoutIdRef.current);
      }

      // Step 2: Check if PayVerify online checkout is enabled and Worker URL is configured
      const workerUrl = payverify.deliveryWorkerUrl.trim();
      if (!payverify.enabled || !workerUrl) {
        setStep('fallback');
        return;
      }

      // Step 3: Ask the delivery Worker to create a PayVerify session (never sending price/secrets)
      try {
        const session = await createWorkerSession(workerUrl, {
          orderId: created.orderId,
          productId: created.product.id,
          method: selectedMethod,
        });

        await attachSessionToOrder(created.orderId, session.sessionId, selectedMethod);
        setActiveSession(session);
        setStep('panel');
      } catch {
        // Any Worker/PayVerify failure gracefully shows the fallback card with the saved orderId
        setStep('fallback');
      }
    } catch (error) {
      if (error instanceof CheckoutOrderError) {
        if (error.code === 'PRODUCT_UNAVAILABLE') {
          setProduct(null);
        } else if (error.code === 'PRICE_NOT_SET') {
          setProduct((prev) => (prev ? { ...prev, price: 0 } : null));
        } else if (error.code === 'INVALID_COUPON') {
          const reason = (
            error.message === 'expired' ||
            error.message === 'minAmount' ||
            error.message === 'exhausted' ||
            error.message === 'selfReferral' ||
            error.message === 'restricted'
              ? error.message
              : 'invalid'
          ) as CouponInvalidReason;
          setAppliedCoupon(null);
          setCouponError({ reason });
        } else {
          setSubmitError(t.checkout.form.submitError);
        }
      } else {
        setSubmitError(t.checkout.form.submitError);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentConfirmed = async (info: { method: PaymentMethod; trxId: string }) => {
    if (!savedOrderId) return;
    await deliverConfirmedOrder({
      orderId: savedOrderId,
      paymentMethod: info.method,
      trxId: info.trxId,
      lang,
    });
    if (product) {
      void trackPublicEvent({
        eventType: 'purchase',
        pagePath: `/checkout/${product.slug}`,
        targetId: product.slug,
        targetLabel: product.name,
        dedupeSessionKey: `order-${savedOrderId}`,
      });
    }
    navigate(`/order-success/${savedOrderId}`);
  };

  const handlePayAgain = async () => {
    if (!savedOrderId || !product || isRetryingSession) return;
    const workerUrl = payverify.deliveryWorkerUrl.trim();
    if (!payverify.enabled || !workerUrl) {
      setStep('fallback');
      return;
    }

    setIsRetryingSession(true);
    try {
      const freshSession = await createWorkerSession(workerUrl, {
        orderId: savedOrderId,
        productId: product.id,
        method: selectedMethod,
      });
      await attachSessionToOrder(savedOrderId, freshSession.sessionId, selectedMethod);
      setActiveSession(freshSession);
      setStep('panel');
    } catch {
      setStep('fallback');
    } finally {
      setIsRetryingSession(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-5 pt-[112px] pb-14 md:pb-24">
        <div className="skeleton-shimmer h-5 w-32 rounded bg-white/[0.06]" />
        <div className="skeleton-shimmer mt-5 h-10 w-52 rounded-lg bg-white/[0.06]" />
        <div className="mt-8 grid grid-cols-1 gap-6 min-[860px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
          <div className="skeleton-shimmer h-[460px] rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
          <div className="skeleton-shimmer h-[300px] rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
        </div>
      </div>
    );
  }

  // Product not found or inactive
  if (!product || !product.active) {
    return (
      <section className="mx-auto flex min-h-[65vh] w-full max-w-[900px] flex-col items-center justify-center px-5 pt-[112px] pb-16 text-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_CURVE }}
          className="w-full max-w-md rounded-[20px] border border-white/[0.06] bg-[#12181F] px-7 py-10"
        >
          <h1 className="font-display text-[clamp(1.5rem,4vw,2rem)] font-extrabold text-[#F4F1EA]">
            {t.checkout.notFoundTitle}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {t.checkout.notFoundSubtitle}
          </p>
          <Link
            to="/store"
            className="bg-gradient-accent mt-7 inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.checkout.backToStore}
          </Link>
        </motion.div>
      </section>
    );
  }

  // Price not set (price <= 0 and no active bundle) — block checkout cleanly
  if (baseAfterCampaign <= 0) {
    const inquireWhatsapp = buildWhatsAppLink(
      whatsappBase,
      `${product.name} — ${t.checkout.priceNotSetTitle}`
    );

    return (
      <section className="mx-auto flex min-h-[65vh] w-full max-w-[900px] flex-col items-center justify-center px-5 pt-[112px] pb-16 text-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_CURVE }}
          className="w-full max-w-md rounded-[20px] border border-white/[0.06] bg-[#12181F] px-7 py-10"
        >
          <div className="mx-auto mb-5 h-16 w-16 overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0B0F14]">
            <ProjectMedia name={product.name} imageUrl={product.imageUrl} />
          </div>
          <h1 className="font-display text-[clamp(1.4rem,4vw,1.85rem)] font-extrabold text-[#F4F1EA]">
            {t.checkout.priceNotSetTitle}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {t.checkout.priceNotSetSubtitle}
          </p>
          <div className="mt-7 flex flex-col items-center gap-3">
            {inquireWhatsapp && (
              <a
                href={inquireWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-accent inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <WhatsAppIcon className="h-5 w-5" />
                <span>{t.checkout.whatsappMessageCta}</span>
              </a>
            )}
            <Link
              to="/store"
              className="inline-flex min-h-[44px] items-center justify-center text-[14px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF]"
            >
              {t.checkout.backToStore}
            </Link>
          </div>
        </motion.div>
      </section>
    );
  }

  const tagline = lang === 'bn' ? product.taglineBn : product.taglineEn;
  const compareBaseOldPrice = activeBundle
    ? activeBundle.originalTotal
    : flashMatch
      ? product.price
      : product.oldPrice > product.price
        ? product.oldPrice
        : 0;
  const discountPercent = activeBundle
    ? activeBundle.savingsPercent
    : flashMatch
      ? flashMatch.discountPercent
      : computeDiscountPercent(baseAfterCampaign, compareBaseOldPrice);
  const formattedPrice = formatTaka(baseAfterCampaign);
  const formattedOldPrice =
    compareBaseOldPrice > baseAfterCampaign ? formatTaka(compareBaseOldPrice) : '';
  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPayableAmount = Math.max(1, baseAfterReferral - couponDiscount);
  const formattedFinalTotal = formatTaka(finalPayableAmount);

  const couponErrorText = couponError
    ? couponError.reason === 'selfReferral'
      ? t.checkout.coupon.errors.selfReferral
      : couponError.reason === 'restricted'
        ? lang === 'bn'
          ? 'এই কুপনটি এই প্রোডাক্টের জন্য প্রযোজ্য নয়।'
          : 'This coupon is not valid for this product.'
        : couponError.reason === 'expired'
          ? t.checkout.coupon.errors.expired
          : couponError.reason === 'exhausted'
            ? t.checkout.coupon.errors.exhausted
            : couponError.reason === 'minAmount'
              ? t.checkout.coupon.errors.minAmountTemplate.replace(
                  '{n}',
                  String(couponError.minAmount ?? 0)
                )
              : t.checkout.coupon.errors.invalid
    : null;

  const fallbackMessage = t.checkout.fallback.messageTemplate.replace('{orderId}', savedOrderId);
  const fallbackWhatsappHref = buildWhatsAppLink(
    whatsappBase,
    t.checkout.fallback.whatsappPrefillTemplate
      .replace('{productName}', activeBundle ? activeBundle.campaign.titleBn || product.name : product.name)
      .replace('{orderId}', savedOrderId)
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14]">
      <SceneBackdrop tone="teal" grid />
      <section className="relative z-10 mx-auto w-full max-w-[1000px] px-4 pt-[104px] pb-16 sm:px-5 sm:pt-[112px] md:pb-24">
        <div>
          <Link
            to="/store"
            className="inline-flex min-h-[40px] items-center text-[14.5px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
          >
            {t.checkout.backToStore}
          </Link>

          <h1 className="font-display mt-3 text-[clamp(1.85rem,4.2vw,2.65rem)] font-extrabold leading-tight tracking-[-0.025em] text-[#F4F1EA]">
            {t.checkout.pageTitle}
          </h1>

          <div className="mt-8 grid grid-cols-1 gap-6 min-[860px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] min-[860px]:items-start">
            {/* Right on desktop (45%), Compact Top Card on mobile */}
            <aside className="glass-instrument glass-panel order-1 rounded-[22px] border border-white/[0.1] p-6 min-[860px]:order-2 min-[860px]:sticky min-[860px]:top-24">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                {t.checkout.summaryTitle}
              </h2>

            {flashMatch && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3 py-2 text-[12px] font-bold text-[#E9A426]">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'ফ্ল্যাশ সেল চালু' : 'Flash Sale Active'}</span>
                </span>
                <span className="font-mono tabular-nums">
                  {formatFlashCountdown(flashMatch.endsAt, now)}
                </span>
              </div>
            )}

            {/* Product or Bundle Row */}
            {activeBundle ? (
              <div className="mt-4 rounded-[14px] border border-[#2DD4BF]/25 bg-[#0B0F14]/80 p-3.5">
                <div className="flex items-center gap-2 text-[12px] font-bold text-[#2DD4BF]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'বান্ডেল প্যাক' : 'Bundle Pack'}</span>
                </div>
                <p className="font-display mt-1 text-[15.5px] font-bold text-[#F4F1EA]">
                  {lang === 'bn'
                    ? activeBundle.campaign.titleBn || activeBundle.campaign.titleEn
                    : activeBundle.campaign.titleEn || activeBundle.campaign.titleBn}
                </p>
                <ul className="mt-2 space-y-1 text-[12.5px] text-[#9AA7B0]">
                  {activeBundle.products.map((bp) => (
                    <li key={bp.slug} className="flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{bp.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0B0F14]">
                  <ProjectMedia name={product.name} imageUrl={product.imageUrl} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[16px] font-bold leading-snug text-[#F4F1EA]">
                    {product.name}
                  </p>
                  {tagline && (
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                      {tagline}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* First-Order Welcome Coupon Banner (only when enabled, non-zero & buyer phone eligible) */}
            {step === 'form' && firstOrderEligible && settings.firstOrderCouponSettings && (
              <div className="mt-4 flex items-center justify-between gap-2.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#2DD4BF]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? `প্রথম অর্ডারে ${
                            settings.firstOrderCouponSettings.type === 'percent'
                              ? `${settings.firstOrderCouponSettings.value}%`
                              : formatTaka(settings.firstOrderCouponSettings.value)
                          } ওয়েলকাম ছাড়!`
                        : `First-order welcome discount: ${
                            settings.firstOrderCouponSettings.type === 'percent'
                              ? `${settings.firstOrderCouponSettings.value}%`
                              : formatTaka(settings.firstOrderCouponSettings.value)
                          }`}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={applyingFirstOrder}
                  onClick={() => void handleApplyFirstOrderWelcome()}
                  className="shrink-0 cursor-pointer rounded-[10px] bg-[#2DD4BF] px-3 py-1.5 text-[12px] font-bold text-[#0B0F14] disabled:opacity-60"
                >
                  {applyingFirstOrder
                    ? lang === 'bn'
                      ? 'প্রয়োগ হচ্ছে...'
                      : 'Applying...'
                    : lang === 'bn'
                      ? 'প্রয়োগ করুন'
                      : 'Apply'}
                </button>
              </div>
            )}

            {/* Optional Coupon Row (editable while on form step) */}
            {step === 'form' && (
              <div className="mt-5">
                <label
                  htmlFor="checkout-coupon"
                  className="mb-1.5 block text-[13px] font-medium text-[#9AA7B0]"
                >
                  {t.checkout.coupon.label}
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E9A426]/40 bg-[#E9A426]/10 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <Tag className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                      <span className="truncate font-mono text-[13px] font-bold tracking-wide text-[#E9A426]">
                        {appliedCoupon.coupon.code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      aria-label={t.checkout.coupon.removeAria}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#E9A426] transition-colors hover:bg-[#E9A426]/20"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-stretch gap-2">
                    <input
                      id="checkout-coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleApplyCoupon();
                        }
                      }}
                      placeholder={t.checkout.coupon.placeholder}
                      aria-invalid={Boolean(couponErrorText)}
                      aria-describedby={couponErrorText ? 'checkout-coupon-error' : undefined}
                      className={`min-h-[44px] min-w-0 flex-1 rounded-[12px] border bg-[#0B0F14] px-3.5 py-2.5 font-mono text-[14px] uppercase tracking-wide text-[#F4F1EA] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 ${
                        couponErrorText ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={() => void handleApplyCoupon()}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-2 text-[13px] font-bold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {applyingCoupon
                        ? t.checkout.coupon.applyingButton
                        : t.checkout.coupon.applyButton}
                    </button>
                  </div>
                )}
                {couponErrorText && (
                  <p
                    id="checkout-coupon-error"
                    role="alert"
                    className="mt-1.5 text-[13px] text-[#F87171]"
                  >
                    {couponErrorText}
                  </p>
                )}

                {/* Optional Referral Code Input */}
                <div className="mt-3.5">
                  <label
                    htmlFor="checkout-referral"
                    className="mb-1.5 block text-[12.5px] font-medium text-[#9AA7B0]"
                  >
                    {lang === 'bn' ? 'রেফারেল কোড (ঐচ্ছিক)' : 'Referral Code (Optional)'}
                  </label>
                  {appliedAffiliate && (explicitReferral || referralDiscountAmount > 0) ? (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Users className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                        <span className="truncate font-mono text-[12.5px] font-bold text-[#2DD4BF]">
                          {appliedAffiliate.code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveReferral}
                        aria-label="Remove referral"
                        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : !appliedAffiliate ? (
                    <div className="flex items-stretch gap-2">
                      <input
                        id="checkout-referral"
                        type="text"
                        value={referralInput}
                        onChange={(e) => {
                          setReferralInput(e.target.value.toUpperCase());
                          if (referralError) setReferralError(null);
                        }}
                        placeholder={lang === 'bn' ? 'যেমন: XDX8K2A' : 'e.g. XDX8K2A'}
                        className="min-h-[40px] min-w-0 flex-1 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 font-mono text-[13px] uppercase text-[#F4F1EA] placeholder:font-sans placeholder:normal-case placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={applyingReferral || !referralInput.trim()}
                        onClick={() => void handleApplyReferral()}
                        className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.14] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                      >
                        {applyingReferral
                          ? lang === 'bn'
                            ? 'যাচাই...'
                            : 'Checking...'
                          : lang === 'bn'
                            ? 'যুক্ত করুন'
                            : 'Apply'}
                      </button>
                    </div>
                  ) : null}
                  {referralError && (
                    <p role="alert" className="mt-1 text-[12.5px] text-[#F87171]">
                      {referralError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Price Rows */}
            <div className="mt-5 space-y-2.5 text-[15px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#9AA7B0]">{t.checkout.priceLabel}</span>
                <div className="flex flex-wrap items-center justify-end gap-2 tabular-nums">
                  {formattedOldPrice && (
                    <span className="text-[14px] text-[#9AA7B0] line-through">
                      {formattedOldPrice}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="inline-flex items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2 py-0.5 text-[11px] font-bold text-[#E9A426]">
                      -{discountPercent}%
                    </span>
                  )}
                  <span className="font-semibold text-[#F4F1EA]">{formattedPrice}</span>
                </div>
              </div>

              {referralDiscountAmount > 0 && (
                <div className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="text-[#2DD4BF]">
                    {lang === 'bn' ? 'রেফারেল ছাড়' : 'Referral Discount'}
                    {appliedAffiliate ? ` (${appliedAffiliate.code})` : ''}
                  </span>
                  <span className="font-bold text-[#2DD4BF] tabular-nums">
                    -{formatTaka(referralDiscountAmount)}
                  </span>
                </div>
              )}

              {couponDiscount > 0 && (
                <div className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="text-[#E9A426]">
                    {t.checkout.discountLabel}
                    {appliedCoupon ? ` (${appliedCoupon.coupon.code})` : ''}
                  </span>
                  <span className="font-bold text-[#E9A426] tabular-nums">
                    -{formatTaka(couponDiscount)}
                  </span>
                </div>
              )}
            </div>

            <div className="my-5 border-t border-white/[0.06]" />

            {/* Total Row */}
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-display text-[16px] font-bold text-[#F4F1EA]">
                {t.checkout.totalLabel}
              </span>
              <span className="font-display text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                {formattedFinalTotal}
              </span>
            </div>

            {/* Delivery Info */}
            <div className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 px-3.5 py-3 text-[13px] leading-relaxed text-[#9AA7B0]">
              <DeliveryTypeIcon type={product.deliveryType} />
              <div>
                <span>
                  {product.deliveryType === 'manual'
                    ? t.checkout.deliveryDescriptions.manual
                    : payverify.enabled
                      ? t.checkout.deliveryDescriptions[product.deliveryType]
                      : t.productDetail.deliveryNotes.directManual}
                </span>
                <div className="mt-1.5">
                  <Link
                    to="/refund-policy"
                    className="text-[12.5px] font-medium text-[#2DD4BF] underline decoration-[#2DD4BF]/40 underline-offset-4 transition-colors hover:decoration-[#2DD4BF]"
                  >
                    {t.footer.refundPolicy} →
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Left on desktop (55%), Below Summary on mobile */}
          <div className="order-2 min-w-0 min-[860px]:order-1">
            {step === 'form' && (
              <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-5 py-6 sm:px-6 sm:py-7">
                {renewFromOrderId && (
                  <div className="mb-4 flex items-center gap-2 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#2DD4BF]">
                    <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? `রিনিউয়াল চেকআউট (পূর্ববর্তী অর্ডার #${renewFromOrderId}) — বর্তমান মূল্য প্রযোজ্য`
                        : `Renewal checkout for #${renewFromOrderId} — billed at current live price`}
                    </span>
                  </div>
                )}
                <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                  {t.checkout.form.sectionTitle}
                </h2>

                <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
                  {/* Name */}
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                    >
                      {t.checkout.form.nameLabel}
                    </label>
                    <input
                      id="checkout-name"
                      name="buyerName"
                      type="text"
                      autoComplete="name"
                      value={buyerName}
                      onChange={(e) => {
                        setBuyerName(e.target.value);
                        if (errors.name && e.target.value.trim()) {
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder={t.checkout.form.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'checkout-name-error' : undefined}
                      className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                        errors.name ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    {errors.name && (
                      <p
                        id="checkout-name-error"
                        role="alert"
                        className="mt-1.5 text-[13px] text-[#F87171]"
                      >
                        {t.checkout.form.errors[errors.name]}
                      </p>
                    )}
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                    >
                      {t.checkout.form.phoneLabel}
                    </label>
                    <input
                      id="checkout-phone"
                      name="buyerPhone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={buyerPhone}
                      onChange={(e) => {
                        setBuyerPhone(e.target.value);
                        if (errors.phone && isValidOrderPhone(e.target.value)) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }}
                      placeholder={t.checkout.form.phonePlaceholder}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'checkout-phone-error' : undefined}
                      className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                        errors.phone ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    {errors.phone && (
                      <p
                        id="checkout-phone-error"
                        role="alert"
                        className="mt-1.5 text-[13px] text-[#F87171]"
                      >
                        {t.checkout.form.errors[errors.phone]}
                      </p>
                    )}

                    <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-[12.5px] text-[#9AA7B0]">
                      <input
                        type="checkbox"
                        checked={abandonedConsent}
                        onChange={(e) => setAbandonedConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#2DD4BF]"
                      />
                      <span>
                        {lang === 'bn'
                          ? 'অর্ডার সম্পন্ন না হলে WhatsApp-এ সাহায্য/রিমাইন্ডার পেতে চাই (ঐচ্ছিক)'
                          : 'Send me an optional WhatsApp reminder if I leave before finishing'}
                      </span>
                    </label>
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                    >
                      {t.checkout.form.emailLabel}
                    </label>
                    <input
                      id="checkout-email"
                      name="buyerEmail"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={buyerEmail}
                      onChange={(e) => {
                        setBuyerEmail(e.target.value);
                        if (errors.email && isValidEmail(e.target.value)) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder={t.checkout.form.emailPlaceholder}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'checkout-email-error' : undefined}
                      className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                        errors.email ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    {errors.email && (
                      <p
                        id="checkout-email-error"
                        role="alert"
                        className="mt-1.5 text-[13px] text-[#F87171]"
                      >
                        {t.checkout.form.errors[errors.email]}
                      </p>
                    )}
                  </div>

                  {/* Payment Method Picker (2x2 mobile, 4-in-row desktop) */}
                  <div>
                    <span className="mb-2.5 block text-[14px] font-medium text-[#F4F1EA]">
                      {t.checkout.form.methodLabel}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={t.checkout.form.methodLabel}
                      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                    >
                      {PAYMENT_METHODS.map((method) => {
                        const isSelected = selectedMethod === method.id;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => {
                              setSelectedMethod(method.id);
                              if (errors.method) {
                                setErrors((prev) => ({ ...prev, method: undefined }));
                              }
                            }}
                            className={`relative flex min-h-[52px] cursor-pointer items-center justify-center rounded-[14px] p-[14px] transition-[border-color,background-color,box-shadow,transform] duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                              isSelected
                                ? 'border-2 border-[#2DD4BF] bg-[#2DD4BF]/[0.10] shadow-[0_0_20px_rgba(45,212,191,0.2)]'
                                : 'border border-white/[0.08] bg-[#0B0F14] hover:border-white/[0.20]'
                            }`}
                          >
                            <AnimatePresence>
                              {isSelected && (
                                <motion.span
                                  aria-hidden="true"
                                  initial={{ scale: 0, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0, opacity: 0 }}
                                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                  className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#2DD4BF] text-[#0B0F14]"
                                >
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                            <span
                              className={`font-display whitespace-nowrap text-[15px] font-bold ${method.brandTextClass}`}
                            >
                              {method.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {errors.method && (
                      <p role="alert" className="mt-1.5 text-[13px] text-[#F87171]">
                        {t.checkout.form.errors[errors.method]}
                      </p>
                    )}
                  </div>

                  {/* Pay Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-gradient-accent inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[14px] p-4 text-[16px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                          <span>{t.checkout.form.preparingButton}</span>
                        </>
                      ) : (
                        <span className="tabular-nums">
                          {t.checkout.form.payButtonPrefix}
                          {formattedFinalTotal}
                        </span>
                      )}
                    </button>

                    {submitError && (
                      <p role="alert" className="mt-3 text-[14px] text-[#F87171]">
                        {submitError}
                      </p>
                    )}
                  </div>
                </form>
              </div>
            )}

            {step === 'panel' && activeSession && (
              <EmbeddedPaymentPanel
                orderId={savedOrderId}
                session={activeSession}
                payBaseUrl={payverify.payBaseUrl}
                payWebUrl={payverify.payWebUrl}
                onPaymentConfirmed={handlePaymentConfirmed}
                onPayAgain={handlePayAgain}
                isRetryingSession={isRetryingSession}
                onCopied={() => showToast(t.checkout.panel.copiedToast)}
              />
            )}

            {step === 'fallback' && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: EASE_CURVE }}
                className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-7"
              >
                <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                  {t.checkout.fallback.title}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
                  {fallbackMessage}
                </p>

                {/* Saved Order ID + Copy */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] px-4 py-3.5">
                  <div>
                    <span className="block text-[12px] text-[#9AA7B0]">
                      {t.checkout.fallback.orderIdLabel}
                    </span>
                    <span className="font-display mt-0.5 block text-[18px] font-bold text-[#F4F1EA] tabular-nums">
                      {savedOrderId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await copyTextSafe(savedOrderId)) {
                        showToast(t.checkout.fallback.copiedToast);
                      }
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#12181F] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t.checkout.fallback.copyButton}</span>
                  </button>
                </div>

                {fallbackWhatsappHref && (
                  <a
                    href={fallbackWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-6 py-3.5 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>{t.checkout.fallback.whatsappCta}</span>
                  </a>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Copy Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: EASE_CURVE }}
            className="fixed bottom-5 left-1/2 z-[70] flex w-[min(calc(100vw-32px),320px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F] px-4 py-3 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.55)] sm:right-6 sm:left-auto sm:w-auto sm:translate-x-0"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]">
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
      </section>
    </div>
  );
}
