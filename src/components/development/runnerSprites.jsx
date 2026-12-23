/**
 * Hand-drawn hurdles for the runner. Every sprite fills its box (the game sizes
 * the box from the hitbox) and is shown by the parent's data-kind attribute, so
 * one pooled DOM node can be a bug, an error window, a smoking server or a
 * flying 404 without React ever re-rendering it mid-run.
 */
/* literal class names, so Tailwind can see them */
const SHOW = {
  bug: 'hidden h-full w-full group-data-[kind=bug]:block',
  window: 'hidden h-full w-full group-data-[kind=window]:block',
  rack: 'hidden h-full w-full group-data-[kind=rack]:block',
  drone: 'hidden h-full w-full group-data-[kind=drone]:block',
};
const show = (kind) => SHOW[kind];

export const SPRITE_CSS = `
@keyframes nx-legs { 0%,100% { transform: rotate(-9deg) } 50% { transform: rotate(9deg) } }
@keyframes nx-blink { 0%,100% { opacity: 1 } 50% { opacity: .15 } }
@keyframes nx-spin { 0%,100% { transform: scaleX(1) } 50% { transform: scaleX(.2) } }
@keyframes nx-smoke { 0% { transform: translateY(0); opacity: .7 } 100% { transform: translateY(-9px); opacity: 0 } }
@keyframes nx-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2px) } }
.nx-drift { animation: nx-drift 60s linear infinite }
@keyframes nx-drift { to { transform: translateX(-50%) } }
.nx-legs { transform-box: fill-box; transform-origin: 50% 0; animation: nx-legs .28s ease-in-out infinite }
.nx-legs-b { animation-delay: .14s }
.nx-blink { animation: nx-blink 1s steps(2, end) infinite }
.nx-blink-b { animation-delay: .5s }
.nx-spin { transform-box: fill-box; transform-origin: 50% 50%; animation: nx-spin .12s linear infinite }
.nx-smoke { animation: nx-smoke 1.1s ease-out infinite }
.nx-bob { animation: nx-bob .9s ease-in-out infinite }
`;

const Bug = () => (
  <svg viewBox="0 0 44 40" className={show('bug')} preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#7f1d1d" strokeWidth="2" strokeLinecap="round">
      <line className="nx-legs" x1="10" y1="26" x2="2" y2="34" />
      <line className="nx-legs nx-legs-b" x1="12" y1="31" x2="5" y2="39" />
      <line className="nx-legs nx-legs-b" x1="34" y1="26" x2="42" y2="34" />
      <line className="nx-legs" x1="32" y1="31" x2="39" y2="39" />
      <line x1="16" y1="9" x2="11" y2="2" />
      <line x1="28" y1="9" x2="33" y2="2" />
    </g>
    <circle cx="10.5" cy="2" r="2" fill="#fca5a5" />
    <circle cx="33.5" cy="2" r="2" fill="#fca5a5" />
    <ellipse cx="22" cy="25" rx="15" ry="13" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
    <path d="M22 12 V38" stroke="#7f1d1d" strokeWidth="1.6" />
    <circle cx="15" cy="23" r="2.3" fill="#7f1d1d" />
    <circle cx="29" cy="30" r="2.6" fill="#7f1d1d" />
    <circle cx="16" cy="31" r="1.8" fill="#7f1d1d" />
    <ellipse cx="22" cy="14" rx="9" ry="7.5" fill="#f87171" stroke="#7f1d1d" strokeWidth="2" />
    <circle cx="18.5" cy="13" r="3" fill="#fff" />
    <circle cx="25.5" cy="13" r="3" fill="#fff" />
    <circle cx="19.2" cy="13.5" r="1.4" fill="#111" />
    <circle cx="24.8" cy="13.5" r="1.4" fill="#111" />
    <path d="M17 18.5 Q22 22 27 18.5" fill="none" stroke="#7f1d1d" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const ErrorWindow = () => (
  <svg viewBox="0 0 50 40" className={show('window')} preserveAspectRatio="none" aria-hidden="true">
    <rect x="2" y="2" width="46" height="36" rx="4" fill="#111827" stroke="#f87171" strokeWidth="2" />
    <path d="M2 6 a4 4 0 0 1 4 -4 H44 a4 4 0 0 1 4 4 V11 H2 Z" fill="#ef4444" />
    <circle cx="8" cy="6.5" r="1.6" fill="#fecaca" />
    <circle cx="14" cy="6.5" r="1.6" fill="#fecaca" />
    <circle cx="20" cy="6.5" r="1.6" fill="#fecaca" />
    <path d="M25 16 L35 33 H15 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M25 21 V27" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="25" cy="30.2" r="1.3" fill="#78350f" />
    <rect x="6" y="18" width="9" height="2" rx="1" fill="#f8717155" />
    <rect x="6" y="23" width="6" height="2" rx="1" fill="#f8717155" />
    <rect x="37" y="18" width="7" height="2" rx="1" fill="#f8717155" />
  </svg>
);

const ServerRack = () => (
  <svg viewBox="0 0 28 46" className={show('rack')} preserveAspectRatio="none" aria-hidden="true">
    <circle className="nx-smoke" cx="10" cy="5" r="3" fill="#9ca3af" />
    <circle className="nx-smoke nx-blink-b" cx="18" cy="5" r="2.2" fill="#d1d5db" />
    <rect x="2" y="9" width="24" height="35" rx="3" fill="#111827" stroke="#f87171" strokeWidth="2" />
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(0 ${i * 11})`}>
        <rect x="5" y="12" width="18" height="8" rx="1.5" fill="#1f2937" stroke="#4b5563" strokeWidth="1" />
        <circle className={i === 1 ? 'nx-blink nx-blink-b' : 'nx-blink'} cx="8.5" cy="16" r="1.6" fill="#ef4444" />
        <rect x="12" y="14" width="9" height="1.4" rx=".7" fill="#6b7280" />
        <rect x="12" y="17" width="6" height="1.4" rx=".7" fill="#6b7280" />
      </g>
    ))}
    <path d="M15 9 L11 17 H15 L12 25" fill="none" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="nx-blink" />
  </svg>
);

const Drone = () => (
  <svg viewBox="0 0 64 34" className={show('drone')} preserveAspectRatio="none" aria-hidden="true">
    <g className="nx-bob">
      <line x1="32" y1="6" x2="32" y2="12" stroke="#92400e" strokeWidth="2" />
      <ellipse className="nx-spin" cx="32" cy="5" rx="22" ry="2.2" fill="#fde68a" />
      <rect x="9" y="12" width="46" height="17" rx="8.5" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
      <rect x="15" y="15" width="34" height="11" rx="4" fill="#111827" />
      <text x="32" y="23.6" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#fbbf24" className="nx-blink">404</text>
      <path d="M16 29 L12 33 M48 29 L52 33" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
    </g>
  </svg>
);

export const HurdleSprites = () => (
  <>
    <Bug />
    <ErrorWindow />
    <ServerRack />
    <Drone />
  </>
);
