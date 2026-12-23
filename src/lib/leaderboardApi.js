/**
 * Runner leaderboard client. Talks to the Apps Script in
 * google-apps-script/leaderboard (see its README). Until VITE_LEADERBOARD_SCRIPT_URL
 * is set it falls back to a board kept in this browser, and says so — the
 * caller gets `shared: false` and labels it "this device".
 *
 * POSTs as text/plain on purpose: a "simple request" skips the CORS preflight
 * that Apps Script Web Apps do not answer.
 */
const SCRIPT_URL = import.meta.env.VITE_LEADERBOARD_SCRIPT_URL;
const LOCAL_KEY = 'nexlifie-runner-board';
const TOP_N = 10;

export const LEADERBOARD_SHARED = Boolean(SCRIPT_URL);

const readLocal = () => {
  try {
    const rows = JSON.parse(window.localStorage.getItem(LOCAL_KEY) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
};

const bestPerName = (rows) => {
  const best = new Map();
  rows.forEach((r) => {
    const key = String(r.name).toLowerCase();
    if (!best.has(key) || r.score > best.get(key).score) best.set(key, r);
  });
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, TOP_N);
};

export const cleanName = (raw) =>
  String(raw || '').replace(/[^\w .'-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export async function fetchTop() {
  if (!SCRIPT_URL) return { entries: bestPerName(readLocal()), shared: false };
  try {
    const res = await fetch(`${SCRIPT_URL}?action=top`);
    const data = await res.json();
    if (data.status !== 'success') throw new Error('bad response');
    return { entries: data.entries, shared: true };
  } catch {
    return { entries: bestPerName(readLocal()), shared: false };
  }
}

export async function submitScore({ name, score, stars, level }) {
  const entry = { name: cleanName(name), score, stars, level };
  if (!entry.name) throw new Error('Please enter a name (letters and numbers).');

  if (!SCRIPT_URL) {
    const rows = [...readLocal(), entry];
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(rows.slice(-200)));
    } catch { /* storage blocked */ }
    return { entries: bestPerName(rows), shared: false };
  }

  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'score', ...entry }),
  });
  let data = null;
  try {
    data = await res.json();
  } catch { /* handled below */ }
  if (!res.ok || !data || data.status !== 'success') {
    throw new Error(data?.message || 'Could not save your score. Please try again.');
  }
  return { entries: data.entries, shared: true };
}
