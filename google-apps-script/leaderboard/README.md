# Runner leaderboard — Google Apps Script backend

Powers the live leaderboard in the game on `/services/gaming-applications`.
Same idea as the careers form: scores go into a Google Sheet through a small
Apps Script Web App. No server, no database.

**Live deployment:** the Sheet is *Nexlifie Runner — Scores* in the owner's
Google Drive, with this script bound to it. The site reads the Web App URL from
`VITE_LEADERBOARD_SCRIPT_URL` (set in `.env` locally and in the Vercel project).

### Updating the script

With [clasp](https://github.com/google/clasp) (`npm i -g @google/clasp`, then
`clasp login`; the Apps Script API must be on at
script.google.com/home/usersettings). `.clasp.json` links this folder to the
script and is git-ignored, so on a new machine run `clasp clone <scriptId>` here
first (the script ID is in the editor URL).

```
clasp push
clasp redeploy <deploymentId> --description "..."   # keeps the same /exec URL
```

`clasp deployments` lists the deployment ID. Without clasp, paste `Code.gs` into
the editor and use **Deploy → Manage deployments → Edit → New version**.

### Setting it up from scratch

1. Create a Google Sheet, then **Extensions → Apps Script**, and paste in
   [`Code.gs`](./Code.gs) and [`appsscript.json`](./appsscript.json) (show the
   manifest via Project Settings → *Show "appsscript.json"*). Or
   `clasp create-script --type sheets --title "..."` and `clasp push`.
   A script that is not bound to a Sheet can instead set a `SHEET_ID` script
   property.
2. In the editor, select **setup** and click **Run** once, and allow access
   (Advanced → Go to … (unsafe) on the unverified-app screen). This authorizes
   the script and creates the **Scores** tab.
3. **Deploy → New deployment → Web app**, *Execute as:* Me, *Who has access:*
   Anyone (`appsscript.json` already sets this). Copy the `/exec` URL.
4. Set it as `VITE_LEADERBOARD_SCRIPT_URL` in `.env` and in the Vercel project's
   environment variables, then rebuild or redeploy: Vite reads env vars at
   build time.

Until step 4 is done the game still works: the leaderboard is then kept in the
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
