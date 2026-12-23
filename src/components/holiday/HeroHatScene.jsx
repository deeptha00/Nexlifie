import { useEffect, useState } from 'react';
import { motion, useAnimate } from 'framer-motion';
import BrandCharacter from '../BrandCharacter';
import HeroSantaHat from './HeroSantaHat';

/**
 * Holiday hero scene: Nick walks in carrying a ladder and the Santa hat, leans
 * the ladder against the "N" (beside the "e"), climbs up, puts the hat on the
 * N, climbs down, waves and walks off with the ladder. The hat stays.
 *
 * Plays every time the hero mounts, on screens md and up, where the heading's
 * line-height, and so the N's geometry, is the same at every size. Phones and
 * reduced-motion visitors get the plain hat drop.
 */

/* Geometry in em of the heading, from the top-left of the N's box (measured in
   Outfit 900 with leading-[0.8]: glyph 0.06-0.70 wide, cap top 0.055, baseline 0.767). */
const BASE = 0.767; // baseline: where feet and the ladder foot stand
const LEAN = -16; // ladder lean in degrees (top tilts left, onto the N)
const LADDER_LEN = 0.74; // reaches from the baseline to the N's top-right corner
const LADDER_X = 0.9; // ladder foot, out over the "e"
const CHAR_W = 0.44; // character width (the rig draws a little narrower than its box)
const START_X = -2.4; // offstage left
const HAND = { dx: 0.11, dy: -0.24 }; // where the carried hat sits, from the feet point
const HAT_CENTER = { x: 0.13, y: -0.073 }; // centre of the hat at rest (matches HeroSantaHat's box)
const WAIST = -0.27; // carried ladder height, from the feet point

const em = (v) => `${v}em`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const canPlay = () =>
  window.matchMedia('(min-width: 768px)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Ladder = () => (
  <svg viewBox="0 0 60 300" className="block w-full h-full overflow-visible" aria-hidden="true">
    {/* rungs */}
    {[30, 72, 114, 156, 198, 240, 282].map((y) => (
      <rect key={y} x="10" y={y - 6} width="40" height="11" rx="4" fill="#B97A43" stroke="#2E2327" strokeWidth="4" />
    ))}
    {/* rails */}
    <rect x="2" y="2" width="14" height="296" rx="6" fill="#D4924F" stroke="#2E2327" strokeWidth="4" />
    <rect x="44" y="2" width="14" height="296" rx="6" fill="#C2803F" stroke="#2E2327" strokeWidth="4" />
    <path d="M7 12 V288" stroke="#F2B57A" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    <path d="M49 12 V288" stroke="#E4A466" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
  </svg>
);

const Scene = () => {
  const [scope, animate] = useAnimate();
  const [anim, setAnim] = useState('walkSide');
  const [flip, setFlip] = useState(false);
  const [charPx, setCharPx] = useState(0);
  const [done, setDone] = useState(false);

  // The rig takes a pixel width, so convert from the heading's font size.
  useEffect(() => {
    const measure = () => setCharPx(parseFloat(getComputedStyle(scope.current).fontSize) * CHAR_W);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [scope]);

  // No run-once guard: React StrictMode (dev) mounts effects twice; the first run is cancelled
  // during its opening wait and the second one plays.
  useEffect(() => {
    let cancelled = false;

    const C = '[data-scene="char"]';
    const L = '[data-scene="ladder"]';
    const H = '[data-scene="hat"]';
    const hatAt = (x, y) => ({ x: em(x + HAND.dx - HAT_CENTER.x), y: em(y + HAND.dy - HAT_CENTER.y) });
    const ladderAt = (x, y) => ({ x: em(x - LADDER_LEN / 2), y: em(y + WAIST) });
    const step = async (fn) => {
      if (cancelled) throw new Error('cancelled');
      await fn();
    };

    const run = async () => {
      const standX = LADDER_X + 0.2;
      const climbH = 0.42;
      const topX = LADDER_X + Math.tan((LEAN * Math.PI) / 180) * climbH;
      const topY = BASE - climbH;

      await step(() => wait(1500)); // let the heading settle in first

      // 1. walk in (side view), carrying both
      setAnim('walkSide');
      const walkIn = { duration: 2.8, ease: 'linear' };
      const fadeIn = { duration: 0.4 };
      await step(() =>
        Promise.all([
          animate(C, { x: em(standX) }, walkIn),
          animate(L, { x: ladderAt(standX, BASE).x }, walkIn),
          animate(H, { x: hatAt(standX, BASE).x }, walkIn),
          animate([C, L, H].join(','), { opacity: 1 }, fadeIn),
        ]),
      );

      // 2. stand the ladder up against the N
      setAnim('idle');
      await step(() => animate(L, { x: em(LADDER_X), y: em(BASE), rotate: LEAN }, { duration: 0.9, ease: [0.3, 1.25, 0.5, 1] }));

      // 3. step onto it and climb
      setAnim('walk');
      const onto = { duration: 0.45, ease: 'easeOut' };
      await step(() => Promise.all([animate(C, { x: em(LADDER_X) }, onto), animate(H, { x: hatAt(LADDER_X, BASE).x }, onto)]));
      const climb = { duration: 1.9, ease: 'easeInOut' };
      await step(() => Promise.all([animate(C, { x: em(topX), y: em(topY) }, climb), animate(H, hatAt(topX, topY), climb)]));

      // 4. put the hat on the N, then a little cheer
      // The rig's point pose points to his left (screen right), so mirror him to point at the N.
      setFlip(true);
      setAnim('point');
      await step(() => animate(H, { x: 0, y: 0, scale: 1, rotate: -8 }, { duration: 0.9, ease: [0.2, 0.9, 0.3, 1.15] }));
      setFlip(false);
      setAnim('cheer');
      await step(() => wait(1100));

      // 5. climb down and wave
      setAnim('walk');
      await step(() => animate(C, { x: em(LADDER_X), y: em(BASE) }, { duration: 1.4, ease: 'easeInOut' }));
      setAnim('wave');
      await step(() => wait(1800));

      // 6. take the ladder and walk off
      setAnim('idle');
      await step(() => animate(L, { ...ladderAt(LADDER_X, BASE), rotate: 90 }, { duration: 0.7, ease: 'easeInOut' }));
      setFlip(true);
      setAnim('walkSide');
      const walkOut = { duration: 2.6, ease: 'linear' };
      await step(() =>
        Promise.all([
          animate(C, { x: em(START_X) }, walkOut),
          animate(L, { x: ladderAt(START_X, BASE).x }, walkOut),
          animate([C, L].join(','), { opacity: 0 }, { duration: 0.5, delay: 2.1 }),
        ]),
      );
      setDone(true);
    };

    run().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [animate]);

  const hatStart = {
    x: em(START_X + HAND.dx - HAT_CENTER.x),
    y: em(BASE + HAND.dy - HAT_CENTER.y),
    scale: 0.4,
    rotate: 14,
    opacity: 0,
  };

  return (
    <span ref={scope} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 w-0 h-0 overflow-visible">
      {!done && (
        <>
          <motion.span
            data-scene="ladder"
            className="absolute left-0 top-0 w-0 h-0"
            style={{ transformOrigin: '0 0' }}
            initial={{ x: em(START_X - LADDER_LEN / 2), y: em(BASE + WAIST), rotate: 90, opacity: 0 }}
          >
            <span className="absolute block" style={{ left: '-0.075em', top: em(-LADDER_LEN), width: '0.15em', height: em(LADDER_LEN) }}>
              <Ladder />
            </span>
          </motion.span>
          <motion.span
            data-scene="char"
            className="absolute left-0 top-0 w-0 h-0"
            initial={{ x: em(START_X), y: em(BASE), opacity: 0 }}
          >
            <span className="absolute block -translate-x-1/2 -translate-y-full">
              {charPx > 0 && <BrandCharacter kind="boy" anim={anim} flip={flip} width={Math.round(charPx)} />}
            </span>
          </motion.span>
        </>
      )}
      <motion.img
        data-scene="hat"
        src="/holiday/santa-hat.svg"
        alt=""
        draggable="false"
        initial={hatStart}
        className="absolute select-none w-[0.66em] max-w-none h-auto left-[-0.2em] top-[-0.37em]"
        style={{ transformOrigin: '50% 50%' }}
      />
    </span>
  );
};

/** Plays the scene when it can, otherwise the plain hat drop. Client-only (rendered after hydration). */
const HeroHatScene = () => {
  const [mode] = useState(() => (canPlay() ? 'scene' : 'static'));
  return mode === 'scene' ? <Scene /> : <HeroSantaHat />;
};

export default HeroHatScene;
