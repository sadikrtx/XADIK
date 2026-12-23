import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Mail, MapPin } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import sadikAboutAvif from '../assets/images/sadik-about.avif';
import sadikAboutPhoto from '../assets/images/sadik-about.webp';
import { useLanguage } from '../context/LanguageContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { SocialRow } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function About() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { projects } = useProjects();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  const customPhoto = settings.aboutPhotoUrl?.trim() || '';
  const locationText = settings.location?.trim() || '';
  const contactEmail = settings.contactEmail?.trim() || '';
  const [imgSrc, setImgSrc] = useState<string>(customPhoto || sadikAboutPhoto);

  useEffect(() => {
    setImgSrc(customPhoto || sadikAboutPhoto);
  }, [customPhoto]);

  const handleContactClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollTo('#contact');
  };

  return (
    <section
      id="about"
      className="relative scroll-mt-20 overflow-x-clip py-12 md:py-16"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <div className="grid grid-cols-1 items-center gap-10 min-[900px]:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] min-[900px]:gap-12">
          {/* Photo Column (first on mobile, left 42% on desktop) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: EASE_CURVE }}
            className="relative flex justify-center min-[900px]:justify-start"
          >
            {/* Subtle teal ambient glow behind photo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(45,212,191,0.10)] blur-[100px]"
            />

            {/* Seamless Dark-Studio About Portrait (original I'm Sadik photo matched to #0B0F14 + subtle teal studio glow) */}
            <div className="relative z-10 aspect-[4/5] w-[min(400px,88vw)]">
              <div className="relative h-full w-full overflow-hidden rounded-[24px] bg-[#0B0F14]">
                <div
                  className="h-full w-full"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)',
                    maskImage:
                      'linear-gradient(90deg, transparent 0%, #000 7%, #000 93%, transparent 100%)',
                  }}
                >
                  <div
                    className="h-full w-full"
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(180deg, transparent 0%, #000 8%, #000 80%, rgba(0, 0, 0, 0.5) 92%, transparent 100%)',
                      maskImage:
                        'linear-gradient(180deg, transparent 0%, #000 8%, #000 80%, rgba(0, 0, 0, 0.5) 92%, transparent 100%)',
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
                </div>
              </div>
            </div>
          </motion.div>

          {/* Text Column (second on mobile, right 58% on desktop) */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: prefersReducedMotion ? 0 : 0.08,
                },
              },
            }}
            className="min-w-0"
          >
            <motion.div
              variants={{
                hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: EASE_CURVE },
                },
              }}
            >
              <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
                {t.about.eyebrow}
              </span>
            </motion.div>

            <motion.h2
              variants={{
                hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_CURVE },
                },
              }}
              className="font-display mt-4 text-[clamp(1.9rem,4vw,2.6rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]"
            >
              {settings.aboutTitle[lang]}
            </motion.h2>

            <motion.p
              variants={{
                hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_CURVE },
                },
              }}
              className="mt-4 max-w-[560px] text-[16px] leading-[1.7] text-[#9AA7B0]"
            >
              {settings.aboutText[lang]}
            </motion.p>

            {/* Data-driven active project names list (always includes Rannaghar without altering saved aboutText) */}
            {projects.length > 0 && (
              <motion.div
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.65, ease: EASE_CURVE },
                  },
                }}
                className="mt-3.5 max-w-[560px] text-[14px] leading-relaxed text-[#9AA7B0]"
              >
                <span className="font-medium text-[#F4F1EA]/85">
                  {t.about.builtProjectsLabel}{' '}
                </span>
                {projects.map((project, idx) => (
                  <span key={project.slug}>
                    <Link
                      to={`/project/${project.slug}`}
                      className="text-[#2DD4BF] transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                    >
                      {project.name}
                    </Link>
                    {idx < projects.length - 1 ? ', ' : '.'}
                  </span>
                ))}
              </motion.div>
            )}

            {/* 3 Check Rows */}
            <motion.ul
              variants={{
                hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_CURVE },
                },
              }}
              className="mt-6 space-y-3"
            >
              {t.about.checks.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-snug text-[#F4F1EA]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </motion.ul>

            {/* Optional Location Row (rendered ONLY when location exists in Site Settings) */}
            {locationText && (
              <motion.p
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.65, ease: EASE_CURVE },
                  },
                }}
                className="mt-4 flex items-center gap-2.5 text-[14px] text-[#9AA7B0]"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <span>{locationText}</span>
              </motion.p>
            )}

            {/* Optional Contact Email & Social Links (strictly hidden when empty) */}
            {(contactEmail ||
              Object.values(settings.socials).some((val) => val && val.trim().length > 0)) && (
              <motion.div
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.65, ease: EASE_CURVE },
                  },
                }}
                className="mt-5 flex flex-wrap items-center gap-4"
              >
                <SocialRow socials={settings.socials} />
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/[0.08] bg-[#12181F] px-3.5 py-1.5 text-[13.5px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{contactEmail}</span>
                  </a>
                )}
              </motion.div>
            )}

            {/* Optional compact "আমার গল্প" timeline preview (hidden cleanly when empty) */}
            {(settings.storyTimeline?.length ?? 0) > 0 && (
              <motion.div
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.65, ease: EASE_CURVE },
                  },
                }}
                className="mt-6 rounded-[18px] border border-white/[0.06] bg-[#12181F]/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2DD4BF]">
                    {lang === 'bn' ? 'আমার গল্পের ধাপ' : 'JOURNEY MILESTONES'}
                  </p>
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2DD4BF] hover:underline"
                  >
                    <span>{lang === 'bn' ? 'সম্পূর্ণ গল্প' : 'Full Story'}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <ol className="mt-3 space-y-2 border-l border-[#2DD4BF]/30 pl-3.5">
                  {settings.storyTimeline!.slice(0, 3).map((item) => (
                    <li key={item.id} className="relative text-[13.5px]">
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[19px] h-2 w-2 rounded-full bg-[#2DD4BF]"
                      />
                      <span className="font-mono text-[12px] font-bold text-[#E9A426]">
                        {item.year}
                      </span>{' '}
                      <span className="font-medium text-[#F4F1EA]">
                        {lang === 'bn' ? item.titleBn || item.titleEn : item.titleEn || item.titleBn}
                      </span>
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}

            {/* Secondary Outline CTA + /about Story & Media Kit Link */}
            <motion.div
              variants={{
                hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_CURVE },
                },
              }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <a
                href="#contact"
                onClick={handleContactClick}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-7 py-[14px] text-[16px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                {t.about.cta}
              </a>
              <Link
                to="/about"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-white/[0.08] bg-[#12181F] px-5 py-3 text-[15px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:border-[#2DD4BF]/45 hover:bg-[#2DD4BF]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <span>{lang === 'bn' ? 'আমার গল্প ও মিডিয়া কিট' : 'Story & Media Kit'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
