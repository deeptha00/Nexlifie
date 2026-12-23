import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fadeUp } from '../../lib/motion';
import feedImg from '../../assets/Media/feed.jpg';
import funnelImg from '../../assets/Media/funnel.jpg';
import reelImg from '../../assets/Media/reel.jpg';

/**
 * Three full-width panels that stack over each other as you scroll. Each one
 * carries a purely typographic device for what it describes — a scrolling
 * column of feed, a narrowing funnel, a play button with a progress line.
 * No invented creatives or numbers; copy comes from the real services.
 */

const PANELS = [
  {
    n: '01', word: 'A feed,', service: 'Social Media Management',
    line: 'Active, on-brand and worth following.',
    points: ['Content calendars & publishing', 'Platform-native creative', 'Community management'],
    bg: 5, img: feedImg,
  },
  {
    n: '02', word: 'a funnel,', service: 'Digital Marketing',
    line: 'Judged on enquiries, not impressions.',
    points: ['Performance advertising', 'Full-funnel campaign strategy', 'Performance reporting'],
    bg: 9, img: funnelImg,
  },
  {
    n: '03', word: 'a reel.', service: 'Video Production & AI Videos',
    line: 'Video that sells the thing, not just shows it.',
    points: ['Ads, reels & shorts', 'Shoot, edit and deliver', 'AI video at volume'],
    bg: 13, img: reelImg,
  },
];

const Panel = ({ n, word, service, line, points, bg, img }, i) => (
  <div
    key={n}
    className="sticky rounded-t-[28px] border-t border-[rgb(var(--ink-rgb)/18%)] bg-[var(--panel)] text-[var(--secondary)] shadow-[0_-18px_40px_-20px_rgba(0,0,0,0.5)]"
    style={{ top: `${76 + i * 18}px`, '--panel': `color-mix(in srgb, var(--secondary) ${bg}%, var(--bg-dark))` }}
  >
    <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-10 md:grid-cols-12 md:items-stretch md:gap-10 md:px-10 md:py-12">
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex items-center gap-4 font-mono text-[11px] font-bold tracking-[0.25em]">
          <span className="text-green-500">{n} / 03</span>
          <span className="h-px flex-1 bg-current opacity-20" />
          <span className="opacity-70">{service.toUpperCase()}</span>
        </div>
        <h3 className="my-4 font-heading text-[64px] font-black leading-[0.9] tracking-tighter sm:text-[96px] lg:text-[140px]">
          {word}
        </h3>
        <div>
          <p className="max-w-lg text-xl font-semibold leading-snug md:text-2xl">{line}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {points.map((p) => (
              <li key={p} className="rounded-full border border-[rgb(var(--ink-rgb)/30%)] px-4 py-1.5 text-xs font-medium md:text-sm">
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="h-[240px] overflow-hidden rounded-2xl border border-[rgb(var(--ink-rgb)/15%)] md:col-span-5 md:h-[440px]">
        <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
      </div>
    </div>
  </div>
);

const MediaShowcase = () => (
  <section className="bg-[var(--bg-dark)] pt-20 md:pt-32">
    <div className="mx-auto max-w-[1440px] px-6 md:px-10">
      <motion.div {...fadeUp(0)} className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-16">
        <div>
          <p className="mb-5 font-mono text-[11px] tracking-[0.3em] text-[rgb(var(--ink-rgb)/50%)]">WHAT IT LOOKS LIKE</p>
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-[var(--secondary)] sm:text-5xl md:text-6xl">
            Not a strategy deck.
          </h2>
        </div>
        <p className="max-w-sm text-base leading-relaxed text-[rgb(var(--ink-rgb)/60%)]">
          This is the actual shape of the work — the screens your customers see and the
          dashboard you check on a Monday morning.
        </p>
      </motion.div>
    </div>

    <div>{PANELS.map((p, i) => Panel(p, i))}</div>

    <div className="relative bg-[var(--bg-dark)] pb-20 md:pb-28">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5 border-t border-[rgb(var(--ink-rgb)/15%)] px-6 pt-10 md:px-10">
        <p className="font-heading text-xl font-medium text-[var(--secondary)] md:text-3xl">Which one is your business missing?</p>
        <Link
          to="/contact"
          className="group inline-flex items-center gap-2 bg-green-500 px-7 py-4 text-sm font-bold text-[#0b0b0b] transition-transform hover:-translate-y-0.5"
        >
          Tell us your goal
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  </section>
);

export default MediaShowcase;
