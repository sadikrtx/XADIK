import { motion, useReducedMotion } from 'framer-motion';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function SectionHeader({ eyebrow, title, subtitle }: SectionHeaderProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, ease: EASE_CURVE }}
      className="mx-auto flex flex-col items-center text-center"
    >
      <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
        {eyebrow}
      </span>
      <h2 className="font-display mt-4 text-[clamp(1.9rem,4vw,2.8rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 max-w-[640px] text-[16px] leading-[1.6] text-[#9AA7B0]">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
