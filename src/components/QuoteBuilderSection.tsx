import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Clock,
  Globe,
  Layers,
  Loader2,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type TouchEvent,
} from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { trackPublicEvent } from '../services/brandSeoService';
import { isValidBdMobile, submitQuoteRequest } from '../services/messageService';
import {
  DEFAULT_QUOTE_SETTINGS,
  type QuoteProjectType,
  type QuoteSettings,
} from '../types/settings';
import { buildWhatsAppLink, formatTaka } from '../utils/format';
import { SectionHeader } from './SectionHeader';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';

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
  const prefersReducedMotion = useReducedMotion();

  const quoteConfig: QuoteSettings = settings.quoteSettings ?? DEFAULT_QUOTE_SETTINGS;

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [projectType, setProjectType] = useState<QuoteProjectType>('website');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<'normal' | 'urgent'>('normal');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorNote, setVisitorNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedOrderRef, setSavedOrderRef] = useState<string | null>(null);

  const touchStartXRef = useRef<number | null>(null);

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
      setStep(5);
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
    setStep(1);
    setSelectedFeatures([]);
    setTimeline('normal');
    setErrorMsg('');
    setSavedOrderRef(null);
  };

  // Mobile horizontal swipe between steps 1..4
  const handleTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartXRef.current === null || step === 5) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 60) return;
    if (delta < 0 && step < 4) {
      setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
    } else if (delta > 0 && step > 1) {
      setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s));
    }
  };

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp) || DEFAULT_WHATSAPP_URL;
  const whatsappShareUrl =
    buildWhatsAppLink(
      whatsappBase,
      `হ্যালো XADIK, প্রজেক্ট কোট বিল্ডার থেকে হিসাব পাঠাচ্ছি (${visitorName.trim() || 'ভিজিটর'}):\n\n${buildBreakdownText()}`
    ) || whatsappBase;

  const progressSteps = [
    lang === 'bn' ? 'প্রজেক্ট' : 'Project',
    lang === 'bn' ? 'ফিচার' : 'Features',
    lang === 'bn' ? 'সময়' : 'Timeline',
    lang === 'bn' ? 'যোগাযোগ' : 'Contact',
  ];

  return (
    <section
      id="quote-builder"
      aria-labelledby="quote-builder-heading"
      className="scroll-mt-24 py-14 md:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={lang === 'bn' ? 'ইনস্ট্যান্ট প্রজেক্ট কোট' : 'INSTANT QUOTE BUILDER'}
          title={lang === 'bn' ? 'আপনার প্রজেক্টের দাম জানুন' : 'Estimate Your Custom Project'}
          subtitle={
            lang === 'bn'
              ? 'মাত্র ৪টি ছোট ধাপে আপনার প্রজেক্টের ধরন ও ফিচার বেছে নিন — সাথে সাথে স্পষ্ট হিসাব ও ব্রেকডাউন পাবেন।'
              : 'Pick your project type and features in 4 quick steps — get a transparent breakdown immediately.'
          }
        />

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="mx-auto mt-10 max-w-[820px] rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8"
        >
          {/* Progress Dots (visible on steps 1..4) */}
          {step <= 4 && (
            <div className="mb-7">
              <div className="flex items-center justify-between gap-2">
                {progressSteps.map((label, idx) => {
                  const num = (idx + 1) as 1 | 2 | 3 | 4;
                  const active = step === num;
                  const completed = step > num;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={num > step}
                      onClick={() => {
                        if (num < step) setStep(num);
                      }}
                      className={`flex flex-1 flex-col items-center gap-1.5 text-center ${
                        num < step ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold tabular-nums transition-colors ${
                          completed
                            ? 'bg-[#2DD4BF] text-[#0B0F14]'
                            : active
                              ? 'border-2 border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                              : 'border border-white/[0.12] bg-[#0B0F14] text-[#9AA7B0]'
                        }`}
                      >
                        {completed ? <Check className="h-4 w-4" aria-hidden="true" /> : num}
                      </span>
                      <span
                        className={`text-[11.5px] font-semibold ${
                          active || completed ? 'text-[#F4F1EA]' : 'text-[#9AA7B0]'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                <div
                  className="bg-gradient-accent h-full rounded-full transition-all duration-300"
                  style={{ width: `${(step / 4) * 100}%` }}
                />
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* Step 1: Project Type */}
            {step === 1 && (
              <motion.div
                key="quote-step-1"
                initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24, ease: EASE_CURVE }}
              >
                <h3
                  id="quote-builder-heading"
                  className="font-display text-[20px] font-extrabold text-[#F4F1EA] sm:text-[22px]"
                >
                  {lang === 'bn' ? '১. কী বানাতে চান?' : '1. What do you want to build?'}
                </h3>
                <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                  {lang === 'bn'
                    ? 'একটি অপশন বেছে নিয়ে পরের ধাপে যান।'
                    : 'Choose one option to continue.'}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PROJECT_TYPES.map((item) => {
                    const Icon = item.icon;
                    const selected = projectType === item.id;
                    const base = quoteConfig.basePrices[item.id] ?? 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`quote-type-${item.id}`}
                        aria-pressed={selected}
                        onClick={() => setProjectType(item.id)}
                        className={`flex cursor-pointer items-start gap-3.5 rounded-[16px] border p-4 text-left transition-colors ${
                          selected
                            ? 'border-[#2DD4BF] bg-[#2DD4BF]/[0.08]'
                            : 'border-white/[0.08] bg-[#0B0F14]/80 hover:border-white/[0.18]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${
                            selected
                              ? 'bg-gradient-accent text-[#0B0F14]'
                              : 'bg-white/[0.05] text-[#2DD4BF]'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[15px] font-bold text-[#F4F1EA]">
                              {lang === 'bn' ? item.labelBn : item.labelEn}
                            </span>
                            {base > 0 && (
                              <span className="font-display text-[13px] font-bold text-[#E9A426] tabular-nums">
                                {formatTaka(base)}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[12.5px] text-[#9AA7B0]">
                            {lang === 'bn' ? item.descBn : item.descEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    data-testid="quote-next-1"
                    onClick={() => setStep(2)}
                    className="bg-gradient-accent inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[14px] px-6 py-2.5 text-[14.5px] font-bold text-[#0B0F14] transition-transform hover:-translate-y-0.5"
                  >
                    <span>{lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Features Multi-Select */}
            {step === 2 && (
              <motion.div
                key="quote-step-2"
                initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24, ease: EASE_CURVE }}
              >
                <h3 className="font-display text-[20px] font-extrabold text-[#F4F1EA] sm:text-[22px]">
                  {lang === 'bn' ? '২. ফিচার বেছে নিন' : '2. Pick the features you need'}
                </h3>
                <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                  {lang === 'bn'
                    ? 'একাধিক ফিচার বেছে নিতে পারবেন অথবা সরাসরি পরের ধাপে যেতে পারবেন।'
                    : 'Select one or more features, or skip straight to the next step.'}
                </p>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {quoteConfig.features.map((feat) => {
                    const active = selectedFeatures.includes(feat.id);
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        data-testid={`quote-feat-${feat.id}`}
                        aria-pressed={active}
                        onClick={() => toggleFeature(feat.id)}
                        className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-colors ${
                          active
                            ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#F4F1EA]'
                            : 'border-white/[0.10] bg-[#0B0F14]/80 text-[#9AA7B0] hover:border-white/[0.22] hover:text-[#F4F1EA]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${
                            active ? 'bg-[#2DD4BF] text-[#0B0F14]' : 'border border-white/[0.22]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
                        </span>
                        <span>{lang === 'bn' ? feat.labelBn : feat.labelEn}</span>
                        {feat.price > 0 && (
                          <span className="font-display text-[12.5px] font-bold text-[#E9A426] tabular-nums">
                            +{formatTaka(feat.price)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="quote-next-2"
                    onClick={() => setStep(3)}
                    className="bg-gradient-accent inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[14px] px-6 py-2.5 text-[14.5px] font-bold text-[#0B0F14]"
                  >
                    <span>{lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Timeline */}
            {step === 3 && (
              <motion.div
                key="quote-step-3"
                initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24, ease: EASE_CURVE }}
              >
                <h3 className="font-display text-[20px] font-extrabold text-[#F4F1EA] sm:text-[22px]">
                  {lang === 'bn' ? '৩. কবে লাগবে?' : '3. When do you need it?'}
                </h3>
                <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                  {lang === 'bn'
                    ? 'আপনার ডেলিভারির অগ্রাধিকার নির্বাচন করুন।'
                    : 'Choose your preferred delivery pace.'}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="quote-timeline-normal"
                    aria-pressed={timeline === 'normal'}
                    onClick={() => setTimeline('normal')}
                    className={`flex cursor-pointer flex-col items-start rounded-[16px] border p-5 text-left transition-colors ${
                      timeline === 'normal'
                        ? 'border-[#2DD4BF] bg-[#2DD4BF]/[0.08]'
                        : 'border-white/[0.08] bg-[#0B0F14]/80 hover:border-white/[0.18]'
                    }`}
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display mt-3 text-[16px] font-bold text-[#F4F1EA]">
                      {lang === 'bn' ? 'সাধারণ টাইমলাইন' : 'Standard Timeline'}
                    </span>
                    <p className="mt-1 text-[13px] text-[#9AA7B0]">
                      {lang === 'bn'
                        ? 'নিয়মিত শিডিউলে ধাপে ধাপে ডেলিভারি (অতিরিক্ত চার্জ নেই)।'
                        : 'Regular step-by-step schedule (no rush fee).'}
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid="quote-timeline-urgent"
                    aria-pressed={timeline === 'urgent'}
                    onClick={() => setTimeline('urgent')}
                    className={`flex cursor-pointer flex-col items-start rounded-[16px] border p-5 text-left transition-colors ${
                      timeline === 'urgent'
                        ? 'border-[#2DD4BF] bg-[#2DD4BF]/[0.08]'
                        : 'border-white/[0.08] bg-[#0B0F14]/80 hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#E9A426]/14 text-[#E9A426]">
                        <Zap className="h-5 w-5" aria-hidden="true" />
                      </span>
                      {calc.hasOwnerPricing && quoteConfig.urgentMultiplier > 1 && (
                        <span className="rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-0.5 text-[11.5px] font-bold text-[#E9A426] tabular-nums">
                          ×{quoteConfig.urgentMultiplier}
                        </span>
                      )}
                    </div>
                    <span className="font-display mt-3 text-[16px] font-bold text-[#F4F1EA]">
                      {lang === 'bn' ? 'জরুরি ডেলিভারি' : 'Urgent Delivery'}
                    </span>
                    <p className="mt-1 text-[13px] text-[#9AA7B0]">
                      {lang === 'bn'
                        ? 'অগ্রাধিকার ভিত্তিতে দ্রুত সম্পন্ন করার জন্য ডেডিকেটেড ফোকাস।'
                        : 'Priority turnaround with dedicated focus.'}
                    </p>
                  </button>
                </div>

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="quote-next-3"
                    onClick={() => setStep(4)}
                    className="bg-gradient-accent inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[14px] px-6 py-2.5 text-[14.5px] font-bold text-[#0B0F14]"
                  >
                    <span>{lang === 'bn' ? 'শেষ ধাপ' : 'Final Step'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 4: Name + Mobile */}
            {step === 4 && (
              <motion.form
                key="quote-step-4"
                onSubmit={handleStep4Submit}
                initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24, ease: EASE_CURVE }}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-display text-[20px] font-extrabold text-[#F4F1EA] sm:text-[22px]">
                    {lang === 'bn' ? '৪. আপনার নাম ও মোবাইল নম্বর' : '4. Your Name & Mobile / WhatsApp'}
                  </h3>
                  <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                    {lang === 'bn'
                      ? 'তথ্য দিলেই আপনার প্রজেক্টের ব্রেকডাউন ও আনুমানিক হিসাব দেখাবে।'
                      : 'Enter your contact info to unlock your breakdown and estimate.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="quote-visitor-name"
                      className="mb-1.5 block text-[13px] font-semibold text-[#F4F1EA]"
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
                      className="min-h-[46px] w-full rounded-[14px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[14.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-visitor-phone"
                      className="mb-1.5 block text-[13px] font-semibold text-[#F4F1EA]"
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
                      className="min-h-[46px] w-full rounded-[14px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[14.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quote-visitor-note"
                    className="mb-1.5 block text-[13px] font-semibold text-[#F4F1EA]"
                  >
                    {lang === 'bn' ? 'প্রজেক্ট সম্পর্কে সংক্ষিপ্ত নোট (ঐচ্ছিক)' : 'Short note (optional)'}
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
                    className="w-full rounded-[14px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2.5 text-[13px] text-[#F87171]"
                  >
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'আগের ধাপ' : 'Back'}</span>
                  </button>
                  <button
                    type="submit"
                    data-testid="quote-submit"
                    disabled={submitting}
                    className="bg-gradient-accent inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-6 py-2.5 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{lang === 'bn' ? 'হিসাব দেখুন' : 'See Estimate'}</span>
                  </button>
                </div>
              </motion.form>
            )}

            {/* Step 5: Honest Result Card */}
            {step === 5 && (
              <motion.div
                key="quote-step-5"
                data-testid="quote-result-card"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE_CURVE }}
                className="space-y-5"
              >
                <div className="rounded-[18px] bg-gradient-to-br from-[#2DD4BF]/55 via-[#22D3EE]/35 to-white/[0.08] p-[1px]">
                  <div className="rounded-[17px] bg-[#0B0F14] p-5 sm:p-6">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2DD4BF]">
                      {lang === 'bn' ? 'আপনার প্রজেক্ট ব্রেকডাউন' : 'YOUR PROJECT ESTIMATE'}
                    </p>

                    {calc.hasOwnerPricing ? (
                      <div className="mt-2.5">
                        <p className="font-display text-[30px] font-extrabold leading-tight text-[#E9A426] tabular-nums sm:text-[36px]">
                          {formatTaka(calc.estimatedTotal)} – {formatTaka(calc.rangeMax)}
                        </p>
                        <p className="mt-1 text-[12.5px] text-[#9AA7B0] tabular-nums">
                          {lang === 'bn'
                            ? `হিসাব: (${formatTaka(calc.basePrice)} বেস + ${formatTaka(calc.addOnsTotal)} ফিচার) × ${calc.multiplier}`
                            : `Formula: (${formatTaka(calc.basePrice)} base + ${formatTaka(calc.addOnsTotal)} add-ons) × ${calc.multiplier}`}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2.5">
                        <p className="font-display text-[22px] font-extrabold text-[#F4F1EA] sm:text-[26px]">
                          {lang === 'bn'
                            ? 'দাম জানতে WhatsApp করুন'
                            : 'Message on WhatsApp for Pricing'}
                        </p>
                        <p className="mt-1 text-[13px] text-[#9AA7B0]">
                          {lang === 'bn'
                            ? 'আপনার চাহিদাগুলো সংরক্ষণ করা হয়েছে — সঠিক স্কোপ দেখে সরাসরি বাস্তব দাম জানানো হবে।'
                            : 'Your scope has been saved — I will share an exact quote after reviewing your requirements.'}
                        </p>
                      </div>
                    )}

                    {/* Breakdown List */}
                    <dl className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-[13.5px]">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#9AA7B0]">
                          {lang === 'bn' ? 'প্রজেক্টের ধরন' : 'Project Type'}
                        </dt>
                        <dd className="font-semibold text-[#F4F1EA]">
                          {lang === 'bn'
                            ? selectedProjectMeta.labelBn
                            : selectedProjectMeta.labelEn}
                          {calc.basePrice > 0 && (
                            <span className="ml-2 text-[#E9A426] tabular-nums">
                              ({formatTaka(calc.basePrice)})
                            </span>
                          )}
                        </dd>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <dt className="shrink-0 text-[#9AA7B0]">
                          {lang === 'bn' ? 'নির্বাচিত ফিচার' : 'Selected Features'}
                        </dt>
                        <dd className="text-right font-medium text-[#F4F1EA]">
                          {selectedFeatureObjs.length > 0
                            ? selectedFeatureObjs
                                .map((f) => {
                                  const lbl = lang === 'bn' ? f.labelBn : f.labelEn;
                                  return f.price > 0 ? `${lbl} (+${formatTaka(f.price)})` : lbl;
                                })
                                .join(' · ')
                            : lang === 'bn'
                              ? 'অতিরিক্ত ফিচার নেই'
                              : 'None selected'}
                        </dd>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#9AA7B0]">{lang === 'bn' ? 'সময়সীমা' : 'Timeline'}</dt>
                        <dd className="font-semibold text-[#F4F1EA]">
                          {timeline === 'urgent'
                            ? lang === 'bn'
                              ? `জরুরি${calc.hasOwnerPricing ? ` (×${calc.multiplier})` : ''}`
                              : `Urgent${calc.hasOwnerPricing ? ` (×${calc.multiplier})` : ''}`
                            : lang === 'bn'
                              ? 'সাধারণ'
                              : 'Standard'}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-4 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3.5 py-2.5 text-[12.5px] text-[#9AA7B0]">
                      {lang === 'bn'
                        ? 'চূড়ান্ত দাম আলোচনায় ঠিক হবে। আপনার কোট রিকোয়েস্ট অ্যাডমিন ইনবক্সে সংরক্ষণ করা হয়েছে।'
                        : 'Final pricing will be confirmed after discussion. Your quote request has been saved.'}
                      {savedOrderRef ? '' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="quote-whatsapp-cta"
                    className="bg-gradient-accent inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform hover:-translate-y-0.5"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>{lang === 'bn' ? 'WhatsApp-এ পাঠান' : 'Send on WhatsApp'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#0B0F14] px-5 py-3 text-[14.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'আবার হিসাব করুন' : 'Calculate Again'}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
