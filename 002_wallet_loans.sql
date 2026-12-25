-- Expenso — wallet / pocket balance + daily savings + udhaar (loans)
-- Run in Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Idempotent: safe to run more than once.

create extension if not exists "pgcrypto";

-- Pocket balance = opening_balance + all income - all expenses
-- - total daily savings kept aside.
-- The app sets opening_balance so the pocket shows the amount the user
-- says they have right now (e.g. Rs 3,163); later expenses and savings
-- deduct and income adds automatically. Deleting a saving entry puts
-- that amount back into the pocket. Can be negative after adjustment.
alter table public.profiles
  add column if not exists opening_balance numeric not null default 0;

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  direction text not null check (direction in ('lent', 'borrowed')),
  person_name text not null check (char_length(trim(person_name)) > 0),
  amount numeric not null check (amount > 0),
  loan_date date not null default current_date,
  note text,
  status text not null default 'pending' check (status in ('pending', 'settled')),
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists loans_user_status_idx
  on public.loans (user_id, status, loan_date desc);

alter table public.loans enable row level security;

revoke all on public.loans from anon;
grant select, insert, update, delete on public.loans to authenticated;

-- Loans are private: each user can only see/change their own rows.
-- (No admin read here on purpose — udhaar is personal.)
drop policy if exists "loans_select_own" on public.loans;
create policy "loans_select_own"
  on public.loans for select
  using (user_id = auth.uid());

drop policy if exists "loans_insert_own" on public.loans;
create policy "loans_insert_own"
  on public.loans for insert
  with check (user_id = auth.uid());

drop policy if exists "loans_update_own" on public.loans;
create policy "loans_update_own"
  on public.loans for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "loans_delete_own" on public.loans;
create policy "loans_delete_own"
  on public.loans for delete
  using (user_id = auth.uid());

-- Reuse the updated_at trigger function from 001_init.sql.
drop trigger if exists loans_set_updated_at on public.loans;
create trigger loans_set_updated_at
  before update on public.loans
  for each row execute function public.set_updated_at();

-- Daily Savings: money kept aside each day. Separate from expenses,
-- the monthly limit and udhaar/loans. The app deducts total savings
-- from In Your Pocket (see pocket formula above).
create table if not exists public.savings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount numeric not null check (amount > 0),
  saving_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists savings_user_date_idx
  on public.savings (user_id, saving_date desc);

alter table public.savings enable row level security;

revoke all on public.savings from anon;
grant select, insert, update, delete on public.savings to authenticated;

-- Savings are private: each user can only see/change their own rows.
-- (No admin read here on purpose — savings are personal.)
drop policy if exists "savings_select_own" on public.savings;
create policy "savings_select_own"
  on public.savings for select
  using (user_id = auth.uid());

drop policy if exists "savings_insert_own" on public.savings;
create policy "savings_insert_own"
  on public.savings for insert
  with check (user_id = auth.uid());

drop policy if exists "savings_update_own" on public.savings;
create policy "savings_update_own"
  on public.savings for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "savings_delete_own" on public.savings;
create policy "savings_delete_own"
  on public.savings for delete
  using (user_id = auth.uid());

drop trigger if exists savings_set_updated_at on public.savings;
create trigger savings_set_updated_at
  before update on public.savings
  for each row execute function public.set_updated_at();
