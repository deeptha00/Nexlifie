import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import BrandCharacter from '../BrandCharacter';
import { fadeUp, staggerParent, staggerItem } from '../../lib/motion';

const pains = [
  {
    leak: 'Content with no path',
    pain: 'You post every week and nothing converts.',
    fix: 'Content with no strategy behind it fills a feed, not a pipeline. We plan the path from post to enquiry first.',
  },
  {
    leak: 'Untracked leads',
    pain: "You can't say where your last ten leads came from.",
    fix: 'We report on what each channel brought in, so you know which spend to keep and which to kill.',
  },
  {
    leak: 'Reports nobody reads',
    pain: 'Your agency sends reports you can act on — never.',
    fix: 'Ours open with what changed, what it cost, and what we are doing differently next month. In plain language.',
  },
  {
    leak: 'No one owns the result',
    pain: 'Four freelancers own four pieces. Nobody owns the result.',
    fix: 'One team, one strategy, one person accountable for the number at the bottom of the report.',
  },
];

/* hole positions on the tank (y), alternating sides */
const HOLES = [
  { y: 205, side: 'l' },
  { y: 255, side: 'r' },
  { y: 305, side: 'l' },
  { y: 355, side: 'r' },
];

const Tank = ({ active, plugged, onPick, onPlug }) => {
  const n = plugged.filter(Boolean).length;
  const leaks = 4 - n;
  const lift = 50 - n * 20; // liquid surface rises with every leak plugged
  return (
    <svg viewBox="0 0 360 470" className="w-full max-w-[420px]" role="img" aria-label={`A budget tank with ${leaks} leaks still open`}>
      <defs>
        <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22c55e" stopOpacity=".95" />
          <stop offset="1" stopColor="#14532d" stopOpacity=".9" />
        </linearGradient>
        <clipPath id="tankClip"><rect x="110" y="70" width="140" height="350" rx="22" /></clipPath>
      </defs>
      <text x="180" y="42" textAnchor="middle" fontSize="11" fontFamily="monospace" letterSpacing="4" fill="rgba(255,255,255,.45)">YOUR BUDGET</text>
      <g clipPath="url(#tankClip)">
        <rect x="110" y="70" width="140" height="350" fill="rgba(255,255,255,.04)" />
        <g style={{ transform: `translateY(${lift}px)`, transition: 'transform 1.2s cubic-bezier(.22,1,.36,1)' }}>
          <g className="pp-wave">
            <path d="M60 120 q 30 -14 60 0 t 60 0 t 60 0 t 60 0 t 60 0 V470 H60Z" fill="url(#liq)" />
          </g>
        </g>
        {n === 4 && (
          <text x="180" y="250" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" letterSpacing="3" fill="#052e16">ALL PLUGGED</text>
        )}
      </g>
      <rect x="110" y="70" width="140" height="350" rx="22" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="3" />

      {HOLES.map((h, i) => {
        const x = h.side === 'l' ? 110 : 250;
        const dir = h.side === 'l' ? -1 : 1;
        const done = plugged[i];
        const hot = active === i && !done;
        return (
          <g key={i} onMouseEnter={() => onPick(i)} onClick={() => onPlug(i)} style={{ cursor: 'pointer' }}>
            {!done && (
              <>
                <path d={`M${x} ${h.y} q ${dir * 26} 2 ${dir * 36} 40`} fill="none" stroke="#f87171" strokeWidth="5" strokeLinecap="round" opacity=".85" />
                {[0, 1, 2].map((d) => (
                  <g key={d} className="pp-drip" style={{ animationDelay: `${d * 0.5 + i * 0.18}s` }}>
                    <circle cx={x + dir * 38} cy={h.y + 40} r="7" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
                    <circle cx={x + dir * 38} cy={h.y + 40} r="3.5" fill="none" stroke="#b45309" strokeWidth="1.2" />
                  </g>
                ))}
              </>
            )}
            <circle cx={x} cy={h.y} r={done ? 15 : hot ? 14 : 10} fill={done ? '#22c55e' : '#0a0d0b'} stroke={done ? '#bbf7d0' : hot ? '#fca5a5' : '#f87171'} strokeWidth="3" style={{ transition: 'all .3s' }} />
            {done && <path d={`M${x - 6} ${h.y} l4 5 l8 -10`} fill="none" stroke="#052e16" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}
            <text x={x + dir * 62} y={h.y - 8} textAnchor={h.side === 'l' ? 'end' : 'start'} fontSize="13" fontFamily="monospace" fontWeight="700" fill={done ? '#22c55e' : 'rgba(255,255,255,.6)'}>
              0{i + 1}
            </text>
          </g>
        );
      })}
      {/* puddle of wasted budget shrinks as leaks close */}
      <ellipse cx="180" cy="448" rx={30 + leaks * 28} ry={4 + leaks * 1.6} fill="rgba(248,113,113,.22)" style={{ transition: 'all 1s' }} />
    </svg>
  );
};

const MediaPainPoints = () => {
  const [active, setActive] = useState(0);
  const [plugged, setPlugged] = useState([false, false, false, false]);
  const [cheer, setCheer] = useState(false);
  const count = plugged.filter(Boolean).length;
  const allDone = count === 4;
  const timer = useRef();

  const plug = (i) => {
    setActive(i);
    if (plugged[i]) return;
    setPlugged((p) => p.map((v, k) => (k === i ? true : v)));
    setCheer(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCheer(false), 2200);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <section className="bg-[#111111] text-[#F7F8F6] py-20 md:py-28 overflow-hidden">
      <style>{`
        @keyframes pp-fall { 0% { transform: translateY(-4px); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(80px); opacity: 0 } }
        @keyframes pp-slide { to { transform: translateX(-120px) } }
        .pp-drip { animation: pp-fall 1.5s ease-in infinite; }
        .pp-wave { animation: pp-slide 4s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .pp-drip, .pp-wave { animation: none; } }
      `}</style>
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <motion.div {...fadeUp(0)} className="mb-12 flex items-end justify-between gap-8 md:mb-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-6 h-[1px] bg-green-500" />
              <span className="text-[11px] font-mono tracking-[0.3em] text-white/40">SOUND FAMILIAR?</span>
            </div>
            <h2 className="font-heading text-4xl sm:text-5xl md:text-[56px] leading-[1.08] font-semibold tracking-tight text-balance">
              Most marketing budgets<br />
              <span className="text-red-400">leak</span> in the same four places.
            </h2>
            <p className="mt-5 text-white/45 text-sm md:text-base">Tap each leak to plug it — see if you can save the whole budget.</p>
          </div>
          <div className="pointer-events-none -mb-4 hidden shrink-0 items-end md:flex">
            <BrandCharacter kind="boy" anim={cheer || allDone ? 'cheer' : 'facepalm'} width={150} className="w-[150px]" />
            {allDone && <BrandCharacter kind="girl" outfit="marketing" anim="megaphone" width={150} className="w-[150px]" />}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <motion.div {...fadeUp(0.1)} className="hidden lg:flex lg:col-span-5 flex-col items-center gap-5">
            <Tank active={active} plugged={plugged} onPick={setActive} onPlug={plug} />
            <div className="flex items-center gap-3" aria-live="polite">
              {plugged.map((p, i) => (
                <span key={i} className={`h-2 w-10 rounded-full transition-colors duration-500 ${p ? 'bg-green-500' : 'bg-red-400/40'}`} />
              ))}
              <span className="font-mono text-xs tracking-widest text-white/50">{count}/4 PLUGGED</span>
            </div>
          </motion.div>

          <motion.div {...staggerParent(0.08)} className="lg:col-span-7 flex flex-col gap-3">
            {pains.map((p, i) => {
              const done = plugged[i];
              const open = done;
              return (
                <motion.button
                  type="button"
                  key={p.pain}
                  variants={staggerItem}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => plug(i)}
                  className={`relative overflow-hidden text-left rounded-2xl border p-5 md:p-6 transition-all duration-500 ${
                    done ? 'border-green-500/60 bg-green-500/[0.07]' : active === i ? 'border-red-400/60 bg-red-400/[0.06] -translate-x-1' : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span className={`font-mono text-sm font-bold pt-1 transition-colors ${done ? 'text-green-400' : 'text-red-400'}`}>0{i + 1}</span>
                    <div className="flex-1">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-[0.18em] uppercase transition-colors ${done ? 'bg-green-500/15 text-green-400' : 'bg-red-400/10 text-red-300'}`}>
                          {done ? 'Plugged' : 'Leaking'} · {p.leak}
                        </span>
                        {!done && (
                          <span className="font-mono text-[10px] tracking-widest text-white/35 ">TAP TO PLUG</span>
                        )}
                      </div>
                      <p className="font-heading text-lg md:text-2xl font-medium leading-snug">&ldquo;{p.pain}&rdquo;</p>
                      <div className={`grid transition-all duration-500 ${open ? 'grid-rows-[1fr] opacity-100 mt-4' : 'grid-rows-[0fr] opacity-0 mt-0'}`}>
                        <div className="overflow-hidden">
                          <p className="flex items-start gap-2.5 text-sm md:text-[15px] text-white/60 leading-relaxed">
                            <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                            {p.fix}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.button>
              );
            })}

            <div className={`grid transition-all duration-700 ${allDone ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0'}`}>
              <div className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-green-500 p-5 text-[#0b0b0b] md:p-6">
                  <p className="font-heading text-lg font-semibold md:text-xl">Budget saved. That is what one accountable team looks like.</p>
                  <Link to="/contact" className="group inline-flex items-center gap-2 rounded-xl bg-[#0b0b0b] px-5 py-3 text-sm font-semibold text-white">
                    Plug yours
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default MediaPainPoints;
