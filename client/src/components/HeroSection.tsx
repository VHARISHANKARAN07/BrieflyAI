import { motion } from 'framer-motion';
import { ArrowRight, Clock, FileText, ListChecks, Sparkles, Star } from 'lucide-react';

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-[#0B1020] via-[#111630] to-[#171B3A] pb-20 pt-14 sm:pb-28 sm:pt-20"
    >
      {/* Slowly moving gradient orbs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 30, -15, 0], y: [0, -25, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#7965FF]/25 blur-[110px]"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -35, 20, 0], y: [0, 25, -20, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 right-0 h-[420px] w-[420px] rounded-full bg-[#55D6E8]/20 blur-[120px]"
      />

      {/* Subtle floating background icons */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-[8%] top-24 hidden text-[#B6A9FF]/20 lg:block"
      >
        <FileText className="h-9 w-9" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 14, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute bottom-20 left-[46%] hidden text-[#55D6E8]/20 lg:block"
      >
        <Sparkles className="h-8 w-8" />
      </motion.div>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="lg:col-span-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#7965FF]/40 bg-[#7965FF]/15 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-[#B6A9FF]">
            ✦ AI-POWERED TEXT SUMMARIZATION
          </span>

          <h1 className="mt-6 font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your Words, <span className="gradient-text">Simplified.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#B6A9FF]/85 sm:text-lg">
            Turn lengthy documents, messages, and emails into clear, meaningful summaries.
            Save time and focus on what truly matters.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#dashboard"
              className="btn-gradient inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#7965FF]/35"
            >
              <span>Start Summarizing</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-[#B6A9FF]/40 hover:bg-white/10"
            >
              Explore Features
            </a>
          </div>

          <p className="mt-7 flex items-center gap-2 text-xs font-medium tracking-wide text-[#8991A8] sm:text-sm">
            <span className="inline-block h-2 w-2 rounded-full bg-[#55D6E8]" />
            Less clutter. Clearer thinking. Better productivity.
          </p>
        </motion.div>

        {/* Right Column — Floating UI Composition */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: 'easeOut' }}
          className="relative lg:col-span-6"
        >
          <div className="relative mx-auto max-w-lg py-6">
            {/* Ambient glow behind composition */}
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-3xl bg-gradient-to-tr from-[#7965FF]/30 via-transparent to-[#55D6E8]/25 blur-2xl"
            />

            {/* Background Glass Document Card */}
            <div className="relative rounded-3xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7965FF]/25 text-[#B6A9FF]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold text-white/90">
                    Q4_Strategy_Report.pdf
                  </span>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#B6A9FF]">
                  1,420 words
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#8991A8]">
                <p className="line-clamp-4">
                  Across European markets in Q4, enterprise adoption grew 34% year-over-year,
                  driven by automated document workflows and team collaboration. Leadership
                  requested budget approval by Friday, December 18 to expand infrastructure
                  capacity across three regional hubs...
                </p>
                <div className="h-2 w-4/5 rounded-full bg-white/10" />
                <div className="h-2 w-3/5 rounded-full bg-white/10" />
              </div>
            </div>

            {/* Circular AI Sparkle Connector */}
            <motion.div
              animate={{ scale: [1, 1.07, 1] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-20 -my-4 ml-8 flex h-12 w-12 items-center justify-center rounded-full border border-[#55D6E8]/50 bg-gradient-to-br from-[#7965FF] to-[#55D6E8] text-white shadow-lg shadow-[#7965FF]/50"
            >
              <Sparkles className="h-5 w-5" />
            </motion.div>

            {/* Foreground Floating Summary Card */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 ml-4 rounded-3xl border border-[#B6A9FF]/30 bg-[#171B3A]/90 p-5 backdrop-blur-xl shadow-2xl shadow-black/40 sm:ml-10"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#55D6E8]">
                  ✦ Briefly Summary
                </span>
                <span className="rounded-full bg-[#7965FF]/25 px-2.5 py-0.5 text-[11px] font-medium text-[#B6A9FF]">
                  92% shorter
                </span>
              </div>

              <ul className="mt-3.5 space-y-2 text-xs text-white/90">
                <li className="flex items-start gap-2">
                  <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#55D6E8] text-[#55D6E8]" />
                  <span>
                    Enterprise adoption rose <strong className="text-[#55D6E8]">34% YoY</strong>{' '}
                    in Q4 across European markets.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#B6A9FF] text-[#B6A9FF]" />
                  <span>
                    Action item: Approve capacity budget by{' '}
                    <strong className="text-[#B6A9FF]">Dec 18</strong>.
                  </span>
                </li>
              </ul>
            </motion.div>

            {/* Floating Labels */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-2 top-3 hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#171B3A]/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md sm:inline-flex"
            >
              <ListChecks className="h-3.5 w-3.5 text-[#55D6E8]" />
              <span>Key Insights</span>
            </motion.div>

            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-3 bottom-12 hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#171B3A]/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md sm:inline-flex"
            >
              <Clock className="h-3.5 w-3.5 text-[#B6A9FF]" />
              <span>Time Saved</span>
            </motion.div>

            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-1 right-6 hidden items-center gap-1.5 rounded-full border border-[#7965FF]/35 bg-[#7965FF]/20 px-3 py-1.5 text-xs font-medium text-[#B6A9FF] shadow-lg backdrop-blur-md sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#55D6E8]" />
              <span>Important Points</span>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
