/**
 * Holiday season window — the festive layer turns itself on and off by date,
 * in the visitor's own timezone, so nobody has to remember to remove it.
 * Active from 15 December to 7 January inclusive.
 *
 * Add ?holiday=1 to any URL to preview it outside the season (and ?holiday=0
 * to hide it inside the season).
 */
export const isHolidaySeason = (now = new Date()) => {
  if (typeof window !== 'undefined') {
    const forced = new URLSearchParams(window.location.search).get('holiday');
    if (forced === '1') return true;
    if (forced === '0') return false;
  }
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 7);
};

/** Midnight on the coming 1 January, local time. */
export const nextNewYear = (now = new Date()) => new Date(now.getFullYear() + 1, 0, 1);

/** Identifies the current season, e.g. "2026-27", so a dismissal lasts only one season. */
export const seasonKey = (now = new Date()) => {
  const startYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  return `${startYear}-${String(startYear + 1).slice(2)}`;
};
