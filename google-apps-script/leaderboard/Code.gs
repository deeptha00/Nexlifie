/**
 * Nexlifie Runner — leaderboard backend (Google Apps Script).
 *
 * Same pattern as the careers form: no server, no database. Scores live in a
 * Google Sheet, and this Web App is the thin layer between the game and it.
 * See README.md in this folder for deployment.
 *
 *   GET  ?action=top   -> { status: 'success', entries: [{ name, score, stars, level }] }
 *   POST { action: 'score', name, score, stars, level }
 *                      -> { status: 'success', entries: [...] }
 *
 * SETUP: bind this script to a Google Sheet (Extensions > Apps Script, or
 * `clasp create-script --type sheets`), or set a SHEET_ID script property to
 * use another Sheet. The "Scores" tab and its header row are created on the
 * first request.
 */

const SHEET_NAME = 'Scores';
const HEADERS = ['Date', 'Name', 'Score', 'Stars', 'Level'];
const TOP_N = 10;
const MAX_SCORE = 100000; // anything above this is not a real run
const MAX_STARS = 500;
const MAX_LEVEL = 200;
const CACHE_KEY = 'runner_top_v1';

/** Run once from the editor (select "setup" > Run) to authorize the script and create the Scores tab. */
function setup() {
  sheet_();
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'top') return json_({ status: 'success', entries: top_() });
  return json_({ status: 'error', message: 'Unknown action' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action !== 'score') return json_({ status: 'error', message: 'Unknown action' });

    const name = cleanName_(body.name);
    const score = Math.floor(Number(body.score));
    const stars = Math.floor(Number(body.stars)) || 0;
    const level = Math.floor(Number(body.level)) || 1;

    if (!name) return json_({ status: 'error', message: 'Please enter a name (letters and numbers).' });
    if (!(score > 0) || score > MAX_SCORE || stars < 0 || stars > MAX_STARS || level < 1 || level > MAX_LEVEL) {
      return json_({ status: 'error', message: 'That score could not be accepted.' });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const cache = CacheService.getScriptCache();
      const dupKey = 'dup_' + name.toLowerCase() + '_' + score;
      if (!cache.get(dupKey)) {
        sheet_().appendRow([new Date(), name, score, stars, level]);
        cache.put(dupKey, '1', 60); // the same name + score twice within a minute is a double-click
        cache.remove(CACHE_KEY);
      }
    } finally {
      lock.releaseLock();
    }
    return json_({ status: 'success', entries: top_() });
  } catch (err) {
    return json_({ status: 'error', message: 'Something went wrong. Please try again.' });
  }
}

/** Best score per name, highest first. Cached briefly so a busy page is cheap. */
function top_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(CACHE_KEY);
  if (hit) return JSON.parse(hit);

  const rows = sheet_().getDataRange().getValues().slice(1);
  const best = {};
  rows.forEach(function (r) {
    const name = String(r[1]);
    const score = Number(r[2]);
    const key = name.toLowerCase();
    if (!best[key] || score > best[key].score) {
      best[key] = { name: name, score: score, stars: Number(r[3]) || 0, level: Number(r[4]) || 1 };
    }
  });
  const entries = Object.keys(best)
    .map(function (k) { return best[k]; })
    .sort(function (a, b) { return b.score - a.score; })
    .slice(0, TOP_N);

  cache.put(CACHE_KEY, JSON.stringify(entries), 30);
  return entries;
}

/** Letters, numbers, spaces and . _ - ' only; 1-16 characters. No markup ever gets stored. */
function cleanName_(raw) {
  const name = String(raw || '')
    .replace(/[^\w .'\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return name;
}

function sheet_() {
  // A SHEET_ID script property wins; otherwise use the Sheet this script is bound to.
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
