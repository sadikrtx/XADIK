import { AnimatePresence, motion, useReducedMotion, useSpring } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Clock,
  CreditCard,
  Globe,
  Layers,
  LayoutDashboard,
  Loader2,
  Languages,
  Palette,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type TouchEvent,
} from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../context/SoundContext';
import { trackPublicEvent } from '../services/brandSeoService';
import { isValidBdMobile, submitQuoteRequest } from '../services/messageService';
import {
  DEFAULT_QUOTE_SETTINGS,
  hasCustomQuotePricing,
  type QuoteProjectType,
  type QuoteSettings,
} from '../types/settings';
import { buildWhatsAppLink, formatTaka } from '../utils/format';
import { isLiteModeActive, subscribeLiteMode } from '../utils/performanceMode';
import { subscribeScroll } from '../utils/scrollHub';
import { WordMaskTitle } from './MotionPrimitives';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';

/** Smooth rolling number animation (500ms ease-out cubic, never jumps) */
function useRollingNumber(target: number, duration = 500, disabled = false): number {
  const [displayValue, setDisplayValue] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const safeTarget = Number.isFinite(target) ? Math.round(target) : 0;
    if (disabled || currentRef.current === safeTarget) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const from = currentRef.current;
    const diff = safeTarget - from;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + diff * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, disabled]);

  return displayValue;
}

/** Magnetic desktop button (pointer pull <= 6px, disabled on touch/reduced-motion/disabled) */
function QuoteMagneticButton({
  disabled,
  className = '',
  children,
}: {
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [lite, setLite] = useState(() => isLiteModeActive());
  const x = useSpring(0, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(0, { stiffness: 320, damping: 24, mass: 0.4 });

  useEffect(() => subscribeLiteMode(setLite), []);

  const interactive = !disabled && !prefersReducedMotion && !lite;

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 6;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 6;
    x.set(Math.max(-6, Math.min(6, dx)));
    y.set(Math.max(-6, Math.min(6, dy)));
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      style={interactive ? { x, y } : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Subtle one-shot sparkle dots (<= 10 cheap transform+opacity dots, zero heavy confetti) */
const SPARKLE_DOTS = [
  { x: -110, y: -34, size: 5, color: '#2DD4BF', delay: 0 },
  { x: -78, y: -62, size: 4, color: '#E9A426', delay: 0.05 },
  { x: -32, y: -74, size: 6, color: '#22D3EE', delay: 0.08 },
  { x: 24, y: -68, size: 5, color: '#2DD4BF', delay: 0.04 },
  { x: 74, y: -58, size: 4, color: '#E9A426', delay: 0.1 },
  { x: 112, y: -26, size: 5, color: '#22D3EE', delay: 0.06 },
  { x: -92, y: 18, size: 4, color: '#22D3EE', delay: 0.12 },
  { x: 96, y: 14, size: 4, color: '#2DD4BF', delay: 0.09 },
  { x: -46, y: 34, size: 3.5, color: '#E9A426', delay: 0.14 },
  { x: 52, y: 32, size: 3.5, color: '#E9A426', delay: 0.11 },
];

function ResultSparkles({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-10 left-1/2 z-0 h-0 w-0 -translate-x-1/2"
    >
      {SPARKLE_DOTS.map((dot, idx) => (
        <motion.span
          key={idx}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
          animate={{
            x: dot.x,
            y: dot.y,
            opacity: [0, 0.95, 0],
            scale: [0.3, 1.15, 0.2],
          }}
          transition={{ duration: 0.95, delay: dot.delay, ease: EASE_CURVE }}
          style={{
            width: dot.size,
            height: dot.size,
            backgroundColor: dot.color,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        />
      ))}
    </div>
  );
}

/** Pick an intuitive icon for each Admin-configured feature option */
function getFeatureIcon(id: string, label: string, idx: number): ComponentType<{ className?: string }> {
  const key = `${id} ${label}`.toLowerCase();
  if (/bkash|nagad|pay|পেমেন্ট|পে-ভেরিফাই|payment|gateway/.test(key)) return CreditCard;
  if (/ai|bot|chat|চ্যাট|বট|xona/.test(key)) return Bot;
  if (/admin|panel|dashboard|অ্যাডমিন|ড্যাশবোর্ড/.test(key)) return LayoutDashboard;
  if (/seo|google|search|এসইও/.test(key)) return Search;
  if (/lang|bilingual|বাংলা|english|multi/.test(key)) return Languages;
  if (/design|ui|ux|brand|ডিজাইন/.test(key)) return Palette;
  if (/auth|login|security|নিরাপত্তা|লগইন/.test(key)) return ShieldCheck;
  if (/mobile|app|android|অ্যাপ/.test(key)) return Smartphone;
  if (/auto|api|hook|অটো/.test(key)) return Wrench;
  const fallbacks = [Sparkles, Layers, CreditCard, Bot, LayoutDashboard, Search];
  return fallbacks[idx % fallbacks.length];
}

interface ProjectTypeChoice {
  id: QuoteProjectType;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
  icon: ComponentType<{ className?: string }>;
}

const PROJECT_TYPES: ProjectTypeChoice[] = [
  {
    id: 'website',
    labelBn: 'ওয়েবসাইট',
    labelEn: 'Website',
    descBn: 'পোর্টফোলিও, কোম্পানি বা ল্যান্ডিং পেজ',
    descEn: 'Portfolio, business, or landing site',
    icon: Globe,
  },
  {
    id: 'ecommerce',
    labelBn: 'ই-কমার্স',
    labelEn: 'E-commerce',
    descBn: 'অনলাইন স্টোর, কার্ট, অর্ডার ও ডেলিভারি',
    descEn: 'Online store, cart, orders & delivery',
    icon: ShoppingBag,
  },
  {
    id: 'app',
    labelBn: 'অ্যাপ',
    labelEn: 'Web / Mobile App',
    descBn: 'কাস্টম SaaS, ড্যাশবোর্ড বা Android অ্যাপ',
    descEn: 'Custom SaaS, dashboard, or mobile app',
    icon: Smartphone,
  },
  {
    id: 'ai-chatbot',
    labelBn: 'AI চ্যাটবট',
    labelEn: 'AI Chatbot',
    descBn: '২৪/৭ বাংলা AI সাপোর্ট ও অটো-অর্ডার এজেন্ট',
    descEn: '24/7 Bangla AI support & order agent',
    icon: Bot,
  },
  {
    id: 'other',
    labelBn: 'অন্য প্রজেক্ট',
    labelEn: 'Other Custom Work',
    descBn: 'অটোমেশন, API বা আলাদা কোনো সফটওয়্যার',
    descEn: 'Automation, API, or bespoke software',
    icon: Layers,
  },
];

export interface QuoteCalculation {
  basePrice: number;
  addOnsTotal: number;
  subtotal: number;
  multiplier: number;
  estimatedTotal: number;
  rangeMax: number;
  hasOwnerPricing: boolean;
}

export function computeQuoteEstimate(
  settings: QuoteSettings,
  projectType: QuoteProjectType,
  selectedFeatureIds: string[],
  timeline: 'normal' | 'urgent'
): QuoteCalculation {
  const basePrice = Math.max(0, Number(settings.basePrices[projectType]) || 0);
  const selectedSet = new Set(selectedFeatureIds);
  const addOnsTotal = settings.features
    .filter((f) => selectedSet.has(f.id))
    .reduce((sum, f) => sum + Math.max(0, Number(f.price) || 0), 0);
  const subtotal = basePrice + addOnsTotal;
  const multiplier =
    timeline === 'urgent'
      ? Math.max(1, Number(settings.urgentMultiplier) || DEFAULT_QUOTE_SETTINGS.urgentMultiplier)
      : 1;
  const estimatedTotal = Math.round(subtotal * multiplier);
  const rangeMax = Math.round(estimatedTotal * 1.15);
  return {
    basePrice,
    addOnsTotal,
    subtotal,
    multiplier,
    estimatedTotal,
    rangeMax,
    hasOwnerPricing: subtotal > 0,
  };
}

export function QuoteBuilderSection() {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const { playTone } = useSound();
  const prefersReducedMotion = useReducedMotion();
  const [liteMode, setLiteMode] = useState(() => isLiteModeActive());

  useEffect(() => subscribeLiteMode(setLiteMode), []);

  const staticMotion = Boolean(prefersReducedMotion || liteMode);

  const usingPlaceholderPricing = !hasCustomQuotePricing(settings.quoteSettings);
  const quoteConfig: QuoteSettings = usingPlaceholderPricing
    ? DEFAULT_QUOTE_SETTINGS
    : (settings.quoteSettings as QuoteSettings);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [projectType, setProjectType] = useState<QuoteProjectType>('website');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<'normal' | 'urgent'>('normal');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorNote, setVisitorNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedOrderRef, setSavedOrderRef] = useState<string | null>(null);
  const [restartSpinKey, setRestartSpinKey] = useState(0);

  // Floating price delta indicator (+৳X teal/marigold, -৳X muted)
  const [deltaFlash, setDeltaFlash] = useState<{ key: number; amount: number } | null>(null);
  const prevTotalRef = useRef<number | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const ghostWordRef = useRef<HTMLSpanElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Subtle 0.08 parallax on ghost word via shared passive scrollHub (no layout thrash)
  useEffect(() => {
    if (staticMotion) {
      if (ghostWordRef.current) {
        ghostWordRef.current.style.transform = 'translate3d(-50%, 0, 0)';
      }
      return;
    }

    const unsubscribe = subscribeScroll((snap) => {
      const section = sectionRef.current;
      const ghost = ghostWordRef.current;
      if (!section || !ghost) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > snap.vh + 120) return;
      const offsetFromCenter = rect.top + rect.height / 2 - snap.vh / 2;
      const yShift = Math.max(-64, Math.min(64, offsetFromCenter * -0.08));
      ghost.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
    });

    return unsubscribe;
  }, [staticMotion]);

  const selectedProjectMeta = useMemo(
    () => PROJECT_TYPES.find((p) => p.id === projectType) ?? PROJECT_TYPES[0],
    [projectType]
  );

  const selectedFeatureObjs = useMemo(() => {
    const set = new Set(selectedFeatures);
    return quoteConfig.features.filter((f) => set.has(f.id));
  }, [quoteConfig.features, selectedFeatures]);

  const calc = useMemo(
    () => computeQuoteEstimate(quoteConfig, projectType, selectedFeatures, timeline),
    [quoteConfig, projectType, selectedFeatures, timeline]
  );

  // Trigger floating +৳X / -৳X chip whenever live estimate changes
  useEffect(() => {
    if (prevTotalRef.current === null) {
      prevTotalRef.current = calc.estimatedTotal;
      return;
    }
    const delta = calc.estimatedTotal - prevTotalRef.current;
    prevTotalRef.current = calc.estimatedTotal;
    if (delta === 0 || !calc.hasOwnerPricing) return;

    const key = Date.now();
    setDeltaFlash({ key, amount: delta });
    const timer = window.setTimeout(() => {
      setDeltaFlash((curr) => (curr && curr.key === key ? null : curr));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [calc.estimatedTotal, calc.hasOwnerPricing]);

  // Live rail price rolling animation (500ms)
  const rollingEstimate = useRollingNumber(calc.estimatedTotal, 500, staticMotion);
  // Final step result big number count-up (600ms)
  const finalEstimate = useRollingNumber(
    step === 4 && calc.hasOwnerPricing ? calc.estimatedTotal : 0,
    600,
    staticMotion
  );
  const finalRangeMax = useRollingNumber(
    step === 4 && calc.hasOwnerPricing ? calc.rangeMax : 0,
    600,
    staticMotion
  );
  const timelineExtra = Math.max(0, calc.estimatedTotal - calc.subtotal);

  /** Scroll card top just below sticky header (+16px gap) on Next/Back so progress/price never hide */
  const scrollCardIntoView = useCallback(() => {
    const card = cardRef.current;
    if (!card || typeof window === 'undefined') return;
    const header = document.querySelector('header');
    const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 72;
    const targetGap = headerHeight + 16;
    const rect = card.getBoundingClientRect();
    if (rect.top < targetGap - 6 || rect.top > window.innerHeight * 0.45) {
      const targetY = Math.max(0, window.scrollY + rect.top - targetGap);
      window.scrollTo({
        top: targetY,
        behavior: staticMotion ? 'auto' : 'smooth',
      });
    }
  }, [staticMotion]);

  const goToStep = useCallback(
    (nextStep: 1 | 2 | 3 | 4) => {
      if (nextStep === step) return;
      setDirection(nextStep > step ? 1 : -1);
      setStep(nextStep);
      setErrorMsg('');
      window.requestAnimationFrame(scrollCardIntoView);
    },
    [step, scrollCardIntoView]
  );

  const toggleFeature = (id: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildBreakdownText = (): string => {
    const typeLabel = lang === 'bn' ? selectedProjectMeta.labelBn : selectedProjectMeta.labelEn;
    const featNames =
      selectedFeatureObjs.length > 0
        ? selectedFeatureObjs
            .map((f) => {
              const name = lang === 'bn' ? f.labelBn : f.labelEn;
              return f.price > 0 ? `${name} (+${formatTaka(f.price)})` : name;
            })
            .join(', ')
        : lang === 'bn'
          ? 'অতিরিক্ত ফিচার নেই'
          : 'No extra add-ons';
    const timeLabel =
      timeline === 'urgent'
        ? lang === 'bn'
          ? `জরুরি (×${calc.multiplier})`
          : `Urgent (×${calc.multiplier})`
        : lang === 'bn'
          ? 'সাধারণ'
          : 'Standard';

    const priceLine = calc.hasOwnerPricing
      ? lang === 'bn'
        ? `আনুমানিক কোট: ${formatTaka(calc.estimatedTotal)} – ${formatTaka(calc.rangeMax)} (বেস ${formatTaka(calc.basePrice)} + ফিচার ${formatTaka(calc.addOnsTotal)}${timeline === 'urgent' ? ` × ${calc.multiplier}` : ''})`
        : `Estimated range: ${formatTaka(calc.estimatedTotal)} – ${formatTaka(calc.rangeMax)} (Base ${formatTaka(calc.basePrice)} + Add-ons ${formatTaka(calc.addOnsTotal)}${timeline === 'urgent' ? ` × ${calc.multiplier}` : ''})`
      : lang === 'bn'
        ? 'দাম: আলোচনার মাধ্যমে নির্ধারিত হবে'
        : 'Pricing: To be discussed on WhatsApp';

    const lines = [
      `প্রজেক্টের ধরন: ${typeLabel}`,
      `ফিচার: ${featNames}`,
      `সময়সীমা: ${timeLabel}`,
      priceLine,
      ...(visitorNote.trim() ? [`নোট: ${visitorNote.trim()}`] : []),
      'চূড়ান্ত দাম আলোচনায় ঠিক হবে।',
    ];
    return lines.join('\n');
  };

  const handleStep4Submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!visitorName.trim()) {
      setErrorMsg(lang === 'bn' ? 'আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!isValidBdMobile(visitorPhone)) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।'
          : 'Please enter a valid Bangladesh mobile number (01XXXXXXXXX).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const breakdown = buildBreakdownText();
      const docId = await submitQuoteRequest({
        name: visitorName.trim(),
        phone: visitorPhone.trim(),
        message: breakdown,
      });
      void trackPublicEvent({
        eventType: 'quote_submit',
        pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
        targetId: projectType,
        targetLabel: selectedProjectMeta.labelBn,
      });
      setSavedOrderRef(docId);
      playTone('success');
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'কোট সংরক্ষণ করা যায়নি — একটু পর চেষ্টা করুন অথবা WhatsApp-এ পাঠান।'
          : 'Could not save right now — please try again or send via WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestart = () => {
    setRestartSpinKey((k) => k + 1);
    setDirection(-1);
    setStep(1);
    setProjectType('website');
    setSelectedFeatures([]);
    setTimeline('normal');
    setErrorMsg('');
    setSavedOrderRef(null);
    window.requestAnimationFrame(scrollCardIntoView);
  };

  // Mobile horizontal swipe between steps 1..4
  const handleTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 60) return;
    if (delta < 0 && step < 4) {
      goToStep((step + 1) as 1 | 2 | 3 | 4);
    } else if (delta > 0 && step > 1) {
      goToStep((step - 1) as 1 | 2 | 3 | 4);
    }
  };

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp) || DEFAULT_WHATSAPP_URL;
  const whatsappShareUrl =
    buildWhatsAppLink(
      whatsappBase,
      `হ্যালো XADIK, প্রজেক্ট কোট বিল্ডার থেকে হিসাব পাঠাচ্ছি (${visitorName.trim() || 'ভিজিটর'}):\n\n${buildBreakdownText()}`
    ) || whatsappBase;

  const progressSteps = [
    {
      num: 1 as const,
      label: lang === 'bn' ? 'প্রজেক্ট' : 'Project',
      hint: lang === 'bn' ? 'ধরন বেছে নিন' : 'Choose type',
    },
    {
      num: 2 as const,
      label: lang === 'bn' ? 'ফিচার' : 'Features',
      hint: lang === 'bn' ? 'অতিরিক্ত সুবিধা' : 'Add-ons',
    },
    {
      num: 3 as const,
      label: lang === 'bn' ? 'সময়' : 'Timeline',
      hint: lang === 'bn' ? 'ডেলিভারি গতি' : 'Delivery pace',
    },
    {
      num: 4 as const,
      label: lang === 'bn' ? 'হিসাব ও সারাংশ' : 'Estimate',
      hint: lang === 'bn' ? 'মোট দাম দেখুন' : 'Summary & total',
    },
  ];

  const headingText = lang === 'bn' ? 'আপনার প্রজেক্টের দাম জানুন' : 'Estimate Your Custom Project';
  const activeStepDisplay = step;
  const completedLineRatio = (step - 1) / 3;
  const mobileBarRatio = step / 4;

  // Direction-aware step slide variants (380ms)
  const slideVariants = {
    enter: (dir: 1 | -1) =>
      staticMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: dir > 0 ? 32 : -32 },
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: staticMotion ? 0 : 0.38, ease: EASE_CURVE },
    },
    exit: (dir: 1 | -1) =>
      staticMotion
        ? { opacity: 1, x: 0 }
        : {
            opacity: 0,
            x: dir > 0 ? -32 : 32,
            transition: { duration: 0.24, ease: EASE_CURVE },
          },
  };

  const optionGridVariants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: staticMotion ? 0 : 0.05 },
    },
  };

  const optionItemVariants = {
    hidden: staticMotion ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 14, scale: 0.97 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: staticMotion ? 0 : 0.45, ease: EASE_CURVE },
    },
  };

  return (
    <section
      ref={sectionRef}
      id="quote-builder"
      aria-labelledby="quote-builder-heading"
      className="relative scroll-mt-[88px] overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] pt-14 pb-24 md:scroll-mt-[96px] md:py-24"
    >
      {/* Pre-feathered drifting gradient orbs (opacity 0.18, slow 18s drift, paused off-screen / Lite Mode) */}
      <div
        aria-hidden="true"
        className="quote-orb-drift-a pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.18)_0%,rgba(45,212,191,0.05)_44%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="quote-orb-drift-b pointer-events-none absolute -right-28 -bottom-24 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.18)_0%,rgba(34,211,238,0.05)_44%,transparent_72%)]"
      />

      {/* Faint architectural grid behind card */}
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-24 [mask-image:radial-gradient(ellipse_66%_58%_at_50%_48%,#000_20%,transparent_100%)]"
      />

      {/* Ghost outlined word behind card with subtle 0.08 scroll parallax */}
      <span
        ref={ghostWordRef}
        aria-hidden="true"
        className="ghost-word-bg font-display pointer-events-none absolute top-[14%] left-1/2 z-0 -translate-x-1/2 select-none whitespace-nowrap text-[clamp(5.2rem,22vw,16rem)] font-extrabold"
      >
        {lang === 'bn' ? 'দাম?' : 'PRICE?'}
      </span>

      <div className="relative z-10 mx-auto w-full max-w-[1140px] px-5">
        {/* Heading: eyebrow pop-in + H2 word-by-word masked rise + sub-line fade+rise */}
        <div className="mx-auto max-w-[760px] text-center">
          <motion.div
            initial={staticMotion ? false : { opacity: 0, scale: 0.86, y: 8 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: EASE_CURVE }}
            className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/28 bg-[#12181F]/90 px-4 py-1.5 text-[12.5px] font-semibold tracking-[0.04em] text-[#22D3EE]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ইনস্ট্যান্ট কোট' : 'Instant Quote'}</span>
          </motion.div>

          <WordMaskTitle
            id="quote-builder-heading"
            as="h2"
            immediate={false}
            stagger={0.06}
            text={headingText}
            className="font-display mt-4 justify-center gap-x-[0.26em] gap-y-1 text-[clamp(2rem,4.9vw,3.35rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F1EA]"
          />

          <motion.p
            initial={staticMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.55, delay: staticMotion ? 0 : 0.22, ease: EASE_CURVE }}
            className="mx-auto mt-3.5 max-w-[58ch] text-[15.5px] leading-[1.68] text-[#9AA7B0] sm:text-[16.5px]"
          >
            {lang === 'bn'
              ? 'মাত্র ৪টি ছোট ধাপে আপনার প্রজেক্টের ধরন ও ফিচার বেছে নিন — সাথে সাথে স্পষ্ট হিসাব ও ব্রেকডাউন পাবেন।'
              : 'Pick your project type and features in 4 quick steps — get a transparent breakdown immediately.'}
          </motion.p>
        </div>

        {/* Main Glass Card: max-width 1080px, 1px gradient border (teal → transparent → cyan), radius 24px */}
        <div
          ref={cardRef}
          id="quote-card-anchor"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto mt-10 max-w-[1080px] scroll-mt-[88px] rounded-[24px] bg-gradient-to-br from-[#2DD4BF]/55 via-white/[0.06] to-[#22D3EE]/50 p-[1px] shadow-[0_32px_90px_rgba(0,0,0,0.62)] md:mt-12 md:scroll-mt-[96px]"
        >
          <div className="relative overflow-x-clip rounded-[23px] bg-[rgba(18,24,31,0.92)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
            {/* Clipped decorative highlights layer (separate from sticky content so position:sticky works reliably) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[23px]">
              {/* Inner top specular highlight line */}
              <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/65 to-transparent" />
              {/* Soft corner radial tints (no GPU blur filter) */}
              <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.11)_0%,transparent_70%)]" />
              <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.09)_0%,transparent_70%)]" />
            </div>

            {/* Two-column desktop layout: 300px left rail | flexible right content */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
              {/* DESKTOP LEFT RAIL (300px) */}
              <aside
                aria-label={lang === 'bn' ? 'কোট ধাপসমূহ ও লাইভ দাম' : 'Quote steps and live estimate'}
                className="hidden flex-col justify-between border-r border-white/[0.07] bg-[#0B0F14]/55 p-7 lg:flex"
              >
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9AA7B0]">
                    {lang === 'bn' ? 'ধাপ তালিকা' : 'STEP PROGRESS'}
                  </p>

                  {/* Vertical Steps List with scaleY animated gradient line */}
                  <div className="relative mt-6 space-y-6">
                    {/* Background rail track */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-5 bottom-5 left-[19px] w-[2px] rounded-full bg-white/[0.08]"
                    />
                    {/* Animated gradient fill line */}
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{ scaleY: completedLineRatio }}
                      transition={{ duration: staticMotion ? 0 : 0.5, ease: EASE_CURVE }}
                      className="pointer-events-none absolute top-5 bottom-5 left-[19px] w-[2px] origin-top rounded-full bg-gradient-to-b from-[#2DD4BF] to-[#22D3EE] shadow-[0_0_10px_rgba(45,212,191,0.5)]"
                    />

                    {progressSteps.map((s) => {
                      const active = step === s.num;
                      const completed = step > s.num;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          disabled={s.num > step}
                          onClick={() => {
                            if (s.num < step) goToStep(s.num);
                          }}
                          className={`group relative flex w-full items-center gap-3.5 text-left ${
                            s.num < step ? 'cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <span
                            className={`font-mono relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums transition-colors duration-300 ${
                              completed
                                ? 'bg-gradient-accent text-[#0B0F14] shadow-[0_0_20px_rgba(45,212,191,0.42)]'
                                : active
                                  ? 'quote-node-pulse border border-[#2DD4BF] bg-[#0B0F14] text-[#2DD4BF] shadow-[0_0_22px_rgba(45,212,191,0.34)]'
                                  : 'border border-white/[0.12] bg-[#0B0F14] text-[#9AA7B0]'
                            }`}
                          >
                            {completed ? (
                              <motion.span
                                key={`check-${s.num}`}
                                initial={staticMotion ? false : { scale: 0 }}
                                animate={staticMotion ? { scale: 1 } : { scale: [0, 1.18, 1] }}
                                transition={{ duration: 0.35, ease: EASE_CURVE }}
                                className="inline-flex"
                              >
                                <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                              </motion.span>
                            ) : (
                              `0${s.num}`
                            )}
                          </span>

                          <span className="min-w-0">
                            <span
                              className={`font-display block text-[14.5px] font-bold leading-snug transition-colors ${
                                active
                                  ? 'text-[#F4F1EA]'
                                  : completed
                                    ? 'text-[#2DD4BF] group-hover:text-[#22D3EE]'
                                    : 'text-[#9AA7B0]'
                              }`}
                            >
                              {s.label}
                            </span>
                            <span className="block text-[12px] text-[#9AA7B0]/80">{s.hint}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Price Box at bottom of Desktop Rail */}
                <div className="relative mt-8 rounded-[18px] border border-white/[0.09] bg-[#12181F]/90 p-4.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold tracking-[0.04em] text-[#9AA7B0]">
                      {lang === 'bn' ? 'আনুমানিক দাম' : 'Estimated Price'}
                    </span>

                    <AnimatePresence mode="popLayout">
                      {deltaFlash && (
                        <motion.span
                          key={deltaFlash.key}
                          initial={staticMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.9 }}
                          animate={{ opacity: [0, 1, 1, 0], y: staticMotion ? 0 : -18, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 1.05, ease: EASE_CURVE }}
                          className={`font-display rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                            deltaFlash.amount > 0
                              ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/14 text-[#2DD4BF]'
                              : 'border border-white/[0.12] bg-white/[0.06] text-[#9AA7B0]'
                          }`}
                        >
                          {deltaFlash.amount > 0 ? '+' : '-'}
                          {formatTaka(Math.abs(deltaFlash.amount))}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  {calc.hasOwnerPricing ? (
                    <>
                      <p className="font-display mt-2 text-[28px] font-extrabold leading-none tracking-[-0.02em] text-[#E9A426] tabular-nums">
                        {formatTaka(rollingEstimate)}
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-snug text-[#9AA7B0]">
                        {lang === 'bn'
                          ? `সীমা: ${formatTaka(calc.estimatedTotal)} – ${formatTaka(calc.rangeMax)}`
                          : `Range: ${formatTaka(calc.estimatedTotal)} – ${formatTaka(calc.rangeMax)}`}
                      </p>
                      <p className="mt-1 text-[10.5px] leading-snug text-[#9AA7B0]/75">
                        {lang === 'bn'
                          ? 'চূড়ান্ত দাম আলোচনায় ঠিক হবে'
                          : 'Final price confirmed on discussion'}
                      </p>
                    </>
                  ) : (
                    <p className="font-display mt-2 text-[15px] font-bold leading-snug text-[#F4F1EA]">
                      {lang === 'bn' ? 'আলোচনায় নির্ধারিত' : 'Custom Quote'}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5 text-[11px] text-[#9AA7B0]">
                    <span className="truncate font-medium text-[#F4F1EA]/85">
                      {lang === 'bn' ? selectedProjectMeta.labelBn : selectedProjectMeta.labelEn}
                    </span>
                    {selectedFeatureObjs.length > 0 && (
                      <span>
                        · +{selectedFeatureObjs.length}{' '}
                        {lang === 'bn' ? 'ফিচার' : selectedFeatureObjs.length === 1 ? 'add-on' : 'add-ons'}
                      </span>
                    )}
                    {timeline === 'urgent' && (
                      <span className="font-semibold text-[#E9A426]">
                        · {lang === 'bn' ? 'জরুরি' : 'Urgent'}
                      </span>
                    )}
                  </div>
                </div>
              </aside>

              {/* RIGHT CONTENT COLUMN (Flexible) */}
              <div className="flex min-w-0 flex-col p-5 sm:p-7 lg:p-9">
                {/* MOBILE TOP PROGRESS BAR (< lg) */}
                <div className="mb-6 lg:hidden">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-display inline-flex items-center gap-2 font-bold text-[#F4F1EA]">
                      <span className="font-mono text-[#2DD4BF] tabular-nums">
                        0{activeStepDisplay}/04
                      </span>
                      <span>
                        {progressSteps[activeStepDisplay - 1]?.label}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {progressSteps.map((s) => (
                        <button
                          key={s.num}
                          type="button"
                          disabled={s.num > step}
                          aria-label={s.label}
                          onClick={() => {
                            if (s.num < step) goToStep(s.num);
                          }}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            s.num === step
                              ? 'w-6 bg-gradient-accent'
                              : s.num < step
                                ? 'w-2.5 cursor-pointer bg-[#2DD4BF]/80'
                                : 'w-2 bg-white/[0.14]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-2.5 h-[4px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: mobileBarRatio }}
                      transition={{ duration: staticMotion ? 0 : 0.5, ease: EASE_CURVE }}
                      className="bg-gradient-accent h-full origin-left rounded-full shadow-[0_0_12px_rgba(45,212,191,0.5)]"
                    />
                  </div>
                </div>

                {/* Animated Step Body */}
                <div className="flex-1">
                  <AnimatePresence mode="wait" custom={direction}>
                    {/* STEP 1: Project Type */}
                    {step === 1 && (
                      <motion.div
                        key="quote-step-1"
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        <h3 className="font-display text-[21px] font-extrabold text-[#F4F1EA] sm:text-[25px]">
                          {lang === 'bn' ? '১. কী বানাতে চান?' : '1. What do you want to build?'}
                        </h3>
                        <p className="mt-1.5 text-[13.5px] text-[#9AA7B0] sm:text-[14px]">
                          {lang === 'bn'
                            ? 'একটি অপশন বেছে নিয়ে পরের ধাপে যান।'
                            : 'Choose one option to continue.'}
                        </p>

                        <motion.div
                          variants={optionGridVariants}
                          initial="hidden"
                          animate="visible"
                          className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
                        >
                          {PROJECT_TYPES.map((item) => {
                            const Icon = item.icon;
                            const selected = projectType === item.id;
                            const base = quoteConfig.basePrices[item.id] ?? 0;
                            return (
                              <motion.div
                                key={item.id}
                                variants={optionItemVariants}
                                whileHover={staticMotion ? undefined : { y: -4 }}
                                whileTap={staticMotion ? undefined : { scale: 0.98 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                                className={`rounded-[18px] p-[1px] transition-shadow duration-200 ${
                                  selected
                                    ? 'bg-gradient-to-br from-[#2DD4BF] via-[#2DD4BF]/55 to-[#22D3EE] shadow-[0_14px_34px_rgba(45,212,191,0.18)]'
                                    : 'bg-white/[0.09] hover:bg-gradient-to-br hover:from-[#2DD4BF]/55 hover:to-[#22D3EE]/35 hover:shadow-[0_12px_28px_rgba(45,212,191,0.12)]'
                                }`}
                              >
                                <button
                                  type="button"
                                  data-testid={`quote-type-${item.id}`}
                                  aria-pressed={selected}
                                  onClick={() => setProjectType(item.id)}
                                  className={`quote-card-shine group relative flex h-full w-full cursor-pointer flex-col items-start rounded-[17px] p-4 text-left transition-colors duration-200 sm:p-4.5 ${
                                    selected
                                      ? 'bg-[rgba(16,28,32,0.96)]'
                                      : 'bg-[#0B0F14]/92 hover:bg-[#10171E]'
                                  }`}
                                >
                                  {/* Selected tint overlay (teal 0.08) */}
                                  {selected && (
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 rounded-[17px] bg-[#2DD4BF]/[0.08]"
                                    />
                                  )}

                                  {/* Top-right Check badge pop */}
                                  <AnimatePresence>
                                    {selected && (
                                      <motion.span
                                        initial={staticMotion ? { scale: 1 } : { scale: 0 }}
                                        animate={
                                          staticMotion ? { scale: 1 } : { scale: [0, 1.15, 1] }
                                        }
                                        exit={{ scale: 0, opacity: 0 }}
                                        transition={{ duration: 0.3, ease: EASE_CURVE }}
                                        className="bg-gradient-accent absolute top-3.5 right-3.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#0B0F14] shadow-[0_0_12px_rgba(45,212,191,0.45)]"
                                      >
                                        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                                      </motion.span>
                                    )}
                                  </AnimatePresence>

                                  {/* Mobile: compact icon+title row with price chip right; Desktop: stacked editorial card */}
                                  <div className="relative z-10 flex w-full items-center gap-3 pr-7 sm:block sm:pr-0">
                                    <span
                                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-all duration-200 sm:h-11 sm:w-11 sm:rounded-[13px] ${
                                        selected
                                          ? 'bg-gradient-to-br from-[#2DD4BF] to-[#22D3EE] text-[#0B0F14] shadow-[0_0_20px_rgba(45,212,191,0.42)] brightness-110'
                                          : 'bg-gradient-to-br from-[#2DD4BF]/20 to-[#22D3EE]/12 text-[#2DD4BF] ring-1 ring-white/[0.08] group-hover:from-[#2DD4BF]/30 group-hover:to-[#22D3EE]/22'
                                      }`}
                                    >
                                      <Icon className="h-5 w-5" aria-hidden="true" />
                                    </span>

                                    <span className="font-display min-w-0 flex-1 text-[15.5px] font-bold leading-snug text-[#F4F1EA] sm:mt-3.5 sm:block sm:pr-6 sm:text-[16px]">
                                      {lang === 'bn' ? item.labelBn : item.labelEn}
                                    </span>

                                    {base > 0 && (
                                      <span className="font-display inline-flex shrink-0 items-center rounded-full border border-[#E9A426]/30 bg-[#E9A426]/10 px-2.5 py-0.5 text-[12px] font-bold text-[#E9A426] tabular-nums sm:hidden">
                                        {formatTaka(base)}
                                      </span>
                                    )}
                                  </div>

                                  <p className="relative z-10 mt-2 text-[12.5px] leading-relaxed text-[#9AA7B0] sm:mt-1">
                                    {lang === 'bn' ? item.descBn : item.descEn}
                                  </p>

                                  {base > 0 && (
                                    <span className="relative z-10 mt-auto hidden pt-3.5 sm:block">
                                      <span className="font-display inline-flex items-center rounded-full border border-[#E9A426]/30 bg-[#E9A426]/10 px-2.5 py-0.5 text-[12.5px] font-bold text-[#E9A426] tabular-nums">
                                        {formatTaka(base)}
                                      </span>
                                    </span>
                                  )}
                                </button>
                              </motion.div>
                            );
                          })}
                        </motion.div>

                        <div className="mt-8 hidden justify-end lg:flex">
                          <QuoteMagneticButton>
                            <button
                              type="button"
                              data-testid="quote-next-1"
                              onClick={() => goToStep(2)}
                              className="bg-gradient-accent btn-shine inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full px-7 py-2.5 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_10px_28px_rgba(45,212,191,0.3)] transition-shadow hover:shadow-[0_14px_38px_rgba(45,212,191,0.44)]"
                            >
                              <span>{lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </QuoteMagneticButton>
                        </div>
                      </motion.div>
                    )}

                    {/* STEP 2: Features Multi-Select Cards */}
                    {step === 2 && (
                      <motion.div
                        key="quote-step-2"
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        <h3 className="font-display text-[21px] font-extrabold text-[#F4F1EA] sm:text-[25px]">
                          {lang === 'bn' ? '২. ফিচার বেছে নিন' : '2. Pick the features you need'}
                        </h3>
                        <p className="mt-1.5 text-[13.5px] text-[#9AA7B0] sm:text-[14px]">
                          {lang === 'bn'
                            ? 'একাধিক ফিচার বেছে নিতে পারবেন অথবা সরাসরি পরের ধাপে যেতে পারবেন।'
                            : 'Select one or more features, or skip straight to the next step.'}
                        </p>

                        <motion.div
                          variants={optionGridVariants}
                          initial="hidden"
                          animate="visible"
                          className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
                        >
                          {quoteConfig.features.map((feat, idx) => {
                            const active = selectedFeatures.includes(feat.id);
                            const FeatIcon = getFeatureIcon(
                              feat.id,
                              `${feat.labelEn} ${feat.labelBn}`,
                              idx
                            );
                            return (
                              <motion.div
                                key={feat.id}
                                variants={optionItemVariants}
                                whileHover={staticMotion ? undefined : { y: -4 }}
                                whileTap={staticMotion ? undefined : { scale: 0.98 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                                className={`rounded-[18px] p-[1px] transition-shadow duration-200 ${
                                  active
                                    ? 'bg-gradient-to-br from-[#2DD4BF] via-[#2DD4BF]/55 to-[#22D3EE] shadow-[0_14px_34px_rgba(45,212,191,0.18)]'
                                    : 'bg-white/[0.09] hover:bg-gradient-to-br hover:from-[#2DD4BF]/55 hover:to-[#22D3EE]/35 hover:shadow-[0_12px_28px_rgba(45,212,191,0.12)]'
                                }`}
                              >
                                <button
                                  type="button"
                                  data-testid={`quote-feat-${feat.id}`}
                                  aria-pressed={active}
                                  onClick={() => toggleFeature(feat.id)}
                                  className={`quote-card-shine group relative flex h-full w-full cursor-pointer items-center gap-3.5 rounded-[17px] p-4 text-left transition-colors duration-200 ${
                                    active
                                      ? 'bg-[rgba(16,28,32,0.96)]'
                                      : 'bg-[#0B0F14]/92 hover:bg-[#10171E]'
                                  }`}
                                >
                                  {active && (
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 rounded-[17px] bg-[#2DD4BF]/[0.08]"
                                    />
                                  )}

                                  <AnimatePresence>
                                    {active && (
                                      <motion.span
                                        initial={staticMotion ? { scale: 1 } : { scale: 0 }}
                                        animate={
                                          staticMotion ? { scale: 1 } : { scale: [0, 1.15, 1] }
                                        }
                                        exit={{ scale: 0, opacity: 0 }}
                                        transition={{ duration: 0.3, ease: EASE_CURVE }}
                                        className="bg-gradient-accent absolute top-3 right-3 z-10 inline-flex h-5.5 w-5.5 items-center justify-center rounded-full text-[#0B0F14] shadow-[0_0_12px_rgba(45,212,191,0.45)]"
                                      >
                                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                      </motion.span>
                                    )}
                                  </AnimatePresence>

                                  <span
                                    className={`relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] transition-all duration-200 ${
                                      active
                                        ? 'bg-gradient-to-br from-[#2DD4BF] to-[#22D3EE] text-[#0B0F14] shadow-[0_0_18px_rgba(45,212,191,0.38)] brightness-110'
                                        : 'bg-gradient-to-br from-[#2DD4BF]/20 to-[#22D3EE]/12 text-[#2DD4BF] ring-1 ring-white/[0.08] group-hover:from-[#2DD4BF]/30 group-hover:to-[#22D3EE]/22'
                                    }`}
                                  >
                                    <FeatIcon className="h-5 w-5" aria-hidden="true" />
                                  </span>

                                  <div className="relative z-10 flex min-w-0 flex-1 items-center justify-between gap-2 pr-6">
                                    <span className="font-display block text-[14.5px] font-bold leading-snug text-[#F4F1EA] sm:text-[15px]">
                                      {lang === 'bn' ? feat.labelBn : feat.labelEn}
                                    </span>
                                    {feat.price > 0 && (
                                      <span className="font-display inline-flex shrink-0 rounded-full border border-[#E9A426]/30 bg-[#E9A426]/10 px-2 py-0.5 text-[12px] font-bold text-[#E9A426] tabular-nums">
                                        +{formatTaka(feat.price)}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              </motion.div>
                            );
                          })}
                        </motion.div>

                        <div className="mt-8 hidden items-center justify-between gap-3 lg:flex">
                          <button
                            type="button"
                            onClick={() => goToStep(1)}
                            className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-transparent px-5 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/55 hover:text-[#2DD4BF]"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                          </button>

                          <QuoteMagneticButton>
                            <button
                              type="button"
                              data-testid="quote-next-2"
                              onClick={() => goToStep(3)}
                              className="bg-gradient-accent btn-shine inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full px-7 py-2.5 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_10px_28px_rgba(45,212,191,0.3)] transition-shadow hover:shadow-[0_14px_38px_rgba(45,212,191,0.44)]"
                            >
                              <span>{lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </QuoteMagneticButton>
                        </div>
                      </motion.div>
                    )}

                    {/* STEP 3: Timeline */}
                    {step === 3 && (
                      <motion.div
                        key="quote-step-3"
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        <h3 className="font-display text-[21px] font-extrabold text-[#F4F1EA] sm:text-[25px]">
                          {lang === 'bn' ? '৩. কবে লাগবে?' : '3. When do you need it?'}
                        </h3>
                        <p className="mt-1.5 text-[13.5px] text-[#9AA7B0] sm:text-[14px]">
                          {lang === 'bn'
                            ? 'আপনার ডেলিভারির অগ্রাধিকার নির্বাচন করুন।'
                            : 'Choose your preferred delivery pace.'}
                        </p>

                        <motion.div
                          variants={optionGridVariants}
                          initial="hidden"
                          animate="visible"
                          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
                        >
                          {/* Standard */}
                          <motion.div
                            variants={optionItemVariants}
                            whileHover={staticMotion ? undefined : { y: -4 }}
                            whileTap={staticMotion ? undefined : { scale: 0.98 }}
                            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                            className={`rounded-[18px] p-[1px] transition-shadow duration-200 ${
                              timeline === 'normal'
                                ? 'bg-gradient-to-br from-[#2DD4BF] via-[#2DD4BF]/55 to-[#22D3EE] shadow-[0_14px_34px_rgba(45,212,191,0.18)]'
                                : 'bg-white/[0.09] hover:bg-gradient-to-br hover:from-[#2DD4BF]/55 hover:to-[#22D3EE]/35'
                            }`}
                          >
                            <button
                              type="button"
                              data-testid="quote-timeline-normal"
                              aria-pressed={timeline === 'normal'}
                              onClick={() => setTimeline('normal')}
                              className={`quote-card-shine group relative flex h-full w-full cursor-pointer flex-col items-start rounded-[17px] p-4 text-left transition-colors duration-200 sm:p-5 ${
                                timeline === 'normal'
                                  ? 'bg-[rgba(16,28,32,0.96)]'
                                  : 'bg-[#0B0F14]/92 hover:bg-[#10171E]'
                              }`}
                            >
                              {timeline === 'normal' && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 rounded-[17px] bg-[#2DD4BF]/[0.08]"
                                />
                              )}
                              <AnimatePresence>
                                {timeline === 'normal' && (
                                  <motion.span
                                    initial={staticMotion ? { scale: 1 } : { scale: 0 }}
                                    animate={staticMotion ? { scale: 1 } : { scale: [0, 1.15, 1] }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    transition={{ duration: 0.3, ease: EASE_CURVE }}
                                    className="bg-gradient-accent absolute top-3.5 right-3.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#0B0F14]"
                                  >
                                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                                  </motion.span>
                                )}
                              </AnimatePresence>

                              <div className="relative z-10 flex w-full items-center gap-3 pr-7 sm:block sm:pr-0">
                                <span
                                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-all duration-200 sm:h-11 sm:w-11 sm:rounded-[13px] ${
                                    timeline === 'normal'
                                      ? 'bg-gradient-to-br from-[#2DD4BF] to-[#22D3EE] text-[#0B0F14] shadow-[0_0_20px_rgba(45,212,191,0.4)] brightness-110'
                                      : 'bg-gradient-to-br from-[#2DD4BF]/20 to-[#22D3EE]/12 text-[#2DD4BF] ring-1 ring-white/[0.08]'
                                  }`}
                                >
                                  <Clock className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <span className="font-display text-[16px] font-bold text-[#F4F1EA] sm:mt-4 sm:block sm:text-[17px]">
                                  {lang === 'bn' ? 'সাধারণ টাইমলাইন' : 'Standard Timeline'}
                                </span>
                              </div>
                              <p className="relative z-10 mt-2 text-[13px] leading-relaxed text-[#9AA7B0] sm:mt-1.5">
                                {lang === 'bn'
                                  ? 'নিয়মিত শিডিউলে ধাপে ধাপে ডেলিভারি (অতিরিক্ত চার্জ নেই)।'
                                  : 'Regular step-by-step schedule (no rush fee).'}
                              </p>
                            </button>
                          </motion.div>

                          {/* Urgent */}
                          <motion.div
                            variants={optionItemVariants}
                            whileHover={staticMotion ? undefined : { y: -4 }}
                            whileTap={staticMotion ? undefined : { scale: 0.98 }}
                            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                            className={`rounded-[18px] p-[1px] transition-shadow duration-200 ${
                              timeline === 'urgent'
                                ? 'bg-gradient-to-br from-[#2DD4BF] via-[#E9A426]/65 to-[#22D3EE] shadow-[0_14px_34px_rgba(45,212,191,0.18)]'
                                : 'bg-white/[0.09] hover:bg-gradient-to-br hover:from-[#2DD4BF]/55 hover:to-[#E9A426]/40'
                            }`}
                          >
                            <button
                              type="button"
                              data-testid="quote-timeline-urgent"
                              aria-pressed={timeline === 'urgent'}
                              onClick={() => setTimeline('urgent')}
                              className={`quote-card-shine group relative flex h-full w-full cursor-pointer flex-col items-start rounded-[17px] p-4 text-left transition-colors duration-200 sm:p-5 ${
                                timeline === 'urgent'
                                  ? 'bg-[rgba(16,28,32,0.96)]'
                                  : 'bg-[#0B0F14]/92 hover:bg-[#10171E]'
                              }`}
                            >
                              {timeline === 'urgent' && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 rounded-[17px] bg-[#2DD4BF]/[0.08]"
                                />
                              )}
                              <AnimatePresence>
                                {timeline === 'urgent' && (
                                  <motion.span
                                    initial={staticMotion ? { scale: 1 } : { scale: 0 }}
                                    animate={staticMotion ? { scale: 1 } : { scale: [0, 1.15, 1] }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    transition={{ duration: 0.3, ease: EASE_CURVE }}
                                    className="bg-gradient-accent absolute top-3.5 right-3.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#0B0F14]"
                                  >
                                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                                  </motion.span>
                                )}
                              </AnimatePresence>

                              <div className="relative z-10 flex w-full items-center gap-3 pr-7 sm:pr-0">
                                <span
                                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-all duration-200 sm:h-11 sm:w-11 sm:rounded-[13px] ${
                                    timeline === 'urgent'
                                      ? 'bg-gradient-to-br from-[#2DD4BF] to-[#22D3EE] text-[#0B0F14] shadow-[0_0_20px_rgba(45,212,191,0.4)] brightness-110'
                                      : 'bg-gradient-to-br from-[#E9A426]/22 to-[#2DD4BF]/12 text-[#E9A426] ring-1 ring-white/[0.08]'
                                  }`}
                                >
                                  <Zap className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <span className="font-display min-w-0 flex-1 text-[16px] font-bold text-[#F4F1EA] sm:hidden">
                                  {lang === 'bn' ? 'জরুরি ডেলিভারি' : 'Urgent Delivery'}
                                </span>
                                {calc.hasOwnerPricing && quoteConfig.urgentMultiplier > 1 && (
                                  <span className="font-display shrink-0 rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-0.5 text-[12px] font-bold text-[#E9A426] tabular-nums">
                                    ×{quoteConfig.urgentMultiplier}
                                  </span>
                                )}
                              </div>
                              <span className="font-display relative z-10 mt-4 hidden text-[17px] font-bold text-[#F4F1EA] sm:block">
                                {lang === 'bn' ? 'জরুরি ডেলিভারি' : 'Urgent Delivery'}
                              </span>
                              <p className="relative z-10 mt-2 text-[13px] leading-relaxed text-[#9AA7B0] sm:mt-1.5">
                                {lang === 'bn'
                                  ? 'অগ্রাধিকার ভিত্তিতে দ্রুত সম্পন্ন করার জন্য ডেডিকেটেড ফোকাস।'
                                  : 'Priority turnaround with dedicated focus.'}
                              </p>
                            </button>
                          </motion.div>
                        </motion.div>

                        <div className="mt-8 hidden items-center justify-between gap-3 lg:flex">
                          <button
                            type="button"
                            onClick={() => goToStep(2)}
                            className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-transparent px-5 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/55 hover:text-[#2DD4BF]"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                          </button>

                          <QuoteMagneticButton>
                            <button
                              type="button"
                              data-testid="quote-next-3"
                              onClick={() => goToStep(4)}
                              className="bg-gradient-accent btn-shine inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full px-7 py-2.5 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_10px_28px_rgba(45,212,191,0.3)] transition-shadow hover:shadow-[0_14px_38px_rgba(45,212,191,0.44)]"
                            >
                              <span>{lang === 'bn' ? 'হিসাব দেখুন' : 'See Estimate'}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </QuoteMagneticButton>
                        </div>
                      </motion.div>
                    )}

                    {/* STEP 4: Full Summary + Live Estimate FIRST (never gated behind contact form) + Optional Inquiry Form */}
                    {step === 4 && (
                      <motion.div
                        key="quote-step-4-estimate"
                        data-testid="quote-result-card"
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        className="relative space-y-6"
                      >
                        <ResultSparkles active={!staticMotion} />

                        <div className="relative rounded-[20px] bg-gradient-to-br from-[#2DD4BF]/65 via-[#22D3EE]/30 to-white/[0.1] p-[1px] shadow-[0_20px_54px_rgba(45,212,191,0.14)]">
                          <div className="relative overflow-hidden rounded-[19px] bg-[#0B0F14]/96 p-5 sm:p-7">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_70%_100%_at_22%_0%,rgba(45,212,191,0.15),transparent_70%)]"
                            />

                            {/* Estimate Header */}
                            <div className="relative flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2DD4BF]">
                                  {lang === 'bn'
                                    ? 'আনুমানিক দাম ও সারাংশ'
                                    : 'ESTIMATED PRICE & SUMMARY'}
                                </p>
                                <p className="mt-0.5 text-[12.5px] text-[#9AA7B0]">
                                  {lang === 'bn'
                                    ? 'চূড়ান্ত দাম আলোচনায় ঠিক হবে — এটি স্বচ্ছ প্রাথমিক হিসাব।'
                                    : 'Estimated range — final pricing will be confirmed after discussion.'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => goToStep(3)}
                                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{lang === 'bn' ? 'পরিবর্তন করুন' : 'Edit Choices'}</span>
                              </button>
                            </div>

                            {/* Big Marigold Total */}
                            <div className="relative mt-4">
                              <p className="font-display text-[clamp(1.85rem,4.4vw,2.65rem)] font-extrabold leading-tight tracking-[-0.02em] text-[#E9A426] tabular-nums">
                                {formatTaka(finalEstimate)} – {formatTaka(finalRangeMax)}
                              </p>
                              <p className="mt-1 text-[12.5px] text-[#9AA7B0] tabular-nums">
                                {lang === 'bn'
                                  ? `হিসাব: (${formatTaka(calc.basePrice)} বেস + ${formatTaka(calc.addOnsTotal)} ফিচার)${timeline === 'urgent' ? ` × ${calc.multiplier}` : ''}`
                                  : `Formula: (${formatTaka(calc.basePrice)} base + ${formatTaka(calc.addOnsTotal)} add-ons)${timeline === 'urgent' ? ` × ${calc.multiplier}` : ''}`}
                              </p>
                            </div>

                            {/* Animated Divider (draws scaleX 0 → 1) */}
                            <motion.div
                              initial={staticMotion ? { scaleX: 1 } : { scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.5, delay: 0.14, ease: EASE_CURVE }}
                              className="mt-5 h-px origin-left bg-gradient-to-r from-[#2DD4BF]/55 via-white/[0.14] to-transparent"
                            />

                            {/* Clear Breakdown Rows */}
                            <dl className="mt-4 space-y-2.5 text-[13.5px]">
                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#9AA7B0]">
                                  {lang === 'bn' ? 'প্রজেক্টের ধরন (বেস)' : 'Project Type (Base)'}
                                </dt>
                                <dd className="font-semibold text-[#F4F1EA]">
                                  {lang === 'bn'
                                    ? selectedProjectMeta.labelBn
                                    : selectedProjectMeta.labelEn}
                                  <span className="ml-2 text-[#E9A426] tabular-nums">
                                    {formatTaka(calc.basePrice)}
                                  </span>
                                </dd>
                              </div>

                              <div className="flex items-start justify-between gap-3">
                                <dt className="shrink-0 text-[#9AA7B0]">
                                  {lang === 'bn' ? 'নির্বাচিত ফিচার' : 'Selected Features'}
                                </dt>
                                <dd className="text-right font-medium text-[#F4F1EA]">
                                  {selectedFeatureObjs.length > 0 ? (
                                    <span className="space-y-1 block">
                                      {selectedFeatureObjs.map((f) => (
                                        <span key={f.id} className="block">
                                          {lang === 'bn' ? f.labelBn : f.labelEn}{' '}
                                          <span className="text-[#2DD4BF] tabular-nums">
                                            +{formatTaka(f.price)}
                                          </span>
                                        </span>
                                      ))}
                                    </span>
                                  ) : (
                                    <span className="text-[#9AA7B0]">
                                      {lang === 'bn' ? 'অতিরিক্ত ফিচার নেই (৳০)' : 'None selected (৳0)'}
                                    </span>
                                  )}
                                </dd>
                              </div>

                              <div className="flex items-center justify-between gap-3">
                                <dt className="text-[#9AA7B0]">
                                  {lang === 'bn' ? 'সময়সীমা' : 'Timeline'}
                                </dt>
                                <dd className="font-semibold text-[#F4F1EA]">
                                  {timeline === 'urgent' ? (
                                    <>
                                      <span>
                                        {lang === 'bn'
                                          ? `জরুরি (×${calc.multiplier})`
                                          : `Urgent (×${calc.multiplier})`}
                                      </span>
                                      {timelineExtra > 0 && (
                                        <span className="ml-2 text-[#E9A426] tabular-nums">
                                          +{formatTaka(timelineExtra)}
                                        </span>
                                      )}
                                    </>
                                  ) : lang === 'bn' ? (
                                    'সাধারণ (×1)'
                                  ) : (
                                    'Standard (×1)'
                                  )}
                                </dd>
                              </div>

                              <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                                <dt className="font-display font-bold text-[#F4F1EA]">
                                  {lang === 'bn' ? 'আনুমানিক মোট' : 'Estimated Total'}
                                </dt>
                                <dd className="font-display text-[17px] font-extrabold text-[#E9A426] tabular-nums">
                                  {formatTaka(calc.estimatedTotal)}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        </div>

                        {/* Direct WhatsApp + Restart CTAs (accessible immediately without contact form) */}
                        <div className="flex flex-col gap-3 sm:flex-row">
                          <a
                            href={whatsappShareUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="quote-whatsapp-cta"
                            className="bg-gradient-accent quote-shine-loop inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_10px_30px_rgba(45,212,191,0.34)] transition-transform hover:-translate-y-0.5"
                          >
                            <WhatsAppIcon className="h-5 w-5" />
                            <span>{lang === 'bn' ? 'WhatsApp-এ পাঠান' : 'Send on WhatsApp'}</span>
                          </a>

                          <button
                            type="button"
                            onClick={handleRestart}
                            className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#0B0F14] px-5 py-3 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] sm:w-auto"
                          >
                            <motion.span
                              key={restartSpinKey}
                              initial={restartSpinKey > 0 && !staticMotion ? { rotate: 0 } : false}
                              animate={restartSpinKey > 0 && !staticMotion ? { rotate: -360 } : undefined}
                              transition={{ duration: 0.55, ease: EASE_CURVE }}
                              className="inline-flex"
                            >
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            </motion.span>
                            <span>{lang === 'bn' ? 'আবার হিসাব করুন' : 'Calculate Again'}</span>
                          </button>
                        </div>

                        {/* Optional Lead/Inbox Inquiry Step (NEVER gates the estimate above) */}
                        <div className="rounded-[18px] border border-white/[0.08] bg-[#12181F]/80 p-5 sm:p-6">
                          {savedOrderRef ? (
                            <div className="flex items-start gap-3.5">
                              <svg
                                viewBox="0 0 40 40"
                                className="h-10 w-10 shrink-0 text-[#2DD4BF]"
                                aria-hidden="true"
                              >
                                <motion.circle
                                  cx="20"
                                  cy="20"
                                  r="18"
                                  fill="rgba(45,212,191,0.12)"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  initial={staticMotion ? { pathLength: 1 } : { pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.45, ease: EASE_CURVE }}
                                />
                                <motion.path
                                  d="M12.5 20.5 L17.5 25.5 L27.5 14.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.6"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  initial={staticMotion ? { pathLength: 1 } : { pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.38, delay: 0.25, ease: EASE_CURVE }}
                                />
                              </svg>
                              <div>
                                <p className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
                                  {lang === 'bn'
                                    ? 'আপনার কোট রিকোয়েস্ট সংরক্ষণ করা হয়েছে'
                                    : 'Your quote request has been saved'}
                                </p>
                                <p className="mt-1 text-[13px] text-[#9AA7B0]">
                                  {lang === 'bn'
                                    ? 'আমি দ্রুত আপনার সাথে যোগাযোগ করে চূড়ান্ত দাম ও সময়সূচি নিশ্চিত করব।'
                                    : 'I will reach out shortly to confirm the final scope and price.'}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <form onSubmit={handleStep4Submit} className="space-y-4">
                              <div>
                                <h3 className="font-display text-[16.5px] font-bold text-[#F4F1EA]">
                                  {lang === 'bn'
                                    ? 'অর্ডার / আলোচনা শুরু করুন (ঐচ্ছিক)'
                                    : 'Start Order / Discussion (Optional)'}
                                </h3>
                                <p className="mt-1 text-[13px] text-[#9AA7B0]">
                                  {lang === 'bn'
                                    ? 'এই হিসাবটা সেভ করতে বা সরাসরি কলব্যাক পেতে চাইলে নাম ও নম্বর দিন।'
                                    : 'Leave your contact info to save this estimate and get a direct callback.'}
                                </p>
                              </div>

                              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor="quote-visitor-name"
                                    className="mb-1.5 block text-[12.5px] font-semibold text-[#F4F1EA]"
                                  >
                                    {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                                  </label>
                                  <input
                                    id="quote-visitor-name"
                                    type="text"
                                    required
                                    value={visitorName}
                                    onChange={(e) => setVisitorName(e.target.value)}
                                    placeholder={lang === 'bn' ? 'যেমন: তানভীর আহমেদ' : 'e.g. Tanvir Ahmed'}
                                    className="min-h-[46px] w-full rounded-[13px] border border-white/[0.12] bg-[#0B0F14]/88 px-4 py-2 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/20"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor="quote-visitor-phone"
                                    className="mb-1.5 block text-[12.5px] font-semibold text-[#F4F1EA]"
                                  >
                                    {lang === 'bn' ? 'মোবাইল / WhatsApp নম্বর *' : 'Mobile / WhatsApp *'}
                                  </label>
                                  <input
                                    id="quote-visitor-phone"
                                    type="tel"
                                    required
                                    value={visitorPhone}
                                    onChange={(e) => setVisitorPhone(e.target.value)}
                                    placeholder="01XXXXXXXXX"
                                    className="min-h-[46px] w-full rounded-[13px] border border-white/[0.12] bg-[#0B0F14]/88 px-4 py-2 text-[14px] text-[#F4F1EA] tabular-nums placeholder:text-[#9AA7B0]/60 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/20"
                                  />
                                </div>
                              </div>

                              <div>
                                <label
                                  htmlFor="quote-visitor-note"
                                  className="mb-1.5 block text-[12.5px] font-semibold text-[#F4F1EA]"
                                >
                                  {lang === 'bn'
                                    ? 'প্রজেক্ট সম্পর্কে সংক্ষিপ্ত নোট (ঐচ্ছিক)'
                                    : 'Short note (optional)'}
                                </label>
                                <textarea
                                  id="quote-visitor-note"
                                  rows={2}
                                  value={visitorNote}
                                  onChange={(e) => setVisitorNote(e.target.value)}
                                  placeholder={
                                    lang === 'bn'
                                      ? 'যেমন: আমার গার্মেন্টস বা অনলাইন শপের জন্য...'
                                      : 'Briefly describe your business or goal...'
                                  }
                                  className="w-full rounded-[13px] border border-white/[0.12] bg-[#0B0F14]/88 px-4 py-2 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/20"
                                />
                              </div>

                              {errorMsg && (
                                <motion.p
                                  role="alert"
                                  initial={staticMotion ? false : { opacity: 0, x: -6 }}
                                  animate={staticMotion ? { opacity: 1 } : { opacity: 1, x: [0, -6, 6, -3, 0] }}
                                  transition={{ duration: 0.35 }}
                                  className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2.5 text-[13px] text-[#F87171]"
                                >
                                  {errorMsg}
                                </motion.p>
                              )}

                              <QuoteMagneticButton disabled={submitting} className="inline-flex">
                                <button
                                  type="submit"
                                  data-testid="quote-submit"
                                  disabled={submitting}
                                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-6 py-2.5 text-[14px] font-bold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {submitting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                                  )}
                                  <span>
                                    {lang === 'bn'
                                      ? 'অর্ডার/আলোচনা শুরু করুন'
                                      : 'Start Order / Inquiry'}
                                  </span>
                                </button>
                              </QuoteMagneticButton>
                            </form>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* MOBILE STICKY ESTIMATE BAR (steps 1-3): position:sticky bottom:12px inside card, z-[45] (above floats, below chat panel) */}
                {step <= 3 && (
                  <>
                    <div
                      data-testid="quote-mobile-sticky-bar"
                      className="sticky bottom-3 z-[45] mt-6 rounded-[18px] border border-[#2DD4BF]/38 bg-[#0B0F14]/94 px-4 py-3 shadow-[0_14px_42px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md lg:hidden"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <span className="block text-[10.5px] font-semibold leading-none text-[#9AA7B0]">
                            {lang === 'bn' ? 'আনুমানিক' : 'Estimate'}
                          </span>
                          <span className="font-display mt-1 block truncate text-[16.5px] font-extrabold leading-tight text-[#E9A426] tabular-nums">
                            {calc.hasOwnerPricing
                              ? calc.rangeMax > calc.estimatedTotal
                                ? `${formatTaka(calc.estimatedTotal)} – ${formatTaka(calc.rangeMax)}`
                                : formatTaka(rollingEstimate)
                              : lang === 'bn'
                                ? 'আলোচনায়'
                                : 'Custom'}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <AnimatePresence mode="popLayout">
                            {deltaFlash && (
                              <motion.span
                                key={`m-${deltaFlash.key}`}
                                initial={staticMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                                animate={{ opacity: [0, 1, 1, 0], y: staticMotion ? 0 : -10 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 1, ease: EASE_CURVE }}
                                className={`font-display shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                                  deltaFlash.amount > 0
                                    ? 'bg-[#2DD4BF]/18 text-[#2DD4BF]'
                                    : 'bg-white/[0.08] text-[#9AA7B0]'
                                }`}
                              >
                                {deltaFlash.amount > 0 ? '+' : '-'}
                                {formatTaka(Math.abs(deltaFlash.amount))}
                              </motion.span>
                            )}
                          </AnimatePresence>

                          {/* Mini Step Progress */}
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-mono text-[10.5px] font-bold leading-none text-[#2DD4BF] tabular-nums">
                              0{activeStepDisplay}/04
                            </span>
                            <div className="flex items-center gap-1" aria-hidden="true">
                              {progressSteps.map((s) => (
                                <span
                                  key={`mini-${s.num}`}
                                  className={`h-1.5 rounded-full transition-all duration-300 ${
                                    s.num === step
                                      ? 'w-3.5 bg-[#2DD4BF]'
                                      : s.num < step
                                        ? 'w-1.5 bg-[#2DD4BF]/65'
                                        : 'w-1.5 bg-white/[0.18]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Back / Next stay BELOW the sticky estimate bar in normal document flow */}
                    <div className="mt-4 flex items-center gap-3 lg:hidden">
                      {step > 1 && (
                        <button
                          type="button"
                          onClick={() => goToStep((step - 1) as 1 | 2 | 3)}
                          className="inline-flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/[0.15] bg-[#12181F] px-4 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/55 hover:text-[#2DD4BF]"
                        >
                          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`quote-next-mobile-${step}`}
                        onClick={() => goToStep((step + 1) as 2 | 3 | 4)}
                        className="bg-gradient-accent btn-shine inline-flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.3)]"
                      >
                        <span>
                          {step === 3
                            ? lang === 'bn'
                              ? 'হিসাব দেখুন'
                              : 'See Estimate'
                            : lang === 'bn'
                              ? 'পরবর্তী ধাপ'
                              : 'Next Step'}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
