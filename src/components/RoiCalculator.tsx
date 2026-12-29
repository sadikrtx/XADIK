import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  Clock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../context/SoundContext';
import { buildWhatsAppLink, formatTaka, toBengaliDigits } from '../utils/format';
import { subscribeScroll } from '../utils/scrollHub';
import {
  MOTION_EASE,
  MagneticCta,
  WordMaskTitle,
  useIsStaticMotion,
} from './MotionPrimitives';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';

export type RoiCalculatorMode = 'payverify' | 'xadik-ai' | 'sms';

const TAB_ACCENT: Record<
  RoiCalculatorMode,
  { primary: string; secondary: string; wash: string; borderGrad: string }
> = {
  payverify: {
    primary: '#2DD4BF',
    secondary: '#10B981',
    wash: 'radial-gradient(ellipse 64% 56% at 14% 18%, rgba(45, 212, 191, 0.22) 0%, transparent 72%)',
    borderGrad: 'linear-gradient(135deg, rgba(45,212,191,0.52) 0%, rgba(255,255,255,0.12) 48%, rgba(233,164,38,0.28) 100%)',
  },
  'xadik-ai': {
    primary: '#22D3EE',
    secondary: '#818CF8',
    wash: 'radial-gradient(ellipse 64% 56% at 18% 20%, rgba(34, 211, 238, 0.22) 0%, rgba(129, 140, 248, 0.08) 48%, transparent 74%)',
    borderGrad: 'linear-gradient(135deg, rgba(34,211,238,0.52) 0%, rgba(129,140,248,0.26) 52%, rgba(233,164,38,0.24) 100%)',
  },
  sms: {
    primary: '#34D399',
    secondary: '#2DD4BF',
    wash: 'radial-gradient(ellipse 64% 56% at 16% 22%, rgba(52, 211, 153, 0.22) 0%, transparent 72%)',
    borderGrad: 'linear-gradient(135deg, rgba(52,211,153,0.52) 0%, rgba(45,212,191,0.24) 50%, rgba(233,164,38,0.24) 100%)',
  },
};

/** Smooth 500ms rolling count-up / count-down on every value change (never jumps) */
function useCountUp(target: number, decimals = 0, duration = 500): number {
  const staticMotion = useIsStaticMotion();
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    if (staticMotion || !Number.isFinite(target)) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevRef.current;
    const to = target;
    if (Math.abs(to - from) < 0.001) {
      setDisplay(to);
      return;
    }

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      const factor = Math.pow(10, decimals);
      const rounded = Math.round(current * factor) / factor;
      prevRef.current = rounded;
      setDisplay(rounded);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
        setDisplay(to);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, decimals, duration, staticMotion]);

  return display;
}

function formatNumber(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

function formatLocalizedNumber(n: number, lang: string, decimals = 0): string {
  const base = formatNumber(n, decimals);
  return lang === 'bn' ? toBengaliDigits(base) : base;
}

function formatLocalizedTaka(amount: number, lang: string): string {
  const base = formatTaka(amount);
  return lang === 'bn' ? toBengaliDigits(base) : base;
}

interface SliderInputPairProps {
  id: string;
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  lang: string;
  delay?: number;
  onChange: (next: number) => void;
  onReleaseTone: () => void;
}

function SliderInputPair({
  id,
  label,
  unit,
  value,
  min,
  max,
  step,
  lang,
  delay = 0,
  onChange,
  onReleaseTone,
}: SliderInputPairProps) {
  const staticMotion = useIsStaticMotion();
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const rafRef = useRef<number | null>(null);
  const pendingValRef = useRef<number | null>(null);

  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  // rAF-throttled slider update (zero layout thrash during fast drag)
  const scheduleChange = useCallback(
    (next: number) => {
      pendingValRef.current = next;
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (pendingValRef.current !== null) {
          onChange(pendingValRef.current);
          pendingValRef.current = null;
        }
      });
    },
    [onChange]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const tickMarks = [0, 0.25, 0.5, 0.75, 1];
  const displayBubble = formatLocalizedNumber(value, lang, step < 1 && value % 1 !== 0 ? (step < 0.1 ? 2 : 1) : 0);

  return (
    <motion.div
      initial={staticMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: staticMotion ? 0 : 0.36, delay: staticMotion ? 0 : delay, ease: MOTION_EASE }}
      className="rounded-[18px] border border-white/[0.07] bg-[#0B0F14]/72 p-4 transition-colors duration-200 hover:border-white/[0.14] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2.5">
        <label
          htmlFor={id}
          className={`min-w-0 flex-1 text-[13.5px] font-semibold leading-snug transition-colors duration-200 sm:text-[14px] ${
            focused || dragging ? 'text-[#2DD4BF]' : 'text-[#F4F1EA]'
          }`}
        >
          {label}
        </label>

        {/* Numeric Input with Focus Glow, centered digits, and hidden native spinners */}
        <div className="relative flex shrink-0 items-center gap-1.5">
          <div className="relative">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -top-2 left-2.5 rounded bg-[#0B0F14] px-1 text-[9.5px] font-semibold text-[#2DD4BF] transition-all duration-200 ${
                focused ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
              }`}
            >
              {unit || (lang === 'bn' ? 'মান' : 'Value')}
            </span>
            <input
              id={id}
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw) || raw < min) {
                  onChange(min);
                  return;
                }
                onChange(Math.min(max, raw));
              }}
              className="no-number-spinner w-[88px] rounded-[12px] border border-white/[0.12] bg-[#070B0F] px-2.5 py-2 text-center font-mono text-[15px] font-bold text-[#F4F1EA] tabular-nums transition-[border-color,box-shadow] duration-200 focus:border-[#2DD4BF] focus:shadow-[0_0_0_3px_rgba(45,212,191,0.2)] focus:outline-none sm:w-[104px] sm:px-3"
            />
          </div>
          {unit && (
            <span className="whitespace-nowrap text-[12px] font-medium text-[#9AA7B0] sm:text-[12.5px]">
              {unit}
            </span>
          )}
        </div>
      </div>

      {/* Custom 6px Track + scaleX Gradient Fill + Floating Value Bubble + 22px Glass Thumb */}
      <div className="relative mt-7 mb-1.5 flex items-center">
        {/* Floating Value Bubble Following Thumb */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-7 left-0 right-0 h-5"
        >
          <span
            style={{
              transform: `translate3d(calc(${pct}% * 0.88), 0, 0)`,
            }}
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-none tabular-nums transition-[border-color,background-color,color,opacity] duration-150 ${
              dragging || focused
                ? 'border-[#2DD4BF]/55 bg-[#2DD4BF]/20 text-[#99F6E4] opacity-100'
                : 'border-white/[0.1] bg-[#12181F] text-[#9AA7B0] opacity-90'
            }`}
          >
            {displayBubble}
          </span>
        </div>

        {/* Track Background + Compositor scaleX Fill */}
        <div className="pointer-events-none relative h-[6px] w-full overflow-hidden rounded-full bg-white/[0.1]">
          <div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]"
            style={{ transform: `scaleX(${(pct / 100).toFixed(4)})` }}
          />
        </div>

        {/* Accessible Native Range Input Overlay (22px thumb styled via .xadik-roi-range) */}
        <input
          type="range"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={() => setDragging(true)}
          onPointerUp={() => {
            setDragging(false);
            onReleaseTone();
          }}
          onPointerCancel={() => setDragging(false)}
          onTouchEnd={() => {
            setDragging(false);
            onReleaseTone();
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => scheduleChange(Number(e.target.value))}
          className="xadik-roi-range absolute inset-0 h-8 w-full -translate-y-[1px] cursor-pointer"
        />
      </div>

      {/* Step Ticks (same baseline min/max) */}
      <div className="mt-2.5 flex items-baseline justify-between px-0.5 font-mono text-[10.5px] leading-none text-[#9AA7B0]/65 tabular-nums">
        {tickMarks.map((ratio) => {
          const tickVal = Math.round((min + (max - min) * ratio) * 100) / 100;
          const isEdge = ratio === 0 || ratio === 1;
          return (
            <span key={ratio} className={isEdge ? '' : 'hidden sm:inline'}>
              {formatLocalizedNumber(tickVal, lang, tickVal % 1 === 0 ? 0 : 1)}
            </span>
          );
        })}
      </div>
    </motion.div>
  );
}

/** Clean Before / After Bar Comparison (scaleX staggered, saved portion highlighted) */
function BeforeAfterBars({
  beforeLabel,
  afterLabel,
  beforeValueText,
  afterValueText,
  savedRatio,
  lang,
}: {
  beforeLabel: string;
  afterLabel: string;
  beforeValueText: string;
  afterValueText: string;
  /** 0..1 fraction saved / highlighted */
  savedRatio: number;
  lang: string;
}) {
  const staticMotion = useIsStaticMotion();
  const safeSaved = Math.max(0, Math.min(1, savedRatio));
  const afterRatio = Math.max(0.08, 1 - safeSaved);

  return (
    <div className="mt-4 space-y-2.5 rounded-[14px] border border-white/[0.08] bg-[#0B0F14]/82 p-3.5">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#9AA7B0]">
        {lang === 'bn' ? 'আগে / পরে তুলনা' : 'Before / After Comparison'}
      </p>

      {/* Before Bar */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11.5px]">
          <span className="text-[#9AA7B0]">{beforeLabel}</span>
          <span className="font-mono font-bold text-[#F4F1EA] tabular-nums">{beforeValueText}</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={staticMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: staticMotion ? 0 : 0.52, ease: MOTION_EASE }}
            className="h-full w-full origin-left rounded-full bg-white/[0.28]"
          />
        </div>
      </div>

      {/* After Bar + Saved Portion Highlight */}
      <div>
        <div className="mb-1 flex items-center justify-between text-[11.5px]">
          <span className="text-[#2DD4BF]">{afterLabel}</span>
          <span className="font-mono font-bold text-[#2DD4BF] tabular-nums">{afterValueText}</span>
        </div>
        <div className="relative flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={staticMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: afterRatio }}
            transition={{ duration: staticMotion ? 0 : 0.55, delay: staticMotion ? 0 : 0.08, ease: MOTION_EASE }}
            className="h-full w-full origin-left rounded-l-full bg-[#2DD4BF]/35"
          />
          {safeSaved > 0.02 && (
            <motion.div
              aria-hidden="true"
              initial={staticMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: staticMotion ? 0 : 0.58, delay: staticMotion ? 0 : 0.16, ease: MOTION_EASE }}
              style={{ width: `${Math.round(safeSaved * 100)}%` }}
              className="absolute right-0 top-0 h-full origin-right rounded-r-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export interface RoiCalculatorProps {
  /** Lock to a single product calculator on Product Detail pages; omit on Home for tabbed view */
  mode?: RoiCalculatorMode;
  variant?: 'section' | 'card';
}

export function RoiCalculator({ mode, variant = 'section' }: RoiCalculatorProps) {
  const { lang } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const { playTone } = useSound();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);

  const smsProduct = useMemo(
    () =>
      products.find(
        (p) =>
          p.active &&
          (p.slug.toLowerCase().includes('sendx') ||
            p.slug.toLowerCase().includes('sms') ||
            p.name.toLowerCase().includes('sendx'))
      ) ?? null,
    [products]
  );

  const payverifyProduct = useMemo(
    () => products.find((p) => p.slug === 'payverify-bd') ?? null,
    [products]
  );
  const xadikAiProduct = useMemo(
    () => products.find((p) => p.slug === 'xadik-ai') ?? null,
    [products]
  );

  const availableTabs = useMemo<Array<{ id: RoiCalculatorMode; label: string }>>(() => {
    const base: Array<{ id: RoiCalculatorMode; label: string }> = [
      { id: 'payverify', label: 'PayVerify BD' },
      { id: 'xadik-ai', label: 'XADIK AI' },
    ];
    if (smsProduct) {
      base.push({ id: 'sms', label: smsProduct.name });
    }
    return base;
  }, [smsProduct]);

  const [selectedTab, setSelectedTab] = useState<RoiCalculatorMode>(mode ?? 'payverify');
  const activeMode: RoiCalculatorMode = mode ?? selectedTab;
  const accent = TAB_ACCENT[activeMode];

  // Owner-configured optional settings (0 / undefined = strictly hidden, NO invented claims)
  const ownerHourlyValue =
    typeof settings.calcHourlyValue === 'number' && settings.calcHourlyValue > 0
      ? settings.calcHourlyValue
      : 0;
  const ownerAiPercent =
    typeof settings.calcAiAutomationPercent === 'number' && settings.calcAiAutomationPercent > 0
      ? Math.min(100, settings.calcAiAutomationPercent)
      : 0;

  // ALL INPUTS STRICTLY START AT 0 (owner rule)
  const [pvOrdersPerDay, setPvOrdersPerDay] = useState(0);
  const [pvMinPerCheck, setPvMinPerCheck] = useState(0);

  const [aiMsgsPerDay, setAiMsgsPerDay] = useState(0);
  const [aiModSalary, setAiModSalary] = useState(0);

  const [smsPerMonth, setSmsPerMonth] = useState(0);
  const [smsCurrentRate, setSmsCurrentRate] = useState(0);

  // Subtle clock tick rotation + reset icon 360° spin + floating "+X ঘণ্টা বাঁচবে" chip
  const [clockTick, setClockTick] = useState(0);
  const [resetSpin, setResetSpin] = useState(0);
  const [floatChip, setFloatChip] = useState<{ id: number; text: string } | null>(null);
  const prevPrimaryMetricRef = useRef<number>(0);

  // PayVerify honest math (EXACTLY unchanged)
  const pvMonthlyMinutes = pvOrdersPerDay * pvMinPerCheck * 30;
  const pvMonthlyHours = Math.round((pvMonthlyMinutes / 60) * 10) / 10;
  const pvMonthlyTaka = ownerHourlyValue > 0 ? Math.round(pvMonthlyHours * ownerHourlyValue) : 0;
  const pvHasInput = pvOrdersPerDay > 0 && pvMinPerCheck > 0;

  // XADIK AI honest math (EXACTLY unchanged — transparent 2 min/message baseline)
  const aiMonthlyMessages = aiMsgsPerDay * 30;
  const aiTotalMonthlyHours = Math.round(((aiMonthlyMessages * 2) / 60) * 10) / 10;
  const aiHandledMessages =
    ownerAiPercent > 0 ? Math.round(aiMonthlyMessages * (ownerAiPercent / 100)) : 0;
  const aiSavedHours =
    ownerAiPercent > 0
      ? Math.round(aiTotalMonthlyHours * (ownerAiPercent / 100) * 10) / 10
      : aiTotalMonthlyHours;
  const aiHasInput = aiMsgsPerDay > 0 || aiModSalary > 0;

  // SendX / SMS honest math (EXACTLY unchanged)
  const smsCurrentMonthlyCost = Math.round(smsPerMonth * smsCurrentRate);
  const smsOwnerPrice = smsProduct && smsProduct.price > 0 ? smsProduct.price : 0;
  const smsHasInput = smsPerMonth > 0 && smsCurrentRate > 0;

  // 500ms smooth rolling count-ups (never jump)
  const animatedPvHours = useCountUp(pvMonthlyHours, pvMonthlyHours % 1 === 0 ? 0 : 1, 500);
  const animatedPvTaka = useCountUp(pvMonthlyTaka, 0, 500);
  const animatedAiHours = useCountUp(aiSavedHours, aiSavedHours % 1 === 0 ? 0 : 1, 500);
  const animatedAiHandled = useCountUp(aiHandledMessages, 0, 500);
  const animatedSmsCost = useCountUp(smsCurrentMonthlyCost, 0, 500);

  // Primary metric for tick + "+X ঘণ্টা বাঁচবে" floating chip
  const currentPrimaryMetric =
    activeMode === 'payverify' ? pvMonthlyHours : activeMode === 'xadik-ai' ? aiSavedHours : 0;

  useEffect(() => {
    if (activeMode === 'sms') {
      prevPrimaryMetricRef.current = 0;
      return;
    }
    const prev = prevPrimaryMetricRef.current;
    prevPrimaryMetricRef.current = currentPrimaryMetric;
    if (currentPrimaryMetric > 0 && currentPrimaryMetric !== prev) {
      setClockTick((t) => t + 1);
    }
    if (!staticMotion && currentPrimaryMetric > prev && currentPrimaryMetric > 0) {
      const text =
        lang === 'bn'
          ? `+${formatLocalizedNumber(currentPrimaryMetric, lang, currentPrimaryMetric % 1 === 0 ? 0 : 1)} ঘণ্টা বাঁচবে`
          : `+${formatLocalizedNumber(currentPrimaryMetric, lang, currentPrimaryMetric % 1 === 0 ? 0 : 1)} hrs saved`;
      const id = Date.now();
      setFloatChip({ id, text });
      const timer = window.setTimeout(() => {
        setFloatChip((curr) => (curr?.id === id ? null : curr));
      }, 1350);
      return () => window.clearTimeout(timer);
    }
  }, [currentPrimaryMetric, activeMode, lang, staticMotion]);

  // Passive scrollHub parallax for ghost outlined "হিসাব" (.08 factor, zero re-renders)
  useEffect(() => {
    if (staticMotion || variant !== 'section') return;
    return subscribeScroll(() => {
      const el = sectionRef.current;
      const ghost = ghostRef.current;
      if (!el || !ghost) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;
      const yShift = Math.max(-64, Math.min(64, (rect.top - window.innerHeight * 0.45) * 0.08));
      ghost.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
    });
  }, [staticMotion, variant]);

  const handleResetAll = () => {
    setResetSpin((s) => s + 1);
    setPvOrdersPerDay(0);
    setPvMinPerCheck(0);
    setAiMsgsPerDay(0);
    setAiModSalary(0);
    setSmsPerMonth(0);
    setSmsCurrentRate(0);
    setFloatChip(null);
  };

  const handleSliderReleaseTone = useCallback(() => {
    playTone('click');
  }, [playTone]);

  const hasAnyInputForActive =
    activeMode === 'payverify' ? pvHasInput : activeMode === 'xadik-ai' ? aiHasInput : smsHasInput;

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);

  // Build WhatsApp prefill carrying the exact worked calculation (UNCHANGED)
  const whatsappPrefillHref = useMemo(() => {
    if (!whatsappBase) return null;

    if (activeMode === 'payverify') {
      const text = pvHasInput
        ? lang === 'bn'
          ? `হ্যালো XADIK, PayVerify BD ক্যালকুলেটরে হিসাব করে দেখলাম: প্রতিদিন ${pvOrdersPerDay}টি অর্ডার × ${pvMinPerCheck} মিনিট = মাসে ${formatNumber(pvMonthlyHours, pvMonthlyHours % 1 === 0 ? 0 : 1)} ঘণ্টা সময় বাঁচে${ownerHourlyValue > 0 ? ` (প্রায় ${formatTaka(pvMonthlyTaka)})` : ''}। আমি PayVerify BD শুরু করতে চাই।`
          : `Hello XADIK, I calculated with PayVerify BD ROI calculator: ${pvOrdersPerDay} orders/day × ${pvMinPerCheck} min = ${formatNumber(pvMonthlyHours, 1)} hours saved/month${ownerHourlyValue > 0 ? ` (~${formatTaka(pvMonthlyTaka)})` : ''}. I'd like to get started.`
        : lang === 'bn'
          ? 'হ্যালো XADIK, আমি PayVerify BD নিয়ে জানতে চাই।'
          : 'Hello XADIK, I want to learn about PayVerify BD.';
      return buildWhatsAppLink(whatsappBase, text);
    }

    if (activeMode === 'xadik-ai') {
      const text = aiHasInput
        ? lang === 'bn'
          ? `হ্যালো XADIK, XADIK AI ক্যালকুলেটরে দেখলাম: প্রতিদিন ${aiMsgsPerDay}টি মেসেজ${aiModSalary > 0 ? `, মডারেটর বেতন ${formatTaka(aiModSalary)}/মাস` : ''}${ownerAiPercent > 0 ? `, ${ownerAiPercent}% AI হ্যান্ডল করলে মাসে ${formatNumber(aiSavedHours, 1)} ঘণ্টা (${formatNumber(aiHandledMessages)} মেসেজ)` : `, মাসে প্রায় ${formatNumber(aiTotalMonthlyHours, 1)} ঘণ্টা ইনবক্স কাজ`}। আমি XADIK AI শুরু করতে চাই।`
          : `Hello XADIK, from the XADIK AI calculator: ${aiMsgsPerDay} msgs/day${aiModSalary > 0 ? `, moderator salary ${formatTaka(aiModSalary)}/mo` : ''}${ownerAiPercent > 0 ? `, ${ownerAiPercent}% AI automation = ${formatNumber(aiSavedHours, 1)} hrs/mo` : `, ~${formatNumber(aiTotalMonthlyHours, 1)} hrs/mo inbox load`}. I'd like to start.`
        : lang === 'bn'
          ? 'হ্যালো XADIK, আমি XADIK AI নিয়ে জানতে চাই।'
          : 'Hello XADIK, I want to learn about XADIK AI.';
      return buildWhatsAppLink(whatsappBase, text);
    }

    const text = smsHasInput
      ? lang === 'bn'
        ? `হ্যালো XADIK, ${smsProduct?.name || 'SMS'} ক্যালকুলেটরে দেখলাম: মাসে ${formatNumber(smsPerMonth)} SMS × ৳${smsCurrentRate} = বর্তমান খরচ ${formatTaka(smsCurrentMonthlyCost)}/মাস। আমি সাশ্রয়ী রেট জানতে চাই।`
        : `Hello XADIK, from the ${smsProduct?.name || 'SMS'} calculator: ${formatNumber(smsPerMonth)} SMS/mo × ৳${smsCurrentRate} = ${formatTaka(smsCurrentMonthlyCost)}/mo current cost. Please share your plan.`
      : lang === 'bn'
        ? `হ্যালো XADIK, আমি ${smsProduct?.name || 'SMS'} সার্ভিস নিয়ে জানতে চাই।`
        : `Hello XADIK, I want to learn about ${smsProduct?.name || 'SMS'}.`;
    return buildWhatsAppLink(whatsappBase, text);
  }, [
    whatsappBase,
    activeMode,
    pvHasInput,
    pvOrdersPerDay,
    pvMinPerCheck,
    pvMonthlyHours,
    pvMonthlyTaka,
    ownerHourlyValue,
    aiHasInput,
    aiMsgsPerDay,
    aiModSalary,
    ownerAiPercent,
    aiSavedHours,
    aiHandledMessages,
    aiTotalMonthlyHours,
    smsHasInput,
    smsPerMonth,
    smsCurrentRate,
    smsCurrentMonthlyCost,
    smsProduct?.name,
    lang,
  ]);

  const targetProductSlug =
    activeMode === 'payverify'
      ? payverifyProduct?.slug ?? 'payverify-bd'
      : activeMode === 'xadik-ai'
        ? xadikAiProduct?.slug ?? 'xadik-ai'
        : smsProduct?.slug ?? '';

  const targetProductName =
    activeMode === 'payverify'
      ? 'PayVerify BD'
      : activeMode === 'xadik-ai'
        ? 'XADIK AI'
        : smsProduct?.name ?? 'SMS';

  const stickySummaryText = (() => {
    if (!hasAnyInputForActive) return null;
    if (activeMode === 'payverify') {
      return `${formatLocalizedNumber(animatedPvHours, lang, pvMonthlyHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা/মাস' : 'hrs/mo'}`;
    }
    if (activeMode === 'xadik-ai') {
      return `${formatLocalizedNumber(animatedAiHours, lang, aiSavedHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা/মাস' : 'hrs/mo'}`;
    }
    return `${formatLocalizedTaka(animatedSmsCost, lang)}/${lang === 'bn' ? 'মাস' : 'mo'}`;
  })();

  const headingText =
    mode === 'payverify'
      ? lang === 'bn'
        ? 'PayVerify BD সময় সাশ্রয় ক্যালকুলেটর'
        : 'PayVerify BD Time-Saved Calculator'
      : mode === 'xadik-ai'
        ? lang === 'bn'
          ? 'XADIK AI ইনবক্স ও খরচ ক্যালকুলেটর'
          : 'XADIK AI Workload Calculator'
        : mode === 'sms'
          ? lang === 'bn'
            ? `${smsProduct?.name ?? 'SMS'} খরচ তুলনা ক্যালকুলেটর`
            : `${smsProduct?.name ?? 'SMS'} Cost Calculator`
          : lang === 'bn'
            ? 'আপনার সময় ও কাজের হিসাব করুন'
            : 'Calculate Your Time Saved';

  const calculatorBody = (
    <div className="mx-auto w-full max-w-[1080px]">
      {/* Section Header (outside or top of glass instrument for editorial hierarchy) */}
      <div className="mb-7 text-center sm:mb-9">
        <motion.p
          initial={staticMotion ? false : { opacity: 0, scale: 0.92, y: 8 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
          className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/28 bg-[#2DD4BF]/[0.08] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] text-[#2DD4BF]"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'bn' ? 'স্বচ্ছ ROI হিসাব' : 'Transparent ROI Math'}</span>
        </motion.p>

        <WordMaskTitle
          as="h2"
          immediate={false}
          delay={0.04}
          text={headingText}
          className="font-display mt-3.5 justify-center text-[clamp(1.75rem,3.9vw,2.7rem)] font-extrabold leading-[1.14] text-[#F4F1EA]"
        />

        <motion.p
          initial={staticMotion ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.12, ease: MOTION_EASE }}
          className="mx-auto mt-2.5 max-w-[540px] text-[15px] leading-[1.65] text-[#9AA7B0]"
        >
          {lang === 'bn'
            ? 'কোনো কাল্পনিক সংখ্যা নয় — আপনার নিজের ব্যবসার মান বসিয়ে দেখুন।'
            : 'No invented claims — enter your own numbers to see exact, transparent math.'}
        </motion.p>
      </div>

      {/* Gradient-Bordered Glass Instrument Card (max-width 1080px, radius 24px, inner highlight) */}
      <div
        className="relative rounded-[25px] p-[1px] shadow-[0_24px_64px_rgba(0,0,0,0.52)]"
        style={{ background: accent.borderGrad }}
      >
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#141D27] via-[#10161E] to-[#0B0F14] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] sm:p-7 lg:p-9">
          {/* Dynamic Per-Tab Accent Wash Crossfading Inside Card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{ background: accent.wash }}
          />

          {/* Top Bar: Sliding Product Switcher Tabs + Reset Button (Reset aligned left on mobile to clear float zone) */}
          <div className="relative z-10 flex flex-col items-start gap-2.5 border-b border-white/[0.08] pb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            {!mode ? (
              <div
                role="tablist"
                aria-label={lang === 'bn' ? 'ক্যালকুলেটর বাছাই করুন' : 'Select calculator'}
                className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-1"
              >
                {availableTabs.map((tab) => {
                  const active = activeMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTab(tab.id)}
                      className={`relative min-h-[38px] shrink-0 cursor-pointer whitespace-nowrap rounded-[10px] px-4 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                        active ? 'text-[#0B0F14]' : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="roi-tab-pill"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          aria-hidden="true"
                          className="bg-gradient-accent absolute inset-0 rounded-[10px] shadow-[0_6px_18px_rgba(45,212,191,0.3)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="text-[12.5px] font-semibold text-[#9AA7B0]">{targetProductName}</span>
            )}

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0B0F14]/90 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/45 hover:text-[#F4F1EA] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              <motion.span
                key={resetSpin}
                initial={staticMotion ? false : { rotate: -360 }}
                animate={{ rotate: 0 }}
                transition={{ duration: staticMotion ? 0 : 0.48, ease: MOTION_EASE }}
                className="inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              </motion.span>
              <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>

          {/* 55% / 45% Split Grid: Inputs Left | Gradient-Tinted Result Panel Right */}
          <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-stretch lg:gap-7">
            {/* LEFT 55%: Staggered Slider Inputs */}
            <div className="flex flex-col justify-center space-y-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMode}
                  initial={staticMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={staticMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: staticMotion ? 0 : 0.24, ease: MOTION_EASE }}
                  className="space-y-4"
                >
                  {activeMode === 'payverify' && (
                    <>
                      <SliderInputPair
                        id="roi-pv-orders"
                        label={lang === 'bn' ? 'প্রতিদিন অর্ডার' : 'Orders per day'}
                        unit={lang === 'bn' ? 'টি/দিন' : '/day'}
                        value={pvOrdersPerDay}
                        min={0}
                        max={500}
                        step={1}
                        lang={lang}
                        delay={0.02}
                        onChange={setPvOrdersPerDay}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                      <SliderInputPair
                        id="roi-pv-minutes"
                        label={
                          lang === 'bn'
                            ? 'প্রতি পেমেন্ট চেক করতে মিনিট'
                            : 'Minutes to verify each payment'
                        }
                        unit={lang === 'bn' ? 'মিনিট' : 'min'}
                        value={pvMinPerCheck}
                        min={0}
                        max={15}
                        step={0.5}
                        lang={lang}
                        delay={0.08}
                        onChange={setPvMinPerCheck}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                    </>
                  )}

                  {activeMode === 'xadik-ai' && (
                    <>
                      <SliderInputPair
                        id="roi-ai-msgs"
                        label={
                          lang === 'bn'
                            ? 'প্রতিদিন কাস্টমার মেসেজ'
                            : 'Customer messages per day'
                        }
                        unit={lang === 'bn' ? 'টি/দিন' : '/day'}
                        value={aiMsgsPerDay}
                        min={0}
                        max={1000}
                        step={5}
                        lang={lang}
                        delay={0.02}
                        onChange={setAiMsgsPerDay}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                      <SliderInputPair
                        id="roi-ai-salary"
                        label={
                          lang === 'bn'
                            ? 'মডারেটরের মাসিক বেতন (আপনার হিসাব)'
                            : 'Monthly moderator salary (your figure)'
                        }
                        unit="৳"
                        value={aiModSalary}
                        min={0}
                        max={100000}
                        step={500}
                        lang={lang}
                        delay={0.08}
                        onChange={setAiModSalary}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                    </>
                  )}

                  {activeMode === 'sms' && (
                    <>
                      <SliderInputPair
                        id="roi-sms-count"
                        label={lang === 'bn' ? 'মাসে SMS সংখ্যা' : 'SMS messages per month'}
                        unit="SMS"
                        value={smsPerMonth}
                        min={0}
                        max={100000}
                        step={500}
                        lang={lang}
                        delay={0.02}
                        onChange={setSmsPerMonth}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                      <SliderInputPair
                        id="roi-sms-rate"
                        label={
                          lang === 'bn'
                            ? 'আপনার বর্তমান রেট (প্রতি SMS)'
                            : 'Your current rate (per SMS)'
                        }
                        unit="৳"
                        value={smsCurrentRate}
                        min={0}
                        max={5}
                        step={0.05}
                        lang={lang}
                        delay={0.08}
                        onChange={setSmsCurrentRate}
                        onReleaseTone={handleSliderReleaseTone}
                      />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* RIGHT 45%: Gradient-Tinted Showpiece Result Panel */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#2DD4BF]/28 bg-gradient-to-br from-[#0F2227]/95 via-[#0C141C]/96 to-[#090D12]/98 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_40px_rgba(0,0,0,0.42)] sm:p-6">
              {/* Floating "+X ঘণ্টা বাঁচবে" chip */}
              <AnimatePresence>
                {floatChip && (
                  <motion.span
                    key={floatChip.id}
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 16, scale: 0.9 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -22, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.3, ease: MOTION_EASE }}
                    className="pointer-events-none absolute right-5 top-4 z-20 inline-flex items-center rounded-full border border-[#E9A426]/45 bg-[#24180A]/92 px-2.5 py-1 text-[11px] font-bold text-[#E9A426]"
                  >
                    {floatChip.text}
                  </motion.span>
                )}
              </AnimatePresence>

              <div>
                {activeMode === 'payverify' && (
                  <>
                    {!pvHasInput ? (
                      <div className="py-6 text-center" data-testid="roi-empty-state">
                        <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                          <Clock className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
                          {lang === 'bn' ? 'হিসাব দেখতে মান দিন' : 'Enter numbers to calculate'}
                        </p>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                          {lang === 'bn'
                            ? 'প্রতিদিন অর্ডার ও চেক করার মিনিট ০-এর বেশি দিলে মাসে কত ঘণ্টা বাঁচবে তা এখানে দেখাবে।'
                            : 'Set daily orders and minutes per check above 0 to see monthly hours saved.'}
                        </p>
                      </div>
                    ) : (
                      <div data-testid="roi-pv-result">
                        <p className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
                          <motion.span
                            key={`clk-${clockTick}`}
                            initial={staticMotion ? false : { rotate: 0 }}
                            animate={{ rotate: 360 }}
                            transition={{ duration: staticMotion ? 0 : 0.65, ease: MOTION_EASE }}
                            className="inline-flex"
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          </motion.span>
                          <span>{lang === 'bn' ? 'মাসে বাঁচানো সময়' : 'Estimated Time Saved / Month'}</span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-baseline gap-2">
                          <span className="font-display text-[40px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[46px]">
                            {formatLocalizedNumber(animatedPvHours, lang, pvMonthlyHours % 1 === 0 ? 0 : 1)}
                          </span>
                          <span className="font-display text-[17px] font-bold text-[#2DD4BF]">
                            {lang === 'bn' ? 'ঘণ্টা / মাস' : 'hours / month'}
                          </span>
                        </div>

                        <BeforeAfterBars
                          beforeLabel={lang === 'bn' ? 'আগে (ম্যানুয়াল চেক)' : 'Before (Manual)'}
                          afterLabel={lang === 'bn' ? 'বাঁচানো সময়' : 'Time Saved'}
                          beforeValueText={`${formatLocalizedNumber(pvMonthlyHours, lang, pvMonthlyHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা' : 'hrs'}`}
                          afterValueText={`${formatLocalizedNumber(pvMonthlyHours, lang, pvMonthlyHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা' : 'hrs'}`}
                          savedRatio={0.85}
                          lang={lang}
                        />

                        {ownerHourlyValue > 0 && (
                          <div className="mt-3 rounded-[12px] border border-[#E9A426]/28 bg-[#E9A426]/10 px-3.5 py-2.5">
                            <p className="text-[12px] text-[#9AA7B0]">
                              {lang === 'bn'
                                ? `${formatLocalizedTaka(ownerHourlyValue, lang)}/ঘণ্টা হিসেবে আনুমানিক সময়-মূল্য`
                                : `Estimated time value at ${formatLocalizedTaka(ownerHourlyValue, lang)}/hr`}
                            </p>
                            <p className="font-display mt-0.5 text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                              {formatLocalizedTaka(animatedPvTaka, lang)}
                            </p>
                          </div>
                        )}

                        <div className="mt-3.5 flex items-start gap-2 rounded-[12px] border border-[#2DD4BF]/22 bg-[#2DD4BF]/[0.07] px-3.5 py-2.5 text-[12.5px] text-[#F4F1EA]/90">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'ভুল ও ফেক TrxID-এর ঝুঁকি কমে'
                              : 'Reduces manual errors and fake TrxID risk'}
                          </span>
                        </div>
                      </div>
                    )}

                    <motion.div
                      aria-hidden="true"
                      initial={staticMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
                      className="mt-4 h-px w-full origin-left bg-gradient-to-r from-[#2DD4BF]/40 via-white/[0.08] to-transparent"
                    />
                    <p className="mt-3 text-[11.5px] leading-relaxed text-[#9AA7B0]/85 tabular-nums">
                      {lang === 'bn'
                        ? `সূত্র: (${formatLocalizedNumber(pvOrdersPerDay, lang)} অর্ডার × ${formatLocalizedNumber(pvMinPerCheck, lang, pvMinPerCheck % 1 === 0 ? 0 : 1)} মিনিট × ৩০ দিন) ÷ ৬০ = ${formatLocalizedNumber(pvMonthlyHours, lang, pvMonthlyHours % 1 === 0 ? 0 : 1)} ঘণ্টা/মাস${ownerHourlyValue > 0 ? ` · × ${formatLocalizedTaka(ownerHourlyValue, lang)}/ঘণ্টা` : ''}`
                        : `Formula: (${pvOrdersPerDay} orders × ${pvMinPerCheck} min × 30 days) ÷ 60 = ${formatNumber(pvMonthlyHours, 1)} hrs/mo${ownerHourlyValue > 0 ? ` · × ${formatTaka(ownerHourlyValue)}/hr` : ''}`}
                    </p>
                  </>
                )}

                {activeMode === 'xadik-ai' && (
                  <>
                    {!aiHasInput ? (
                      <div className="py-6 text-center" data-testid="roi-empty-state">
                        <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 text-[#22D3EE]">
                          <Clock className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
                          {lang === 'bn' ? 'হিসাব দেখতে মান দিন' : 'Enter numbers to calculate'}
                        </p>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                          {lang === 'bn'
                            ? 'প্রতিদিন কাস্টমার মেসেজ বা মডারেটর বেতন ০-এর বেশি দিন।'
                            : 'Set daily messages or monthly moderator salary above 0 to see the breakdown.'}
                        </p>
                      </div>
                    ) : (
                      <div data-testid="roi-ai-result">
                        <p className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#22D3EE]">
                          <motion.span
                            key={`clk-ai-${clockTick}`}
                            initial={staticMotion ? false : { rotate: 0 }}
                            animate={{ rotate: 360 }}
                            transition={{ duration: staticMotion ? 0 : 0.65, ease: MOTION_EASE }}
                            className="inline-flex"
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          </motion.span>
                          <span>
                            {ownerAiPercent > 0
                              ? lang === 'bn'
                                ? `AI অটোমেশন (${toBengaliDigits(ownerAiPercent)}% কনফিগার্ড)`
                                : `AI Automation (${ownerAiPercent}% configured)`
                              : lang === 'bn'
                                ? 'মাসিক ইনবক্স সময় হিসাব'
                                : 'Monthly Inbox Workload'}
                          </span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-baseline gap-2">
                          <span className="font-display text-[40px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[44px]">
                            {formatLocalizedNumber(animatedAiHours, lang, aiSavedHours % 1 === 0 ? 0 : 1)}
                          </span>
                          <span className="font-display text-[16.5px] font-bold text-[#22D3EE]">
                            {lang === 'bn' ? 'ঘণ্টা / মাস' : 'hours / month'}
                          </span>
                        </div>

                        {aiMsgsPerDay > 0 && (
                          <BeforeAfterBars
                            beforeLabel={lang === 'bn' ? 'মোট ইনবক্স লোড' : 'Total Inbox Load'}
                            afterLabel={
                              ownerAiPercent > 0
                                ? lang === 'bn'
                                  ? `AI হ্যান্ডল (${toBengaliDigits(ownerAiPercent)}%)`
                                  : `AI Handled (${ownerAiPercent}%)`
                                : lang === 'bn'
                                  ? 'মাসিক কাজ'
                                  : 'Monthly Load'
                            }
                            beforeValueText={`${formatLocalizedNumber(aiTotalMonthlyHours, lang, aiTotalMonthlyHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা' : 'hrs'}`}
                            afterValueText={`${formatLocalizedNumber(aiSavedHours, lang, aiSavedHours % 1 === 0 ? 0 : 1)} ${lang === 'bn' ? 'ঘণ্টা' : 'hrs'}`}
                            savedRatio={ownerAiPercent > 0 ? ownerAiPercent / 100 : 0.72}
                            lang={lang}
                          />
                        )}

                        {ownerAiPercent > 0 && aiMsgsPerDay > 0 && (
                          <p className="mt-2.5 text-[12.5px] text-[#9AA7B0] tabular-nums">
                            {lang === 'bn'
                              ? `মাসে মোট ${formatLocalizedNumber(aiMonthlyMessages, lang)} মেসেজের মধ্যে ~${formatLocalizedNumber(animatedAiHandled, lang)}টি (${toBengaliDigits(ownerAiPercent)}%) AI হ্যান্ডল`
                              : `~${formatNumber(animatedAiHandled)} of ${formatNumber(aiMonthlyMessages)} monthly messages (${ownerAiPercent}%) handled by AI`}
                          </p>
                        )}

                        {(aiModSalary > 0 || ownerAiPercent > 0) && (
                          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                            <div className="rounded-[12px] border border-white/[0.07] bg-[#12181F] p-3">
                              <p className="text-[11px] font-medium text-[#9AA7B0]">
                                {lang === 'bn' ? 'বর্তমান মডারেটর খরচ' : 'Current Moderator Cost'}
                              </p>
                              <p className="font-display mt-1 text-[16px] font-extrabold text-[#F4F1EA] tabular-nums">
                                {aiModSalary > 0
                                  ? `${formatLocalizedTaka(aiModSalary, lang)}/${lang === 'bn' ? 'মাস' : 'mo'}`
                                  : '—'}
                              </p>
                            </div>
                            <div className="rounded-[12px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.07] p-3">
                              <p className="text-[11px] font-medium text-[#2DD4BF]">XADIK AI</p>
                              <p className="font-display mt-1 text-[16px] font-extrabold text-[#E9A426] tabular-nums">
                                {xadikAiProduct && xadikAiProduct.price > 0
                                  ? formatLocalizedTaka(xadikAiProduct.price, lang)
                                  : lang === 'bn'
                                    ? 'কাস্টম প্ল্যান'
                                    : 'Custom plan'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <motion.div
                      aria-hidden="true"
                      initial={staticMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
                      className="mt-4 h-px w-full origin-left bg-gradient-to-r from-[#22D3EE]/40 via-white/[0.08] to-transparent"
                    />
                    <p className="mt-3 text-[11.5px] leading-relaxed text-[#9AA7B0]/85 tabular-nums">
                      {lang === 'bn'
                        ? `সূত্র: (${formatLocalizedNumber(aiMsgsPerDay, lang)} মেসেজ × ২ মিনিট × ৩০ দিন) ÷ ৬০ = ${formatLocalizedNumber(aiTotalMonthlyHours, lang, aiTotalMonthlyHours % 1 === 0 ? 0 : 1)} ঘণ্টা/মাস${ownerAiPercent > 0 ? ` × ${toBengaliDigits(ownerAiPercent)}% = ${formatLocalizedNumber(aiSavedHours, lang, aiSavedHours % 1 === 0 ? 0 : 1)} ঘণ্টা` : ''}`
                        : `Formula: (${aiMsgsPerDay} msgs × 2 min × 30 days) ÷ 60 = ${formatNumber(aiTotalMonthlyHours, 1)} hrs/mo${ownerAiPercent > 0 ? ` × ${ownerAiPercent}% = ${formatNumber(aiSavedHours, 1)} hrs` : ''}`}
                    </p>
                  </>
                )}

                {activeMode === 'sms' && (
                  <>
                    {!smsHasInput ? (
                      <div className="py-6 text-center" data-testid="roi-empty-state">
                        <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
                          <Calculator className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
                          {lang === 'bn' ? 'হিসাব দেখতে মান দিন' : 'Enter numbers to calculate'}
                        </p>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                          {lang === 'bn'
                            ? 'মাসে SMS সংখ্যা ও বর্তমান রেট ০-এর বেশি দিন।'
                            : 'Set monthly SMS volume and your current rate above 0.'}
                        </p>
                      </div>
                    ) : (
                      <div data-testid="roi-sms-result">
                        <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-emerald-400">
                          {lang === 'bn' ? 'বর্তমান মাসিক SMS খরচ' : 'Current Monthly SMS Spend'}
                        </p>
                        <p className="font-display mt-2 text-[38px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[42px]">
                          {formatLocalizedTaka(animatedSmsCost, lang)}
                        </p>
                        {smsOwnerPrice > 0 && (
                          <BeforeAfterBars
                            beforeLabel={lang === 'bn' ? 'বর্তমান মাসিক খরচ' : 'Current Spend'}
                            afterLabel={smsProduct?.name || 'SMS'}
                            beforeValueText={formatLocalizedTaka(smsCurrentMonthlyCost, lang)}
                            afterValueText={formatLocalizedTaka(smsOwnerPrice, lang)}
                            savedRatio={
                              smsCurrentMonthlyCost > smsOwnerPrice
                                ? Math.min(0.9, (smsCurrentMonthlyCost - smsOwnerPrice) / smsCurrentMonthlyCost)
                                : 0.25
                            }
                            lang={lang}
                          />
                        )}
                        {smsOwnerPrice > 0 && (
                          <p className="mt-2.5 text-[13.5px] text-[#9AA7B0] tabular-nums">
                            {smsProduct?.name}:{' '}
                            <span className="font-bold text-[#E9A426]">
                              {formatLocalizedTaka(smsOwnerPrice, lang)}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    <motion.div
                      aria-hidden="true"
                      initial={staticMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
                      className="mt-4 h-px w-full origin-left bg-gradient-to-r from-emerald-400/40 via-white/[0.08] to-transparent"
                    />
                    <p className="mt-3 text-[11.5px] leading-relaxed text-[#9AA7B0]/85 tabular-nums">
                      {lang === 'bn'
                        ? `সূত্র: ${formatLocalizedNumber(smsPerMonth, lang)} SMS × ${formatLocalizedTaka(smsCurrentRate, lang)} = ${formatLocalizedTaka(smsCurrentMonthlyCost, lang)}/মাস`
                        : `Formula: ${formatNumber(smsPerMonth)} SMS × ৳${smsCurrentRate} = ${formatTaka(smsCurrentMonthlyCost)}/mo`}
                    </p>
                  </>
                )}
              </div>

              {/* Action CTAs Under Result (Magnetic + Shine) */}
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <MagneticCta className="flex flex-1">
                  {whatsappPrefillHref ? (
                    <a
                      href={whatsappPrefillHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="roi-whatsapp-cta"
                      className="bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985]"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      <span>{lang === 'bn' ? 'এই সাশ্রয় শুরু করুন' : 'Start Saving Now'}</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openDemoModal(targetProductName)}
                      className="bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] active:scale-[0.985]"
                    >
                      <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'এই সাশ্রয় শুরু করুন' : 'Start Saving Now'}</span>
                    </button>
                  )}
                </MagneticCta>

                {!mode && targetProductSlug && (
                  <Link
                    to={`/product/${targetProductSlug}`}
                    className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-[#12181F] px-4 py-2.5 text-[13.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <span>{lang === 'bn' ? 'প্রোডাক্ট দেখুন' : 'Product'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Sticky Summary Pill inside card (clear of bottom-right floats) */}
          <AnimatePresence>
            {stickySummaryText && (
              <motion.div
                initial={staticMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: staticMotion ? 0 : 0.25, ease: MOTION_EASE }}
                className="sticky bottom-3 z-20 mt-4 mr-[56px] flex items-center justify-between gap-3 rounded-full border border-[#2DD4BF]/35 bg-[#0E171F]/96 px-4 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.52)] lg:mr-0 lg:hidden"
              >
                <span className="truncate text-[12px] font-semibold text-[#9AA7B0]">
                  {targetProductName}
                </span>
                <span className="font-display shrink-0 text-[15px] font-extrabold text-[#E9A426] tabular-nums">
                  {stickySummaryText}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  if (variant === 'card') {
    return (
      <section aria-label="ROI Calculator" className="mt-10">
        {calculatorBody}
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="roi-calculator"
      aria-label="ROI Calculator"
      className="relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] pt-14 pb-24 md:py-24"
    >
      {/* Drifting Ambient Background Orbs (paused off-screen via performanceMode.ts) */}
      <div
        aria-hidden="true"
        className="quote-orb-drift-a pointer-events-none absolute -top-14 left-[-80px] h-[340px] w-[340px] rounded-full opacity-[0.17]"
        style={{
          background:
            'radial-gradient(circle, rgba(45,212,191,0.85) 0%, rgba(45,212,191,0.18) 52%, transparent 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="quote-orb-drift-b pointer-events-none absolute -bottom-16 right-[-80px] h-[360px] w-[360px] rounded-full opacity-[0.17]"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.85) 0%, rgba(233,164,38,0.18) 52%, transparent 75%)',
        }}
      />

      {/* Faint Architectural Grid */}
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_75%_68%_at_50%_46%,#000_26%,transparent_100%)]"
      />

      {/* Giant Outlined Ghost Word "হিসাব" with 0.08 Scroll Parallax */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        style={{ transform: 'translate3d(-50%, 0, 0)' }}
        className="ghost-word-bg font-display pointer-events-none absolute left-1/2 top-[10%] z-0 select-none whitespace-nowrap text-[clamp(4.5rem,17vw,13rem)] font-extrabold opacity-80"
      >
        {lang === 'bn' ? 'হিসাব' : 'ROI'}
      </span>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5">
        {calculatorBody}
      </div>
    </section>
  );
}
