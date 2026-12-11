import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { SectionHeader } from './SectionHeader';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PartnerItem {
  id: string;
  name: string;
  sectorBn: string;
  sectorEn: string;
  outcomeBn: string;
  outcomeEn: string;
  projectSlug?: string;
}

const PARTNERS: PartnerItem[] = [
  {
    id: 'payverify',
    name: 'PayVerify BD',
    sectorBn: 'ফিনটেক · পেমেন্ট অটোমেশন',
    sectorEn: 'FinTech · Payment Automation',
    outcomeBn: 'অটো bKash ও Nagad ভেরিফিকেশন সিস্টেম',
    outcomeEn: 'Automated bKash & Nagad verification engine',
    projectSlug: 'payverify-bd',
  },
  {
    id: 'xadik-ai',
    name: 'XADIK AI',
    sectorBn: 'AI অটোমেশন · SaaS',
    sectorEn: 'AI Automation · SaaS',
    outcomeBn: '২৪/৭ স্মার্ট সেলস ও সাপোর্ট এজেন্ট',
    outcomeEn: '24/7 smart sales & customer support agent',
    projectSlug: 'xadik-ai',
  },
  {
    id: 'kenax',
    name: 'KenaX BD',
    sectorBn: 'ই-কমার্স · রিটেইল',
    sectorEn: 'E-Commerce · Retail',
    outcomeBn: 'মাল্টি-স্টাফ অর্ডার ও ইনভেন্টরি প্ল্যাটফর্ম',
    outcomeEn: 'Multi-staff order & inventory platform',
    projectSlug: 'kenax-bd',
  },
  {
    id: 'garmex',
    name: 'GarmeX BD',
    sectorBn: 'গার্মেন্টস · ইন্ডাস্ট্রিয়াল ERP',
    sectorEn: 'Apparel · Industrial ERP',
    outcomeBn: 'প্রোডাকশন, স্টক ও সাপ্লাই ট্র্যাকিং',
    outcomeEn: 'Production, stock & supply tracking suite',
    projectSlug: 'garmex-bd',
  },
  {
    id: 'shromik',
    name: 'Shromik Sathi',
    sectorBn: 'মোবাইল অ্যাপ · ওয়ার্কফোর্স',
    sectorEn: 'Mobile App · Workforce',
    outcomeBn: 'শ্রমিক ও সেবা প্রদানকারী নেটওয়ার্ক',
    outcomeEn: 'Worker & service provider network',
    projectSlug: 'shromik-sathi',
  },
  {
    id: 'commerce-partners',
    name: 'BD F-Commerce & SMEs',
    sectorBn: 'ডিজিটাল স্টোর ও এজেন্সি',
    sectorEn: 'Digital Stores & SMEs',
    outcomeBn: 'কাস্টম ওয়েব অ্যাপ ও অটো-ডেলিভারি সেটআপ',
    outcomeEn: 'Custom web apps & auto-delivery setups',
  },
];

function PartnerMark({ id }: { id: string }) {
  switch (id) {
    case 'payverify':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#2DD4BF]/10 stroke-[#2DD4BF]/30" strokeWidth="1.2" />
          <path d="M10.5 16.5L14.2 20.2L21.8 12" stroke="#2DD4BF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'xadik-ai':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#22D3EE]/10 stroke-[#22D3EE]/30" strokeWidth="1.2" />
          <path d="M10 10L22 22M22 10L17.4 14.6M14.6 17.4L10 22" stroke="#22D3EE" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'kenax':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#2DD4BF]/10 stroke-[#2DD4BF]/30" strokeWidth="1.2" />
          <path d="M10 11H22L20.5 21H11.5L10 11Z" stroke="#2DD4BF" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13.5 11V9.5C13.5 8.4 14.4 7.5 15.5 7.5H16.5C17.6 7.5 18.5 8.4 18.5 9.5V11" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'garmex':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#2DD4BF]/10 stroke-[#2DD4BF]/30" strokeWidth="1.2" />
          <path d="M9.5 13L16 9.5L22.5 13V19L16 22.5L9.5 19V13Z" stroke="#2DD4BF" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 16V22.5M16 16L22.5 13M16 16L9.5 13" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'shromik':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#22D3EE]/10 stroke-[#22D3EE]/30" strokeWidth="1.2" />
          <circle cx="16" cy="12.5" r="3" stroke="#2DD4BF" strokeWidth="2" />
          <path d="M10.5 22C11.2 19.2 13.4 17.5 16 17.5C18.6 17.5 20.8 19.2 21.5 22" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="8" className="fill-[#2DD4BF]/10 stroke-[#2DD4BF]/30" strokeWidth="1.2" />
          <path d="M10 20L14 15L17.5 18L22 12" stroke="#2DD4BF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 12H22V15" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function WorkedWith() {
  const { lang, t } = useLanguage();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="worked-with"
      className="relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] py-14 md:py-22"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={t.workedWith.eyebrow}
          title={t.workedWith.title}
          subtitle={t.workedWith.subtitle}
        />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {PARTNERS.map((item, index) => {
            const sector = lang === 'bn' ? item.sectorBn : item.sectorEn;
            const outcome = lang === 'bn' ? item.outcomeBn : item.outcomeEn;

            const cardInner = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <PartnerMark id={item.id} />
                    <div className="min-w-0">
                      <h3 className="font-display text-[17px] font-bold tracking-[-0.01em] text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-[12px] font-medium text-[#9AA7B0]">
                        {sector}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[#9AA7B0]/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2DD4BF]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-4 border-t border-white/[0.06] pt-3.5 text-[14px] leading-relaxed text-[#9AA7B0]">
                  {outcome}
                </p>
              </>
            );

            return (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.48,
                  delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.25),
                  ease: EASE_CURVE,
                }}
              >
                {item.projectSlug ? (
                  <Link
                    to={`/project/${item.projectSlug}`}
                    className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    {cardInner}
                  </Link>
                ) : (
                  <a
                    href="#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#contact');
                    }}
                    className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    {cardInner}
                  </a>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
