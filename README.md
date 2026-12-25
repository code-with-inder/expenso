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
- Balance, savings rate, remaining budget, safe daily spending,
  top category, largest expense, average daily spending, month-end forecast
- **In Your Pocket** balance on Overview: set the amount you have right now
  (e.g. Rs 3,163); every expense deducts from it and income adds to it
- **Daily Savings** section: add a saving amount + date + note, see
  **Total Savings** prominently (also on Overview), full history and delete.
  Kept separate from expenses, the monthly limit and Udhaar. Adding a saving
  deducts it from In Your Pocket (money kept aside); deleting an entry puts
  it back. Pocket = opening balance + income − expenses − total savings
- **Udhaar** section: money you gave to someone / took from someone, with
  person name, amount, date and note, mark returned or paid back, and
  pending totals (kept separate from pocket/expenses)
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
├── public/                  # favicon, robots.txt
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

## Future: Android app

The same Supabase backend can power a future Android app (for example with
React Native / Expo, or by wrapping this web app). Users would log in with the
same email and see the same data, because everything already lives in the
cloud database — no data migration needed.
