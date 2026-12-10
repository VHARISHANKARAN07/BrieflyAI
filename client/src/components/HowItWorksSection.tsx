import { motion } from 'framer-motion';
import { Cpu, FileCheck2, UploadCloud } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Upload or Paste',
    description: 'Add your text, email, or document.',
    icon: UploadCloud,
  },
  {
    number: '02',
    title: 'AI Analysis',
    description: 'Briefly processes the content and identifies important information.',
    icon: Cpu,
  },
  {
    number: '03',
    title: 'Get Your Summary',
    description: 'Receive a concise summary and key insights.',
    icon: FileCheck2,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative bg-gradient-to-b from-[#0B1020] to-[#171B3A] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#55D6E8]/35 bg-[#55D6E8]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#55D6E8]">
            Workflow
          </span>
          <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            How It Works
          </h2>
          <p className="mt-3 text-base text-[#8991A8]">
            Three simple steps from raw document to crystal-clear understanding.
          </p>
        </div>

        <div className="relative mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Glowing connector line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-0.5 bg-gradient-to-r from-[#7965FF] via-[#B6A9FF] to-[#55D6E8] opacity-60 md:block"
          />

          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: index * 0.1 }}
                className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.04] p-7 text-center backdrop-blur-md"
              >
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#7965FF]/40 bg-[#0B1020] text-[#55D6E8] shadow-lg shadow-[#7965FF]/25">
                  <Icon className="h-7 w-7" />
                </div>

                <span className="mt-5 font-heading text-xs font-bold tracking-widest text-[#B6A9FF]">
                  {step.number} — STEP
                </span>
                <h3 className="mt-2 font-heading text-xl font-bold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8991A8]">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
