import { useReducedMotion } from 'framer-motion';

const SKILLS = [
  'React',
  'TypeScript',
  'Firebase',
  'Firestore',
  'Cloudflare Workers',
  'Google AI Studio',
  'Gemini AI',
  'Tailwind CSS',
  'AI Chatbot',
  'Payment Automation',
  'E-commerce',
  'Web Apps',
];

function MarqueeGroup({ ariaHidden = false }: { ariaHidden?: boolean }) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="flex shrink-0 items-center"
    >
      {SKILLS.map((skill) => (
        <div key={skill} className="flex shrink-0 items-center">
          <span className="font-display whitespace-nowrap px-5 text-[15px] font-semibold text-[#9AA7B0]">
            {skill}
          </span>
          <span
            aria-hidden="true"
            className="h-[6px] w-[6px] shrink-0 rounded-full bg-[#2DD4BF]"
          />
        </div>
      ))}
    </div>
  );
}

export function SkillsMarquee() {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <section
        aria-label="Skills and technologies"
        className="w-full border-y border-white/[0.06] bg-[#0D1218] py-[22px]"
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-y-3 px-5">
          {SKILLS.map((skill, index) => (
            <div key={skill} className="flex items-center">
              <span className="font-display whitespace-nowrap px-3 text-[15px] font-semibold text-[#9AA7B0]">
                {skill}
              </span>
              {index < SKILLS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="h-[6px] w-[6px] shrink-0 rounded-full bg-[#2DD4BF]"
                />
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Skills and technologies"
      className="skills-marquee-wrapper relative w-full overflow-hidden border-y border-white/[0.06] bg-[#0D1218] py-[22px]"
    >
      {/* Left & Right 80px edge gradient masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[80px] bg-gradient-to-r from-[#0D1218] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[80px] bg-gradient-to-l from-[#0D1218] to-transparent"
      />

      <div className="skills-marquee-track">
        <MarqueeGroup />
        <MarqueeGroup ariaHidden />
      </div>
    </section>
  );
}
