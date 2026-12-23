import { isHolidaySeason } from '../../lib/season';

const COLORS = ['#22c55e', '#16a34a', '#E5484D', '#F5C542', '#FFFFFF', '#86efac'];

/**
 * A one-off confetti burst, fired when an enquiry is sent during the holiday
 * season. Draws on a temporary full-screen canvas that removes itself when the
 * last piece has fallen off screen (about 3 seconds). Does nothing outside the
 * season or for visitors who prefer reduced motion.
 */
export function holidayConfetti() {
  if (typeof window === 'undefined' || !isHolidaySeason()) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  // Above the enquiry popup (z-200) so the burst shows over the success message.
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:250';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  // Two cannons from the lower corners, angled in toward the middle.
  const pieces = [];
  const fire = (x, angle) => {
    for (let i = 0; i < 70; i += 1) {
      const a = angle + (Math.random() - 0.5) * 0.9;
      const speed = 9 + Math.random() * 9;
      pieces.push({
        x,
        y: height * 0.85,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        round: Math.random() < 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.3,
        tilt: Math.random() * Math.PI * 2,
      });
    }
  };
  fire(width * 0.1, -Math.PI / 2 + 0.55);
  fire(width * 0.9, -Math.PI / 2 - 0.55);

  const start = performance.now();
  const tick = (now) => {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.32; // gravity
      p.vx *= 0.985; // air drag
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.spin;
      p.tilt += 0.12;
      if (p.y > height + 20) continue;
      alive += 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.h / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Squash the width as it "flips", which reads as a paper piece tumbling.
        ctx.scale(Math.cos(p.tilt), 1);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (alive > 0 && now - start < 6000) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}
