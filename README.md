# Expenso

Expenso is a simple expense tracker for students and working people in Pakistan.
Users record daily income and expenses in PKR, set a monthly limit, and see
clear graphs for daily, weekly, monthly and yearly spending.

It is a first-semester Data Science project, built as a real, deployable
website. Expenso is a personal record-keeping tool only — it is not a bank or
financial institution, does not hold money, and does not connect to bank
accounts.

## Features

- Public landing page (shareable on WhatsApp and LinkedIn)
- Register / log in with email + password, or Google (via Supabase Auth)
- Student Account and Job Account types with tailored categories
- Add, edit, delete, search and filter income and expenses
- Daily / Weekly / Monthly / Yearly views with totals and graphs
- Monthly limit with an 80% warning and a clear
  "You have crossed your monthly limit" alert
- Balance, savings rate, remaining monthly budget, top category and
  largest expense (no per-day spending forecast)
- **In Your Pocket** balance on Overview: set the amount you have right now
  (e.g. Rs 3,163); every expense deducts from it and income adds to it.
  **Daily expenses** list below it: each day separate, every item with its
  name/category and price, and that day's total in the day header (last 7
  days that have expenses, today on top)
- **Daily Savings** section: add a saving amount + date + note, see
  **Total Savings** prominently (also on Overview), full history and delete.
  Kept separate from expenses, the monthly limit and Udhaar. Adding a saving
  deducts it from In Your Pocket (money kept aside); deleting an entry puts
  it back
- **Udhaar** section: money you gave to someone / took from someone, with
  person name, amount, date and note, mark returned or paid back, and
  pending totals. Pending udhaar affects In Your Pocket — money given
  deducts from the pocket, money taken adds to it, and marking it
  returned/paid back reverses that (settled udhaar has no pocket effect).
  Pocket = opening balance + income − expenses − total savings
  − pending udhaar given + pending udhaar taken
- **Installable PWA**: web app manifest + icons + basic offline app shell
  (service worker), ready to wrap as an Android app (see Play Store below)
- CSV export
- Owner-only Admin dashboard: total users, student/job counts, transaction
  totals, and a users table (name, email, account type, limit, joined date,
  transaction count, total expenses). Passwords are never stored or shown.
- Data is tied to the user's email account in the cloud, so logging in again
  on any device restores everything.

## Tech stack

- **Frontend:** Vite + React + TypeScript (plain CSS, custom SVG graphs)
- **Backend:** Supabase (Postgres database + Auth + Row Level Security)
- **Hosting:** Vercel or Netlify (free tiers work)

## Local setup

Requirements: Node.js 18+ and npm.

```bash
cd expenso-live
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).
If the environment variables are missing, the app shows a setup screen
explaining what to add instead of crashing.

Other commands:

```bash
npm run build      # type-check + production build into dist/
npm run preview    # preview the production build locally
```

## Supabase setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, open **SQL Editor → New query**.
3. Paste the contents of `supabase/migrations/001_init.sql` and click **Run**,
   then do the same with `supabase/migrations/002_wallet_loans.sql`
   (pocket opening balance + private `savings` and `loans` tables; safe to re-run).
   This creates the `profiles` and `transactions` tables, enables Row Level
   Security, adds the signup trigger, and installs the policies that keep each
   user's data private (admins can read user details and totals only).
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
5. Put them in `.env.local` for local development (see `.env.example`).

> Never put the `service_role` key in the frontend or commit it to GitHub.
> The anon key is safe to expose because Row Level Security protects the data.

### Auth settings

In **Authentication → URL Configuration**:

- **Site URL:** your live URL (e.g. `https://expenso.vercel.app`), or
  `http://localhost:5173` while developing.
- **Redirect URLs:** add both your live URL and `http://localhost:5173` so
  email confirmation, password reset and Google sign-in return to the app.

Email confirmation is on by default in Supabase: new users get a confirmation
email and must click the link before logging in. The app tells them this after
registering. You can turn it off in **Authentication → Providers → Email**
("Confirm email") if you prefer instant access for a class demo — but keeping
it on is better for a public site.

## Google sign-in setup

1. In [Google Cloud Console](https://console.cloud.google.com), create a
   project, then go to **APIs & Services → OAuth consent screen** and fill in
   the app name (Expenso) and your email.
2. Go to **APIs & Services → Credentials → Create credentials → OAuth client
   ID**, choose **Web application**.
3. Under **Authorised redirect URIs**, add your Supabase callback URL:

   ```
   https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback
   ```

   (Supabase shows this exact URL in the next step too.)
4. Copy the **Client ID** and **Client secret**.
5. In Supabase, go to **Authentication → Providers → Google**, enable it, and
   paste the Client ID and secret. Save.

Google users who sign up are asked to finish their profile (name, Student/Job
account, monthly limit) the first time they open the app.

## Deploying to Vercel

1. Push this folder to a GitHub repository.
2. In [vercel.com](https://vercel.com), click **Add New → Project** and import
   the repository. Vercel auto-detects Vite; `vercel.json` already handles
   routing.
3. In **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. You will get a public URL like `https://expenso.vercel.app`.
5. Back in Supabase (**Authentication → URL Configuration**), set the Site URL
   and Redirect URLs to your live URL.

Netlify works the same way: import the repo, add the two environment
variables, deploy (`netlify.toml` is included).

## Making yourself the admin

1. Register your own account on the live site first.
2. In the Supabase **SQL Editor**, run (replace the placeholder email with the
   email you registered with):

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-email@example.com';
   ```

3. Sign out and sign in again. An **Admin** page appears in the sidebar /
   bottom navigation, visible only to admin accounts.

There is no admin password in the code. Admin access is a role on your normal
account, checked on the server by Row Level Security. Normal users cannot
promote themselves — a database trigger blocks role changes by non-admins.

## Security and privacy notes

- Passwords are handled only by Supabase Auth (hashed, never visible to the
  app or the admin).
- Row Level Security: users can read/write only their own profile and
  transactions. Admins can read profiles and transaction totals for the admin
  dashboard, but cannot edit other users' records.
- Only the Supabase anon (public) key is used in the browser. No secrets are
  in this repository; `.env.local` is git-ignored.
- Users can export their own data as CSV at any time.

## Project structure

```
expenso-live/
├── index.html
├── public/                  # favicon, robots.txt, manifest.webmanifest,
│                            # sw.js (offline shell), icons/ (PWA icons)
├── src/
│   ├── App.tsx              # landing, auth, dashboard, analytics, admin
│   ├── index.css            # natural green/cream design system
│   ├── main.tsx
│   ├── components/
│   │   └── Charts.tsx       # SVG income/expense, trend, category graphs
│   └── lib/
│       ├── supabase.ts      # Supabase client from env vars
│       ├── types.ts         # types + student/job categories
│       └── utils.ts         # dates, periods, totals, CSV export
├── supabase/
│   └── migrations/
│       └── 001_init.sql     # tables, RLS policies, triggers
│       └── 002_wallet_loans.sql  # pocket balance + daily savings + udhaar/loans
├── .env.example
├── vercel.json
└── netlify.toml
```

## Play Store (Android) — next steps

Expenso is now an installable **PWA** (`public/manifest.webmanifest`, icons in
`public/icons/`, offline app shell in `public/sw.js`, theme colour in
`index.html`). That is the preparation needed to ship it on Google Play as a
**Trusted Web Activity (TWA)** — a thin Android wrapper around the live site,
so the same Supabase backend and accounts keep working with no data
migration. Nothing has been submitted and no account/payment has been made.

When you are ready, the steps are:

1. **Google Play developer account** — register at
   [play.google.com/console](https://play.google.com/console) with your own
   Google account. Google charges a **one-time $25 registration fee**
   (paid by you, once, not per app). Identity verification may be required.
2. **Build a signed Android App Bundle (.aab)** — easiest route is
   [PWABuilder](https://www.pwabuilder.com): enter the live site URL, choose
   the Android/TWA package, and let it generate the signed `.aab` plus the
   signing key. **Keep that signing key file safe** — losing it means you
   cannot update the app. (Alternative: Bubblewrap CLI from Google.)
3. **Digital Asset Links** — PWABuilder/Bubblewrap gives you an
   `assetlinks.json` file; host it on the live site at
   `/.well-known/assetlinks.json` so the app opens full-screen without a
   browser bar.
4. **Privacy policy URL** — Play requires a public privacy-policy page
   (what data is collected: email/account + the expenses users enter, stored
   in Supabase; no bank connection). A simple page on the live site works.
5. **Store listing assets** — app icon (512×512, already in
   `public/icons/icon-512.png`), feature graphic (1024×500), and at least
   2 phone screenshots of the app, plus short/full descriptions and the
   Data safety form in Play Console.
6. **Submit for review** — upload the `.aab` in Play Console, complete the
   content rating and target-audience forms, and send for review. New
   personal developer accounts may also need a closed test with testers
   before production release — Play Console will show the exact requirement.

After that, website updates deploy as usual (Vercel) and the Android app
shows the new version automatically, because it loads the live site; only
wrapper changes (icon, name, permissions) need a new `.aab` upload.
