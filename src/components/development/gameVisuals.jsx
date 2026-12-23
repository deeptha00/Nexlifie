import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Zap } from 'lucide-react';
import { HurdleSprites, SPRITE_CSS } from './runnerSprites';
import { cleanName, fetchTop, submitScore } from '../../lib/leaderboardApi';
import BrandCharacter from '../BrandCharacter';

/**
 * The games visuals — and the only thing on the site that is actually played.
 *
 * Every other mockup in visuals.jsx is a still of a product. This page sells
 * playable builds, so the screen is one: a real one-button runner with jump,
 * double jump on a spendable energy bar, ramping speed and a leaderboard the
 * player climbs. The whole frame is a <button>, which is what makes Space and
 * Enter work without the page ever installing a global key listener that could
 * fight scrolling.
 *
 * The loop runs only while the frame is on screen, and never starts at all
 * under prefers-reduced-motion — a marketing page should not cost a visitor
 * a rAF loop they cannot see or did not ask for.
 */

/* Unit space: x is % of stage width, y is % of stage height above the ground
   line. Converted to px at render time, because a CSS transform percentage
   resolves against the element's own size rather than its parent's. */
const GROUND = 28;
const PLAYER_X = 16;
const PLAYER_W = 3.4;
const PLAYER_H = 7.5;

const GRAVITY = 260;
const JUMP_V = 106;
const AIR_JUMP_V = 84;
const AIR_JUMP_COST = 34;
const ENERGY_REGEN = 22;

const BASE_SPEED = 42;
const MAX_SPEED = 80;
const OBSTACLE_COUNT = 3;

const GRID_TILE = 34;
const NAME_KEY = 'nexlifie-runner-name';
const COIN_BONUS = 60;
const TURBO_TIME = 4;      // seconds of invincible dash
const TURBO_SPEED = 1.35;
const DRONE_LIFT = 17;     // flying 404s hover here: stay low and they pass over, jump and you clip them
const DRONE_H = 8;
const BODY_H = 12;         // how tall Nick is for air collisions
const LEVEL_DIST = 600; // distance per level
const BEST_KEY = 'nexlifie-runner-best';
const COIN_LIFT = 5; // coin sits this far above the obstacle it rides with

/* Terrain tiles seamlessly: first and last y match, so two copies scrolling
   side by side never show a seam. */
const NEAR_TERRAIN = 'M0,70 L50,44 L100,74 L150,38 L200,66 L250,42 L300,72 L350,48 L400,70';
/* A skyline for the deepest layer: flat-topped towers, seamless like the rest. */
const SKYLINE = 'M0,80 L0,60 L24,60 L24,40 L50,40 L50,66 L80,66 L80,30 L104,30 L104,56 L140,56 L140,44 L170,44 L170,72 L210,72 L210,36 L236,36 L236,58 L280,58 L280,26 L304,26 L304,62 L340,62 L340,48 L372,48 L372,70 L400,70 L400,80';
const GLYPHS = [['</>', 6, 52], ['{ }', 12, 20], ['01', 19, 66], ['=>', 27, 34], ['< />', 33, 58], ['[ ]', 41, 16], ['&&', 48, 46], ['{}', 55, 62], ['//', 62, 26], ['</>', 70, 40], ['01', 77, 18], ['=>', 84, 56], ['{ }', 91, 30]];
const STARS = [[8, 12, 0], [17, 30, 1.2], [29, 9, 0.6], [38, 24, 2], [47, 14, 0.3], [55, 33, 1.6], [63, 8, 0.9], [71, 26, 2.2], [80, 12, 0.4], [88, 30, 1.4], [93, 10, 0.8], [12, 40, 1.9], [34, 38, 0.2], [76, 40, 1.1]];
const FAR_TERRAIN = 'M0,84 L60,62 L120,88 L180,58 L240,82 L300,60 L360,86 L400,84';

/* px aspect of each hurdle (width : height); a stage unit of height is 0.625 of a unit of width on the 16:10 frame */
const HURDLES = [
  { kind: 'bug', aspect: 1.1, min: 11, max: 14 },
  { kind: 'window', aspect: 1.25, min: 10, max: 12 },
  { kind: 'rack', aspect: 0.6, min: 14, max: 17 },
];
const HIT_INSET = 0.18; // hitboxes are a touch smaller than the art, so a near miss feels fair

const newObstacle = (x, level = 1) => {
  /* From level 2 a flying "404" now and then: duck under it by NOT jumping. */
  if (level >= 2 && Math.random() < Math.min(0.18 + level * 0.06, 0.42)) {
    return { x, kind: 'drone', w: 9.4, h: DRONE_H, lift: DRONE_LIFT, item: null, got: false, dead: false, missed: false };
  }
  const t = HURDLES[Math.floor(Math.random() * HURDLES.length)];
  const h = t.min + Math.random() * (t.max - t.min);
  const r = Math.random();
  return {
    x,
    kind: t.kind,
    w: t.aspect * h * 0.625,
    h,
    lift: 0,
    /* a pickup hangs over most hurdles: usually a star, rarely a shield or turbo */
    item: r < 0.06 ? 'shield' : r < 0.11 ? 'turbo' : r < 0.7 ? 'star' : null,
    got: false,
    dead: false,
    missed: false,
  };
};

const freshRun = () => ({
  y: 0,
  vy: 0,
  airJumpUsed: false,
  energy: 100,
  coins: 0,
  combo: 0,
  shield: false,
  turbo: 0,
  level: 1,
  buffer: 0,
  speed: BASE_SPEED,
  dist: 0,
  obstacles: Array.from({ length: OBSTACLE_COUNT }, (_, i) => newObstacle(110 + i * 52)),
});

/* The scrolling row is the inner 200%-wide strip, never the clipping wrapper —
   translating the wrapper would drag its overflow clip along and open a gap. */
const Terrain = ({ innerRef, d, fill, stroke, className }) => (
  <div className={`absolute bottom-0 left-0 w-full overflow-hidden ${className}`} aria-hidden="true">
    <div ref={innerRef} className="flex w-[200%] h-full will-change-transform">
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 400 120" preserveAspectRatio="none" className="w-1/2 h-full shrink-0">
          <path d={`${d} L400,120 L0,120 Z`} fill={fill} />
          <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" />
        </svg>
      ))}
    </div>
  </div>
);

/* A playable one-button runner, wearing the HUD of a real game. */
export const GameScreen = () => {
  const frameRef = useRef(null);
  const inView = useInView(frameRef, { margin: '-12%' });
  const reduce = useReducedMotion();
  const live = inView && !reduce;

  const [status, setStatus] = useState('idle'); // idle | playing | over
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [airborne, setAirborne] = useState(false);
  const [coins, setCoins] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shield, setShield] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [level, setLevel] = useState(1);
  const [gain, setGain] = useState(null);
  const [count, setCount] = useState(0);
  const [record, setRecord] = useState(false);
  const [puff, setPuff] = useState(0);
  const [entries, setEntries] = useState([]);
  const [shared, setShared] = useState(false);
  const [name, setName] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [saveMsg, setSaveMsg] = useState('');
  const [charW, setCharW] = useState(110);

  useEffect(() => {
    let alive = true;
    fetchTop().then((r) => {
      if (alive) {
        setEntries(r.entries);
        setShared(r.shared);
      }
    });
    try {
      setName(window.localStorage.getItem(NAME_KEY) || '');
    } catch { /* ignore */ }
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(BEST_KEY));
      if (saved > 0) {
        bestRef.current = saved;
        setBest(saved);
      }
    } catch { /* storage blocked — best just lives for the session */ }
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const playerRef = useRef(null);
  const shadowRef = useRef(null);
  const energyRef = useRef(null);
  const nearRef = useRef(null);
  const farRef = useRef(null);
  const gridRef = useRef(null);
  const obstacleRefs = useRef([]);
  const coinRefs = useRef([]);
  const skyRef = useRef(null);

  const run = useRef(null);
  if (run.current === null) run.current = freshRun();
  const scroll = useRef({ near: 0, far: 0, grid: 0, sky: 0 });
  const size = useRef({ w: 0, h: 0 });
  const statusRef = useRef('idle');
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const flushRef = useRef(0);
  const bestRef = useRef(0);
  const timers = useRef([]);
  const airRef = useRef(false);

  /* The stage is fluid, so unit→px needs its live measurements. Plain effects
     throughout: this project prerenders, and useLayoutEffect warns on the
     server. Nothing here needs to beat the first paint — every element's
     resting CSS position is already its correct starting position. */
  useEffect(() => {
    const node = frameRef.current;
    if (!node) return undefined;
    const measure = () => {
      size.current = { w: node.clientWidth, h: node.clientHeight };
      /* The runner is a brand character, sized to the stage (rounded so a
         resize does not rebuild the sprite on every pixel). */
      setCharW(Math.max(70, Math.round((node.clientHeight * 0.22) / 10) * 10));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const paint = useCallback(() => {
    const { w, h } = size.current;
    if (!w || !h) return;
    const g = run.current;

    const lift = (g.y / 100) * h;
    if (playerRef.current) {
      playerRef.current.style.transform = `translate3d(0, ${-lift}px, 0)`;
    }
    if (shadowRef.current) {
      const t = Math.min(g.y / 16, 1);
      shadowRef.current.style.transform = `scaleX(${1 - t * 0.55})`;
      shadowRef.current.style.opacity = `${0.55 - t * 0.35}`;
    }
    if (energyRef.current) {
      energyRef.current.style.transform = `scaleX(${Math.max(g.energy, 0) / 100})`;
    }

    g.obstacles.forEach((ob, i) => {
      const node = obstacleRefs.current[i];
      if (!node) return;
      node.style.width = `${(ob.w / 100) * w}px`;
      node.style.height = `${(ob.h / 100) * h}px`;
      node.style.transform = `translate3d(${(ob.x / 100) * w}px, ${-(ob.lift / 100) * h}px, 0)`;
      if (node.dataset.kind !== ob.kind) node.dataset.kind = ob.kind;
      node.style.opacity = statusRef.current === 'idle' || ob.dead ? '0' : '1';

      const coin = coinRefs.current[i];
      if (coin) {
        const size = Math.max(14, w * 0.034);
        const show = ob.item && !ob.got && statusRef.current !== 'idle';
        if (ob.item && coin.dataset.kind !== ob.item) {
          coin.dataset.kind = ob.item;
          coin.textContent = ob.item === 'shield' ? 'S' : ob.item === 'turbo' ? 'T' : 'N';
        }
        coin.style.width = `${size}px`;
        coin.style.height = `${size}px`;
        coin.style.transform = `translate3d(${((ob.x + ob.w / 2) / 100) * w - size / 2}px, ${-((ob.h + COIN_LIFT) / 100) * h}px, 0)`;
        coin.style.opacity = show ? '1' : '0';
      }
    });

    if (nearRef.current) nearRef.current.style.transform = `translate3d(${-scroll.current.near}px, 0, 0)`;
    if (skyRef.current) skyRef.current.style.transform = `translate3d(${-scroll.current.sky}px, 0, 0)`;
    if (farRef.current) farRef.current.style.transform = `translate3d(${-scroll.current.far}px, 0, 0)`;
    if (gridRef.current) gridRef.current.style.transform = `translate3d(${-scroll.current.grid}px, 0, 0)`;
  }, []);

  const endRun = useCallback(() => {
    statusRef.current = 'over';
    setStatus('over');
    const final = Math.floor(run.current.dist);
    setScore(final);
    const isRecord = final > bestRef.current;
    setRecord(isRecord);
    if (isRecord) {
      bestRef.current = final;
      setBest(final);
      try { window.localStorage.setItem(BEST_KEY, String(final)); } catch { /* ignore */ }
    }
  }, []);

  /* One loop drives the world, the player and the score. Idle still scrolls,
     so an unplayed screen is never a frozen one. */
  useEffect(() => {
    if (!live) {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
      return undefined;
    }

    const step = (time) => {
      if (!lastRef.current) lastRef.current = time;
      /* Clamped so a backgrounded tab does not resume with one giant step. */
      const dt = Math.min((time - lastRef.current) / 1000, 0.05);
      lastRef.current = time;

      const g = run.current;
      const playing = statusRef.current === 'playing';
      const worldSpeed = playing ? g.speed * (g.turbo > 0 ? TURBO_SPEED : 1) : BASE_SPEED * 0.45;
      const { w } = size.current;

      if (w) {
        const travel = (worldSpeed / 100) * w * dt;
        scroll.current.near = (scroll.current.near + travel) % 64;
        scroll.current.far = (scroll.current.far + travel * 0.45) % w;
        scroll.current.sky = (scroll.current.sky + travel * 0.2) % w;
        scroll.current.grid = (scroll.current.grid + travel * 0.7) % GRID_TILE;
      }

      let crashed = false;

      if (playing) {
        g.vy -= GRAVITY * dt;
        g.y = Math.max(0, g.y + g.vy * dt);
        if (g.y === 0) {
          g.vy = 0;
          g.airJumpUsed = false;
        }
        if (g.buffer > 0) {
          g.buffer -= dt;
          if (g.y === 0) {
            g.vy = JUMP_V;
            g.buffer = 0;
          }
        }
        const nowAir = g.y > 0;
        if (nowAir !== airRef.current) {
          airRef.current = nowAir;
          setAirborne(nowAir);
          if (!nowAir) setPuff((n) => n + 1);
        }

        g.energy = Math.min(100, g.energy + ENERGY_REGEN * dt);
        g.dist += worldSpeed * dt * (g.turbo > 0 ? 2 : 1);
        if (g.turbo > 0) {
          g.turbo -= dt;
          if (g.turbo <= 0) {
            g.turbo = 0;
            setTurbo(false);
          }
        }
        g.speed = Math.min(MAX_SPEED, BASE_SPEED + g.dist / 90);
        const lv = 1 + Math.floor(g.dist / LEVEL_DIST);
        if (lv !== g.level) {
          g.level = lv;
          setLevel(lv);
        }

        let rightmost = 0;
        g.obstacles.forEach((ob) => {
          rightmost = Math.max(rightmost, ob.x);
        });

        for (let i = 0; i < g.obstacles.length; i += 1) {
          const ob = g.obstacles[i];
          ob.x -= worldSpeed * dt;

          const inset = ob.w * HIT_INSET;
          const overlapsX = ob.x + inset < PLAYER_X + PLAYER_W && ob.x + ob.w - inset > PLAYER_X;
          const hit =
            !ob.dead &&
            overlapsX &&
            (ob.kind === 'drone' ? g.y + BODY_H > ob.lift && g.y < ob.lift + ob.h : g.y < ob.h * 0.88);

          if (ob.item && !ob.got) {
            const cx = ob.x + ob.w / 2;
            const cy = ob.h + COIN_LIFT;
            if (cx > PLAYER_X - 1 && cx < PLAYER_X + PLAYER_W + 2 && g.y <= cy + 2 && g.y + 12 >= cy) {
              ob.got = true;
              if (ob.item === 'turbo') {
                g.turbo = TURBO_TIME;
                setTurbo(true);
                setGain({ n: Math.random(), text: 'TURBO' });
              } else if (ob.item === 'shield') {
                g.shield = true;
                setShield(true);
                setGain({ n: Math.random(), text: 'SHIELD' });
              } else {
                g.coins += 1;
                g.combo += 1;
                const amount = COIN_BONUS * Math.min(g.combo, 5);
                g.dist += amount;
                setCoins(g.coins);
                setCombo(g.combo);
                setGain({ n: Math.random(), text: g.combo > 1 ? `+${amount}  x${g.combo}` : `+${amount}` });
              }
            } else if (ob.item === 'star' && !ob.missed && cx < PLAYER_X - 1) {
              ob.missed = true; // let a star go by and the combo drops
              if (g.combo) {
                g.combo = 0;
                setCombo(0);
              }
            }
          }

          if (hit) {
            if (g.turbo > 0) {
              ob.dead = true; // nothing stops a turbo dash
              g.dist += 25;
              setGain({ n: Math.random(), text: 'SMASH +25' });
            } else if (g.shield) {
              g.shield = false; // the shield pops and takes the bug with it
              ob.dead = true;
              setShield(false);
              setGain({ n: Math.random(), text: 'BLOCKED' });
            } else {
              endRun();
              crashed = true;
              break;
            }
          }

          if (ob.x + ob.w < -8) {
            const gap = 42 + Math.random() * 30;
            const replacement = newObstacle(Math.max(rightmost, 100) + gap, g.level);
            g.obstacles[i] = replacement;
            rightmost = replacement.x;
          }
        }

        if (!crashed) {
          flushRef.current += dt;
          if (flushRef.current > 0.15) {
            flushRef.current = 0;
            setScore(Math.floor(g.dist));
          }
        }
      }

      paint();
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [live, paint, endRun]);

  useEffect(() => {
    paint();
  }, [paint, status]);

  const tap = useCallback(() => {
    if (reduce) return;

    if (statusRef.current === 'playing') {
      const g = run.current;
      if (g.y === 0) {
        g.vy = JUMP_V;
      } else if (!g.airJumpUsed && g.energy >= AIR_JUMP_COST) {
        g.vy = AIR_JUMP_V;
        g.energy -= AIR_JUMP_COST;
        g.airJumpUsed = true;
      } else {
        g.buffer = 0.12; // pressed a hair early: jump the moment we land
      }
      return;
    }

    if (statusRef.current === 'countdown') return;

    run.current = freshRun();
    airRef.current = false;
    setAirborne(false);
    scroll.current = { near: 0, far: 0, grid: 0, sky: 0 };
    flushRef.current = 0;
    setScore(0);
    setCoins(0);
    setCombo(0);
    setShield(false);
    setTurbo(false);
    setLevel(1);
    setGain(null);
    setRecord(false);
    setSaveState('idle');
    setSaveMsg('');

    /* 3 · 2 · 1 — a beat to get ready, so the first bug is never a surprise. */
    statusRef.current = 'countdown';
    setStatus('countdown');
    timers.current.forEach(clearTimeout);
    timers.current = [3, 2, 1].map((n, i) => setTimeout(() => setCount(n), i * 650));
    timers.current.push(
      setTimeout(() => {
        setCount(0);
        statusRef.current = 'playing';
        setStatus('playing');
      }, 3 * 650),
    );
  }, [reduce]);

  /* Real scores. While a run is on, your live score is slotted in so you can see who you are chasing. */
  const running = status === 'playing' || status === 'countdown';
  const board = (running
    ? [...entries.map((e) => ({ ...e, you: false })), { name: 'YOU', score, you: true }]
    : entries.map((e) => ({ ...e, you: saveState === 'saved' && e.score === score && e.name === cleanName(name) }))
  )
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const saveScore = async (e) => {
    e.preventDefault();
    if (saveState === 'saving' || saveState === 'saved') return;
    setSaveState('saving');
    setSaveMsg('');
    try {
      const r = await submitScore({ name, score, stars: coins, level });
      setEntries(r.entries);
      setShared(r.shared);
      setSaveState('saved');
      try { window.localStorage.setItem(NAME_KEY, cleanName(name)); } catch { /* ignore */ }
    } catch (err) {
      setSaveState('error');
      setSaveMsg(err.message || 'Could not save your score.');
    }
  };

  return (
    <div
      ref={frameRef}
      className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#07080A] aspect-[16/10]"
    >
      {/* stage */}
      <div className="absolute inset-0" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-70 transition-[filter] duration-1000"
          style={{
            filter: `hue-rotate(${(level - 1) * 38}deg)`,
            background:
              'radial-gradient(120% 80% at 50% 110%, rgba(34,197,94,0.28) 0%, rgba(34,197,94,0.04) 45%, transparent 70%)',
          }}
        />
        {STARS.map(([x, y, d], i) => (
          <span
            key={i}
            className="absolute h-[2px] w-[2px] animate-pulse rounded-full bg-white/60"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s`, animationDuration: '3s' }}
          />
        ))}
        <style>{SPRITE_CSS}</style>
        {/* drifting code, very faint, deep behind everything */}
        <div className="nx-drift absolute inset-y-0 left-0 flex w-[200%] will-change-transform">
          {[0, 1].map((c) => (
            <div key={c} className="relative h-full w-1/2">
              {GLYPHS.map(([t, x, y]) => (
                <span key={t + x} className="absolute font-mono text-[10px] font-bold text-green-300/[0.09]" style={{ left: `${x}%`, top: `${y * 0.7}%` }}>
                  {t}
                </span>
              ))}
            </div>
          ))}
        </div>
        <span className="absolute right-[24%] top-[14%] h-7 w-7 rounded-full bg-green-100/10 shadow-[0_0_40px_rgba(187,247,208,0.25)]" />

        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to top, black, transparent 75%)',
            WebkitMaskImage: 'linear-gradient(to top, black, transparent 75%)',
          }}
        >
          <div
            ref={gridRef}
            className="absolute -left-12 -right-12 inset-y-0 will-change-transform"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
              backgroundSize: `${GRID_TILE}px ${GRID_TILE}px`,
            }}
          />
        </div>

        <Terrain
          innerRef={skyRef}
          d={SKYLINE}
          fill="#0C110E"
          stroke="rgba(34,197,94,0.12)"
          className="h-[62%]"
        />
        <Terrain
          innerRef={farRef}
          d={FAR_TERRAIN}
          fill="#0A0C0B"
          stroke="rgba(34,197,94,0.18)"
          className="h-2/5"
        />
        {/* the track: a lit platform with lane dashes streaming past */}
        <div
          className="absolute inset-x-0 bottom-0 overflow-hidden border-t border-green-400/60 bg-gradient-to-b from-[#0E1A12] to-[#070A08]"
          style={{ height: `${GROUND}%`, boxShadow: '0 -1px 18px rgba(74,222,128,0.25)' }}
        >
          <div
            ref={nearRef}
            className="absolute inset-y-0 -left-16 will-change-transform"
            style={{
              width: 'calc(100% + 64px)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(74,222,128,0.5) 0 28px, transparent 28px 64px), repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 32px), linear-gradient(rgba(74,222,128,0.12) 1px, transparent 1px)',
              backgroundSize: '64px 3px, 32px 2px, 100% 22px',
              backgroundPosition: '0 38%, 0 68%, 0 0',
              backgroundRepeat: 'repeat-x, repeat-x, repeat',
            }}
          />
        </div>

        {/* obstacles — bugs, in a fixed pool recycled off the left edge — each with the star it guards */}
        {Array.from({ length: OBSTACLE_COUNT }).map((_, i) => (
          <span key={i}>
            <span
              ref={(node) => {
                obstacleRefs.current[i] = node;
              }}
              className="group absolute left-0 opacity-0 will-change-transform"
              style={{ bottom: `${GROUND}%`, filter: 'drop-shadow(0 0 7px rgba(248,113,113,0.45))' }}
            >
              <HurdleSprites />
            </span>
            <span
              ref={(node) => {
                coinRefs.current[i] = node;
              }}
              className="absolute left-0 flex items-center justify-center rounded-full border-2 border-green-300 bg-green-400/25 font-mono text-[9px] font-black text-green-200 opacity-0 shadow-[0_0_14px_rgba(74,222,128,0.7)] will-change-transform data-[kind=shield]:border-sky-300 data-[kind=shield]:bg-sky-400/25 data-[kind=shield]:text-sky-200 data-[kind=shield]:shadow-[0_0_14px_rgba(125,211,252,0.8)] data-[kind=turbo]:border-amber-300 data-[kind=turbo]:bg-amber-400/25 data-[kind=turbo]:text-amber-200 data-[kind=turbo]:shadow-[0_0_14px_rgba(251,191,36,0.8)]"
              style={{ bottom: `${GROUND}%` }}
            >
              N
            </span>
          </span>
        ))}

        {/* the player, and the shadow that sells the jump */}
        <span
          ref={shadowRef}
          className="absolute rounded-full bg-black/70 blur-[1px] will-change-transform"
          style={{ left: `${PLAYER_X}%`, bottom: `${GROUND - 0.6}%`, width: `${PLAYER_W}%`, height: '3px' }}
        />
        <span
          ref={playerRef}
          className="absolute will-change-transform"
          style={{
            left: `${PLAYER_X}%`,
            bottom: `${GROUND}%`,
            width: `${PLAYER_W}%`,
            height: `${PLAYER_H}%`,
          }}
        >
          {turbo && (
            <span
              className="pointer-events-none absolute bottom-[-24%] left-1/2 -translate-x-1/2 animate-pulse rounded-full bg-amber-300/20 blur-xl"
              style={{ width: charW * 1.2, height: charW * 1.6 }}
            />
          )}
          {shield && (
            <span
              className="pointer-events-none absolute bottom-[-24%] left-1/2 -translate-x-1/2 animate-pulse rounded-full border-2 border-sky-300/70 bg-sky-300/10 shadow-[0_0_18px_rgba(125,211,252,0.6)]"
              style={{ width: charW * 0.85, height: charW * 1.55 }}
            />
          )}
          {/* the hitbox stays the small span above; the character is drawn over it */}
          <BrandCharacter
            kind="boy"
            anim={status === 'over' ? 'hitSide' : airborne ? 'jumpSide' : turbo ? 'turboRun' : 'run'}
            outline={false}
            fps={30}
            width={charW}
            className="pointer-events-none absolute bottom-[-22%] left-1/2 -translate-x-1/2"
          />
        </span>

        {/* ground line */}
        <span
          className="absolute left-0 right-0 h-[1px] bg-green-400/25"
          style={{ bottom: `${GROUND}%` }}
        />
      </div>

      {/* pop where the item was caught */}
      <AnimatePresence>
        {status === 'playing' && gain && (
          <motion.span
            key={gain.n}
            initial={{ opacity: 1, y: 0, scale: 0.8 }}
            animate={{ opacity: 0, y: -34, scale: 1.1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`pointer-events-none absolute z-10 whitespace-pre font-mono text-xs font-black ${gain.text === 'SHIELD' || gain.text === 'BLOCKED' ? 'text-sky-300' : gain.text === 'TURBO' || gain.text.startsWith('SMASH') ? 'text-amber-300' : 'text-green-300'}`}
            style={{ left: `${PLAYER_X + 4}%`, bottom: `${GROUND + 18}%` }}
          >
            {gain.text}
          </motion.span>
        )}
      </AnimatePresence>

      {/* level-up banner */}
      {status === 'playing' && level > 1 && (
        <motion.div
          key={level}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: [0, 1, 1, 0], y: [-8, 0, 0, 4] }}
          transition={{ duration: 1.8, times: [0, 0.15, 0.7, 1] }}
          className="pointer-events-none absolute left-1/2 top-[22%] z-10 -translate-x-1/2 text-center"
        >
          <p className="font-mono text-[9px] tracking-[0.3em] text-green-300">LEVEL {level}</p>
          <p className="font-heading text-lg font-bold text-white">Picking up speed</p>
        </motion.div>
      )}
      {status === 'over' && (
        <motion.span
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="pointer-events-none absolute inset-0 z-10 bg-red-500/40"
        />
      )}

      {/* speed lines while the turbo is on */}
      {turbo && (
        <div className="pointer-events-none absolute inset-0 z-[4] overflow-hidden" aria-hidden="true">
          {[22, 34, 47, 58, 69, 78].map((top, i) => (
            <motion.span
              key={top}
              initial={{ x: '110%' }}
              animate={{ x: '-130%' }}
              transition={{ duration: 0.45 + (i % 3) * 0.12, repeat: Infinity, ease: 'linear', delay: i * 0.07 }}
              className="absolute left-0 h-px w-24 bg-gradient-to-r from-transparent via-amber-200/60 to-transparent"
              style={{ top: `${top}%` }}
            />
          ))}
        </div>
      )}

      {/* dust where Nick lands */}
      {puff > 0 && status === 'playing' && (
        <motion.span
          key={puff}
          initial={{ opacity: 0.55, scale: 0.4 }}
          animate={{ opacity: 0, scale: 1.8 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="pointer-events-none absolute z-[5] h-3 w-6 rounded-full bg-green-200/40 blur-[2px]"
          style={{ left: `${PLAYER_X}%`, bottom: `${GROUND - 1}%` }}
        />
      )}

      {/* combo pill */}
      <AnimatePresence>
        {status === 'playing' && combo > 1 && (
          <motion.div
            key="combo"
            initial={{ opacity: 0, y: -6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full border border-green-400/50 bg-green-400/15 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.2em] text-green-300 md:top-4"
          >
            COMBO x{Math.min(combo, 5)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD — score + level progress on the left, stars + best on the right */}
      <div
        className="pointer-events-none absolute left-0 right-0 top-0 z-10 flex items-start justify-between p-3 md:p-4"
        aria-hidden="true"
      >
        <div>
          <p className="font-mono text-[8px] tracking-[0.2em] text-white/40 leading-none mb-1.5">SCORE</p>
          <p className="font-heading text-2xl md:text-3xl font-bold leading-none text-white tabular-nums">
            {score.toLocaleString()}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="font-mono text-[8px] tracking-[0.18em] text-green-400">LV {level}</span>
            <span className="block h-1 w-16 overflow-hidden rounded-full bg-white/10 md:w-24">
              <span
                className="block h-full rounded-full bg-green-400 transition-[width] duration-200"
                style={{ width: `${((score % LEVEL_DIST) / LEVEL_DIST) * 100}%` }}
              />
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-black/65 px-2.5 py-1.5 text-right">
            <p className="font-mono text-[8px] text-white/40 leading-none mb-1">STARS</p>
            <p className="font-mono text-[11px] font-bold text-green-300 leading-none tabular-nums">{coins}</p>
          </div>
          <div className="rounded-lg bg-black/65 px-2.5 py-1.5 text-right">
            <p className="font-mono text-[8px] text-white/40 leading-none mb-1">BEST</p>
            <p className="font-mono text-[11px] font-bold text-green-400 leading-none tabular-nums">
              {best.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* bottom HUD — the air-jump meter (the notch is what one jump costs) and the shield */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 md:bottom-4 md:left-4" aria-hidden="true">
        <div className="flex items-center gap-2">
          <Zap size={11} className="text-green-400" />
          <span className="relative block h-1.5 w-20 rounded-full bg-white/12 md:w-28">
            <span className="absolute inset-0 overflow-hidden rounded-full">
              <span
                ref={energyRef}
                className="block h-full w-full origin-left rounded-full bg-green-400/85 will-change-transform"
              />
            </span>
            <span className="absolute -top-0.5 h-2.5 w-px bg-white/50" style={{ left: `${AIR_JUMP_COST}%` }} />
          </span>
          <span className="font-mono text-[8px] tracking-[0.16em] text-white/40">AIR JUMP</span>
          {turbo && (
            <span className="rounded-full border border-amber-300/60 bg-amber-400/15 px-2 py-0.5 font-mono text-[8px] tracking-[0.16em] text-amber-200">
              TURBO
            </span>
          )}
          {shield && (
            <span className="rounded-full border border-sky-300/60 bg-sky-400/15 px-2 py-0.5 font-mono text-[8px] tracking-[0.16em] text-sky-200">
              SHIELD
            </span>
          )}
        </div>
      </div>

      {/* leaderboard — real scores from real players */}
      <div
        className="hidden sm:block absolute top-1/2 -translate-y-1/2 right-3 md:right-4 w-[124px] md:w-[148px] rounded-xl bg-black/70 border border-white/[0.08] p-2.5 z-10 pointer-events-none"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1.5 mb-2.5">
          <Trophy size={9} className="text-green-400" />
          <span className="font-mono text-[8px] tracking-widest text-white/45">{shared ? 'LEADERBOARD' : 'THIS DEVICE'}</span>
        </div>
        {board.length === 0 ? (
          <p className="font-mono text-[8px] leading-relaxed text-white/35">No scores yet. Be the first on the board.</p>
        ) : (
          board.map((row, i) => (
            <div key={`${row.name}-${row.you ? 'you' : i}`} className="flex items-center gap-1.5 mb-1.5 last:mb-0">
              <span className={`font-mono text-[8px] ${row.you ? 'text-green-400' : 'text-white/30'}`}>{i + 1}</span>
              <span className={`min-w-0 flex-1 truncate font-mono text-[8px] ${row.you ? 'text-green-400' : 'text-white/55'}`}>
                {row.name}
              </span>
              <span className={`font-mono text-[8px] tabular-nums ${row.you ? 'text-green-400' : 'text-white/35'}`}>
                {row.score.toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>

      {/* overlays: start card, countdown, build-failed card */}
      <AnimatePresence mode="wait">
        {status === 'idle' && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pl-[26%] pr-3 sm:pr-[22%]"
          >
            <div className="w-full max-w-[300px] rounded-2xl border border-white/12 bg-[#07080A]/85 p-5 text-center md:max-w-[320px] md:p-6">
              <p className="font-mono text-[9px] tracking-[0.3em] text-green-400 mb-2">NEXLIFIE RUNNER</p>
              <p className="font-heading text-xl font-bold leading-tight text-white md:text-2xl">
                Ship it. Dodge the bugs.
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-left">
                {[
                  ['TAP', 'Jump'],
                  ['TAP x2', 'Double jump'],
                  ['N', 'Star · +60'],
                  ['S', 'Shield'],
                  ['T', 'Turbo dash'],
                  ['404', 'Stay low'],
                ].map(([k, v]) => (
                  <li key={k} className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2 py-1.5">
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[8px] font-bold text-green-300">{k}</span>
                    <span className="text-[10px] text-white/60">{v}</span>
                  </li>
                ))}
              </ul>
              <motion.span
                animate={reduce ? { opacity: 1 } : { scale: [1, 1.04, 1] }}
                transition={reduce ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-green-400 px-5 py-2.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#07080A]"
              >
                {reduce ? 'MOTION DISABLED' : 'TAP TO PLAY'}
              </motion.span>
              <p className="mt-3 font-mono text-[8px] tracking-[0.14em] text-white/30">OR PRESS SPACE</p>
            </div>
          </motion.div>
        )}

        {status === 'countdown' && (
          <motion.div
            key="countdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center"
          >
            <p className="font-mono text-[9px] tracking-[0.3em] text-white/50 mb-2">GET READY</p>
            <motion.p
              key={count}
              initial={{ scale: 1.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="font-heading text-6xl font-black text-green-400 md:text-7xl"
            >
              {count || ' '}
            </motion.p>
          </motion.div>
        )}

        {status === 'over' && (
          <motion.div
            key="over"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center pl-[26%] pr-3 sm:pr-[22%]"
          >
            <div className="pointer-events-auto w-full max-w-[300px] rounded-2xl border border-red-400/30 bg-[#07080A]/92 p-4 text-center md:max-w-[320px] md:p-5">
              <p className="font-mono text-[9px] tracking-[0.3em] text-red-400 mb-1.5">BUILD FAILED · 1 BUG SHIPPED</p>
              <p className="font-heading text-4xl font-black leading-none text-white tabular-nums">
                {score.toLocaleString()}
              </p>
              {record && (
                <p className="mx-auto mt-2 inline-block rounded-full bg-green-400 px-2.5 py-0.5 font-mono text-[8px] font-bold tracking-[0.2em] text-[#07080A]">
                  NEW BEST
                </p>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ['RANK', `#${1 + entries.filter((e) => e.score > score).length}`],
                  ['STARS', coins],
                  ['LEVEL', level],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-white/[0.05] py-1.5">
                    <p className="font-mono text-[8px] tracking-[0.16em] text-white/40">{k}</p>
                    <p className="font-mono text-sm font-bold text-white">{v}</p>
                  </div>
                ))}
              </div>

              {score > 0 && (
                <form onSubmit={saveScore} className="mt-3">
                  {saveState === 'saved' ? (
                    <p className="rounded-lg bg-green-400/10 py-2 font-mono text-[9px] tracking-[0.14em] text-green-300">
                      SAVED TO THE {shared ? 'LEADERBOARD' : 'BOARD ON THIS DEVICE'}
                    </p>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value.slice(0, 16))}
                        placeholder="Your name"
                        maxLength={16}
                        aria-label="Your name for the leaderboard"
                        className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 font-mono text-[11px] text-white placeholder:text-white/30 focus:border-green-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={saveState === 'saving' || !cleanName(name)}
                        className="rounded-lg bg-white px-3 py-2 font-mono text-[9px] font-bold tracking-[0.14em] text-[#07080A] transition-opacity disabled:opacity-40"
                      >
                        {saveState === 'saving' ? 'SAVING' : 'SAVE'}
                      </button>
                    </div>
                  )}
                  {saveState === 'error' && <p className="mt-1.5 font-mono text-[9px] text-red-300">{saveMsg}</p>}
                </form>
              )}

              <button
                type="button"
                onClick={tap}
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-green-400 px-5 py-2.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#07080A] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                TAP TO PLAY AGAIN
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the real call to action — above the play surface so it stays clickable */}
      {status === 'over' && (
        <Link
          to="/contact"
          className="absolute bottom-3 left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-black/70 px-4 py-2 font-mono text-[9px] tracking-[0.16em] text-white/70 transition-colors hover:border-green-400 hover:text-green-300 md:bottom-4"
        >
          WANT A REAL GAME? LET&apos;S BUILD IT <ArrowRight size={11} />
        </Link>
      )}

      {/* The play surface. A real button, so Space and Enter work when it is
          focused and never when it is not. */}
      <button
        type="button"
        onPointerDown={tap}
        onClick={(e) => {
          if (e.detail === 0) tap(); // Space / Enter; pointer taps are handled on press
        }}
        disabled={reduce}
        aria-label={
          status === 'playing' ? 'Jump' : 'Play the runner demo'
        }
        className="absolute inset-0 z-30 w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-400 focus-visible:ring-inset disabled:cursor-default"
        style={{ touchAction: 'manipulation' }}
      />
    </div>
  );
};

/* Multiplayer is a backend problem before it is a gameplay feature. */
const LOBBY_PHASES = [
  ['READY', 'READY', 'PICKING', 'OPEN'],
  ['READY', 'READY', 'READY', 'OPEN'],
  ['READY', 'READY', 'READY', 'READY'],
  ['READY', 'READY', 'READY', 'READY'],
  ['READY', 'READY', 'READY', 'READY'],
];

export const LobbyCard = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '-12%' });
  const reduce = useReducedMotion();
  const live = inView && !reduce;

  const [phase, setPhase] = useState(0);
  const [ping, setPing] = useState(42);

  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => setPhase((p) => (p + 1) % LOBBY_PHASES.length), 1700);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => setPing(38 + Math.floor(Math.random() * 14)), 1200);
    return () => clearInterval(id);
  }, [live]);

  const states = LOBBY_PHASES[phase];
  const countdown = phase >= 2 ? 5 - phase : null;

  return (
    <div ref={ref} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="font-mono text-[10px] tracking-[0.2em] text-white/45">MATCH LOBBY</p>
        <span className="inline-flex items-center gap-1.5">
          <motion.span
            className="w-1.5 h-1.5 rounded-full bg-green-400"
            animate={live ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
            transition={live ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
          />
          <AnimatePresence mode="wait">
            <motion.span
              key={countdown === null ? 'sync' : 'start'}
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 3 }}
              transition={{ duration: 0.2 }}
              className="font-mono text-[9px] text-green-400 tabular-nums"
            >
              {countdown === null ? `SYNCED · ${ping}ms` : `STARTING IN ${countdown}`}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {states.map((state, i) => {
          const isReady = state === 'READY';
          return (
            <motion.div
              key={i}
              animate={{
                borderColor: isReady ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.1)',
                backgroundColor: isReady ? 'rgba(74,222,128,0.07)' : 'rgba(255,255,255,0.02)',
              }}
              transition={{ duration: 0.35 }}
              className="rounded-xl border p-2.5 text-center"
            >
              <motion.span
                animate={{ backgroundColor: isReady ? 'rgba(74,222,128,0.25)' : 'rgba(255,255,255,0.07)' }}
                transition={{ duration: 0.35 }}
                className="block w-6 h-6 rounded-full mx-auto mb-2"
              />
              <p className="font-mono text-[9px] text-white/55 leading-none mb-1">P{i + 1}</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={state}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className={`font-mono text-[7px] leading-none ${isReady ? 'text-green-400' : 'text-white/30'}`}
                >
                  {state}
                </motion.p>
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
