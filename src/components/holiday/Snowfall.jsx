import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

/* Flakes are drawn from small pre-rendered sprites (drawImage is far cheaper
   per frame than building gradients or paths 150 times a frame). */

/** A soft, fuzzy flake: bright core fading out, like out-of-focus snow. */
const makeSoftSprite = (rgb) => {
  const size = 32;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.85)`);
  grad.addColorStop(0.7, `rgba(${rgb}, 0.25)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
};

/** A six-armed ice crystal with side branches and a faint glow. */
const makeCrystalSprite = (rgb) => {
  const size = 64;
  const r = size * 0.4;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  g.strokeStyle = `rgba(${rgb}, 1)`;
  g.lineWidth = size * 0.05;
  g.lineCap = 'round';
  g.shadowColor = `rgba(${rgb}, 0.9)`;
  g.shadowBlur = size * 0.08;
  for (let i = 0; i < 6; i += 1) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    // Two pairs of branches along each arm, the outer pair shorter.
    for (const [at, len] of [[0.45, 0.28], [0.72, 0.18]]) {
      g.moveTo(0, -r * at);
      g.lineTo(-r * len, -r * (at + len));
      g.moveTo(0, -r * at);
      g.lineTo(r * len, -r * (at + len));
    }
    g.stroke();
    g.rotate(Math.PI / 3);
  }
  return c;
};

/**
 * Snowfall: a full-screen canvas of drifting snow. Mostly soft flakes at three
 * depths (small, faint and slow in the distance; large and quicker up close),
 * with some crystal snowflakes that turn slowly as they fall, and a gentle
 * wind that shifts over time.
 *
 * pointer-events-none, so it never blocks a click. Sits just above the sticky
 * header (z-100): underneath it, the header's backdrop blur would have to be
 * recomputed every frame as the flakes move. Pauses while the tab is
 * hidden, scales the flake count to the screen, and caps the pixel ratio to
 * stay cheap on phones. White on the dark theme; soft blue-grey on the light
 * theme, where white would disappear against the page.
 */
const Snowfall = () => {
  const canvasRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rgb = theme === 'dark' ? '255, 255, 255' : '150, 178, 196';
    const soft = makeSoftSprite(rgb);
    const crystal = makeCrystalSprite(rgb);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes = [];
    let raf = 0;
    let time = 0;

    const makeFlake = (anywhere) => {
      const isCrystal = Math.random() < 0.18;
      // depth 0 = far away, 1 = close to the viewer.
      const depth = Math.random() ** 1.6;
      const size = isCrystal ? 9 + depth * 13 : 2.5 + depth * 7;
      return {
        isCrystal,
        size,
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -size,
        speed: 0.3 + depth * 1.1 + Math.random() * 0.25,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.006 + Math.random() * 0.012,
        swayAmount: 0.3 + depth * 0.6,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.02,
        alpha: isCrystal ? 0.55 + depth * 0.4 : 0.35 + depth * 0.55,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      // fixed inset-0 already sizes it to the viewport; a px size would be scaled again by the
      // large-screen page zoom (see index.html).
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      const target = Math.min(140, Math.round((width * height) / 12500));
      if (flakes.length < target) {
        flakes = flakes.concat(Array.from({ length: target - flakes.length }, () => makeFlake(true)));
      } else {
        flakes.length = target;
      }
    };

    const tick = () => {
      time += 1;
      // Slow, shifting breeze shared by every flake.
      const wind = Math.sin(time * 0.0025) * 0.35 + Math.sin(time * 0.0009) * 0.25;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.sway += f.swaySpeed;
        f.y += f.speed;
        f.x += Math.sin(f.sway) * f.swayAmount + wind * (f.speed * 0.6);
        if (f.y > height + f.size) Object.assign(f, makeFlake(false));
        if (f.x > width + f.size) f.x = -f.size;
        else if (f.x < -f.size) f.x = width + f.size;

        ctx.globalAlpha = f.alpha;
        if (f.isCrystal) {
          f.rotation += f.spin;
          const cos = Math.cos(f.rotation) * dpr;
          const sin = Math.sin(f.rotation) * dpr;
          ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
          ctx.drawImage(crystal, -f.size / 2, -f.size / 2, f.size, f.size);
        } else {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(soft, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [theme]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[101]" />;
};

export default Snowfall;
