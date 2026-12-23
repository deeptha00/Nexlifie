import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, Clapperboard, Search, Share2, Palette, Target, Users, Video,
} from 'lucide-react';
import { fadeUp } from '../../lib/motion';

/**
 * "Build Your Growth Stack" — the one genuinely interactive tool on the page.
 * A prospect picks the channels their business needs, sees them assemble into
 * one system in real time, and gets a package recommendation with a CTA that
 * carries the selection straight into the contact form (?message=...), so the
 * enquiry that lands in the inbox is already scoped.
 */
const channels = [
  { key: 'Digital Marketing', icon: Target, hint: 'Paid + performance' },
  { key: 'SEO', icon: Search, hint: 'Be found on Google' },
  { key: 'Social Media Management', icon: Share2, hint: 'Show up daily' },
  { key: 'Branding', icon: Palette, hint: 'Look unmistakable' },
  { key: 'Video Production', icon: Clapperboard, hint: 'Shot and edited' },
  { key: 'AI Videos', icon: Video, hint: 'Fast, scalable video' },
  { key: 'Influencer Marketing', icon: Users, hint: 'Borrowed trust' },
];

const presets = [
  { label: 'Local business', picks: ['SEO', 'Social Media Management'] },
  { label: 'New brand launch', picks: ['Branding', 'Video Production', 'Social Media Management', 'Digital Marketing'] },
  { label: 'Scale what works', picks: ['Digital Marketing', 'SEO', 'Social Media Management', 'AI Videos', 'Influencer Marketing'] },
];

const tiers = ['Starter', 'Growth', 'Scale'];
const tierIndex = (count) => (count === 0 ? -1 : count <= 2 ? 0 : count <= 4 ? 1 : 2);

const tierFor = (count) => {
  if (count === 0) return null;
  if (count <= 2) return { name: 'Starter', tagline: 'Get found' };
  if (count <= 4) return { name: 'Growth', tagline: 'Get leads' };
  return { name: 'Scale', tagline: 'Get market share' };
};

const MediaStackBuilder = () => {
  const [selected, setSelected] = useState([]);

  const toggle = (key) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const tier = tierFor(selected.length);

  const contactHref = useMemo(() => {
    if (!selected.length) return '/contact';
    const msg = `I'm interested in: ${selected.join(', ')}. Please send me a plan.`;
    return `/contact?message=${encodeURIComponent(msg)}`;
  }, [selected]);

  return (
    <section id="stack-builder" className="relative overflow-hidden bg-[#111111] text-[#F7F8F6] py-20 md:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 70% 55%, #000, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 70% 55%, #000, transparent)',
        }}
      />
      <div aria-hidden className="pointer-events-none absolute right-[-10%] top-[30%] h-[480px] w-[480px] rounded-full bg-green-500/[0.08] blur-[120px]" />
      <div className="relative mx-auto max-w-[1440px] px-6 md:px-10">
        <motion.div {...fadeUp(0)} className="max-w-2xl mb-12 md:mb-16">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-6 h-[1px] bg-green-500" />
            <span className="text-[11px] font-mono tracking-[0.3em] text-white/40">TRY IT · 30 SECONDS</span>
          </div>
          <h2 className="font-heading text-4xl sm:text-5xl md:text-[64px] leading-[1.04] font-semibold tracking-tight mb-6 text-balance">
            Stack it up.<br />
            <span className="text-green-500">Watch growth build.</span>
          </h2>
          <p className="text-white/50 text-base md:text-lg font-light leading-relaxed max-w-xl">
            Pick what your business needs right now. We'll show you how it comes together —
            and which starting point fits.
          </p>
        </motion.div>

        <motion.div {...fadeUp(0.05)} className="rounded-[28px] border border-white/10 bg-white/[0.025] backdrop-blur-sm overflow-hidden shadow-[0_40px_100px_-40px_rgba(0,0,0,0.8)]">
          <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.03] px-5 py-3.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="ml-3 font-mono text-[11px] tracking-[0.15em] text-white/30">growth-stack.builder</span>
            <button
              type="button"
              onClick={() => setSelected([])}
              disabled={!selected.length}
              className="ml-auto font-mono text-[11px] tracking-[0.15em] text-white/40 hover:text-green-500 disabled:opacity-0 transition"
            >
              RESET
            </button>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Chips */}
          <div className="lg:col-span-7 p-6 md:p-9 lg:border-r border-white/10">
            <div className="mb-7">
              <p className="font-mono text-[10px] tracking-[0.2em] text-white/35 mb-3">01 · QUICK START</p>
              <div className="flex flex-wrap gap-2">
                {presets.map((pr) => {
                  const on = pr.picks.length === selected.length && pr.picks.every((k) => selected.includes(k));
                  return (
                    <button
                      key={pr.label}
                      type="button"
                      onClick={() => setSelected(pr.picks)}
                      className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                        on ? 'border-green-500 bg-green-500 text-[#111111]' : 'border-white/15 text-white/60 hover:border-green-500/60 hover:text-white'
                      }`}
                    >
                      {pr.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-mono text-[10px] tracking-[0.2em] text-white/35 mb-3">02 · OR PICK YOUR OWN</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {channels.map(({ key, icon: Icon, hint }) => {
                const active = selected.includes(key);
                const order = selected.indexOf(key) + 1;
                return (
                  <motion.button
                    key={key}
                    type="button"
                    onClick={() => toggle(key)}
                    aria-pressed={active}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.97 }}
                    className={`group relative flex items-center gap-4 rounded-2xl border p-4 md:p-5 text-left transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 ${
                      active
                        ? 'border-green-500 bg-green-500/[0.12]'
                        : 'border-white/12 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                      active ? 'bg-green-500 text-[#111111]' : 'bg-white/[0.06] text-white/50 group-hover:text-white/80'
                    }`}>
                      <Icon size={19} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-white/90 leading-snug">{key}</span>
                      <span className="block text-xs text-white/40 mt-0.5">{hint}</span>
                    </span>
                    <span className={`absolute right-3.5 top-3.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-mono font-bold transition-all duration-300 ${
                      active ? 'bg-green-500 text-[#111111] scale-100' : 'border border-dashed border-white/20 text-transparent scale-90'
                    }`}>
                      {active ? order : '+'}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <p className="text-[13px] text-white/35 mt-6">
              {selected.length === 0
                ? 'Nothing selected yet — pick at least one channel.'
                : `${selected.length} channel${selected.length > 1 ? 's' : ''} selected.`}
            </p>
          </div>

          {/* Live stack + recommendation */}
          <div className="lg:col-span-5 bg-black/20">
            <div className="p-6 md:p-9 lg:sticky lg:top-24">
              <div className="flex items-center justify-between mb-5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-white/35">03 · YOUR STACK</p>
                <p className="font-mono text-[10px] tracking-[0.2em] text-green-500">{selected.length}/{channels.length} LAYERS</p>
              </div>

              {/* The tower: layers build upward from the base */}
              <div className="relative flex flex-col-reverse gap-1.5 mb-6 rounded-2xl bg-white/[0.02] p-3">
                {channels.map((_, i) => {
                  const key = selected[i];
                  const heat = 0.25 + (i / (channels.length - 1)) * 0.75;
                  return (
                    <div key={i} className="relative h-9">
                      <div className="absolute inset-0 rounded-xl border border-dashed border-white/10" />
                      <AnimatePresence>
                        {key && (
                          <motion.div
                            key={key}
                            initial={{ opacity: 0, y: -28, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                            style={{ backgroundColor: `rgba(34,197,94,${heat * 0.9})` }}
                            className="absolute inset-0 flex items-center gap-3 rounded-xl px-3.5 shadow-[0_8px_24px_-10px_rgba(34,197,94,0.6)]"
                          >
                            <span className="font-mono text-[10px] font-bold text-[#111111]/60">{String(i + 1).padStart(2, '0')}</span>
                            <span className="truncate text-sm font-semibold text-[#111111]">{key}</span>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Starting-point ladder */}
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {tiers.map((t, i) => (
                  <div key={t} className="text-center">
                    <div className={`h-1.5 rounded-full transition-colors duration-500 ${i <= tierIndex(selected.length) ? 'bg-green-500' : 'bg-white/10'}`} />
                    <span className={`mt-2 block text-[10px] font-mono tracking-[0.18em] transition-colors duration-500 ${i === tierIndex(selected.length) ? 'text-green-500' : 'text-white/25'}`}>
                      {t.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-green-500/10 border border-green-500/25 p-4 md:p-5">
                <AnimatePresence mode="wait">
                  {tier ? (
                    <motion.div
                      key={tier.name}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                    >
                      <p className="text-[11px] font-mono tracking-[0.2em] text-green-500 mb-1.5">
                        SUGGESTED STARTING POINT
                      </p>
                      <p className="font-heading text-xl md:text-2xl font-semibold tracking-tight">
                        {tier.name} — {tier.tagline}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.p
                      key="none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-sm text-white/40"
                    >
                      Select a channel to see a suggested starting point.
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to={contactHref}
                className={`group mt-5 inline-flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-sm font-semibold transition-colors ${
                  selected.length
                    ? 'bg-green-500 text-[#111111] hover:bg-green-400'
                    : 'bg-white/[0.06] text-white/40 pointer-events-none'
                }`}
              >
                Get a plan for this mix
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
        </motion.div>
      </div>
    </section>
  );
};

export default MediaStackBuilder;
