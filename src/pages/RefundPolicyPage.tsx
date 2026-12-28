import { ArrowLeft, Mail, RefreshCcw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SceneBackdrop } from '../components/PageSceneShell';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';

interface PolicySection {
  title: string;
  body: string[];
}

const REFUND_SECTIONS_BN: PolicySection[] = [
  {
    title: '০১. সাবস্ক্রিপশন ও অ্যাকাউন্ট রিপ্লেসমেন্ট পলিসি',
    body: [
      'প্রতিটি AI বা সফটওয়্যার সাবস্ক্রিপশন প্রোডাক্টের বিবরণ ও স্পেসিফিকেশন বক্সে উল্লেখিত ওয়ারেন্টি ও মেয়াদ অনুযায়ী সাপোর্ট ও রিপ্লেসমেন্ট প্রদান করা হয়।',
      'ওয়ারেন্টি চলাকালীন আমাদের দিক থেকে বা সাবস্ক্রিপশন অ্যাক্সেসে কোনো টেকনিক্যাল সমস্যা দেখা দিলে যাচাই সাপেক্ষে দ্রুত রিপ্লেসমেন্ট বা সমাধান দেওয়া হবে। তবে অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন, শেয়ার্ড প্ল্যানের নিয়ম ভঙ্গ বা ব্যবহারকারীর নিজের কারণে অ্যাক্সেস বন্ধ হলে রিপ্লেসমেন্ট প্রযোজ্য হবে না।',
    ],
  },
  {
    title: '০২. ডিজিটাল প্রোডাক্ট, ডাউনলোড ও লাইসেন্স কী',
    body: [
      'ডিজিটাল টেমপ্লেট, সোর্স কোড, ফাইল ডাউনলোড বা লাইসেন্স কী একবার ডেলিভারি ও অ্যাক্সেস হয়ে গেলে সেগুলো ফেরতযোগ্য নয়।',
      'তবে ডেলিভারি করা ফাইল যদি ত্রুটিপূর্ণ হয়, কাজ না করে কিংবা প্রোডাক্ট পেজে উল্লেখিত ফিচার অনুযায়ী না থাকে, তাহলে অর্ডারের ২৪ ঘণ্টার মধ্যে জানালে সমাধান, ফিক্সড ফাইল অথবা রিপ্লেসমেন্ট দেওয়া হবে।',
    ],
  },
  {
    title: '০৩. পেমেন্ট সমস্যা ও ডাবল পেমেন্ট',
    body: [
      'একই অর্ডারের জন্য ভুলবশত দুইবার পেমেন্ট হয়ে গেলে অথবা পেমেন্ট সম্পন্ন হওয়ার পরও নির্ধারিত সময়ের মধ্যে প্রোডাক্ট ডেলিভারি না হলে TrxID ও অর্ডার নম্বর যাচাই করে অতিরিক্ত অর্থ রিফান্ড বা অর্ডার সমন্বয় করা হবে।',
    ],
  },
  {
    title: '০৪. কাস্টম ওয়েব অ্যাপ ও AI এজেন্ট সার্ভিস',
    body: [
      'কাস্টম ডেভেলপমেন্ট প্রজেক্টের ক্ষেত্রে কাজ শুরুর আগে নির্ধারিত স্কোপ, মাইলস্টোন ও শর্তাবলি প্রযোজ্য হয়। কোনো মাইলস্টোনের কাজ শুরু হয়ে গেলে অগ্রিম পেমেন্ট অফেরতযোগ্য; তবে প্রজেক্ট শুরুর আগেই উভয় পক্ষের সম্মতিতে বাতিল হলে অব্যবহৃত অংশ ফেরত আলোচনাসাপেক্ষ।',
    ],
  },
  {
    title: '০৫. কীভাবে রিপ্লেসমেন্ট বা সাপোর্ট চাইবেন',
    body: [
      'রিপ্লেসমেন্ট, ডেলিভারি সমস্যা বা রিফান্ড যাচাইয়ের জন্য আপনার অর্ডার নম্বর (যেমন XDK-...) এবং TrxID সহ নিচের WhatsApp বা ইমেইলে সরাসরি যোগাযোগ করুন। "আমার কেনাকাটা" (/my-purchases) পেজ থেকেও আপনার অর্ডার তথ্য দেখে নিতে পারবেন।',
      'প্রতিটি অনুরোধ সাধারণত ২৪ ঘণ্টার মধ্যে যাচাই করে আপডেট জানানো হয়।',
    ],
  },
];

const REFUND_SECTIONS_EN: PolicySection[] = [
  {
    title: '01. Subscription & Account Replacement Policy',
    body: [
      'AI and software subscriptions are covered according to the duration and warranty explicitly listed on each product page.',
      'If an access issue occurs on our end during the active warranty window, we will troubleshoot or issue a replacement after verifying your order. Accounts suspended due to password changes on shared plans or violations of provider terms are not eligible for replacement.',
    ],
  },
  {
    title: '02. Digital Downloads & License Keys',
    body: [
      'Because digital files, templates, source code, and license keys are delivered electronically and cannot be returned, completed deliveries are generally non-refundable.',
      'If a delivered file is corrupted, inaccessible, or materially different from its product listing, contact us within 24 hours of purchase and we will provide a fixed file, technical resolution, or replacement.',
    ],
  },
  {
    title: '03. Duplicate Payments & Undelivered Orders',
    body: [
      'If you accidentally send a duplicate payment for the same order or a verified payment cannot be fulfilled within the stated delivery window, we will verify the TrxID and resolve or refund the duplicate/unfulfilled amount.',
    ],
  },
  {
    title: '04. Custom Web App & AI Agent Projects',
    body: [
      'Custom development projects follow the scope and milestones agreed upon before kickoff. Once work on a milestone has started, that milestone deposit is non-refundable; any unstarted milestone remains subject to mutual agreement.',
    ],
  },
  {
    title: '05. How to Request Support or Replacement',
    body: [
      'To request a replacement or payment review, message us on WhatsApp or email with your Order ID (e.g., XDK-...) and payment TrxID. You can look up your order details anytime on the My Purchases (/my-purchases) page.',
      'All verified requests are reviewed and answered as quickly as possible, typically within 24 hours.',
    ],
  },
];

export function RefundPolicyPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const brandName = settings.siteName?.trim() || 'XADIK';
  const email = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);

  const customText =
    lang === 'bn'
      ? settings.refundPolicyBn?.trim() || settings.refundPolicyEn?.trim() || ''
      : settings.refundPolicyEn?.trim() || settings.refundPolicyBn?.trim() || '';

  useSeo({
    title:
      lang === 'bn'
        ? `রিফান্ড ও রিপ্লেসমেন্ট পলিসি — ${brandName}`
        : `Refund & Replacement Policy — ${brandName}`,
    description:
      lang === 'bn'
        ? `${brandName}-এর ডিজিটাল প্রোডাক্ট, সাবস্ক্রিপশন রিপ্লেসমেন্ট ও কাস্টম সার্ভিসের রিফান্ড ও সাপোর্ট নীতিমালা।`
        : `${brandName} Refund & Replacement Policy for digital products, subscriptions, and custom development services.`,
  });

  const sections = lang === 'bn' ? REFUND_SECTIONS_BN : REFUND_SECTIONS_EN;

  return (
    <div className="relative overflow-x-clip bg-[#0B0F14] pt-[108px] pb-20 md:pt-[124px] md:pb-24">
      <SceneBackdrop tone="slate" grid />
      <div className="relative z-10 mx-auto w-full max-w-[820px] px-5">
        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
        </Link>

        {/* Page Header */}
        <header className="mt-7 border-b border-white/[0.08] pb-8">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold tracking-[0.06em] text-[#2DD4BF] uppercase">
            <RefreshCcw className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'রিফান্ড ও রিপ্লেসমেন্ট' : 'Refund & Replacement'}</span>
          </div>
          <h1 className="font-display mt-3 text-[clamp(2rem,4.5vw,2.75rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#F4F1EA]">
            {lang === 'bn' ? 'রিফান্ড ও রিপ্লেসমেন্ট পলিসি' : 'Refund & Replacement Policy'}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {lang === 'bn'
              ? `${brandName}-এর ডিজিটাল প্রোডাক্ট, সাবস্ক্রিপশন ওয়ারেন্টি ও কাস্টম প্রজেক্টের স্বচ্ছ সাপোর্ট ও রিপ্লেসমেন্ট নীতিমালা।`
              : `Clear replacement, warranty, and support terms for ${brandName} digital products, subscriptions, and custom services.`}
          </p>
          <p className="mt-4 text-[13px] text-[#9AA7B0]/80">
            {lang === 'bn' ? 'সর্বশেষ আপডেট: ২০২৬' : 'Last updated: 2026'}
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{brandName}</span>
          </p>
        </header>

        {/* Body Content */}
        {customText ? (
          <article className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-8">
            <div className="whitespace-pre-line text-[15px] leading-[1.85] text-[#F4F1EA]/90">
              {customText}
            </div>
          </article>
        ) : (
          <div className="mt-10 divide-y divide-white/[0.06]">
            {sections.map((section) => (
              <section key={section.title} className="py-7 first:pt-0 last:pb-0">
                <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">
                  {section.title}
                </h2>
                <div className="mt-3 space-y-3 text-[15px] leading-[1.8] text-[#9AA7B0]">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Bottom Support & Cross-Link Box */}
        <aside className="mt-12 flex flex-col justify-between gap-6 rounded-[20px] border border-white/[0.08] bg-[#12181F] p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#2DD4BF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'অর্ডার সাপোর্ট' : 'Order Support'}</span>
            </div>
            <h2 className="font-display mt-1.5 text-[18px] font-bold text-[#F4F1EA]">
              {lang === 'bn'
                ? 'কোনো অর্ডার নিয়ে সাহায্য দরকার?'
                : 'Need help with an order?'}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'অর্ডার আইডি দিয়ে স্ট্যাটাস চেক করুন অথবা সরাসরি WhatsApp-এ যোগাযোগ করুন।'
                : 'Check your order status with your Order ID or reach out directly on WhatsApp.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
              <Link
                to="/my-purchases"
                className="font-medium text-[#2DD4BF] underline decoration-[#2DD4BF]/40 underline-offset-4 transition-colors hover:decoration-[#2DD4BF]"
              >
                {lang === 'bn' ? 'আমার কেনাকাটা →' : 'My Purchases →'}
              </Link>
              <Link
                to="/terms"
                className="font-medium text-[#F4F1EA] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#2DD4BF] hover:decoration-[#2DD4BF]"
              >
                {lang === 'bn' ? 'শর্তাবলি →' : 'Terms & Conditions →'}
              </Link>
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1.5 text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{email}</span>
                </a>
              )}
            </div>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-accent inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] px-5 py-3 text-[14px] font-semibold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(45,212,191,0.3)]"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              <span>{lang === 'bn' ? 'WhatsApp-এ যোগাযোগ' : 'Contact on WhatsApp'}</span>
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
