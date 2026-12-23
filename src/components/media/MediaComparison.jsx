import { motion } from 'framer-motion';
import { Check, Minus, X } from 'lucide-react';
import { EASE, fadeUp, staggerParent, staggerItem } from '../../lib/motion';

/* 'yes' | 'partial' | 'no' — keep this honest; a rigged table reads as a rigged table. */
const rows = [
  {
    criterion: 'Strategy written down before spend starts',
    freelancer: 'no',
    agency: 'partial',
    nexlifie: 'yes',
  },
  {
    criterion: 'Marketing, brand, video and social under one team',
    freelancer: 'no',
    agency: 'yes',
    nexlifie: 'yes',
  },
  {
    criterion: 'Reporting tied to leads, not impressions',
    freelancer: 'partial',
    agency: 'partial',
    nexlifie: 'yes',
  },
  {
    criterion: 'Can fix the website too, not just the marketing',
    freelancer: 'no',
    agency: 'no',
    nexlifie: 'yes',
  },
  {
    criterion: 'Turnaround measured in days',
    freelancer: 'partial',
    agency: 'no',
    nexlifie: 'yes',
  },
  {
    criterion: 'One person accountable for the whole result',
    freelancer: 'no',
    agency: 'partial',
    nexlifie: 'yes',
  },
];

const Mark = ({ state, highlight }) => {
  if (state === 'yes') {
    return (
      <span className={`inline-flex w-6 h-6 rounded-full items-center justify-center ${highlight ? 'bg-green-500' : 'bg-white/10'}`}>
        <Check size={13} className={highlight ? 'text-[#111111]' : 'text-white/70'} strokeWidth={3} />
      </span>
    );
  }
  if (state === 'partial') {
    return (
      <span className="inline-flex w-6 h-6 rounded-full items-center justify-center bg-white/[0.06]">
        <Minus size={13} className="text-white/40" strokeWidth={3} />
      </span>
    );
  }
  return (
    <span className="inline-flex w-6 h-6 rounded-full items-center justify-center bg-white/[0.04]">
      <X size={13} className="text-white/25" strokeWidth={3} />
    </span>
  );
};

const columns = [
  {
    key: 'freelancer',
    label: 'Freelancer',
    verdict: 'Cheap — until it is not.',
    note: 'Great for one task. Gets stretched when you need five.',
  },
  {
    key: 'agency',
    label: 'Typical agency',
    verdict: 'Polished — and slow.',
    note: 'Big process, layers of handoffs, and a retainer to match.',
  },
  {
    key: 'nexlifie',
    label: 'Nexlifie Media',
    verdict: 'Senior, fast, accountable.',
    note: 'One team that plans, produces, runs and reports.',
    highlight: true,
  },
];

const points = { yes: 1, partial: 0.5, no: 0 };
const scoreOf = (key) => rows.reduce((sum, r) => sum + points[r[key]], 0);

const ScoreBar = ({ score, highlight }) => (
  <div className="flex gap-1.5" aria-label={`${score} out of ${rows.length}`}>
    {rows.map((_, i) => {
      const fill = Math.max(0, Math.min(1, score - i));
      return (
        <span key={i} className="relative h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: fill }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, delay: 0.3 + i * 0.1, ease: EASE }}
            style={{ transformOrigin: 'left' }}
            className={`absolute inset-0 rounded-full ${highlight ? 'bg-green-500' : 'bg-white/45'}`}
          />
        </span>
      );
    })}
  </div>
);

const MediaComparison = () => (
  <section className="relative overflow-hidden bg-[#111111] text-[#F7F8F6] py-20 md:py-32">
    <div className="pointer-events-none absolute left-1/2 top-[38%] h-[520px] w-[520px] translate-x-[-10%] rounded-full bg-green-500/[0.07] blur-[120px]" />
    <div className="relative mx-auto max-w-[1440px] px-6 md:px-10">
      <motion.div {...fadeUp(0)} className="max-w-3xl mb-14 md:mb-16">
        <div className="flex items-center gap-3 mb-6">
          <span className="w-6 h-[1px] bg-green-500" />
          <span className="text-[11px] font-mono tracking-[0.3em] text-white/40">HONEST COMPARISON</span>
        </div>
        <h2 className="font-heading text-4xl sm:text-5xl md:text-[64px] leading-[1.04] font-semibold tracking-tight mb-6 text-balance">
          <span className="text-white/35 line-through decoration-white/25 decoration-2">Freelancers are cheap.</span>
          <br />
          <span className="text-white/35 line-through decoration-white/25 decoration-2">Agencies are slow.</span>
          <br />
          <span className="text-green-500">We are neither.</span>
        </h2>
        <p className="text-white/50 text-base md:text-lg font-light leading-relaxed max-w-xl">
          Both work for some businesses — we will tell you if yours is one of them.
          Here is the scorecard, marked honestly.
        </p>
      </motion.div>

      <motion.div {...staggerParent(0.12)} className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch">
        {columns.map((c) => {
          const score = scoreOf(c.key);
          return (
            <motion.div
              key={c.key}
              variants={staggerItem}
              whileHover={{ y: -6, transition: { duration: 0.3, ease: EASE } }}
              className={
                c.highlight
                  ? 'relative rounded-3xl p-7 md:p-8 bg-gradient-to-b from-green-500/[0.14] to-white/[0.03] border border-green-500/50 shadow-[0_30px_80px_-30px_rgba(34,197,94,0.45)] lg:-mt-4 lg:mb-0'
                  : 'relative rounded-3xl p-7 md:p-8 bg-white/[0.03] border border-white/10'
              }
            >
              {c.highlight && (
                <span className="absolute -top-3 left-7 rounded-full bg-green-500 px-3 py-1 text-[10px] font-mono font-bold tracking-[0.2em] text-[#111111]">
                  THE DIFFERENCE
                </span>
              )}

              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <p className={`text-xs font-mono tracking-[0.2em] mb-2 ${c.highlight ? 'text-green-500' : 'text-white/40'}`}>
                    {c.label.toUpperCase()}
                  </p>
                  <p className="font-heading text-2xl leading-tight font-semibold">{c.verdict}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`font-heading text-5xl font-black leading-none ${c.highlight ? 'text-green-500' : 'text-white/30'}`}>
                    {Number.isInteger(score) ? score : score.toFixed(1)}
                  </span>
                  <span className="block text-[10px] font-mono tracking-wider text-white/30 mt-1">OF {rows.length}</span>
                </div>
              </div>

              <ScoreBar score={score} highlight={c.highlight} />
              <p className="text-sm text-white/45 leading-relaxed mt-5 mb-6">{c.note}</p>

              <ul className="border-t border-white/10">
                {rows.map((row) => (
                  <li key={row.criterion} className="flex items-center gap-3.5 py-3.5 border-b border-white/[0.07] last:border-b-0">
                    <Mark state={row[c.key]} highlight={c.highlight} />
                    <span className={`text-[14px] leading-snug ${row[c.key] === 'yes' ? 'text-white/80' : 'text-white/40'}`}>
                      {row.criterion}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div {...fadeUp(0.1, 16)} className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-10 text-[11px] font-mono tracking-wider text-white/30">
        <span className="inline-flex items-center gap-2"><Mark state="yes" /> Consistently (1 pt)</span>
        <span className="inline-flex items-center gap-2"><Mark state="partial" /> Depends who you hire (½ pt)</span>
        <span className="inline-flex items-center gap-2"><Mark state="no" /> Rarely (0)</span>
      </motion.div>
    </div>
  </section>
);

export default MediaComparison;
