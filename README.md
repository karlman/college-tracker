# College Tracker

Family app for Kylie's college search — campus comparison, per-person ratings, tour
tracking. Replaces the UC Comparison spreadsheet. Runs on Azure Static Web Apps
(Free tier), targets $0/month.

Planning docs and decision log live in Life-Hub: `Projects/college-tracker/`.

## Layout

```
app/   React + Vite front end (PWA — installable on phones)
api/   Azure Functions v4 (Node) — schools, impressions, visits, questions
staticwebapp.config.json   auth + routing (everything locked to role "family")
```

Reference data (`api/src/data/schools.json`) was imported once from the
spreadsheet and ships with the API — only family-entered data hits the database.
Cosmos DB when `COSMOS_CONNECTION_STRING` is set; a local JSON file otherwise
(seeded with Kylie's ratings from the spreadsheet).

## Run locally

```bash
cd app && npm install && cd ../api && npm install && cd ..

# Option A - full SWA emulation (auth included). Needs: npm i -g @azure/static-web-apps-cli azure-functions-core-tools@4
swa start http://localhost:5173 --run "npm --prefix app run dev" --api-location api

# Option B - plain Vite + Functions, mock login
cd api && DEV_USER=dev@local func start      # terminal 1 (or set DEV_USER in local.settings.json)
cd app && npm run dev                        # terminal 2 — proxies /api to :7071
```

With Option A, sign in through the emulator's fake auth screen using one of the
emails in `api/src/data/family.sample.json`. With Option B you're always "Dad".

## Deploy (one-time setup)

1. **GitHub**: create a private repo `college-tracker`, push this folder.
2. **Azure Portal** → Create → Static Web App → Free plan → connect the GitHub
   repo. Build presets: Custom — app location `app`, api location `api`, output
   `dist`. Azure adds the `AZURE_STATIC_WEB_APPS_API_TOKEN` secret and its own
   workflow; delete Azure's generated workflow file and keep
   `.github/workflows/azure-static-web-apps.yml` (same contents, ours is pinned),
   or just let Azure's stand — either works.
3. **Database**: create a Cosmos DB account (NoSQL, **Free tier**). Copy a
   connection string into the SWA's configuration:
   `COSMOS_CONNECTION_STRING = <primary connection string>`. Containers are
   created automatically on first write.
4. **Family roster**: add an app setting `FAMILY_JSON` with the real emails
   (never commit them):
   ```json
   [{"email":"kylie@YOURTENANT","personId":"kylie","name":"Kylie","short":"K","color":"#24405e"},
    {"email":"mom@outlook.com","personId":"mom","name":"Mom","short":"M","color":"#4a7c59"},
    {"email":"karl@YOURTENANT","personId":"dad","name":"Dad","short":"D","color":"#d9a13f"}]
   ```
5. **Invitations**: SWA → Role management → invite each of the three emails with
   role `family` (provider: Microsoft Entra ID). They tap the invite link once,
   sign in with the account they already have, done.
6. **Phones**: open the URL → share sheet → Add to Home Screen. It installs like
   an app.

## Friction test

Mom, in a parking lot at Davis, records her impression in under 30 seconds
without calling Karl. If a change breaks that, the change is wrong.

## Roadmap

- **v1 (now)**: compare + visit tracker + per-person ratings
- **v2 (before Nov 1)**: application pipeline — status per campus, PIQ tracker, deadlines
- **v3 (before March)**: financial comparison once aid offers land
