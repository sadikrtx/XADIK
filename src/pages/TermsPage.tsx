import { ArrowLeft, FileText, Mail } from 'lucide-react';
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

const TERMS_SECTIONS_BN: LegalSection[] = [
  {
    title: '০১. শর্তাবলির সম্মতি',
    body: [
      'XADIK ওয়েবসাইট ভিজিট, ডিজিটাল প্রোডাক্ট ক্রয় কিংবা কাস্টম ওয়েব অ্যাপ ও AI সার্ভিস গ্রহণের মাধ্যমে আপনি এই শর্তাবলিতে সম্মত হচ্ছেন। কোনো শর্তে দ্বিমত থাকলে অনুগ্রহ করে সার্ভিস ব্যবহার থেকে বিরত থাকুন।',
    ],
  },
  {
    title: '০২. কাস্টম ডেভেলপমেন্ট ও সার্ভিস প্রসেস',
    body: [
      'প্রতিটি কাস্টম প্রজেক্ট (ওয়েব অ্যাপ, AI এজেন্ট, ই-কমার্স বা পেমেন্ট অটোমেশন) শুরু হওয়ার আগে কাজের পরিধি, ফিচার তালিকা, সময়সীমা এবং মূল্য পরিষ্কারভাবে নির্ধারণ করা হয়।',
      'কাজ শুরুর পর নির্ধারিত পরিধির বাইরে নতুন বড় ফিচার যুক্ত করতে হলে তা আলাদা আলোচনা ও সময়সাপেক্ষে নির্ধারণ করা হবে।',
    ],
  },
  {
    title: '০৩. ডিজিটাল প্রোডাক্ট ও অটো-ডেলিভারি',
    body: [
      'XADIK স্টোরের ডিজিটাল প্রোডাক্ট (ডাউনলোড ফাইল, লাইসেন্স কী বা অ্যাকাউন্ট অ্যাক্সেস) পেমেন্ট কনফার্ম হওয়ার সাথে সাথেই স্বয়ংক্রিয়ভাবে ডেলিভারি হয়।',
      'ম্যানুয়াল প্রসেসিং প্রয়োজন এমন প্রোডাক্টের ক্ষেত্রে অর্ডার কনফার্ম হওয়ার পর দ্রুত সময়ের মধ্যে ডেলিভারি সম্পন্ন করে আপনার অর্ডার পেজ ও WhatsApp-এ জানানো হয়।',
    ],
  },
  {
    title: '০৪. পেমেন্ট ও PayVerify ভেরিফিকেশন',
    body: [
      'সকল অনলাইন পেমেন্ট PayVerify-এর মাধ্যমে bKash বা Nagad ব্যবহার করে নির্ধারিত সঠিক অঙ্কে সম্পন্ন করতে হয়। ভুল পরিমাণ পাঠালে বা অসম্পূর্ণ তথ্য দিলে ভেরিফিকেশনে দেরি হতে পারে—এমন ক্ষেত্রে অর্ডার আইডিসহ WhatsApp-এ যোগাযোগ করলে সমাধান করা হবে।',
    ],
  },
  {
    title: '০৫. রিফান্ড ও বাতিল নীতিমালা',
    body: [
      'ডিজিটাল প্রোডাক্ট একবার ডেলিভারি বা লাইসেন্স অ্যাক্টিভ হয়ে গেলে সাধারণত রিফান্ডযোগ্য নয়। তবে টেকনিক্যাল সমস্যার কারণে ডেলিভারি না হলে বা প্রোডাক্ট কাজ না করলে এবং আমাদের সাপোর্ট টিম তা সমাধান করতে না পারলে সম্পূর্ণ রিফান্ড দেওয়া হবে।',
      'কাস্টম ডেভেলপমেন্ট প্রজেক্টের ক্ষেত্রে সম্পন্ন হওয়া মাইলস্টোন অনুযায়ী পেমেন্ট প্রযোজ্য এবং শুরু না হওয়া অংশের জন্য আলোচনাসাপেক্ষে সমন্বয় করা হয়।',
    ],
  },
  {
    title: '০৬. মেধাস্বত্ব ও লাইসেন্স ব্যবহার',
    body: [
      'স্টোর থেকে কেনা ডিজিটাল প্রোডাক্ট বা টেমপ্লেট শুধুমাত্র ক্রেতার নিজস্ব ব্যবহারের জন্য লাইসেন্সকৃত—লিখিত অনুমতি ছাড়া পুনরায় বিক্রি, কপি বা ফ্রি বিতরণ করা যাবে না।',
      'কাস্টম প্রজেক্টের ক্ষেত্রে সম্পূর্ণ পেমেন্ট পরিশোধের পর ক্লায়েন্টের জন্য তৈরি কোড ও অ্যাসেটের মালিকানা ক্লায়েন্টের কাছে হস্তান্তর করা হয়।',
    ],
  },
  {
    title: '০৭. সাপোর্ট, দায়বদ্ধতা ও প্রযোজ্য আইন',
    body: [
      'লঞ্চের পর বাগ ফিক্স এবং স্বাভাবিক ব্যবহারের সহায়তার জন্য WhatsApp ও ইমেইলে সাপোর্ট প্রদান করা হয়। থার্ড-পার্টি API, হোস্টিং বা নেটওয়ার্ক বিভ্রাটের কারণে সৃষ্ট সাময়িক সমস্যার জন্য XADIK সরাসরি দায়ী থাকবে না, তবে দ্রুত সমাধানে সহায়তা করবে।',
      'এই শর্তাবলি বাংলাদেশের প্রচলিত আইন অনুযায়ী পরিচালিত হবে।',
    ],
  },
];

const TERMS_SECTIONS_EN: LegalSection[] = [
  {
    title: '01. Acceptance of Terms',
    body: [
      'By accessing XADIK, purchasing digital products, or commissioning custom web application or AI development services, you agree to these Terms & Conditions. If you disagree with any part, please discontinue using the site or services.',
    ],
  },
  {
    title: '02. Custom Development & Project Scope',
    body: [
      'Before every custom project (web apps, AI agents, e-commerce systems, or payment automation), deliverables, timelines, and pricing are clearly agreed upon upfront with no hidden charges.',
      'Feature additions outside the originally agreed scope are estimated and scheduled separately with mutual approval.',
    ],
  },
  {
    title: '03. Digital Products & Auto-Delivery',
    body: [
      'Digital items purchased from the XADIK store (downloads, license keys, or account activations) are delivered automatically upon successful payment verification.',
      'Items marked for manual setup show a processing status and are fulfilled promptly with confirmation on your order page and via WhatsApp.',
    ],
  },
  {
    title: '04. Payments & PayVerify Verification',
    body: [
      'Online store payments are verified via PayVerify using bKash or Nagad for the exact checkout amount. If an incorrect amount or mismatch causes a delay, reach out on WhatsApp with your Order ID for prompt resolution.',
    ],
  },
  {
    title: '05. Refund & Cancellation Policy',
    body: [
      'Because digital goods are delivered instantaneously, completed downloads and activated licenses are generally non-refundable. However, if a technical defect prevents delivery or usage and our support cannot resolve it, a full refund will be issued.',
      'For custom builds, completed and approved milestones are non-refundable, while unstarted phases may be adjusted or cancelled by mutual agreement.',
    ],
  },
  {
    title: '06. Intellectual Property & Licensing',
    body: [
      'Digital products and templates purchased from the store carry a single-buyer usage license and may not be resold, redistributed, or republished without written permission.',
      'For custom-developed applications, full rights to the custom deliverable transfer to the client upon final settlement of the agreed project fee.',
    ],
  },
  {
    title: '07. Support, Liability & Governing Law',
    body: [
      'Post-launch bug fixes and usage guidance are available via WhatsApp and email. While XADIK is not liable for downtime caused by third-party APIs, payment networks, or external hosting providers, we actively assist in resolving operational issues.',
      'These terms are governed by the applicable laws of Bangladesh.',
    ],
  },
];

export function TermsPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const brandName = settings.siteName?.trim() || 'XADIK';
  const email = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const customTermsText = settings.termsText?.trim() || '';

  useSeo({
    title:
      lang === 'bn'
        ? `শর্তাবলি — ${brandName}`
        : `Terms & Conditions — ${brandName}`,
    description:
      lang === 'bn'
        ? `${brandName}-এর সার্ভিস, ডিজিটাল প্রোডাক্ট ডেলিভারি, পেমেন্ট ও রিফান্ড শর্তাবলি।`
        : `${brandName} Terms & Conditions covering custom development, digital product delivery, payments, and refunds.`,
  });

  const sections = lang === 'bn' ? TERMS_SECTIONS_BN : TERMS_SECTIONS_EN;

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
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সার্ভিস ও ব্যবহারের নিয়ম' : 'Service Agreement'}</span>
          </div>
          <WordMaskTitle
            text={lang === 'bn' ? 'শর্তাবলি (Terms & Conditions)' : 'Terms & Conditions'}
            as="h1"
            delay={0.04}
            className="font-display mt-3 text-[clamp(2rem,4.5vw,2.75rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#F4F1EA]"
          />
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {lang === 'bn'
              ? `${brandName}-এর ওয়েব অ্যাপ সার্ভিস, ডিজিটাল প্রোডাক্ট স্টোর এবং পেমেন্ট ব্যবহারের স্পষ্ট নিয়মাবলি।`
              : `Clear terms governing ${brandName}'s web development services, digital product store, and payment processing.`}
          </p>
          <p className="mt-4 text-[13px] text-[#9AA7B0]/80">
            {lang === 'bn' ? 'সর্বশেষ আপডেট: ২০২৬' : 'Last updated: 2026'}
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{brandName}</span>
          </p>
        </header>

        {/* Body Content */}
        {customTermsText ? (
          <article className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-8">
            <div className="whitespace-pre-line text-[15px] leading-[1.85] text-[#F4F1EA]/90">
              {customTermsText}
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
              {lang === 'bn' ? 'কোনো শর্ত নিয়ে জানতে চান?' : 'Need clarification on these terms?'}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'অর্ডার বা প্রজেক্ট শুরুর আগে যেকোনো প্রশ্নের জন্য সরাসরি মেসেজ করুন।'
                : 'Message directly before placing an order or starting a custom build.'}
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
                to="/privacy"
                className="font-medium text-[#F4F1EA] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#2DD4BF] hover:decoration-[#2DD4BF]"
              >
                {lang === 'bn' ? 'প্রাইভেসি পলিসি (Privacy Policy) →' : 'Privacy Policy →'}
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
