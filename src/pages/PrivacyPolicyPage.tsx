import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RevealBlock, WordMaskTitle } from '../components/MotionPrimitives';
import { SceneBackdrop } from '../components/PageSceneShell';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';

interface LegalSection {
  title: string;
  body: string[];
}

const PRIVACY_SECTIONS_BN: LegalSection[] = [
  {
    title: '০১. আমরা কোন তথ্য সংগ্রহ করি',
    body: [
      'আপনি যখন XADIK ওয়েবসাইটে যোগাযোগ ফর্ম পূরণ করেন, ডিজিটাল প্রোডাক্ট অর্ডার করেন বা রিভিউ জমা দেন, তখন শুধুমাত্র সার্ভিস প্রদানের জন্য প্রয়োজনীয় তথ্য সংগ্রহ করা হয়—যেমন আপনার নাম, মোবাইল নম্বর, ইমেইল ঠিকানা, অর্ডার বিবরণ এবং আপনার পাঠানো মেসেজ।',
      'কাস্টম ওয়েব অ্যাপ বা AI এজেন্ট প্রজেক্টের ক্ষেত্রে আলোচনার সময় শেয়ার করা ব্যবসায়িক প্রয়োজনীয়তা ও কনফিগারেশন তথ্য সম্পূর্ণ গোপনীয়তার সাথে সংরক্ষণ করা হয়।',
    ],
  },
  {
    title: '০২. তথ্যের ব্যবহার',
    body: [
      'সংগৃহীত তথ্য ব্যবহার করা হয় আপনার অর্ডার প্রসেস ও অটো-ডেলিভারি সম্পন্ন করতে, কাস্টম প্রজেক্টের আপডেট ও সাপোর্ট দিতে, এবং পেমেন্ট ভেরিফিকেশন নিশ্চিত করতে।',
      'আপনার সম্মতি ছাড়া কখনোই অপ্রয়োজনীয় প্রোমোশনাল মেসেজ পাঠানো হয় না কিংবা আপনার ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা ভাড়া দেওয়া হয় না।',
    ],
  },
  {
    title: '০৩. পেমেন্ট নিরাপত্তা ও PayVerify',
    body: [
      'স্টোরের ডিজিটাল প্রোডাক্টের পেমেন্ট PayVerify-এর মাধ্যমে bKash বা Nagad সেন্ড মানি ও TrxID ভেরিফিকেশনের সাহায্যে সম্পন্ন হয়।',
      'XADIK কখনোই আপনার bKash/Nagad পিন, OTP কিংবা ব্যাংক/কার্ডের গোপন পাসওয়ার্ড চায় না বা সংরক্ষণ করে না। শুধুমাত্র অর্ডার কনফার্মেশনের জন্য পেমেন্ট রেফারেন্স ও TrxID যাচাই করা হয়।',
    ],
  },
  {
    title: '০৪. ডেটা সংরক্ষণ ও থার্ড-পার্টি সার্ভিস',
    body: [
      'অর্ডার, রিভিউ এবং কন্টাক্ট মেসেজ নিরাপদে Google Firebase (Firestore) ক্লাউড ডেটাবেজে সংরক্ষিত থাকে। ওয়েবসাইটের স্বাভাবিক কার্যকারিতা ও ভাষা পছন্দের (বাংলা/ইংরেজি) জন্য ব্রাউজারের লোকাল স্টোরেজ ব্যবহার করা হয়।',
    ],
  },
  {
    title: '০৫. ক্লায়েন্ট প্রজেক্ট ও আইডিয়ার গোপনীয়তা',
    body: [
      'কাস্টম ডেভেলপমেন্টের জন্য আপনি যে আইডিয়া, বিজনেস ডেটা, API কী বা অ্যাডমিন অ্যাক্সেস আমাদের সাথে শেয়ার করেন, তা কঠোরভাবে গোপন রাখা হয় এবং আপনার অনুমতি ছাড়া অন্য কারো সাথে শেয়ার করা হয় না।',
    ],
  },
  {
    title: '০৬. আপনার অধিকার ও ডেটা মুছে ফেলা',
    body: [
      'আপনি যেকোনো সময় আপনার সংরক্ষিত ব্যক্তিগত তথ্য (যেমন রিভিউ, কন্টাক্ট মেসেজ বা অর্ডার রেকর্ড) সংশোধন বা মুছে ফেলার অনুরোধ করতে পারেন। অনুরোধ পাওয়ার পর যুক্তিসংগত সময়ের মধ্যে তা সম্পন্ন করা হবে।',
    ],
  },
  {
    title: '০৭. পলিসি আপডেট ও যোগাযোগ',
    body: [
      'সার্ভিস বা আইনগত প্রয়োজনে এই প্রাইভেসি পলিসি সময়ে সময়ে আপডেট করা হতে পারে। যেকোনো প্রশ্ন বা গোপনীয়তা সংক্রান্ত অনুরোধের জন্য নিচের ইমেইল বা WhatsApp-এ সরাসরি যোগাযোগ করুন।',
    ],
  },
];

const PRIVACY_SECTIONS_EN: LegalSection[] = [
  {
    title: '01. Information We Collect',
    body: [
      'When you submit a contact inquiry, purchase a digital product, or post a review on XADIK, we collect only the information needed to deliver your service—such as your name, mobile number, email address, order details, and message.',
      'For custom web app or AI agent projects, any business workflow details or credentials you share during onboarding are treated as strictly confidential.',
    ],
  },
  {
    title: '02. How We Use Your Information',
    body: [
      'We use your information strictly to verify payments, deliver digital products automatically, respond to project inquiries, and provide post-launch support.',
      'We never sell, rent, or trade your personal information, email address, or phone number to third-party marketers.',
    ],
  },
  {
    title: '03. Payment Security & PayVerify',
    body: [
      'Store checkout payments are processed through PayVerify using bKash or Nagad Send Money and automated SMS/TrxID verification.',
      'XADIK never asks for or stores your bKash/Nagad PIN, OTP codes, or banking passwords. Only payment reference amounts and TrxIDs are used to confirm orders.',
    ],
  },
  {
    title: '04. Data Storage & Third-Party Infrastructure',
    body: [
      'Order records, approved reviews, and contact inquiries are stored securely on Google Firebase (Firestore). Browser local storage is used only to remember essential preferences such as your selected language (Bangla or English).',
    ],
  },
  {
    title: '05. Client Confidentiality & Idea Protection',
    body: [
      'Your project ideas, proprietary business logic, customer databases, and account credentials shared during custom builds are kept strictly private and are never disclosed to third parties without your explicit approval.',
    ],
  },
  {
    title: '06. Your Rights & Data Deletion',
    body: [
      'You may request access to, correction of, or deletion of your submitted contact messages, reviews, or personal records at any time by reaching out via email or WhatsApp.',
    ],
  },
  {
    title: '07. Policy Updates & Contact',
    body: [
      'We may update this Privacy Policy periodically as services evolve. If you have questions about how your data is handled, please contact us directly using the details below.',
    ],
  },
];

export function PrivacyPolicyPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const brandName = settings.siteName?.trim() || 'XADIK';
  const email = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const customPrivacyText = settings.privacyText?.trim() || '';

  useSeo({
    title:
      lang === 'bn'
        ? `প্রাইভেসি পলিসি — ${brandName}`
        : `Privacy Policy — ${brandName}`,
    description:
      lang === 'bn'
        ? `${brandName}-এর প্রাইভেসি পলিসি — কীভাবে আপনার তথ্য, পেমেন্ট ও প্রজেক্ট ডেটা সুরক্ষিত রাখা হয়।`
        : `${brandName} Privacy Policy — how your personal information, payments, and project data are protected.`,
  });

  const sections = lang === 'bn' ? PRIVACY_SECTIONS_BN : PRIVACY_SECTIONS_EN;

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
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'আইনি ও গোপনীয়তা' : 'Legal & Privacy'}</span>
          </div>
          <WordMaskTitle
            text={lang === 'bn' ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
            as="h1"
            delay={0.04}
            className="font-display mt-3 text-[clamp(2rem,4.5vw,2.75rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#F4F1EA]"
          />
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {lang === 'bn'
              ? `${brandName} আপনার ব্যক্তিগত তথ্য, পেমেন্ট নিরাপত্তা ও প্রজেক্টের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ।`
              : `${brandName} is committed to safeguarding your personal information, payment security, and project confidentiality.`}
          </p>
          <p className="mt-4 text-[13px] text-[#9AA7B0]/80">
            {lang === 'bn' ? 'সর্বশেষ আপডেট: ২০২৬' : 'Last updated: 2026'}
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{brandName}</span>
          </p>
        </header>

        {/* Body Content */}
        {customPrivacyText ? (
          <article className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-8">
            <div className="whitespace-pre-line text-[15px] leading-[1.85] text-[#F4F1EA]/90">
              {customPrivacyText}
            </div>
          </article>
        ) : (
          <div className="mt-10 divide-y divide-white/[0.06]">
            {sections.map((section, idx) => (
              <RevealBlock key={section.title} delay={Math.min(idx, 5) * 0.04} y={12}>
                <section className="py-7 first:pt-0 last:pb-0">
                  <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">
                    {section.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-[15px] leading-[1.8] text-[#9AA7B0]">
                    {section.body.map((paragraph, pIdx) => (
                      <p key={pIdx}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              </RevealBlock>
            ))}
          </div>
        )}

        {/* Bottom Contact & Cross-Link Box */}
        <aside className="mt-12 flex flex-col justify-between gap-6 rounded-[20px] border border-white/[0.08] bg-[#12181F] p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
              {lang === 'bn' ? 'প্রাইভেসি নিয়ে কোনো প্রশ্ন আছে?' : 'Questions about your privacy?'}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'যেকোনো তথ্যের জন্য সরাসরি যোগাযোগ করুন অথবা আমাদের শর্তাবলি দেখুন।'
                : 'Reach out directly for any data request, or review our Terms & Conditions.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[14px]">
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1.5 text-[#2DD4BF] transition-opacity hover:opacity-85"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{email}</span>
                </a>
              )}
              <Link
                to="/terms"
                className="font-medium text-[#F4F1EA] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#2DD4BF] hover:decoration-[#2DD4BF]"
              >
                {lang === 'bn' ? 'শর্তাবলি (Terms & Conditions) →' : 'Terms & Conditions →'}
              </Link>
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
