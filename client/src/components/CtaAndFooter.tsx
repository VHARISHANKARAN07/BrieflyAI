import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { BrieflyLogo } from './Navbar';

export function CtaAndFooter() {
  return (
    <>
      <section
        id="about"
        className="relative overflow-hidden bg-[#171B3A] py-20 sm:py-24"
      >
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#7965FF]/40 to-[#55D6E8]/35 blur-[110px]"
        />

        {/* Subtle floating particles */}
        <motion.span
          aria-hidden="true"
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-[18%] top-16 h-2 w-2 rounded-full bg-[#55D6E8]/60"
        />
        <motion.span
          aria-hidden="true"
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute right-[20%] bottom-16 h-2.5 w-2.5 rounded-full bg-[#B6A9FF]/60"
        />

        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Clarity Starts Here.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-[#B6A9FF]/85 sm:text-lg">
            Stop spending time reading everything. Start understanding what matters.
          </p>
          <div className="mt-8">
            <a
              href="#dashboard"
              className="btn-gradient inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-sm font-semibold text-white shadow-xl shadow-[#7965FF]/40"
            >
              <span>Try Briefly Now</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#0B1020] py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrieflyLogo />
            <p className="mt-2.5 text-sm text-[#8991A8]">
              Understand more. Read less.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#B6A9FF]/85">
            <a href="#home" className="transition-colors hover:text-white">
              Home
            </a>
            <a href="#features" className="transition-colors hover:text-white">
              Features
            </a>
            <a href="#about" className="transition-colors hover:text-white">
              About
            </a>
            <a
              href="mailto:hello@briefly.ai"
              className="transition-colors hover:text-white"
            >
              Contact
            </a>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 px-4 pt-6 text-xs text-[#8991A8] sm:px-6 lg:px-8">
          Copyright © 2026 Briefly. All rights reserved.
        </div>
      </footer>
    </>
  );
}
