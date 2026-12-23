# Runner leaderboard — Google Apps Script backend

Powers the live leaderboard in the game on `/services/gaming-applications`.
Same idea as the careers form: scores go into a Google Sheet through a small
Apps Script Web App. No server, no database.

1. Create an empty Google Sheet (e.g. **Nexlifie Runner — Scores**) and copy
   its ID from the URL (`.../spreadsheets/d/<ID>/edit`). Keep it private.
2. Go to [script.google.com](https://script.google.com) → **New project**,
   paste in [`Code.gs`](./Code.gs).
3. **Project Settings → Script properties** → add `SHEET_ID` = the ID from step 1.
4. **Deploy → New deployment → Web app** — *Execute as:* Me, *Who has access:*
   Anyone. Authorize, then copy the Web app URL (`.../exec`).
5. Add it to `.env` (and to the Vercel project's environment variables):

   ```
   VITE_LEADERBOARD_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
   ```

   Rebuild / restart the dev server — Vite reads env vars at build time.

Until step 5 is done the game still works: the leaderboard is then kept in the
visitor's own browser and labelled **THIS DEVICE** instead of **LEADERBOARD**.

## Notes

- After editing `Code.gs`, create a **new deployment version** for it to go live.
- Only each name's best score is shown (top 10). Remove a row from the Sheet to
  remove a score or a name you do not want on the board; the board refreshes
  within about 30 seconds (it is briefly cached).
- Names are reduced to letters, numbers, spaces and `. _ - '`, max 16 characters.
- Scores are sanity-checked (positive, under 100,000) and double-clicks are
  de-duplicated. The game runs in the visitor's browser, so a determined person
  can still send a fake score — treat the board as a bit of fun, not a contest
  with prizes.
