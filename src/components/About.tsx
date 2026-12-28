import { motion } from 'framer-motion';
import { ArrowRight, Check, Mail, MapPin } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import sadikAboutAvif from '../assets/images/sadik-about.avif';
import sadikAboutPhoto from '../assets/images/sadik-about.webp';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { toBengaliDigits } from '../utils/format';
import { subscribeScroll } from '../utils/scrollHub';
import {
  MOTION_EASE,
  MagneticCta,
  WordMaskTitle,
  useIsStaticMotion,
} from './MotionPrimitives';
import { TiltGlassFrame } from './PageSceneShell';
import { SKILLS } from './SkillsMarquee';
import { SocialRow } from './SocialIcons';

/** Split saved Admin aboutText into an elegant lead opening + muted remainder without altering a single word */
function splitLeadText(raw: string): { lead: string; rest: string[] } {
  const text = raw.trim();
  if (!text) return { lead: '', rest: [] };

  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length > 1) {
    return { lead: paragraphs[0], rest: paragraphs.slice(1) };
  }

  const match = text.match(/^(.+?[।.!?])(\s+[\s\S]+)$/);
  if (match && match[1].length <= 220) {
    return { lead: match[1].trim(), rest: [match[2].trim()] };
  }

  return { lead: text, rest: [] };
}

/** One-shot live stat count-up when scrolled into view (never invents numbers) */
function StatCounter({ target, lang }: { target: number; lang: string }) {
  const staticMotion = useIsStaticMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const [val, setVal] = useState(() => (staticMotion ? target : 0));
  const doneRef = useRef(false);

  useEffect(() => {
    if (staticMotion || target <= 0) {
      setVal(target);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVal(target);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || doneRef.current) return;
        doneRef.current = true;
        const start = performance.now();
        const duration = 680;
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setVal(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(tick);
          else setVal(target);
        };
        requestAnimationFrame(tick);
        io.disconnect();
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target, staticMotion]);

  return (
    <span ref={ref} className="tabular-nums">
      {lang === 'bn' ? toBengaliDigits(val) : String(val)}
    </span>
  );
}

export function About() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const { projects } = useProjects();
  const { scrollTo } = useSmoothScroll();
  const staticMotion = useIsStaticMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);
  const imageParallaxRef = useRef<HTMLDivElement | null>(null);

  const customPhoto = settings.aboutPhotoUrl?.trim() || '';
  const locationText = settings.location?.trim() || '';
  const contactEmail = settings.contactEmail?.trim() || '';
  const [imgSrc, setImgSrc] = useState<string>(customPhoto || sadikAboutPhoto);

  useEffect(() => {
    setImgSrc(customPhoto || sadikAboutPhoto);
  }, [customPhoto]);

  // Passive scrollHub parallax for inner image (scale 1.08) + ghost word "SADIK" (.08)
  useEffect(() => {
    if (staticMotion || typeof window === 'undefined') {
      if (imageParallaxRef.current) {
        imageParallaxRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }
      if (ghostRef.current) {
        ghostRef.current.style.transform = 'translate3d(-50%, 0, 0)';
      }
      return;
    }

    return subscribeScroll((snap) => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > snap.vh + 120) return;

      const progress = (rect.top + rect.height * 0.5 - snap.vh * 0.5) / (snap.vh + rect.height);

      if (imageParallaxRef.current) {
        const offsetY = Math.max(-24, Math.min(24, progress * -48));
        imageParallaxRef.current.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(1.08)`;
      }
      if (ghostRef.current) {
        const gy = Math.max(-58, Math.min(58, (rect.top - snap.vh * 0.4) * 0.08));
        ghostRef.current.style.transform = `translate3d(-50%, ${gy.toFixed(1)}px, 0)`;
      }
    });
  }, [staticMotion]);

  const { lead, rest } = useMemo(
    () => splitLeadText(settings.aboutText[lang] || ''),
    [settings.aboutText, lang]
  );

  const hasSocials = Object.values(settings.socials).some((val) => val && val.trim().length > 0);
  const activeProductsCount = useMemo(
    () => products.filter((p) => p.active).length,
    [products]
  );

  // Existing credential chips ONLY (never invented)
  const credentialChips = [
    {
      label: lang === 'bn' ? 'অনার্স গণিত (চলমান)' : 'Honours Mathematics',
      delay: '0s',
      duration: '5.2s',
      accent: true,
    },
    {
      label: lang === 'bn' ? 'AI Studio বিল্ডার' : 'AI Studio Builder',
      delay: '0.9s',
      duration: '6.1s',
      accent: false,
    },
    {
      label: locationText || (lang === 'bn' ? 'গাজীপুর' : 'Gazipur'),
      delay: '1.7s',
      duration: '5.7s',
      accent: false,
    },
  ];

  const handleContactClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollTo('#contact');
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className="scene-mesh-teal relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-14 md:py-24"
    >
      {/* Drifting Ambient Background Orbs (paused off-screen automatically) */}
      <div
        aria-hidden="true"
        className="quote-orb-drift-a pointer-events-none absolute -top-16 left-[-80px] h-[340px] w-[340px] rounded-full opacity-[0.16]"
        style={{
          background:
            'radial-gradient(circle, rgba(45,212,191,0.85) 0%, rgba(45,212,191,0.16) 52%, transparent 76%)',
        }}
      />
      <div
        aria-hidden="true"
        className="quote-orb-drift-b pointer-events-none absolute -bottom-20 right-[-70px] h-[360px] w-[360px] rounded-full opacity-[0.14]"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.82) 0%, rgba(233,164,38,0.14) 55%, transparent 78%)',
        }}
      />

      {/* Faint Architectural Grid */}
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-32 [mask-image:radial-gradient(ellipse_78%_70%_at_50%_46%,#000_25%,transparent_100%)]"
      />

      {/* Giant Outlined Ghost Word "SADIK" with 0.08 Scroll Parallax */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        style={{ transform: 'translate3d(-50%, 0, 0)' }}
        className="ghost-word-bg font-display pointer-events-none absolute left-1/2 top-[10%] z-0 select-none whitespace-nowrap text-[clamp(4.5rem,18vw,13.5rem)] font-extrabold opacity-80"
      >
        SADIK
      </span>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-14">
          {/* LEFT: Sticky Portrait Column (top offset header+24px on desktop, top-stacked on mobile 360px) */}
          <motion.div
            initial={staticMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: staticMotion ? 0 : 0.6, ease: MOTION_EASE }}
            className="relative mx-auto w-full max-w-[410px] lg:sticky lg:top-[100px] lg:mx-0 lg:max-w-none"
          >
            {/* Soft teal halo behind glass frame */}
            <div
              aria-hidden="true"
              className="ambient-orb-drift-a pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_50%_40%,rgba(45,212,191,0.22)_0%,rgba(34,211,238,0.06)_48%,transparent_74%)]"
            />

            {/* 3D Tilt + Glare Frame (max 6deg, mouse + touch) */}
            <TiltGlassFrame maxDeg={6} className="rounded-[27px]">
              {/* Breathing Gradient Border Layer (opacity-only compositor animation) */}
              <div className="relative rounded-[27px] p-[1.5px]">
                <div
                  aria-hidden="true"
                  className="about-border-breathe pointer-events-none absolute inset-0 rounded-[27px] bg-gradient-to-br from-[#2DD4BF] via-[#22D3EE]/55 to-[#E9A426]/65"
                />

                {/* Glass Depth Portrait Frame */}
                <div className="relative overflow-hidden rounded-[25.5px] bg-[#0E151D] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.52)] sm:p-2.5">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[20px] bg-[#0B0F14]">
                    <div
                      ref={imageParallaxRef}
                      className="h-full w-full"
                      style={{
                        transform: staticMotion
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : 'translate3d(0, 0, 0) scale(1.08)',
                      }}
                    >
                      <picture className="block h-full w-full">
                        {imgSrc === sadikAboutPhoto && (
                          <source srcSet={sadikAboutAvif} type="image/avif" />
                        )}
                        <img
                          src={imgSrc}
                          alt={t.about.photoAlt}
                          width={800}
                          height={1071}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => {
                            if (imgSrc !== sadikAboutPhoto) {
                              setImgSrc(sadikAboutPhoto);
                            }
                          }}
                          className={
                            imgSrc === sadikAboutPhoto
                              ? 'h-full w-full object-cover object-bottom'
                              : 'h-full w-full object-cover object-top'
                          }
                        />
                      </picture>
                    </div>

                    {/* Subtle lower scrim on sm+ where chips tuck cleanly along bottom edge */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-28 bg-gradient-to-t from-[#0B0F14]/92 via-[#0B0F14]/45 to-transparent sm:block"
                    />

                    {/* Desktop/Tablet Floating Credential Chips (clear of face at bottom edge) */}
                    <div className="absolute inset-x-3 bottom-3 hidden flex-wrap gap-2 sm:flex">
                      {credentialChips.map((chip, idx) => (
                        <motion.span
                          key={chip.label}
                          initial={staticMotion ? false : { opacity: 0, y: 12, scale: 0.9 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          viewport={{ once: true, amount: 'some' }}
                          transition={{
                            duration: staticMotion ? 0 : 0.4,
                            delay: staticMotion ? 0 : 0.14 + idx * 0.08,
                            ease: MOTION_EASE,
                          }}
                          style={{
                            animationDelay: chip.delay,
                            animationDuration: chip.duration,
                          }}
                          className={`demo-chip-float inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-medium shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${
                            chip.accent
                              ? 'border-[#2DD4BF]/45 bg-[#0B0F14]/94 text-[#F4F1EA]'
                              : 'border-white/[0.16] bg-[#0B0F14]/92 text-[#F4F1EA]/90'
                          }`}
                        >
                          {chip.label}
                        </motion.span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </TiltGlassFrame>

            {/* Mobile 360px: Credential chips cleanly BELOW portrait (ZERO face overlap!) */}
            <div className="mt-3.5 flex flex-wrap justify-center gap-2 sm:hidden">
              {credentialChips.map((chip, idx) => (
                <motion.span
                  key={`mob-${chip.label}`}
                  initial={staticMotion ? false : { opacity: 0, y: 10, scale: 0.92 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: staticMotion ? 0 : 0.36,
                    delay: staticMotion ? 0 : 0.1 + idx * 0.07,
                    ease: MOTION_EASE,
                  }}
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-[11.5px] font-medium ${
                    chip.accent
                      ? 'border-[#2DD4BF]/40 bg-[#12181F] text-[#F4F1EA]'
                      : 'border-white/[0.14] bg-[#12181F] text-[#F4F1EA]/90'
                  }`}
                >
                  {chip.label}
                </motion.span>
              ))}
            </div>
          </motion.div>

          {/* RIGHT: Scrolling Story Column */}
          <div className="min-w-0">
            {/* Eyebrow chip pop */}
            <motion.p
              initial={staticMotion ? false : { opacity: 0, scale: 0.92, y: 8 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#2DD4BF]/28 bg-[#2DD4BF]/[0.08] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] text-[#2DD4BF]"
            >
              <span className="font-mono text-[#2DD4BF]/90 tabular-nums">07</span>
              <span aria-hidden="true" className="h-px w-4 bg-[#2DD4BF]/55" />
              <span>{lang === 'bn' ? 'আমি সাদিক' : "I'm Sadik"}</span>
            </motion.p>

            {/* Giant Word-Mask Rise H2 */}
            <WordMaskTitle
              as="h2"
              immediate={false}
              delay={0.04}
              text={settings.aboutTitle[lang]}
              className="font-display mt-4 text-[clamp(2.15rem,5vw,3.55rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#F4F1EA]"
            />

            {/* Role line using existing identity facts only */}
            <motion.p
              initial={staticMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: staticMotion ? 0 : 0.42, delay: staticMotion ? 0 : 0.1, ease: MOTION_EASE }}
              className="text-gradient-shift font-display mt-2.5 text-[15.5px] font-bold sm:text-[17px]"
            >
              {lang === 'bn'
                ? `AI Studio বিল্ডার · ${locationText || 'গাজীপুর'}`
                : `AI Studio Builder · ${locationText || 'Gazipur'}`}
            </motion.p>

            {/* Saved Admin Story Text with staggered reveal + subtle lead highlight sweep once */}
            <div className="mt-6 max-w-[60ch] space-y-4">
              {lead && (
                <motion.p
                  initial={staticMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: staticMotion ? 0 : 0.5, ease: MOTION_EASE }}
                  className="relative pb-2 text-[19px] font-medium leading-[1.62] text-[#F4F1EA]/95 sm:text-[22px]"
                >
                  <span>{lead}</span>
                  <motion.span
                    aria-hidden="true"
                    initial={staticMotion ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: staticMotion ? 0 : 0.72, delay: staticMotion ? 0 : 0.18, ease: MOTION_EASE }}
                    className="absolute inset-x-0 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#2DD4BF]/70 via-[#22D3EE]/50 to-transparent"
                  />
                </motion.p>
              )}
              {rest.map((paragraph, idx) => (
                <motion.p
                  key={idx}
                  initial={staticMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: staticMotion ? 0 : 0.48,
                    delay: staticMotion ? 0 : 0.08 + idx * 0.08,
                    ease: MOTION_EASE,
                  }}
                  className="whitespace-pre-line text-[15.5px] leading-[1.76] text-[#9AA7B0] sm:text-[16.5px]"
                >
                  {paragraph}
                </motion.p>
              ))}
            </div>

            {/* Real Live Stats Row (same single-source counts as Hero — ZERO invented stats!) */}
            <div className="mt-7 grid max-w-[520px] grid-cols-3 rounded-[20px] border border-white/[0.08] bg-[#10161E]/85 p-4 sm:p-5">
              <div className="pr-3">
                <p className="font-display text-[22px] font-extrabold leading-none text-[#2DD4BF] sm:text-[26px]">
                  <StatCounter target={activeProductsCount} lang={lang} />
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-[#9AA7B0] sm:text-[12px]">
                  {lang === 'bn' ? 'ডিজিটাল প্রোডাক্ট' : 'Digital Products'}
                </p>
              </div>
              <div className="relative px-3">
                <motion.span
                  aria-hidden="true"
                  initial={staticMotion ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: staticMotion ? 0 : 0.5, ease: MOTION_EASE }}
                  className="absolute left-0 top-1 bottom-1 w-px origin-top bg-white/[0.12]"
                />
                <p className="font-display text-[22px] font-extrabold leading-none text-[#22D3EE] sm:text-[26px]">
                  <StatCounter target={projects.length} lang={lang} />
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-[#9AA7B0] sm:text-[12px]">
                  {lang === 'bn' ? 'প্রজেক্ট' : 'Projects'}
                </p>
              </div>
              <div className="relative pl-3">
                <motion.span
                  aria-hidden="true"
                  initial={staticMotion ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: staticMotion ? 0 : 0.5, delay: staticMotion ? 0 : 0.1, ease: MOTION_EASE }}
                  className="absolute left-0 top-1 bottom-1 w-px origin-top bg-white/[0.12]"
                />
                <p className="font-display text-[22px] font-extrabold leading-none text-[#E9A426] sm:text-[26px]">
                  {lang === 'bn' ? '২৪/৭' : '24/7'}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-[#9AA7B0] sm:text-[12px]">
                  {lang === 'bn' ? 'সাপোর্ট' : 'Support'}
                </p>
              </div>
            </div>

            {/* Data-driven active project names list */}
            {projects.length > 0 && (
              <motion.div
                initial={staticMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
                className="mt-6 max-w-[60ch] border-t border-white/[0.06] pt-5 text-[14.5px] leading-relaxed text-[#9AA7B0]"
              >
                <span className="font-semibold text-[#F4F1EA]/90">
                  {t.about.builtProjectsLabel}{' '}
                </span>
                {projects.map((project, idx) => (
                  <span key={project.slug}>
                    <Link
                      to={`/project/${project.slug}`}
                      className="footer-link-slide font-medium text-[#2DD4BF] transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                    >
                      {project.name}
                    </Link>
                    {idx < projects.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </motion.div>
            )}

            {/* 3 Staggered Check Rows */}
            <ul className="mt-6 space-y-3">
              {t.about.checks.map((item, idx) => (
                <motion.li
                  key={item}
                  initial={staticMotion ? false : { opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: staticMotion ? 0 : 0.36,
                    delay: staticMotion ? 0 : idx * 0.07,
                    ease: MOTION_EASE,
                  }}
                  className="flex items-start gap-3 text-[15px] leading-snug text-[#F4F1EA]"
                >
                  <motion.span
                    initial={staticMotion ? false : { scale: 0.6 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{
                      duration: staticMotion ? 0 : 0.28,
                      delay: staticMotion ? 0 : idx * 0.07,
                      ease: MOTION_EASE,
                    }}
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
                  </motion.span>
                  <span>{item}</span>
                </motion.li>
              ))}
            </ul>

            {/* Existing Live Skills pills: stagger pop, hover lift + gradient fill sweep + click tone */}
            <div className="mt-8 border-t border-white/[0.06] pt-6">
              <p className="mb-3.5 text-[12px] font-semibold tracking-[0.06em] text-[#9AA7B0]">
                {lang === 'bn' ? 'প্রযুক্তি ও দক্ষতা' : 'Tools & Focus'}
              </p>
              <div className="flex flex-wrap gap-2">
                {SKILLS.map((skill, idx) => (
                  <motion.span
                    key={skill}
                    data-sound-click
                    initial={staticMotion ? false : { opacity: 0, y: 10, scale: 0.92 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.34,
                      delay: staticMotion ? 0 : Math.min(idx, 10) * 0.032,
                      ease: MOTION_EASE,
                    }}
                    className="about-skill-pill cursor-pointer rounded-full border border-white/[0.09] bg-[#12181F]/88 px-3.5 py-1.5 text-[12.5px] font-medium text-[#F4F1EA]/90 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <span className="relative z-10">{skill}</span>
                  </motion.span>
                ))}
              </div>
            </div>

            {/* Optional Location Row (rendered ONLY when location exists in Site Settings) */}
            {locationText && (
              <motion.p
                initial={staticMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: staticMotion ? 0 : 0.4, ease: MOTION_EASE }}
                className="mt-6 flex items-center gap-2.5 text-[14px] text-[#9AA7B0]"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <span>{locationText}</span>
              </motion.p>
            )}

            {/* Compact Social Links & Email Row (strictly hides empty Admin values — zero dead # links) */}
            {(contactEmail || hasSocials) && (
              <motion.div
                initial={staticMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: staticMotion ? 0 : 0.44, ease: MOTION_EASE }}
                className="mt-5 flex flex-wrap items-center gap-3"
              >
                {hasSocials && <SocialRow socials={settings.socials} />}
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.1] bg-[#12181F]/85 px-4 py-2 text-[13.5px] font-medium text-[#9AA7B0] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="truncate">{contactEmail}</span>
                  </a>
                )}
              </motion.div>
            )}

            {/* Optional Mini Timeline (STRICTLY rendered ONLY when milestones exist in Admin data) */}
            {(settings.storyTimeline?.length ?? 0) > 0 && (
              <div className="glass-instrument mt-7 rounded-[22px] border border-white/[0.08] p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold tracking-[0.06em] text-[#2DD4BF]">
                    {lang === 'bn' ? 'আমার গল্পের ধাপ' : 'Journey Milestones'}
                  </p>
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2DD4BF] hover:underline"
                  >
                    <span>{lang === 'bn' ? 'সম্পূর্ণ গল্প' : 'Full Story'}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <ol className="relative mt-4 space-y-3 pl-5">
                  {/* Vertical timeline line drawing scaleY */}
                  <motion.span
                    aria-hidden="true"
                    initial={staticMotion ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: staticMotion ? 0 : 0.65, ease: MOTION_EASE }}
                    className="absolute top-1.5 bottom-1.5 left-[4px] w-[1.5px] origin-top bg-gradient-to-b from-[#2DD4BF] via-[#22D3EE]/60 to-transparent"
                  />
                  {settings.storyTimeline!.slice(0, 3).map((item, idx) => (
                    <motion.li
                      key={item.id}
                      initial={staticMotion ? false : { opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{
                        duration: staticMotion ? 0 : 0.4,
                        delay: staticMotion ? 0 : 0.1 + idx * 0.1,
                        ease: MOTION_EASE,
                      }}
                      className="relative text-[14px]"
                    >
                      <motion.span
                        aria-hidden="true"
                        initial={staticMotion ? false : { scale: 0 }}
                        whileInView={{ scale: 1 }}
                        viewport={{ once: true, amount: 'some' }}
                        transition={{
                          duration: staticMotion ? 0 : 0.28,
                          delay: staticMotion ? 0 : 0.12 + idx * 0.1,
                          ease: MOTION_EASE,
                        }}
                        className="absolute top-1.5 -left-[20px] h-2.5 w-2.5 rounded-full border-2 border-[#0B0F14] bg-[#2DD4BF]"
                      />
                      <span className="font-mono text-[12px] font-bold text-[#E9A426] tabular-nums">
                        {item.year}
                      </span>{' '}
                      <span className="font-medium text-[#F4F1EA]">
                        {lang === 'bn'
                          ? item.titleBn || item.titleEn
                          : item.titleEn || item.titleBn}
                      </span>
                    </motion.li>
                  ))}
                </ol>
              </div>
            )}

            {/* CTAs: Magnetic + Shine + Pulse Ring */}
            <motion.div
              initial={staticMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <MagneticCta className="inline-flex w-full sm:w-auto">
                <a
                  href="#contact"
                  onClick={handleContactClick}
                  className="bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[48px] w-full items-center justify-center whitespace-nowrap rounded-full px-7 py-3 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_10px_28px_rgba(45,212,191,0.26)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                >
                  {t.about.cta}
                </a>
              </MagneticCta>
              <Link
                to="/about"
                className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/[0.14] bg-[#12181F]/80 px-6 py-3 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/55 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
              >
                <span>{lang === 'bn' ? 'আমার গল্প ও মিডিয়া কিট' : 'Story & Media Kit'}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
