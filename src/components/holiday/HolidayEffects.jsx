import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PartyPopper, Snowflake, TreePine, X } from 'lucide-react';
import Snowfall from './Snowfall';
import { isHolidaySeason, nextNewYear, seasonKey } from '../../lib/season';

const SNOW_KEY = 'nexlifie-snow';
const dismissKey = () => `nexlifie-holiday-card-${seasonKey()}`;

const read = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
};

const countdownParts = (ms) => {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  return {
    d: Math.floor(totalMinutes / 1440),
    h: Math.floor((totalMinutes % 1440) / 60),
    m: totalMinutes % 60,
  };
};

/**
 * HolidayEffects — the seasonal layer: snowfall plus a small greeting card with
 * a New Year countdown. Everything is decided after mount, in the browser: the
 * pages are prerendered at build time, so a date check during SSR would bake
 * in the build date and cause a hydration mismatch.
 */
const HolidayEffects = () => {
  // null until mounted: the server render and first client render must match.
  const [ui, setUi] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const active = ui !== null;
  const snowOn = ui?.snowOn ?? false;
  const cardOpen = ui?.cardOpen ?? false;

  useEffect(() => {
    if (!isHolidaySeason()) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const savedSnow = read(SNOW_KEY);
    // Date and localStorage are browser-only, so they can only be read after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUi({
      snowOn: savedSnow ? savedSnow === 'on' : !reducedMotion,
      cardOpen: read(dismissKey()) !== '1',
    });
  }, []);

  useEffect(() => {
    if (!active || !cardOpen) return undefined;
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, [active, cardOpen]);

  if (!active) return null;

  const toggleSnow = () => {
    write(SNOW_KEY, snowOn ? 'off' : 'on');
    setUi((prev) => ({ ...prev, snowOn: !snowOn }));
  };

  const closeCard = () => {
    write(dismissKey(), '1');
    setUi((prev) => ({ ...prev, cardOpen: false }));
  };

  const isNewYear = now.getMonth() === 0;
  const target = nextNewYear(now);
  const { d, h, m } = countdownParts(target - now);
  const isChristmasWeek = now.getMonth() === 11 && now.getDate() <= 26;

  const title = isNewYear
    ? `Happy New Year ${now.getFullYear()}!`
    : isChristmasWeek
      ? 'Merry Christmas from Nexlifie'
      : "Season's greetings from Nexlifie";
  const shortTitle = isNewYear ? 'Happy New Year!' : isChristmasWeek ? 'Merry Christmas!' : "Season's greetings!";
  const Icon = isNewYear ? PartyPopper : TreePine;

  const snowButtonClass =
    'flex items-center justify-center rounded-full border transition-colors ' +
    (snowOn
      ? 'border-green-500/40 text-green-500 hover:border-green-500'
      : 'border-[rgb(var(--ink-rgb)/15%)] text-[rgb(var(--ink-rgb)/50%)] hover:text-[rgb(var(--ink-rgb))]');

  return (
    <>
      {snowOn && <Snowfall />}

      <AnimatePresence mode="wait">
        {cardOpen ? (
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.4, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 left-4 md:bottom-10 md:left-10 z-[95] max-w-[calc(100vw-7rem)] sm:max-w-sm rounded-2xl border border-[rgb(var(--ink-rgb)/12%)] bg-[var(--header-bg)] backdrop-blur-md shadow-[var(--shadow-soft)] pl-4 pr-2 py-3 flex items-center gap-3"
            role="status"
          >
            <span className="shrink-0 w-9 h-9 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center">
              <Icon size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--secondary)] leading-tight">
                <span className="sm:hidden">{shortTitle}</span>
                <span className="hidden sm:inline">{title}</span>
              </p>
              <p className="text-[11px] font-mono tracking-wide text-[rgb(var(--muted-rgb))] mt-1 whitespace-nowrap">
                {isNewYear ? 'Wishing you a year of growth.' : `${target.getFullYear()} in ${d}d ${h}h ${m}m`}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSnow}
              aria-pressed={snowOn}
              aria-label={snowOn ? 'Turn snow off' : 'Turn snow on'}
              title={snowOn ? 'Turn snow off' : 'Turn snow on'}
              className={`shrink-0 w-8 h-8 ${snowButtonClass}`}
            >
              <Snowflake size={14} />
            </button>
            <button
              type="button"
              onClick={closeCard}
              aria-label="Close greeting"
              className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-[rgb(var(--ink-rgb)/45%)] hover:text-[rgb(var(--ink-rgb))] transition-colors"
            >
              <X size={15} />
            </button>
          </motion.div>
        ) : (
          /* Once the card is closed, keep a small snow switch so it can still be turned off. */
          <motion.button
            key="mini"
            type="button"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={toggleSnow}
            aria-pressed={snowOn}
            aria-label={snowOn ? 'Turn snow off' : 'Turn snow on'}
            title={snowOn ? 'Turn snow off' : 'Turn snow on'}
            className={`fixed bottom-6 left-4 md:bottom-10 md:left-10 z-[95] w-10 h-10 bg-[var(--header-bg)] backdrop-blur-md ${snowButtonClass}`}
          >
            <Snowflake size={16} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};

export default HolidayEffects;
