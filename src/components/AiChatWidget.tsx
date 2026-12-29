import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import {
  subscribeMobileFloatContext,
  subscribeScroll,
  subscribeScrollActive,
} from '../utils/scrollHub';
import {
  isValidBdMobile,
  submitAiChatLead,
  submitDemoBooking,
} from '../services/messageService';
import type { Product } from '../types/product';
import { buildWhatsAppLink, formatTaka } from '../utils/format';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';

const SESSION_STORAGE_KEY = 'xadik_ai_chat_session_v1';
const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';
const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
  productSlugs?: string[];
  showDemoForm?: boolean;
  showLeadForm?: boolean;
  showHandoff?: boolean;
}

function nowTimeLabel(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '';
  }
}

function createGreeting(lang: 'bn' | 'en', hasEndpoint: boolean): ChatMessage {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    timestamp: nowTimeLabel(),
    text:
      lang === 'bn'
        ? hasEndpoint
          ? 'আসসালামু আলাইকুম! আমি XADIK AI। আমাদের প্রোডাক্ট, আসল দাম, লাইভ ডেমো বা কাস্টম প্রজেক্ট নিয়ে যা জানতে চান জিজ্ঞেস করুন।'
          : 'আসসালামু আলাইকুম! আমি XADIK গাইড। আমাদের সাইটের লাইভ তথ্য থেকে প্রোডাক্টের দাম, ডেমো, কেনার নিয়ম বা সরাসরি যোগাযোগে সাহায্য করতে পারি।'
        : hasEndpoint
          ? 'Assalamu Alaikum! I am XADIK AI. Ask me about our products, live pricing, demos, or custom projects.'
          : 'Assalamu Alaikum! I am the XADIK site guide. I can answer from live site data about products, pricing, demos, how to buy, or connect you directly.',
  };
}

function loadSessionMessages(): ChatMessage[] | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed.slice(-30) as ChatMessage[];
  } catch {
    return null;
  }
}

function saveSessionMessages(messages: ChatMessage[]) {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  } catch {
    // Ignore storage quota / privacy restrictions
  }
}

function sanitizeChatEndpoint(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function matchProductsFromQuery(query: string, products: Product[]): Product[] {
  const q = query.toLowerCase();
  const active = products.filter((p) => p.active);
  const direct = active.filter((p) => {
    const tokens = [
      p.name.toLowerCase(),
      p.slug.toLowerCase(),
      p.slug.replace(/-/g, ' ').toLowerCase(),
      p.category.toLowerCase(),
    ];
    return tokens.some((tok) => tok.length >= 3 && (q.includes(tok) || tok.includes(q)));
  });

  if (direct.length > 0) return direct.slice(0, 3);

  // Common keyword hints mapped ONLY to real active products in Firestore
  const matches: Product[] = [];
  if (/bkash|nagad|trx|payment|পেমেন্ট|ভেরিফাই|payverify/i.test(q)) {
    const found = active.find((p) => p.slug === 'payverify-bd');
    if (found) matches.push(found);
  }
  if (/ai|bot|chat|xona|মডারেটর|ইনবক্স|মেসেজ|অটো/i.test(q)) {
    const found = active.find((p) => p.slug === 'xadik-ai');
    if (found) matches.push(found);
  }
  if (/ecommerce|shop|store|দোকান|ই-কমার্স|ওয়েবসাইট|ওয়েবসাইট|kenax/i.test(q)) {
    const found = active.find((p) => p.slug === 'kenax-bd');
    if (found) matches.push(found);
  }
  if (/garment|worker|শ্রমিক|গার্মেন্টস|shromik|garmex/i.test(q)) {
    const s = active.find((p) => p.slug === 'shromik-sathi');
    const g = active.find((p) => p.slug === 'garmex-bd');
    if (s) matches.push(s);
    if (g) matches.push(g);
  }

  return matches.slice(0, 3);
}

export function AiChatWidget() {
  const { pathname } = useLocation();
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const { projects } = useProjects();
  const { payverify } = usePayVerifySettings();
  const prefersReducedMotion = useReducedMotion();

  const isAdmin = pathname.startsWith('/admin');
  const hasBottomMobileBar =
    pathname.startsWith('/product/') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/compare/');

  const endpointUrl = sanitizeChatEndpoint(settings.aiChatEndpoint);
  const hasEndpoint = Boolean(endpointUrl);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [footerInView, setFooterInView] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const cached = loadSessionMessages();
    return cached ?? [createGreeting(lang, Boolean(settings.aiChatEndpoint?.trim()))];
  });

  // Inline mini-forms state
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSaving, setLeadSaving] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState('');

  const [demoName, setDemoName] = useState('');
  const [demoPhone, setDemoPhone] = useState('');
  const [demoProduct, setDemoProduct] = useState('PayVerify BD');
  const [demoTime, setDemoTime] = useState('সন্ধ্যা');
  const [demoSaving, setDemoSaving] = useState(false);
  const [demoSaved, setDemoSaved] = useState(false);
  const [demoError, setDemoError] = useState('');

  const openRef = useRef(open);
  openRef.current = open;
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveSessionMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (open) {
      setUnreadCount(0);
      window.setTimeout(() => {
        scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    }
  }, [open, messages.length, typing]);

  // ESC to close panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Footer overlap lift matching WhatsAppFloat via shared scrollHub
  useEffect(() => {
    if (isAdmin || !hasBottomMobileBar) {
      setFooterInView(false);
      return;
    }
    let footer: HTMLElement | null = document.querySelector('footer');
    return subscribeScroll((snap) => {
      if (!footer) footer = document.querySelector('footer');
      if (!footer) {
        setFooterInView((prev) => (prev ? false : prev));
        return;
      }
      const inView = footer.getBoundingClientRect().top < snap.vh - 24;
      setFooterInView((prev) => (prev === inView ? prev : inView));
    });
  }, [isAdmin, hasBottomMobileBar, pathname]);

  useEffect(() => {
    if (isAdmin) return;
    return subscribeScrollActive(setIsScrolling, 600);
  }, [isAdmin]);

  const [quoteInView, setQuoteInView] = useState(false);
  const [portfolioInView, setPortfolioInView] = useState(false);

  useEffect(() => {
    if (isAdmin || pathname !== '/') {
      setQuoteInView(false);
      setPortfolioInView(false);
      return;
    }
    return subscribeMobileFloatContext((ctx) => {
      setQuoteInView(ctx.quoteInView);
      setPortfolioInView(ctx.portfolioInView);
    });
  }, [isAdmin, pathname]);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const productBySlug = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of activeProducts) map.set(p.slug, p);
    return map;
  }, [activeProducts]);

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp) || DEFAULT_WHATSAPP_URL;

  const buildConversationSummary = useCallback(
    (msgs: ChatMessage[]): string => {
      const recent = msgs
        .filter((m) => m.id !== 'welcome-msg')
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'ভিজিটর' : 'XADIK AI'}: ${m.text.slice(0, 140)}`)
        .join('\n');
      return recent
        ? `হ্যালো XADIK, ওয়েবসাইটের XADIK AI চ্যাট থেকে কথা বলছি।\n\nচ্যাটের সারসংক্ষেপ:\n${recent}`
        : 'হ্যালো XADIK, ওয়েবসাইটের চ্যাট থেকে আপনার সাথে সরাসরি কথা বলতে চাই।';
    },
    []
  );

  const handoffWhatsappUrl = useMemo(
    () => buildWhatsAppLink(whatsappBase, buildConversationSummary(messages)) || whatsappBase,
    [whatsappBase, buildConversationSummary, messages]
  );

  const siteKnowledgeSnapshot = useMemo(() => {
    return {
      siteName: settings.siteName || 'XADIK',
      contactPhone: settings.contactPhone || '',
      whatsapp: whatsappBase,
      payverifyEnabled: payverify.enabled,
      products: activeProducts.map((p) => ({
        slug: p.slug,
        name: p.name,
        category: p.category,
        price: p.price,
        priceStatus: p.price > 0 ? `৳${p.price}` : 'দাম শীঘ্রই আসছে, WhatsApp-এ জিজ্ঞেস করুন',
        tagline: lang === 'bn' ? p.taglineBn || p.taglineEn : p.taglineEn || p.taglineBn,
        deliveryType: p.deliveryType,
      })),
      projects: projects
        .filter((pr) => pr.active)
        .map((pr) => ({
          slug: pr.slug,
          name: pr.name,
          status: pr.status,
          tagline: lang === 'bn' ? pr.taglineBn || pr.taglineEn : pr.taglineEn || pr.taglineBn,
        })),
      servicePackages: (settings.servicePackages ?? []).map((pkg) => ({
        name: lang === 'bn' ? pkg.nameBn || pkg.nameEn : pkg.nameEn || pkg.nameBn,
        startingPrice: pkg.startingPrice > 0 ? `৳${pkg.startingPrice}` : 'আলোচনা সাপেক্ষে',
      })),
    };
  }, [settings, whatsappBase, payverify.enabled, activeProducts, projects, lang]);

  const buildLocalFaqReply = useCallback(
    (userText: string): Omit<ChatMessage, 'id' | 'role' | 'timestamp'> => {
      const q = userText.toLowerCase();
      const matched = matchProductsFromQuery(userText, activeProducts);

      // 1. Human handoff / contact
      if (
        /মানুষ|সরাসরি|কথা বলব|ফোন|কল|হোয়াটসঅ্যাপ|whatsapp|human|agent|call|contact|support/i.test(q)
      ) {
        return {
          text:
            lang === 'bn'
              ? `নিশ্চয়ই! নিচে আপনার নাম ও মোবাইল নম্বর দিলে আমি দ্রুত যোগাযোগ করব, অথবা এক ক্লিকে WhatsApp-এ সরাসরি চ্যাট শুরু করতে পারেন${settings.contactPhone ? ` (${settings.contactPhone})` : ''}।`
              : `Of course! Leave your name and mobile number below for a quick callback, or start a direct WhatsApp chat${settings.contactPhone ? ` (${settings.contactPhone})` : ''}.`,
          showLeadForm: true,
          showHandoff: true,
        };
      }

      // 2. Demo request
      if (/ডেমো|demo|ট্রায়াল|trial|দেখতে চাই/i.test(q)) {
        return {
          text:
            lang === 'bn'
              ? 'ফ্রি লাইভ ডেমো বুক করতে নিচের ছোট ফর্মটি পূরণ করুন — আপনার পছন্দের সময়ে সরাসরি দেখানো হবে।'
              : 'Fill out the quick form below to book a free live demo at your preferred time.',
          showDemoForm: true,
          productSlugs: matched.length > 0 ? matched.map((m) => m.slug) : undefined,
        };
      }

      // 3. Which product fits me?
      if (/কোনটা আমার|recommend|সাজেস্ট|ভালো হবে|which one|for me|ব্যবসার জন্য/i.test(q)) {
        const ownSlugs = ['payverify-bd', 'xadik-ai', 'kenax-bd'].filter((s) =>
          productBySlug.has(s)
        );
        return {
          text:
            lang === 'bn'
              ? 'আপনার প্রয়োজন অনুযায়ী সঠিক প্রোডাক্ট:\n• bKash/Nagad পেমেন্ট অটো-ভেরিফাই → PayVerify BD\n• ২৪/৭ কাস্টমার ইনবক্স ও অর্ডার অটোমেশন → XADIK AI\n• কাস্টম ই-কমার্স ওয়েবসাইট ও ড্যাশবোর্ড → KenaX BD\n\nনিচের প্রোডাক্টগুলো দেখুন অথবা কাস্টম প্রজেক্টের জন্য কোট বিল্ডার ব্যবহার করুন।'
              : 'Pick based on your workflow:\n• Auto bKash/Nagad verification → PayVerify BD\n• 24/7 customer inbox & order automation → XADIK AI\n• Custom e-commerce store & dashboard → KenaX BD',
          productSlugs: ownSlugs,
          showHandoff: true,
        };
      }

      // 4. How to buy / delivery
      if (/কিভাবে কিনব|কেনার নিয়ম|কিনতে চাই|payment|ডেলিভারি|how to buy|order/i.test(q)) {
        return {
          text:
            lang === 'bn'
              ? payverify.enabled
                ? 'কেনার নিয়ম খুবই সহজ:\n১) স্টোর থেকে প্রোডাক্ট বেছে “কিনুন” ক্লিক করুন।\n২) নাম, মোবাইল ও ইমেইল দিন।\n৩) bKash/Nagad-এ পেমেন্ট করে TrxID দিন — PayVerify অটো ভেরিফাই করে ডেলিভারি দেবে।'
                : 'কেনার নিয়ম:\n১) স্টোর থেকে প্রোডাক্ট বেছে নিন।\n২) দাম সেট করা থাকলে চেকআউট করুন, আর দাম ০/শীঘ্রই আসছে হলে WhatsApp-এ মেসেজ দিন — সরাসরি সেটআপ ও ডেলিভারি দেওয়া হবে।'
              : payverify.enabled
                ? 'How to buy:\n1) Pick a product and click Buy.\n2) Enter your name, mobile, and email.\n3) Pay via bKash/Nagad and submit TrxID — PayVerify verifies and delivers.'
                : 'How to buy: Pick a product in the Store. Priced items can be ordered directly; items with upcoming pricing can be requested via WhatsApp.',
          showHandoff: true,
        };
      }

      // 5. Pricing query or specific product match
      if (/দাম|price|খরচ|কত|টাকা|package|প্যাকেজ|cost/i.test(q) || matched.length > 0) {
        const list = matched.length > 0 ? matched : activeProducts.slice(0, 3);
        const allUnpriced = list.every((p) => !Number.isFinite(p.price) || p.price <= 0);
        const pkgLines =
          (settings.servicePackages ?? []).length > 0
            ? `\n\n${lang === 'bn' ? 'কাস্টম সার্ভিস প্যাকেজ:' : 'Custom service packages:'}\n` +
              (settings.servicePackages ?? [])
                .map((pkg) => {
                  const name = lang === 'bn' ? pkg.nameBn || pkg.nameEn : pkg.nameEn || pkg.nameBn;
                  const priceLabel =
                    pkg.startingPrice > 0
                      ? `${formatTaka(pkg.startingPrice)}+`
                      : lang === 'bn'
                        ? 'আলোচনা সাপেক্ষে'
                        : 'By discussion';
                  return `• ${name}: ${priceLabel}`;
                })
                .join('\n')
            : '';

        if (list.length === 0) {
          return {
            text:
              lang === 'bn'
                ? `এই মুহূর্তে কোনো প্রোডাক্টের দাম যুক্ত নেই — দাম শীঘ্রই আসছে, WhatsApp-এ জিজ্ঞেস করুন।${pkgLines}`
                : `Pricing is coming soon — please ask on WhatsApp.${pkgLines}`,
            showHandoff: true,
          };
        }

        return {
          text:
            lang === 'bn'
              ? allUnpriced
                ? `নিচের প্রোডাক্টগুলোর দাম শীঘ্রই আসছে, WhatsApp-এ জিজ্ঞেস করুন।${pkgLines}`
                : `আমাদের লাইভ স্টোরের বর্তমান তথ্য নিচে দেখুন (কোনো প্রোডাক্টের দাম ০ হলে তা শীঘ্রই আসছে — WhatsApp-এ জিজ্ঞেস করুন):${pkgLines}`
              : allUnpriced
                ? `Pricing for these products is coming soon — please ask on WhatsApp.${pkgLines}`
                : `Here are the live store details (items without a listed price can be requested on WhatsApp):${pkgLines}`,
          productSlugs: list.map((p) => p.slug),
          showHandoff: true,
        };
      }

      // Default honest fallback
      return {
        text:
          lang === 'bn'
            ? 'আমি শুধু XADIK সাইটের লাইভ তথ্য (প্রোডাক্ট, দাম, ডেমো, কেনার নিয়ম ও যোগাযোগ) থেকে উত্তর দিই। নিচের বাটন বেছে নিন অথবা আপনার নাম-নম্বর দিলে সরাসরি কথা বলা যাবে।'
            : 'I answer strictly from live XADIK site data (products, pricing, demos, how to buy, and contact). Pick a quick option below or leave your number to talk directly.',
        productSlugs: activeProducts.slice(0, 2).map((p) => p.slug),
        showLeadForm: true,
        showHandoff: true,
      };
    },
    [activeProducts, lang, payverify.enabled, productBySlug, settings.contactPhone, settings.servicePackages]
  );

  const pushAssistantReply = useCallback((reply: Omit<ChatMessage, 'id' | 'role' | 'timestamp'>) => {
    const msg: ChatMessage = {
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      timestamp: nowTimeLabel(),
      ...reply,
    };
    setMessages((prev) => [...prev, msg]);
    if (!openRef.current) {
      setUnreadCount((c) => c + 1);
    }
  }, []);

  const handleSend = useCallback(
    async (rawText: string) => {
      const clean = rawText.trim();
      if (!clean || typing) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: clean,
        timestamp: nowTimeLabel(),
      };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput('');
      setTyping(true);

      if (endpointUrl) {
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 12000);
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (settings.aiChatWidgetKey?.trim()) {
            headers['X-Widget-Key'] = settings.aiChatWidgetKey.trim();
          }
          const res = await fetch(endpointUrl, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              message: clean,
              lang,
              widgetKey: settings.aiChatWidgetKey?.trim() || undefined,
              history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
              groundingInstruction:
                'Answer strictly from the provided XADIK site knowledge. Never invent prices, features, or discounts. If a product price is 0, say "দাম শীঘ্রই আসছে, WhatsApp-এ জিজ্ঞেস করুন".',
              knowledge: siteKnowledgeSnapshot,
            }),
          });
          window.clearTimeout(timer);

          if (res.ok) {
            const contentType = res.headers.get('content-type') || '';
            let replyText = '';
            let suggestedSlugs: string[] | undefined;
            let showDemoForm = false;
            let showLeadForm = false;
            let showHandoff = false;

            if (contentType.includes('application/json')) {
              const data = (await res.json()) as Record<string, unknown>;
              replyText =
                (typeof data.reply === 'string' && data.reply.trim()) ||
                (typeof data.text === 'string' && data.text.trim()) ||
                (typeof data.message === 'string' && data.message.trim()) ||
                (typeof data.answer === 'string' && data.answer.trim()) ||
                '';
              if (Array.isArray(data.productSlugs)) {
                suggestedSlugs = data.productSlugs
                  .filter((s): s is string => typeof s === 'string' && productBySlug.has(s))
                  .slice(0, 3);
              }
              showDemoForm = Boolean(data.showDemoForm);
              showLeadForm = Boolean(data.showLeadForm);
              showHandoff = Boolean(data.handoffToHuman || data.showHandoff);
            } else {
              replyText = (await res.text()).trim();
            }

            if (replyText) {
              const matchedSlugs =
                suggestedSlugs && suggestedSlugs.length > 0
                  ? suggestedSlugs
                  : matchProductsFromQuery(`${clean} ${replyText}`, activeProducts).map((p) => p.slug);
              pushAssistantReply({
                text: replyText.slice(0, 1500),
                productSlugs: matchedSlugs.length > 0 ? matchedSlugs : undefined,
                showDemoForm,
                showLeadForm,
                showHandoff: showHandoff || /whatsapp|ডেমো|মানুষ/i.test(clean),
              });
              setTyping(false);
              return;
            }
          }
        } catch {
          // Graceful honest fallback to local Firestore FAQ responder
        }
      }

      // Honest FAQ mode (no fake AI — brief natural transition)
      await new Promise((r) => window.setTimeout(r, prefersReducedMotion ? 50 : 320));
      const localReply = buildLocalFaqReply(clean);
      pushAssistantReply(localReply);
      setTyping(false);
    },
    [
      activeProducts,
      buildLocalFaqReply,
      endpointUrl,
      lang,
      messages,
      prefersReducedMotion,
      productBySlug,
      pushAssistantReply,
      settings.aiChatWidgetKey,
      siteKnowledgeSnapshot,
      typing,
    ]
  );

  const handleSubmitForm = (e: FormEvent) => {
    e.preventDefault();
    void handleSend(input);
  };

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLeadError('');
    if (!leadName.trim()) {
      setLeadError(lang === 'bn' ? 'আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!isValidBdMobile(leadPhone)) {
      setLeadError(
        lang === 'bn'
          ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।'
          : 'Enter a valid Bangladesh mobile number (01XXXXXXXXX).'
      );
      return;
    }
    setLeadSaving(true);
    try {
      const summary = buildConversationSummary(messages);
      await submitAiChatLead({
        name: leadName.trim(),
        phone: leadPhone.trim(),
        message: summary,
      });
      setLeadSaved(true);
      setLeadName('');
      setLeadPhone('');
      pushAssistantReply({
        text:
          lang === 'bn'
            ? 'ধন্যবাদ! আপনার তথ্য সংরক্ষিত হয়েছে — আমি দ্রুত কল বা WhatsApp-এ যোগাযোগ করব।'
            : 'Thank you! Your details are saved — I will contact you shortly via call or WhatsApp.',
        showHandoff: true,
      });
    } catch {
      setLeadError(
        lang === 'bn'
          ? 'পাঠানো যায়নি — একটু পর চেষ্টা করুন বা WhatsApp-এ মেসেজ দিন।'
          : 'Could not submit right now — please try WhatsApp.'
      );
    } finally {
      setLeadSaving(false);
    }
  };

  const handleMiniDemoSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDemoError('');
    if (!demoName.trim()) {
      setDemoError(lang === 'bn' ? 'আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!isValidBdMobile(demoPhone)) {
      setDemoError(
        lang === 'bn'
          ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।'
          : 'Enter a valid Bangladesh mobile number.'
      );
      return;
    }
    setDemoSaving(true);
    try {
      await submitDemoBooking({
        name: demoName.trim(),
        phone: demoPhone.trim(),
        demoProduct,
        preferredTime: demoTime,
        message: 'XADIK AI চ্যাট উইজেট থেকে ফ্রি ডেমো বুকিং রিকোয়েস্ট।',
      });
      setDemoSaved(true);
      setDemoName('');
      setDemoPhone('');
      pushAssistantReply({
        text:
          lang === 'bn'
            ? `আপনার ${demoProduct} ডেমো বুকিং (${demoTime}) পেয়েছি! দ্রুত WhatsApp-এ কনফার্ম করব।`
            : `Your ${demoProduct} demo request (${demoTime}) is received! I will confirm on WhatsApp shortly.`,
        showHandoff: true,
      });
    } catch {
      setDemoError(
        lang === 'bn'
          ? 'বুক করা যায়নি — আবার চেষ্টা করুন অথবা WhatsApp-এ মেসেজ দিন।'
          : 'Could not book right now — please message on WhatsApp.'
      );
    } finally {
      setDemoSaving(false);
    }
  };

  const handleResetChat = () => {
    const fresh = [createGreeting(lang, hasEndpoint)];
    setMessages(fresh);
    setLeadSaved(false);
    setDemoSaved(false);
    setLeadError('');
    setDemoError('');
  };

  if (isAdmin) return null;

  const liftMobile = (hasBottomMobileBar && !footerInView) || (pathname === '/' && quoteInView);
  const bubbleBottomClass = liftMobile
    ? 'bottom-[calc(144px+env(safe-area-inset-bottom))] right-2.5 sm:right-4 lg:bottom-6 lg:left-6 lg:right-auto'
    : 'bottom-[calc(70px+env(safe-area-inset-bottom))] right-2.5 sm:right-4 lg:bottom-6 lg:left-6 lg:right-auto';

  const scrollDimClass =
    (isScrolling || (pathname === '/' && portfolioInView)) && !open
      ? 'opacity-[0.55] scale-[0.833] lg:opacity-100 lg:scale-100'
      : 'opacity-100 scale-100';

  const quickChips =
    lang === 'bn'
      ? ['দাম জানতে চাই', 'ডেমো চাই', 'কোনটা আমার জন্য?', 'মানুষের সাথে কথা বলব']
      : ['Pricing', 'Book Demo', 'Which fits me?', 'Talk to Human'];

  const demoProductOptions = useMemo(() => {
    const own = activeProducts.filter((p) => p.category === 'own').map((p) => p.name);
    return own.length > 0
      ? own
      : ['PayVerify BD', 'XADIK AI', 'KenaX BD', 'Shromik Sathi', 'GarmeX BD'];
  }, [activeProducts]);

  return (
    <>
      {/* Mobile: Single right-edge stack above WhatsApp (left side 100% clear); Desktop lg+: bottom-left pill unchanged */}
      <div
        data-testid="ai-chat-launcher-wrap"
        className={`fixed z-40 transition-[bottom,opacity,transform] duration-200 ${bubbleBottomClass} ${scrollDimClass}`}
      >
        <button
          type="button"
          data-testid="ai-chat-toggle"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={lang === 'bn' ? 'XADIK AI চ্যাট খুলুন' : 'Open XADIK AI chat'}
          className="group relative inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[#2DD4BF]/40 bg-[#12181F]/95 text-[#F4F1EA] shadow-[0_12px_32px_rgba(0,0,0,0.52),0_0_24px_rgba(45,212,191,0.18)] backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:h-14 lg:w-auto lg:gap-2.5 lg:px-4.5"
        >
          <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-accent text-[#0B0F14]">
            {open ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bot className="h-4.5 w-4.5" aria-hidden="true" />
            )}
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#12181F] bg-[#2DD4BF]"
            />
          </span>
          <span className="font-display hidden text-[13.5px] font-bold tracking-[-0.01em] text-[#F4F1EA] lg:inline">
            XADIK AI
          </span>
          {unreadCount > 0 && !open && (
            <span
              data-testid="ai-chat-unread-dot"
              className="absolute -top-1 -right-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10.5px] font-extrabold text-[#0B0F14] tabular-nums lg:static lg:px-1.5 lg:text-[11px]"
            >
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Chat Panel (Mobile: full-height sheet; Desktop: 380px floating card) */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="XADIK AI Chat"
            data-testid="ai-chat-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE_CURVE }}
            className="fixed inset-0 z-50 flex flex-col bg-[#0B0F14] sm:inset-auto sm:bottom-[92px] sm:left-6 sm:h-[580px] sm:max-h-[calc(100vh-116px)] sm:w-[380px] sm:overflow-hidden sm:rounded-[20px] sm:border sm:border-white/[0.08] sm:shadow-[0_24px_70px_rgba(0,0,0,0.72)]"
          >
            {/* Header */}
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#12181F] px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-accent text-[#0B0F14]">
                  <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#12181F] bg-[#2DD4BF]"
                  />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display truncate text-[15px] font-extrabold text-[#F4F1EA]">
                    XADIK AI
                  </h2>
                  <p className="truncate text-[11.5px] text-[#2DD4BF]">
                    {hasEndpoint
                      ? lang === 'bn'
                        ? 'অনলাইন · লাইভ সাইট ডেটা থেকে উত্তর দেয়'
                        : 'Online · Grounded in live site data'
                      : lang === 'bn'
                        ? 'FAQ গাইড মোড · সাইটের আসল তথ্য'
                        : 'FAQ Guide Mode · Live site data'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title={lang === 'bn' ? 'নতুন চ্যাট' : 'Reset chat'}
                  aria-label={lang === 'bn' ? 'নতুন চ্যাট' : 'Reset chat'}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#9AA7B0] transition-colors hover:bg-white/[0.06] hover:text-[#F4F1EA]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={lang === 'bn' ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#9AA7B0] transition-colors hover:bg-white/[0.06] hover:text-[#F4F1EA]"
                >
                  <X className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Messages Thread */}
            <div className="admin-no-scrollbar flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const cardProducts = (msg.productSlugs ?? [])
                  .map((s) => productBySlug.get(s))
                  .filter((p): p is Product => Boolean(p));

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-[16px] px-3.5 py-2.5 text-[13.5px] leading-[1.6] whitespace-pre-line ${
                        isUser
                          ? 'rounded-br-[4px] bg-gradient-accent font-medium text-[#0B0F14]'
                          : 'rounded-bl-[4px] border border-white/[0.06] bg-[#12181F] text-[#F4F1EA]'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 px-1 text-[10.5px] text-[#9AA7B0]/70 tabular-nums">
                      {msg.timestamp}
                    </span>

                    {/* Rich Product Action Cards */}
                    {!isUser && cardProducts.length > 0 && (
                      <div className="mt-2 w-full max-w-[94%] space-y-2">
                        {cardProducts.map((prod) => {
                          const hasPrice = Number.isFinite(prod.price) && prod.price > 0;
                          const prodWaHref =
                            buildWhatsAppLink(
                              whatsappBase,
                              `হ্যালো XADIK, ${prod.name}-এর দাম ও বিস্তারিত জানতে চাই।`
                            ) || whatsappBase;
                          return (
                            <div
                              key={`${msg.id}-${prod.slug}`}
                              className="rounded-[14px] border border-white/[0.08] bg-[#12181F] p-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <Link
                                    to={`/product/${prod.slug}`}
                                    onClick={() => setOpen(false)}
                                    className="font-display block truncate text-[13.5px] font-bold text-[#F4F1EA] hover:text-[#2DD4BF]"
                                  >
                                    {prod.name}
                                  </Link>
                                  <p className="mt-0.5 line-clamp-1 text-[12px] text-[#9AA7B0]">
                                    {lang === 'bn'
                                      ? prod.taglineBn || prod.taglineEn
                                      : prod.taglineEn || prod.taglineBn}
                                  </p>
                                </div>
                                {hasPrice ? (
                                  <span className="font-display shrink-0 text-[14px] font-extrabold text-[#E9A426] tabular-nums">
                                    {formatTaka(prod.price)}
                                  </span>
                                ) : (
                                  <span className="shrink-0 rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2 py-0.5 text-[10.5px] font-semibold text-[#E9A426]">
                                    {lang === 'bn' ? 'দাম শীঘ্রই আসছে' : 'Coming soon'}
                                  </span>
                                )}
                              </div>

                              {!hasPrice && (
                                <p className="mt-1.5 text-[11.5px] text-[#9AA7B0]">
                                  {lang === 'bn'
                                    ? 'দাম শীঘ্রই আসছে, WhatsApp-এ জিজ্ঞেস করুন।'
                                    : 'Price coming soon — ask on WhatsApp.'}
                                </p>
                              )}

                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                {hasPrice ? (
                                  <Link
                                    to={`/checkout/${prod.slug}`}
                                    onClick={() => setOpen(false)}
                                    className="bg-gradient-accent inline-flex min-h-[34px] items-center gap-1.5 rounded-[10px] px-3 py-1 text-[12px] font-bold text-[#0B0F14]"
                                  >
                                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{lang === 'bn' ? 'কিনুন' : 'Buy'}</span>
                                  </Link>
                                ) : (
                                  <a
                                    href={prodWaHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-gradient-accent inline-flex min-h-[34px] items-center gap-1.5 rounded-[10px] px-3 py-1 text-[12px] font-bold text-[#0B0F14]"
                                  >
                                    <WhatsAppIcon className="h-3.5 w-3.5" />
                                    <span>
                                      {lang === 'bn' ? 'WhatsApp-এ জিজ্ঞেস করুন' : 'Ask on WhatsApp'}
                                    </span>
                                  </a>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setDemoProduct(prod.name);
                                    setDemoSaved(false);
                                    void handleSend(
                                      lang === 'bn'
                                        ? `${prod.name} ডেমো চাই`
                                        : `Book demo for ${prod.name}`
                                    );
                                  }}
                                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF]"
                                >
                                  <CalendarCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                                  <span>{lang === 'bn' ? 'ডেমো' : 'Demo'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Inline Demo Booking Mini-Form */}
                    {!isUser && msg.showDemoForm && (
                      <div className="mt-2 w-full max-w-[94%] rounded-[14px] border border-[#2DD4BF]/25 bg-[#12181F] p-3.5">
                        {demoSaved ? (
                          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#2DD4BF]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              {lang === 'bn' ? 'ডেমো রিকোয়েস্ট সেভ হয়েছে!' : 'Demo request saved!'}
                            </span>
                          </div>
                        ) : (
                          <form onSubmit={handleMiniDemoSubmit} className="space-y-2.5">
                            <p className="font-display text-[12.5px] font-bold text-[#F4F1EA]">
                              {lang === 'bn' ? 'ফ্রি ডেমো বুকিং' : 'Quick Free Demo'}
                            </p>
                            <select
                              value={demoProduct}
                              onChange={(e) => setDemoProduct(e.target.value)}
                              aria-label={lang === 'bn' ? 'প্রোডাক্ট বাছুন' : 'Select product'}
                              className="w-full rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[12.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                            >
                              {demoProductOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              required
                              value={demoName}
                              onChange={(e) => setDemoName(e.target.value)}
                              placeholder={lang === 'bn' ? 'আপনার নাম *' : 'Your name *'}
                              className="w-full rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[12.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                            />
                            <input
                              type="tel"
                              required
                              value={demoPhone}
                              onChange={(e) => setDemoPhone(e.target.value)}
                              placeholder={lang === 'bn' ? 'মোবাইল নম্বর (01XXXXXXXXX) *' : 'Mobile (01XXXXXXXXX) *'}
                              className="w-full rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[12.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {['সকাল', 'দুপুর', 'সন্ধ্যা', 'রাত'].map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setDemoTime(slot)}
                                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                    demoTime === slot
                                      ? 'bg-[#2DD4BF] text-[#0B0F14]'
                                      : 'border border-white/[0.10] bg-[#0B0F14] text-[#9AA7B0]'
                                  }`}
                                >
                                  {slot}
                                </button>
                              ))}
                            </div>
                            {demoError && <p className="text-[11.5px] text-[#F87171]">{demoError}</p>}
                            <button
                              type="submit"
                              disabled={demoSaving}
                              className="bg-gradient-accent inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-bold text-[#0B0F14] disabled:opacity-60"
                            >
                              {demoSaving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{lang === 'bn' ? 'ডেমো কনফার্ম করুন' : 'Confirm Demo'}</span>
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Inline Lead Capture Mini-Form (Saved to Admin Messages with AI চ্যাট badge) */}
                    {!isUser && msg.showLeadForm && (
                      <div className="mt-2 w-full max-w-[94%] rounded-[14px] border border-white/[0.08] bg-[#12181F] p-3.5">
                        {leadSaved ? (
                          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#2DD4BF]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              {lang === 'bn'
                                ? 'আপনার নম্বর পেয়েছি — দ্রুত যোগাযোগ করব!'
                                : 'Saved — we will reach out shortly!'}
                            </span>
                          </div>
                        ) : (
                          <form onSubmit={handleLeadSubmit} className="space-y-2.5">
                            <p className="flex items-center gap-1.5 font-display text-[12.5px] font-bold text-[#F4F1EA]">
                              <UserRound className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                              <span>
                                {lang === 'bn' ? 'সরাসরি কলব্যাকের জন্য তথ্য দিন' : 'Request a quick callback'}
                              </span>
                            </p>
                            <input
                              type="text"
                              required
                              value={leadName}
                              onChange={(e) => setLeadName(e.target.value)}
                              placeholder={lang === 'bn' ? 'আপনার নাম *' : 'Your name *'}
                              className="w-full rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[12.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                            />
                            <input
                              type="tel"
                              required
                              value={leadPhone}
                              onChange={(e) => setLeadPhone(e.target.value)}
                              placeholder={lang === 'bn' ? 'মোবাইল / WhatsApp (01XXXXXXXXX) *' : 'Mobile / WhatsApp *'}
                              className="w-full rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[12.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
                            />
                            {leadError && <p className="text-[11.5px] text-[#F87171]">{leadError}</p>}
                            <button
                              type="submit"
                              disabled={leadSaving}
                              className="bg-gradient-accent inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-bold text-[#0B0F14] disabled:opacity-60"
                            >
                              {leadSaving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{lang === 'bn' ? 'তথ্য পাঠান' : 'Send Details'}</span>
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {/* WhatsApp Handoff Button with Prefilled Summary */}
                    {!isUser && msg.showHandoff && (
                      <a
                        href={handoffWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="ai-chat-whatsapp-handoff"
                        className="mt-2 inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-1.5 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        <span>
                          {lang === 'bn'
                            ? 'WhatsApp-এ মানুষের সাথে কথা বলুন'
                            : 'Continue on WhatsApp with summary'}
                        </span>
                      </a>
                    )}
                  </div>
                );
              })}

              {/* Typing Indicator */}
              {typing && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-[16px] rounded-bl-[4px] border border-white/[0.06] bg-[#12181F] px-3.5 py-3">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2DD4BF] [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2DD4BF] [animation-delay:140ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2DD4BF] [animation-delay:280ms]" />
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Quick Reply Chips */}
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-white/[0.06] bg-[#0D1218] px-3 py-2.5">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={typing}
                  onClick={() => void handleSend(chip)}
                  className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border border-white/[0.08] bg-[#12181F] px-3 py-1 text-[12px] font-medium text-[#F4F1EA]/90 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmitForm}
              className="flex shrink-0 items-center gap-2 border-t border-white/[0.06] bg-[#12181F] px-3 py-3"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার প্রশ্ন লিখুন…' : 'Ask a question…'}
                aria-label={lang === 'bn' ? 'মেসেজ লিখুন' : 'Type your message'}
                className="min-h-[42px] min-w-0 flex-1 rounded-full border border-white/[0.10] bg-[#0B0F14] px-4 py-2 text-[13.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/65 focus:border-[#2DD4BF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={typing || !input.trim()}
                aria-label={lang === 'bn' ? 'পাঠান' : 'Send'}
                className="bg-gradient-accent inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0B0F14] transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
