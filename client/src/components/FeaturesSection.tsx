import { motion } from 'framer-motion';
import {
  CheckSquare,
  FileSearch,
  FileText,
  ListChecks,
  Mail,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Smart Text Summarization',
    description: 'Convert lengthy text into concise summaries.',
  },
  {
    icon: FileText,
    title: 'PDF Summarization',
    description: 'Extract important information from PDF documents.',
  },
  {
    icon: Mail,
    title: 'Email Summarization',
    description: 'Understand lengthy email conversations quickly.',
  },
  {
    icon: ListChecks,
    title: 'Key Point Extraction',
    description: 'Identify the most important information.',
  },
  {
    icon: FileSearch,
    title: 'Important Information Detection',
    description: 'Highlight names, dates, deadlines, and essential details.',
  },
  {
    icon: CheckSquare,
    title: 'Action Item Identification',
    description: 'Organize tasks and next steps found in the content.',
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative overflow-hidden bg-[#0B1020] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-72 w-[600px] -translate-x-1/2 rounded-full bg-[#7965FF]/15 blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7965FF]/35 bg-[#7965FF]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#B6A9FF]">
            Capabilities
          </span>
          <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Everything You Need to Read Smarter
          </h2>
          <p className="mt-3 text-base text-[#8991A8]">
            Purpose-built tools for students, researchers, and busy teams.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                whileHover={{ y: -5 }}
                className="group rounded-2xl border border-white/10 bg-[#171B3A]/60 p-6 backdrop-blur-md transition-all duration-300 hover:border-[#7965FF]/50 hover:shadow-xl hover:shadow-[#7965FF]/15"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7965FF] to-[#55D6E8] text-white shadow-lg shadow-[#7965FF]/30">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-heading text-lg font-bold text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8991A8]">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
