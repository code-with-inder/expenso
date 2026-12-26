import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import {
  categoriesFor,
  categoryMeta,
  type AccountType,
  type Loan,
  type LoanDirection,
  type Page,
  type Period,
  type Profile,
  type Saving,
  type Transaction,
  type TransactionType,
} from './lib/types';
import {
  addDays,
  bucketsFor,
  categoryBreakdown,
  downloadCSV,
  formatPKR,
  inRange,
  parseISODate,
  rangeFor,
  shiftAnchor,
  toISODate,
  totalsFor,
} from './lib/utils';
import { CategoryBreakdown, IncomeExpenseChart, SpendingTrendChart } from './components/Charts';

type AuthView = 'landing' | 'login' | 'register' | 'forgot' | 'reset';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
        <rect width="64" height="64" rx="14" fill="#174c3a" />
        <path d="M20 18h24v7H28v6h14v7H28v8h16v7H20z" fill="#f7f3e8" />
        <circle cx="47" cy="47" r="6" fill="#c47b58" />
      </svg>
      Expenso
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Setup screen shown until Supabase env vars are configured           */
/* ------------------------------------------------------------------ */

function SetupScreen() {
  return (
    <main className="setup-page">
      <div className="setup-card">
        <Logo />
        <h1>Almost ready — connect Supabase</h1>
        <p>
          Expenso needs a Supabase project for secure login and cloud data, so your expenses come back whenever you
          sign in with the same email. Add these two environment variables, then restart or redeploy:
        </p>
        <pre>{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key`}</pre>
        <ol>
          <li>Create a free project at supabase.com.</li>
          <li>
            Run <code>supabase/migrations/001_init.sql</code> in the Supabase SQL Editor.
          </li>
          <li>
            Copy the Project URL and anon public key from <strong>Project Settings → API</strong> into{' '}
            <code>.env.local</code> (local) or your Vercel/Netlify environment variables (live).
          </li>
        </ol>
        <p className="muted">Full step-by-step instructions are in README.md. Never use the service_role key here.</p>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Public landing page                                                 */
/* ------------------------------------------------------------------ */

function Landing({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  return (
    <div className="landing">
      <header className="site-header">
        <Logo />
        <nav className="site-nav" aria-label="Main">
          <a href="#features">Features</a>
          <a href="#students">Students</a>
          <a href="#job">Working people</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={onLogin}>
            Log in
          </button>
          <button className="btn btn-primary" onClick={onRegister}>
            Create free account
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Expense tracker · PKR</p>
          <h1>Know where your money goes, every single day.</h1>
          <p className="hero-text">
            Expenso helps students and working people record daily expenses, set a monthly limit, and see clear graphs
            of their spending — today, this week, this month, and this year.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-large" onClick={onRegister}>
              Start tracking free
            </button>
            <button className="btn btn-outline btn-large" onClick={onLogin}>
              I already have an account
            </button>
          </div>
          <ul className="hero-points">
            <li>Your data is saved to your email account, not just your device</li>
            <li>Student Account and Job Account options</li>
            <li>Monthly limit alerts before you overspend</li>
          </ul>
        </div>

        <div className="preview" aria-label="Preview of the Expenso dashboard">
          <div className="preview-top">
            <span>Overview</span>
            <span className="preview-period">Monthly</span>
          </div>
          <div className="preview-cards">
            <div>
              <small>Balance</small>
              <strong>Rs 18,450</strong>
            </div>
            <div>
              <small>Income</small>
              <strong className="text-green">Rs 30,000</strong>
            </div>
            <div>
              <small>Expenses</small>
              <strong className="text-clay">Rs 11,550</strong>
            </div>
          </div>
          <div className="preview-limit">
            <div className="preview-limit-row">
              <span>Monthly limit</span>
              <span>Rs 11,550 of Rs 20,000</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: '58%' }} />
            </div>
          </div>
          <div className="preview-bars" aria-hidden="true">
            {[38, 55, 42, 70, 50, 82, 64].map((height, i) => (
              <span key={i} style={{ height: `${height}%` }} />
            ))}
          </div>
          <ul className="preview-list">
            <li>
              <span>University canteen</span>
              <strong>- Rs 450</strong>
            </li>
            <li>
              <span>Bus fare</span>
              <strong>- Rs 200</strong>
            </li>
            <li>
              <span>Pocket money</span>
              <strong className="text-green">+ Rs 10,000</strong>
            </li>
          </ul>
        </div>
      </section>

      <section id="features" className="section">
        <h2>Everything you need to stay in control</h2>
        <div className="feature-grid">
          {[
            ['Daily, weekly, monthly, yearly', 'See exactly how much you spent today, this week, this month and this year.'],
            ['Monthly limit alerts', 'Set your limit once. Expenso warns you at 80% and tells you clearly when you cross it.'],
            ['Clear graphs', 'Income vs expenses, category breakdown and daily spending trends at a glance.'],
            ['Saved to your account', 'Log in with the same email on any device and your full history is right there.'],
            ['Fast entry', 'Add an expense in seconds with categories made for student and job life.'],
            ['Export your data', 'Download your transactions as a CSV file whenever you want.'],
          ].map(([title, text]) => (
            <article key={title} className="feature-card">
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section audience">
        <article id="students" className="audience-card">
          <p className="eyebrow">Student Account</p>
          <h2>Make pocket money last the whole month</h2>
          <p>
            Track canteen, transport, fees, books and hostel costs. Set a monthly limit from your pocket money and
            always see how much is actually in your pocket, with each day's expenses listed separately.
          </p>
          <button className="btn btn-primary" onClick={onRegister}>
            Create a Student Account
          </button>
        </article>
        <article id="job" className="audience-card">
          <p className="eyebrow">Job Account</p>
          <h2>See your salary clearly, not just at month-end</h2>
          <p>
            Record salary, rent, bills, groceries and family expenses. Keep daily savings and udhaar separate, and
            see your pocket balance update automatically.
          </p>
          <button className="btn btn-primary" onClick={onRegister}>
            Create a Job Account
          </button>
        </article>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <ol className="steps">
          <li>
            <strong>Create your account</strong>
            <span>Choose Student or Job, set a monthly limit, and sign up with email or Google.</span>
          </li>
          <li>
            <strong>Add income and expenses</strong>
            <span>Record each amount with a category. It takes a few seconds a day.</span>
          </li>
          <li>
            <strong>Check your graphs</strong>
            <span>Switch between daily, weekly, monthly and yearly views to understand your habits.</span>
          </li>
        </ol>
      </section>

      <section id="faq" className="section faq">
        <h2>Frequently asked questions</h2>
        {[
          [
            'What happens if I change my phone or clear my browser data?',
            'Nothing is lost. Your records are saved securely against your email account in the cloud. Log in with the same email and everything comes back.',
          ],
          [
            'Is Expenso free?',
            'Yes. Expenso is a student-built project and is free to use.',
          ],
          [
            'Which currency does Expenso use?',
            'Expenso currently works in Pakistani Rupees (PKR) only.',
          ],
          [
            'Is Expenso a bank?',
            'No. Expenso is only a personal record-keeping tool. It does not hold money, move money, or connect to your bank account.',
          ],
        ].map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      <footer className="site-footer">
        <Logo />
        <p>Expenso — a first-semester Data Science project, built for students and working people in Pakistan.</p>
        <p className="muted">Expenso is a personal expense record tool, not a bank or financial institution.</p>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

function GoogleButton({ label, onBefore }: { label: string; onBefore?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signInWithGoogle() {
    if (!supabase) return;
    setBusy(true);
    setError('');
    onBefore?.();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (oauthError) {
      setError(oauthError.message);
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-google" onClick={signInWithGoogle} disabled={busy}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z" />
          <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.3C3.3 21.3 7.3 24 12 24z" />
          <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4L1.3 6.7C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.3l3.9-2.9z" />
          <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.9 2.9c.9-2.8 3.6-4.9 6.8-4.9z" />
        </svg>
        {busy ? 'Opening Google…' : label}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}

function AccountTypePicker({
  value,
  onChange,
}: {
  value: AccountType;
  onChange: (value: AccountType) => void;
}) {
  return (
    <fieldset className="account-picker">
      <legend>Account type</legend>
      <label className={value === 'student' ? 'account-option selected' : 'account-option'}>
        <input
          type="radio"
          name="account-type"
          value="student"
          checked={value === 'student'}
          onChange={() => onChange('student')}
        />
        <span>
          <strong>Student Account</strong>
          <small>Pocket money, fees, transport, hostel</small>
        </span>
      </label>
      <label className={value === 'job' ? 'account-option selected' : 'account-option'}>
        <input type="radio" name="account-type" value="job" checked={value === 'job'} onChange={() => onChange('job')} />
        <span>
          <strong>Job Account</strong>
          <small>Salary, rent, bills, family expenses</small>
        </span>
      </label>
    </fieldset>
  );
}

function AuthPage({ view, setView }: { view: AuthView; setView: (view: AuthView) => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('student');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function rememberGoogleIntent() {
    localStorage.setItem(
      'expenso-google-intent',
      JSON.stringify({ accountType, monthlyLimit: Number(monthlyLimit) || 0 }),
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (view === 'register') {
        const limit = Number(monthlyLimit);
        if (!fullName.trim()) throw new Error('Please enter your full name.');
        if (!Number.isFinite(limit) || limit < 0) throw new Error('Monthly limit must be 0 or more.');
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim(), account_type: accountType, monthly_limit: limit },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice(
            'Account created. Please check your email and click the confirmation link, then log in. Your details are saved with your account.',
          );
        }
      } else if (view === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      } else if (view === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setNotice('If an account exists for this email, a password reset link has been sent.');
      } else if (view === 'reset') {
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setNotice('Password updated. You are now signed in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<string, string> = {
    login: 'Welcome back',
    register: 'Create your Expenso account',
    forgot: 'Forgot your password?',
    reset: 'Set a new password',
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <button className="link-button" onClick={() => setView('landing')}>
          ← Back to home
        </button>
        <Logo />
        <h1>{titles[view]}</h1>

        {(view === 'login' || view === 'register') && (
          <>
            <GoogleButton
              label={view === 'register' ? 'Sign up with Google' : 'Continue with Google'}
              onBefore={view === 'register' ? rememberGoogleIntent : undefined}
            />
            <div className="divider">
              <span>or with email</span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="form">
          {view === 'register' && (
            <>
              <label>
                Full name
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
              </label>
              <AccountTypePicker value={accountType} onChange={setAccountType} />
              <label>
                Monthly limit (PKR)
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="e.g. 20000"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  required
                />
                <small className="field-hint">You can change this later in Settings. Use 0 for no limit.</small>
              </label>
            </>
          )}

          {view !== 'reset' && (
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
          )}

          {view !== 'forgot' && (
            <label>
              {view === 'reset' ? 'New password' : 'Password'}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                minLength={view === 'login' ? undefined : 8}
                required
              />
            </label>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-notice" role="status">
              {notice}
            </p>
          )}

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy
              ? 'Please wait…'
              : view === 'register'
                ? 'Create account'
                : view === 'login'
                  ? 'Log in'
                  : view === 'forgot'
                    ? 'Send reset link'
                    : 'Update password'}
          </button>
        </form>

        <div className="auth-links">
          {view === 'login' && (
            <>
              <button className="link-button" onClick={() => setView('forgot')}>
                Forgot password?
              </button>
              <span>
                New to Expenso?{' '}
                <button className="link-button" onClick={() => setView('register')}>
                  Create an account
                </button>
              </span>
            </>
          )}
          {view === 'register' && (
            <span>
              Already have an account?{' '}
              <button className="link-button" onClick={() => setView('login')}>
                Log in
              </button>
            </span>
          )}
          {(view === 'forgot' || view === 'reset') && (
            <button className="link-button" onClick={() => setView('login')}>
              Back to log in
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

/** Shown after Google sign-up until name / account type / limit are saved. */
function CompleteProfile({
  profile,
  onSaved,
}: {
  profile: Profile;
  onSaved: (profile: Profile) => void;
}) {
  const intent = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('expenso-google-intent') ?? '{}') as {
        accountType?: AccountType;
        monthlyLimit?: number;
      };
    } catch {
      return {};
    }
  }, []);
  const [fullName, setFullName] = useState(profile.full_name);
  const [accountType, setAccountType] = useState<AccountType>(intent.accountType ?? profile.account_type);
  const [monthlyLimit, setMonthlyLimit] = useState(String(intent.monthlyLimit ?? profile.monthly_limit ?? ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        account_type: accountType,
        monthly_limit: Math.max(0, Number(monthlyLimit) || 0),
      })
      .eq('id', profile.id)
      .select()
      .single();
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    localStorage.removeItem('expenso-google-intent');
    onSaved(data as Profile);
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Logo />
        <h1>Finish setting up your account</h1>
        <p className="muted">One quick step, then your dashboard is ready.</p>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
          </label>
          <AccountTypePicker value={accountType} onChange={setAccountType} />
          <label>
            Monthly limit (PKR)
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              required
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Saving…' : 'Save and open my dashboard'}
          </button>
        </form>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Transaction form                                                    */
/* ------------------------------------------------------------------ */

interface TransactionValues {
  type: TransactionType;
  title: string;
  category: string;
  amount: number;
  transaction_date: string;
  note: string;
}

function TransactionModal({
  accountType,
  initial,
  defaultType,
  onClose,
  onSave,
}: {
  accountType: AccountType;
  initial: Transaction | null;
  defaultType: TransactionType;
  onClose: () => void;
  onSave: (values: TransactionValues) => Promise<void>;
}) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? defaultType);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? categoriesFor(accountType, initial?.type ?? defaultType)[0]);
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [date, setDate] = useState(initial?.transaction_date ?? toISODate(new Date()));
  const [note, setNote] = useState(initial?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function changeType(next: TransactionType) {
    setType(next);
    setCategory(categoriesFor(accountType, next)[0]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!title.trim()) return setError('Please enter a title.');
    if (!Number.isFinite(value) || value <= 0) return setError('Amount must be more than 0.');
    if (!date) return setError('Please choose a date.');
    setBusy(true);
    setError('');
    try {
      await onSave({
        type,
        title: title.trim(),
        category,
        amount: value,
        transaction_date: date,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'Edit transaction' : 'Add transaction'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{initial ? 'Edit transaction' : 'Add transaction'}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="form">
          <div className="segmented" role="group" aria-label="Transaction type">
            <button type="button" className={type === 'expense' ? 'active' : ''} onClick={() => changeType('expense')}>
              Expense
            </button>
            <button type="button" className={type === 'income' ? 'active' : ''} onClick={() => changeType('income')}>
              Income
            </button>
          </div>
          <label>
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'expense' ? 'e.g. University canteen' : accountType === 'student' ? 'e.g. Pocket money' : 'e.g. Monthly salary'}
              required
            />
          </label>
          <div className="form-row">
            <label>
              Amount (PKR)
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label>
              Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
          </div>
          <div className="category-picker">
            <span className="category-picker-label">Category</span>
            <div className="category-chips" role="group" aria-label="Category">
              {[...categoriesFor(accountType, type),
                ...(initial && !categoriesFor(accountType, type).includes(initial.category) ? [initial.category] : []),
              ].map((option) => {
                const meta = categoryMeta(option);
                const selected = category === option;
                return (
                  <button
                    key={option}
                    type="button"
                    className={`category-chip ${selected ? 'selected' : ''}`}
                    style={selected ? { borderColor: meta.color, background: `${meta.color}1f` } : undefined}
                    aria-pressed={selected}
                    onClick={() => setCategory(option)}
                  >
                    <span className="cat-icon" style={{ background: `${meta.color}22` }} aria-hidden="true">{meta.icon}</span>
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <label>
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything you want to remember" />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Saving…' : initial ? 'Save changes' : type === 'expense' ? 'Add expense' : 'Add income'}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared dashboard pieces                                             */
/* ------------------------------------------------------------------ */

function PeriodSelector({
  period,
  setPeriod,
  anchor,
  setAnchor,
}: {
  period: Period;
  setPeriod: (period: Period) => void;
  anchor: Date;
  setAnchor: (date: Date) => void;
}) {
  const range = rangeFor(period, anchor);
  const isCurrent = inRange(
    { transaction_date: toISODate(new Date()) } as Transaction,
    range,
  );
  return (
    <div className="period-bar">
      <div className="segmented period-segmented" role="group" aria-label="Select period">
        {PERIODS.map((option) => (
          <button
            key={option.value}
            className={period === option.value ? 'active' : ''}
            onClick={() => {
              setPeriod(option.value);
              setAnchor(new Date());
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="period-nav">
        <button className="icon-button" aria-label="Previous period" onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}>
          ‹
        </button>
        <span className="period-label">{range.label}</span>
        <button
          className="icon-button"
          aria-label="Next period"
          disabled={isCurrent}
          onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}
        >
          ›
        </button>
        {!isCurrent && (
          <button className="link-button" onClick={() => setAnchor(new Date())}>
            Back to current
          </button>
        )}
      </div>
    </div>
  );
}

function TransactionList({
  transactions,
  onEdit,
  onDelete,
  emptyText,
}: {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  emptyText: string;
}) {
  if (transactions.length === 0) {
    return (
      <div className="empty-state">
        <p>{emptyText}</p>
      </div>
    );
  }
  return (
    <ul className="tx-list">
      {transactions.map((tx) => (
        <li key={tx.id} className="tx-item">
          <div className="tx-main">
            <span className="tx-badge cat-badge" style={{ background: `${categoryMeta(tx.category).color}22` }} aria-hidden="true">{categoryMeta(tx.category).icon}</span>
            <div>
              <strong>{tx.title}</strong>
              <small>
                {tx.category} · {parseISODate(tx.transaction_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                {tx.note ? ` · ${tx.note}` : ''}
              </small>
            </div>
          </div>
          <div className="tx-side">
            <strong className={tx.type === 'income' ? 'text-green' : 'text-clay'}>
              {tx.type === 'income' ? '+' : '-'} {formatPKR(Number(tx.amount))}
            </strong>
            <div className="tx-actions">
              <button className="link-button" onClick={() => onEdit(tx)}>
                Edit
              </button>
              <button className="link-button danger" onClick={() => onDelete(tx)}>
                Delete
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function useInsights(transactions: Transaction[], period: Period, anchor: Date) {
  return useMemo(() => {
    const range = rangeFor(period, anchor);
    const periodTx = transactions.filter((tx) => inRange(tx, range));
    const totals = totalsFor(periodTx);
    const categories = categoryBreakdown(periodTx);
    const expensesOnly = periodTx.filter((tx) => tx.type === 'expense');
    const largest = expensesOnly.reduce<Transaction | null>(
      (best, tx) => (!best || Number(tx.amount) > Number(best.amount) ? tx : best),
      null,
    );
    const today = new Date();
    const monthRange = rangeFor('monthly', today);
    const monthTx = transactions.filter((tx) => inRange(tx, monthRange));
    const monthTotals = totalsFor(monthTx);
    const monthCategories = categoryBreakdown(monthTx);
    const monthLargest = monthTx
      .filter((tx) => tx.type === 'expense')
      .reduce<Transaction | null>((best, tx) => (!best || Number(tx.amount) > Number(best.amount) ? tx : best), null);

    const spendingCard = (p: Period) => {
      const r = rangeFor(p, today);
      return totalsFor(transactions.filter((tx) => inRange(tx, r))).expenses;
    };

    return {
      range,
      periodTx,
      totals,
      categories,
      topCategory: categories[0] ?? null,
      largest,
      monthTotals,
      monthCategories,
      monthTopCategory: monthCategories[0] ?? null,
      monthLargest,
      monthCount: monthTx.length,
      cards: {
        daily: spendingCard('daily'),
        weekly: spendingCard('weekly'),
        monthly: spendingCard('monthly'),
        yearly: spendingCard('yearly'),
      },
      buckets: bucketsFor(period, range, transactions),
    };
  }, [transactions, period, anchor]);
}

function LimitCard({ profile, monthExpenses }: { profile: Profile; monthExpenses: number }) {
  const limit = Number(profile.monthly_limit);
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - today.getDate() + 1;
  const remaining = limit - monthExpenses;
  const percent = limit > 0 ? (monthExpenses / limit) * 100 : 0;
  const crossed = limit > 0 && monthExpenses > limit;
  const warning = limit > 0 && !crossed && percent >= 80;

  return (
    <section className="card limit-card" aria-label="Monthly limit">
      <div className="card-header">
        <h3>Monthly limit</h3>
        <span className="muted">
          {formatPKR(monthExpenses)} of {limit > 0 ? formatPKR(limit) : 'no limit set'}
        </span>
      </div>
      {limit > 0 ? (
        <>
          <div className="progress-track" role="progressbar" aria-valuenow={Math.min(100, Math.round(percent))} aria-valuemin={0} aria-valuemax={100}>
            <div
              className={`progress-fill ${crossed ? 'crossed' : warning ? 'warning' : ''}`}
              style={{ width: `${Math.min(100, percent)}%` }}
            />
          </div>
          {crossed ? (
            <p className="limit-alert" role="alert">
              You have crossed your monthly limit
            </p>
          ) : warning ? (
            <p className="limit-warning" role="alert">
              You have used {Math.round(percent)}% of your monthly limit.
            </p>
          ) : null}
          <p className="muted limit-percent">{Math.round(percent)}% of your monthly budget used{remaining >= 0 ? ` · ${formatPKR(remaining)} left` : ` · ${formatPKR(-remaining)} over`}</p>
          <div className="limit-stats">
            <div>
              <small>Remaining</small>
              <strong className={remaining < 0 ? 'text-red' : ''}>{formatPKR(remaining)}</strong>
            </div>
            <div>
              <small>Days left this month</small>
              <strong>{daysLeft}</strong>
            </div>
          </div>
        </>
      ) : (
        <p className="muted">Set a monthly limit in Settings to get warnings before you overspend.</p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* App pages                                                           */
/* ------------------------------------------------------------------ */

interface PageProps {
  profile: Profile;
  transactions: Transaction[];
  period: Period;
  setPeriod: (period: Period) => void;
  anchor: Date;
  setAnchor: (date: Date) => void;
  onAdd: (type: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onProfileChange: (profile: Profile) => void;
  savings: Saving[];
  savingsLoading: boolean;
  savingsError: string;
  reloadSavings: () => Promise<void>;
  onOpenSavings: () => void;
  onOpenLoans: () => void;
  loans: Loan[];
  loansLoading: boolean;
  loansError: string;
  reloadLoans: () => Promise<void>;
}

function PocketCard(props: PageProps) {
  const all = totalsFor(props.transactions);
  const opening = Number(props.profile.opening_balance ?? 0);
  const totalSavings = props.savings.reduce((sum, saving) => sum + Number(saving.amount), 0);
  // Udhaar rule (user's correction): money you GAVE as udhaar never deducts
  // from the pocket (pending or returned — zero effect). Money you TOOK as
  // udhaar adds to the pocket while pending; marking it paid back/settled
  // removes that addition, so the pocket drops by that amount.
  const pendingLent = props.loans
    .filter((loan) => loan.direction === 'lent' && loan.status === 'pending')
    .reduce((sum, loan) => sum + Number(loan.amount), 0);
  const pendingBorrowed = props.loans
    .filter((loan) => loan.direction === 'borrowed' && loan.status === 'pending')
    .reduce((sum, loan) => sum + Number(loan.amount), 0);
  // Money kept aside as savings is no longer in the pocket.
  const pocketBase = opening + all.balance;
  const pocket = pocketBase + pendingBorrowed - totalSavings;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const desired = Number(amount);
    if (!Number.isFinite(desired) || desired < 0) {
      setError('Enter the amount you have right now, for example 3163.');
      return;
    }
    setBusy(true);
    setError('');
    // Store an opening balance so pocket = opening + income - expenses
    // - total savings + pending udhaar taken equals exactly what the user
    // says they have now. Udhaar given never affects the pocket; later
    // expenses and savings deduct, income and udhaar taken add, and paying
    // back taken udhaar removes its addition.
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ opening_balance: desired - all.balance + totalSavings - pendingBorrowed })
      .eq('id', props.profile.id)
      .select()
      .single();
    setBusy(false);
    if (updateError) {
      setError(
        /opening_balance|column/i.test(updateError.message)
          ? 'Pocket balance is not set up in the database yet. Run supabase/migrations/002_wallet_loans.sql in Supabase, then try again.'
          : updateError.message,
      );
      return;
    }
    props.onProfileChange(data as Profile);
    setEditing(false);
    setAmount('');
  }

  return (
    <section className="card pocket-card" aria-label="In your pocket">
      <div className="pocket-main">
        <small>In Your Pocket</small>
        <strong className={pocket < 0 ? 'text-red' : ''}>{formatPKR(pocket)}</strong>
        <span className="muted">
          Expenses deduct from this automatically and income adds to it. Udhaar you gave never deducts from your
          pocket. Udhaar you took adds to it while pending, and paying it back removes that addition.
        </span>
        <ul className="pocket-breakdown" aria-label="Pocket breakdown">
          <li>
            <span>Pocket before savings and udhaar taken</span>
            <strong>{formatPKR(pocketBase)}</strong>
          </li>
          <li>
            <span>Plus pending udhaar taken</span>
            <strong>+ {formatPKR(pendingBorrowed)}</strong>
          </li>
          <li>
            <span>Minus Total Savings kept aside</span>
            <strong>− {formatPKR(totalSavings)}</strong>
          </li>
          <li>
            <span>Udhaar given — does not deduct from pocket</span>
            <strong>{formatPKR(pendingLent)}</strong>
          </li>
          <li className="pocket-breakdown-total">
            <span>= In Your Pocket</span>
            <strong>{formatPKR(pocket)}</strong>
          </li>
        </ul>
        <span className="muted">
          Total income {formatPKR(all.income)} · total expenses {formatPKR(all.expenses)}
        </span>
      </div>
      {editing ? (
        <form onSubmit={handleSubmit} className="pocket-form">
          <label>
            Amount in your pocket right now (PKR)
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              placeholder="e.g. 3163"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
              required
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="pocket-actions">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Set pocket amount'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          className="btn btn-outline"
          onClick={() => {
            setAmount(String(Math.max(0, Math.round(pocket))));
            setEditing(true);
          }}
        >
          Set pocket amount
        </button>
      )}
    </section>
  );
}

function DailyExpenses({
  transactions,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}) {
  // Group expenses by day, most recent day first; show the last 7 days
  // that actually have expenses.
  const groups = useMemo(() => {
    const byDay = new Map<string, Transaction[]>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      const list = byDay.get(tx.transaction_date) ?? [];
      list.push(tx);
      byDay.set(tx.transaction_date, list);
    }
    return [...byDay.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 7)
      .map(([date, items]) => ({
        date,
        items: [...items].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        total: items.reduce((sum, tx) => sum + Number(tx.amount), 0),
      }));
  }, [transactions]);

  const today = toISODate(new Date());
  const yesterday = toISODate(addDays(new Date(), -1));

  function dayLabel(date: string): string {
    if (date === today) return 'Today';
    if (date === yesterday) return 'Yesterday';
    return parseISODate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  return (
    <section className="card" aria-label="Daily expenses">
      <div className="card-header">
        <h3>Daily expenses</h3>
        <span className="muted">Last 7 days with expenses</span>
      </div>
      {groups.length === 0 ? (
        <div className="empty-state">
          <p>No expenses yet. Add your first expense and it will show here under its day.</p>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.date} className="daily-group">
            <div className="daily-group-header">
              <strong>{dayLabel(group.date)}</strong>
              <span className="muted">
                {parseISODate(group.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <strong className="daily-group-total">Total {formatPKR(group.total)}</strong>
            </div>
            <ul className="daily-list">
              {group.items.map((tx) => (
                <li key={tx.id} className="daily-item">
                  <span className="cat-icon daily-cat-icon" style={{ background: `${categoryMeta(tx.category).color}22` }} aria-hidden="true">{categoryMeta(tx.category).icon}</span>
                  <div className="daily-item-main">
                    <strong>{tx.title}</strong>
                    <small>
                      {tx.category}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </small>
                  </div>
                  <div className="tx-side">
                    <strong className="text-clay">- {formatPKR(Number(tx.amount))}</strong>
                    <div className="tx-actions">
                      <button className="link-button" onClick={() => onEdit(tx)}>
                        Edit
                      </button>
                      <button className="link-button danger" onClick={() => onDelete(tx)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

function OverviewPage(props: PageProps) {
  const insights = useInsights(props.transactions, props.period, props.anchor);
  const { totals, cards } = insights;

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Hello, {props.profile.full_name.split(' ')[0] || 'there'}</h2>
          <p className="muted">
            {props.profile.account_type === 'student' ? 'Student Account' : 'Job Account'} · {insights.range.label}
          </p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-outline" onClick={() => props.onAdd('income')}>
            + Add income
          </button>
          <button className="btn btn-primary" onClick={() => props.onAdd('expense')}>
            + Add expense
          </button>
        </div>
      </div>

      <PocketCard {...props} />

      <nav className="quick-actions" aria-label="Quick actions">
        <button className="quick-action" onClick={() => props.onAdd('expense')}><span aria-hidden="true">➖</span>Expense</button>
        <button className="quick-action" onClick={() => props.onAdd('income')}><span aria-hidden="true">➕</span>Income</button>
        <button className="quick-action" onClick={props.onOpenSavings}><span aria-hidden="true">🐷</span>Saving</button>
        <button className="quick-action" onClick={props.onOpenLoans}><span aria-hidden="true">🤝</span>Udhaar</button>
      </nav>

      <section className="card savings-summary-card" aria-label="Total savings">
        <div className="savings-summary-main">
          <small>Total Savings</small>
          <strong>{formatPKR(props.savings.reduce((sum, saving) => sum + Number(saving.amount), 0))}</strong>
          <span className="muted">
            Daily Savings are kept separate from expenses, your monthly limit and Udhaar. Adding a saving deducts that
            amount from In Your Pocket; deleting it puts it back.
          </span>
        </div>
        <button className="btn btn-primary" onClick={props.onOpenSavings}>
          + Add daily saving
        </button>
      </section>

      <SavingsGoalCard profileId={props.profile.id} totalSavings={props.savings.reduce((sum, saving) => sum + Number(saving.amount), 0)} />

      <PeriodSelector period={props.period} setPeriod={props.setPeriod} anchor={props.anchor} setAnchor={props.setAnchor} />

      <section className="spending-cards" aria-label="Spending summary">
        {(
          [
            ['Today', cards.daily, 'daily'],
            ['This week', cards.weekly, 'weekly'],
            ['This month', cards.monthly, 'monthly'],
            ['This year', cards.yearly, 'yearly'],
          ] as [string, number, Period][]
        ).map(([label, value, valuePeriod]) => (
          <button
            key={label}
            className={`spending-card ${props.period === valuePeriod ? 'selected' : ''}`}
            onClick={() => {
              props.setPeriod(valuePeriod);
              props.setAnchor(new Date());
            }}
          >
            <small>{label}</small>
            <strong>{formatPKR(value)}</strong>
            <span>total spent</span>
          </button>
        ))}
      </section>

      <section className="kpi-grid" aria-label="Period totals">
        <div className="card kpi">
          <small>Balance ({props.period})</small>
          <strong className={totals.balance < 0 ? 'text-red' : ''}>{formatPKR(totals.balance)}</strong>
        </div>
        <div className="card kpi">
          <small>Income</small>
          <strong className="text-green">{formatPKR(totals.income)}</strong>
        </div>
        <div className="card kpi">
          <small>Expenses</small>
          <strong className="text-clay">{formatPKR(totals.expenses)}</strong>
        </div>
        <div className="card kpi">
          <small>Savings rate</small>
          <strong>{totals.income > 0 ? `${Math.round(totals.savingsRate)}%` : '—'}</strong>
        </div>
      </section>

      <LimitCard profile={props.profile} monthExpenses={insights.monthTotals.expenses} />

      <section className="card">
        <div className="card-header">
          <h3>Insights</h3>
          <span className="muted">{insights.range.label}</span>
        </div>
        {insights.periodTx.length === 0 ? (
          <div className="empty-state">
            <p>No transactions in this period yet. Add your first expense or income to see insights and graphs.</p>
            <button className="btn btn-primary" onClick={() => props.onAdd('expense')}>
              Add your first expense
            </button>
          </div>
        ) : (
          <>
          <div className="insight-grid">
            <div>
              <small>Top spending category</small>
              <strong>{insights.topCategory ? `${categoryMeta(insights.topCategory.category).icon} ${insights.topCategory.category} · ${formatPKR(insights.topCategory.amount)}` : '—'}</strong>
            </div>
            <div>
              <small>Largest expense</small>
              <strong>{insights.largest ? `${insights.largest.title} · ${formatPKR(Number(insights.largest.amount))}` : '—'}</strong>
            </div>
            <div>
              <small>This month</small>
              <strong>{formatPKR(insights.monthTotals.expenses)} spent · {formatPKR(insights.monthTotals.income)} in</strong>
            </div>
            <div>
              <small>This month balance · entries</small>
              <strong>{formatPKR(insights.monthTotals.balance)} · {insights.monthCount}</strong>
            </div>
          </div>
          {insights.monthCategories.length > 0 && (
            <div className="category-chips month-chips" aria-label="This month by category">
              {insights.monthCategories.slice(0, 6).map((item) => (
                <span key={item.category} className="category-chip static" style={{ borderColor: `${categoryMeta(item.category).color}66` }}>
                  <span className="cat-icon" style={{ background: `${categoryMeta(item.category).color}22` }} aria-hidden="true">{categoryMeta(item.category).icon}</span>
                  {item.category} · {formatPKR(item.amount)}
                </span>
              ))}
            </div>
          )}
          </>
        )}
      </section>

      <DailyExpenses transactions={props.transactions} onEdit={props.onEdit} onDelete={props.onDelete} />
    </>
  );
}

function TransactionsPage(props: PageProps) {
  const insights = useInsights(props.transactions, props.period, props.anchor);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = useMemo(
    () => [...new Set(props.transactions.map((tx) => tx.category))].sort(),
    [props.transactions],
  );

  const filtered = insights.periodTx
    .filter((tx) => typeFilter === 'all' || tx.type === typeFilter)
    .filter((tx) => categoryFilter === 'all' || tx.category === categoryFilter)
    .filter((tx) => {
      const q = search.trim().toLowerCase();
      return !q || `${tx.title} ${tx.category} ${tx.note ?? ''} ${tx.amount} ${tx.transaction_date}`.toLowerCase().includes(q);
    })
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.created_at.localeCompare(a.created_at));

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Transactions</h2>
          <p className="muted">{insights.range.label}</p>
        </div>
        <div className="heading-actions">
          <button
            className="btn btn-outline"
            disabled={filtered.length === 0}
            onClick={() => downloadCSV(filtered, `expenso-${props.period}-transactions.csv`)}
          >
            Export CSV
          </button>
          <button
            className="btn btn-outline"
            disabled={props.transactions.length === 0}
            onClick={() => downloadCSV([...props.transactions].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date)), `expenso-backup-${toISODate(new Date())}.csv`)}
          >
            ⬇ Backup all
          </button>
          <button className="btn btn-primary" onClick={() => props.onAdd('expense')}>
            + Add expense
          </button>
        </div>
      </div>

      <PeriodSelector period={props.period} setPeriod={props.setPeriod} anchor={props.anchor} setAnchor={props.setAnchor} />

      <div className="filters card">
        <input
          type="search"
          placeholder="Quick lookup: title, category, amount or date…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search transactions"
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)} aria-label="Filter by type">
          <option value="all">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <p className="muted search-summary" role="status">
        {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'} · income {formatPKR(totalsFor(filtered).income)} · expenses {formatPKR(totalsFor(filtered).expenses)}
      </p>
      <section className="card">
        <TransactionList
          transactions={filtered}
          onEdit={props.onEdit}
          onDelete={props.onDelete}
          emptyText="No transactions match. Try another period or add a new expense."
        />
      </section>
    </>
  );
}

function AnalyticsPage(props: PageProps) {
  const insights = useInsights(props.transactions, props.period, props.anchor);
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Analytics</h2>
          <p className="muted">{insights.range.label}</p>
        </div>
        <button className="btn btn-primary" onClick={() => props.onAdd('expense')}>
          + Add expense
        </button>
      </div>

      <PeriodSelector period={props.period} setPeriod={props.setPeriod} anchor={props.anchor} setAnchor={props.setAnchor} />

      <section className="kpi-grid">
        <div className="card kpi">
          <small>Income</small>
          <strong className="text-green">{formatPKR(insights.totals.income)}</strong>
        </div>
        <div className="card kpi">
          <small>Expenses</small>
          <strong className="text-clay">{formatPKR(insights.totals.expenses)}</strong>
        </div>
        <div className="card kpi">
          <small>Savings rate</small>
          <strong>{insights.totals.income > 0 ? `${Math.round(insights.totals.savingsRate)}%` : '—'}</strong>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Income vs expenses</h3>
          <span className="muted">{insights.range.label}</span>
        </div>
        <IncomeExpenseChart buckets={insights.buckets} />
      </section>

      <div className="two-col">
        <section className="card">
          <div className="card-header">
            <h3>Spending by category</h3>
          </div>
          <CategoryBreakdown items={insights.categories} />
        </section>
        <section className="card">
          <div className="card-header">
            <h3>Spending trend</h3>
          </div>
          <SpendingTrendChart buckets={insights.buckets} />
          <div className="insight-grid compact">
            <div>
              <small>Top category</small>
              <strong>{insights.topCategory?.category ?? '—'}</strong>
            </div>
            <div>
              <small>Largest expense</small>
              <strong>{insights.largest ? formatPKR(Number(insights.largest.amount)) : '—'}</strong>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}


/** Savings goal stored on this device only (localStorage, per user id) —
 *  no database migration needed. Progress comes from Total Savings. */
function SavingsGoalCard({ profileId, totalSavings }: { profileId: string; totalSavings: number }) {
  const storageKey = `expenso-savings-goal-${profileId}`;
  const [goal, setGoal] = useState<{ name: string; target: number } | null>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { name?: string; target?: number };
      return parsed.target && parsed.target > 0 ? { name: parsed.name || 'Savings goal', target: parsed.target } : null;
    } catch { return null; }
  });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');

  function saveGoal(event: FormEvent) {
    event.preventDefault();
    const value = Number(target);
    if (!Number.isFinite(value) || value <= 0) { setError('Enter a goal amount greater than 0.'); return; }
    const next = { name: name.trim() || 'Savings goal', target: value };
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* private mode */ }
    setGoal(next); setEditing(false); setError('');
  }
  function deleteGoal() {
    if (!window.confirm('Delete this savings goal? Your savings entries will not change.')) return;
    try { window.localStorage.removeItem(storageKey); } catch { /* ignore */ }
    setGoal(null); setEditing(false);
  }
  const percent = goal ? Math.min(100, Math.round((totalSavings / goal.target) * 100)) : 0;
  const reached = Boolean(goal && totalSavings >= goal.target);
  return (
    <section className="card goal-card" aria-label="Savings goal">
      <div className="card-header">
        <h3>🎯 Savings goal</h3>
        {goal && !editing && (
          <span className="goal-actions">
            <button type="button" className="link-button" onClick={() => { setName(goal.name); setTarget(String(goal.target)); setEditing(true); }}>Change goal</button>
            <button type="button" className="link-button danger" onClick={deleteGoal}>Delete</button>
          </span>
        )}
      </div>
      {goal && !editing ? (
        <>
          <div className="goal-row"><strong>{goal.name}</strong><span className="muted">{formatPKR(totalSavings)} of {formatPKR(goal.target)} · {percent}%</span></div>
          <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Savings goal progress">
            <div className="progress-fill goal-fill" style={{ width: `${percent}%` }} />
          </div>
          <p className={reached ? 'goal-reached' : 'muted'}>{reached ? 'Goal reached — mubarak ho! 🎉' : `${formatPKR(goal.target - totalSavings)} more to reach your goal.`}</p>
        </>
      ) : editing ? (
        <form onSubmit={saveGoal} className="form goal-form">
          <label>Goal name (optional)<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New phone, semester fees" /></label>
          <label>Target amount (PKR)<input type="number" min="1" step="1" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. 20000" required autoFocus /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="pocket-actions">
            <button className="btn btn-primary">Save goal</button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="goal-empty">
          <p className="muted">Set a target — like a new phone or semester fees — and Expenso will show your progress from your Total Savings.</p>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>Set savings goal</button>
        </div>
      )}
    </section>
  );
}

function SavingsPage({
  profile,
  savings,
  loading,
  loadError,
  reloadSavings,
}: {
  profile: Profile;
  savings: Saving[];
  loading: boolean;
  loadError: string;
  reloadSavings: () => Promise<void>;
}) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const totalSavings = savings.reduce((sum, saving) => sum + Number(saving.amount), 0);
  const today = toISODate(new Date());
  const savedToday = savings
    .filter((saving) => saving.saving_date === today)
    .reduce((sum, saving) => sum + Number(saving.amount), 0);
  const thisMonth = today.slice(0, 7);
  const savedThisMonth = savings
    .filter((saving) => saving.saving_date.startsWith(thisMonth))
    .reduce((sum, saving) => sum + Number(saving.amount), 0);

  function friendlyError(message: string) {
    return /savings|relation|table/i.test(message)
      ? 'Daily Savings is not set up in the database yet. Run supabase/migrations/002_wallet_loans.sql in Supabase, then refresh.'
      : message;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter a saving amount greater than 0.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: insertError } = await supabase.from('savings').insert({
      user_id: profile.id,
      amount: value,
      saving_date: date,
      note: note.trim() || null,
    });
    setBusy(false);
    if (insertError) {
      setError(friendlyError(insertError.message));
      return;
    }
    setAmount('');
    setNote('');
    await reloadSavings();
  }

  async function removeSaving(saving: Saving) {
    if (!supabase) return;
    if (
      !window.confirm(
        `Delete this saving of ${formatPKR(Number(saving.amount))}? That amount will go back into In Your Pocket.`,
      )
    ) {
      return;
    }
    const { error: deleteError } = await supabase.from('savings').delete().eq('id', saving.id);
    if (deleteError) setError(friendlyError(deleteError.message));
    else await reloadSavings();
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Daily Savings</h2>
          <p className="muted">
            Money you keep aside each day — separate from expenses, your monthly limit and Udhaar. Adding a saving
            deducts it from In Your Pocket; deleting an entry puts it back.
          </p>
        </div>
      </div>

      <section className="card savings-total-card" aria-label="Total savings">
        <div className="savings-summary-main">
          <small>Total Savings</small>
          <strong>{formatPKR(totalSavings)}</strong>
          <span className="muted">
            Saved today {formatPKR(savedToday)} · saved this month {formatPKR(savedThisMonth)} · {savings.length}{' '}
            {savings.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
      </section>

      <SavingsGoalCard profileId={profile.id} totalSavings={totalSavings} />

      <section className="card">
        <div className="card-header">
          <h3>Add daily saving</h3>
        </div>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Amount saved (PKR)
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 100"
              required
            />
          </label>
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. gullak, for a new phone" />
          </label>
          {(error || loadError) && (
            <p className="form-error" role="alert">
              {error || loadError}
            </p>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save daily saving'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Savings history</h3>
          <span className="muted">Total {formatPKR(totalSavings)}</span>
        </div>
        {loading ? (
          <p className="muted">Loading savings…</p>
        ) : savings.length === 0 ? (
          <div className="empty-state">
            <p>No savings yet. Add your first daily saving above.</p>
          </div>
        ) : (
          <ul className="tx-list">
            {savings.map((saving) => (
              <li key={saving.id} className="tx-item">
                <div className="tx-main">
                  <span className="tx-badge income">Save</span>
                  <div>
                    <strong>{saving.note || 'Daily saving'}</strong>
                    <small>
                      {parseISODate(saving.saving_date).toLocaleDateString('en-GB')} · kept aside from your pocket
                    </small>
                  </div>
                </div>
                <div className="tx-side">
                  <strong className="text-green">{formatPKR(Number(saving.amount))}</strong>
                  <div className="tx-actions">
                    <button type="button" className="link-button" onClick={() => void removeSaving(saving)}>
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function LoansPage({
  profile,
  loans,
  loading,
  loadError,
  reloadLoans,
}: {
  profile: Profile;
  loans: Loan[];
  loading: boolean;
  loadError: string;
  reloadLoans: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [direction, setDirection] = useState<LoanDirection>('lent');
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'settled' | 'all'>('pending');

  const pendingLent = loans
    .filter((l) => l.direction === 'lent' && l.status === 'pending')
    .reduce((sum, l) => sum + Number(l.amount), 0);
  const pendingBorrowed = loans
    .filter((l) => l.direction === 'borrowed' && l.status === 'pending')
    .reduce((sum, l) => sum + Number(l.amount), 0);
  const visible = loans.filter((l) => filter === 'all' || l.status === filter);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const value = Number(amount);
    if (!person.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter the person name and an amount greater than 0.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: insertError } = await supabase.from('loans').insert({
      user_id: profile.id,
      direction,
      person_name: person.trim(),
      amount: value,
      loan_date: date,
      note: note.trim() || null,
      status: 'pending',
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setPerson('');
    setAmount('');
    setNote('');
    setFilter('pending');
    await reloadLoans();
  }

  async function toggleSettled(loan: Loan) {
    if (!supabase) return;
    const settled = loan.status === 'pending';
    const { error: updateError } = await supabase
      .from('loans')
      .update({ status: settled ? 'settled' : 'pending', settled_at: settled ? new Date().toISOString() : null })
      .eq('id', loan.id);
    if (updateError) setError(updateError.message);
    else await reloadLoans();
  }

  async function removeLoan(loan: Loan) {
    if (!supabase) return;
    if (
      !window.confirm(
        `Delete this udhaar record for ${loan.person_name} (${formatPKR(Number(loan.amount))})?${
          loan.status === 'pending' && loan.direction === 'borrowed'
            ? ' This amount was added to In Your Pocket, so deleting it will remove that addition.'
            : loan.status === 'pending'
              ? ' Udhaar you gave does not affect In Your Pocket, so your pocket will not change.'
              : ''
        }`,
      )
    )
      return;
    const { error: deleteError } = await supabase.from('loans').delete().eq('id', loan.id);
    if (deleteError) setError(deleteError.message);
    else await reloadLoans();
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Udhaar</h2>
          <p className="muted">
            Money you gave to someone, and money you took from someone. Udhaar you gave never deducts from In Your
            Pocket — not when you give it, and not when it is returned. Udhaar you took adds to your pocket while it
            is pending; marking it paid back removes that addition, so your pocket goes down by that amount. Udhaar
            is not counted as an expense or income.
          </p>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Udhaar totals">
        <div className="card kpi">
          <small>Pending — people owe you</small>
          <strong className="text-green">{formatPKR(pendingLent)}</strong>
        </div>
        <div className="card kpi">
          <small>Pending — you owe people</small>
          <strong className="text-clay">{formatPKR(pendingBorrowed)}</strong>
        </div>
        <div className="card kpi">
          <small>Net udhaar</small>
          <strong className={pendingLent - pendingBorrowed < 0 ? 'text-red' : ''}>
            {formatPKR(pendingLent - pendingBorrowed)}
          </strong>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Add udhaar</h3>
        </div>
        <form onSubmit={handleSubmit} className="form">
          <div className="loan-direction" role="group" aria-label="Loan direction">
            <button
              type="button"
              className={direction === 'lent' ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setDirection('lent')}
            >
              I gave money
            </button>
            <button
              type="button"
              className={direction === 'borrowed' ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setDirection('borrowed')}
            >
              I took money
            </button>
          </div>
          <label>
            Person name
            <input value={person} onChange={(e) => setPerson(e.target.value)} placeholder="e.g. Ahmed" required />
          </label>
          <label>
            Amount (PKR)
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500"
              required
            />
          </label>
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. for books, return on Friday" />
          </label>
          {(error || loadError) && (
            <p className="form-error" role="alert">
              {error || loadError}
            </p>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : direction === 'lent' ? 'Save — I gave money' : 'Save — I took money'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h3>Udhaar records</h3>
          <div className="loan-direction" role="group" aria-label="Filter loans">
            {(['pending', 'settled', 'all'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={filter === value ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => setFilter(value)}
              >
                {value === 'pending' ? 'Pending' : value === 'settled' ? 'Settled' : 'All'}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <p className="muted">Loading udhaar…</p>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            <p>{filter === 'pending' ? 'No pending udhaar. Add one above when you give or take money.' : 'Nothing here yet.'}</p>
          </div>
        ) : (
          <ul className="tx-list">
            {visible.map((loan) => (
              <li key={loan.id} className="tx-item">
                <div className="tx-main">
                  <span className={`tx-badge ${loan.direction === 'lent' ? 'income' : 'expense'}`}>
                    {loan.direction === 'lent' ? 'Gave' : 'Took'}
                  </span>
                  <div>
                    <strong>{loan.person_name}</strong>
                    <small>
                      {loan.direction === 'lent' ? 'You gave' : 'You took'} ·{' '}
                      {parseISODate(loan.loan_date).toLocaleDateString('en-GB')}
                      {loan.note ? ` · ${loan.note}` : ''}
                      {loan.status === 'settled' ? ' · Settled' : ' · Pending'}
                    </small>
                  </div>
                </div>
                <div className="tx-side">
                  <strong className={loan.direction === 'lent' ? 'text-green' : 'text-clay'}>
                    {formatPKR(Number(loan.amount))}
                  </strong>
                  <div className="tx-actions">
                    <button type="button" className="link-button" onClick={() => void toggleSettled(loan)}>
                      {loan.status === 'pending'
                        ? loan.direction === 'lent'
                          ? 'Mark returned'
                          : 'Mark paid back'
                        : 'Reopen'}
                    </button>
                    <button type="button" className="link-button" onClick={() => void removeLoan(loan)}>
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function SettingsPage({
  profile,
  onProfileChange,
  onSignOut,
}: {
  profile: Profile;
  onProfileChange: (profile: Profile) => void;
  onSignOut: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [accountType, setAccountType] = useState<AccountType>(profile.account_type);
  const [monthlyLimit, setMonthlyLimit] = useState(String(profile.monthly_limit));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    setNotice('');
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        account_type: accountType,
        monthly_limit: Math.max(0, Number(monthlyLimit) || 0),
      })
      .eq('id', profile.id)
      .select()
      .single();
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    onProfileChange(data as Profile);
    setNotice('Settings saved.');
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Settings</h2>
          <p className="muted">{profile.email}</p>
        </div>
      </div>
      <section className="card settings-card">
        <form onSubmit={handleSubmit} className="form">
          <label>
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
          </label>
          <AccountTypePicker value={accountType} onChange={setAccountType} />
          <label>
            Monthly limit (PKR)
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              required
            />
            <small className="field-hint">Use 0 for no limit.</small>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-notice" role="status">
              {notice}
            </p>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save settings'}
          </button>
        </form>
        <hr />
        <button className="btn btn-outline danger-outline" onClick={onSignOut}>
          Sign out
        </button>
      </section>
    </>
  );
}

function AdminPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [allTx, setAllTx] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const [profilesRes, txRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('transactions').select('*'),
      ]);
      if (profilesRes.error || txRes.error) {
        setError(profilesRes.error?.message ?? txRes.error?.message ?? 'Could not load admin data.');
      } else {
        setProfiles((profilesRes.data ?? []) as Profile[]);
        setAllTx((txRes.data ?? []) as Transaction[]);
      }
      setLoading(false);
    })();
  }, []);

  const totals = totalsFor(allTx);
  const students = profiles.filter((p) => p.account_type === 'student').length;
  const jobs = profiles.filter((p) => p.account_type === 'job').length;

  const perUser = useMemo(() => {
    const map = new Map<string, { count: number; expenses: number }>();
    for (const tx of allTx) {
      const entry = map.get(tx.user_id) ?? { count: 0, expenses: 0 };
      entry.count += 1;
      if (tx.type === 'expense') entry.expenses += Number(tx.amount);
      map.set(tx.user_id, entry);
    }
    return map;
  }, [allTx]);

  if (loading) return <p className="muted">Loading admin dashboard…</p>;
  if (error) return <p className="form-error" role="alert">{error}</p>;

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Admin dashboard</h2>
          <p className="muted">User details only — passwords are never stored or shown.</p>
        </div>
      </div>
      <section className="kpi-grid">
        <div className="card kpi">
          <small>Total users</small>
          <strong>{profiles.length}</strong>
        </div>
        <div className="card kpi">
          <small>Students / Job</small>
          <strong>
            {students} / {jobs}
          </strong>
        </div>
        <div className="card kpi">
          <small>Total transactions</small>
          <strong>{allTx.length}</strong>
        </div>
        <div className="card kpi">
          <small>Expenses tracked</small>
          <strong>{formatPKR(totals.expenses)}</strong>
        </div>
        <div className="card kpi">
          <small>Income tracked</small>
          <strong>{formatPKR(totals.income)}</strong>
        </div>
      </section>

      <section className="card table-card">
        <div className="card-header">
          <h3>Users</h3>
          <span className="muted">{profiles.length} registered</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Account</th>
                <th>Monthly limit</th>
                <th>Joined</th>
                <th>Transactions</th>
                <th>Total expenses</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((user) => (
                <tr key={user.id}>
                  <td>{user.full_name || '—'}{user.role === 'admin' ? ' (admin)' : ''}</td>
                  <td>{user.email}</td>
                  <td>{user.account_type === 'student' ? 'Student' : 'Job'}</td>
                  <td>{formatPKR(Number(user.monthly_limit))}</td>
                  <td>{new Date(user.created_at).toLocaleDateString('en-GB')}</td>
                  <td>{perUser.get(user.id)?.count ?? 0}</td>
                  <td>{formatPKR(perUser.get(user.id)?.expenses ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Authenticated shell                                                 */
/* ------------------------------------------------------------------ */

function AppShell({
  profile,
  transactions,
  reload,
  onProfileChange,
  onSignOut,
}: {
  profile: Profile;
  transactions: Transaction[];
  reload: () => Promise<void>;
  onProfileChange: (profile: Profile) => void;
  onSignOut: () => void;
}) {
  const [page, setPage] = useState<Page>('overview');
  const [period, setPeriod] = useState<Period>('monthly');
  const [anchor, setAnchor] = useState(new Date());
  const [modal, setModal] = useState<{ editing: Transaction | null; defaultType: TransactionType } | null>(null);
  const [actionError, setActionError] = useState('');
  const [savings, setSavings] = useState<Saving[]>([]);
  const [savingsLoading, setSavingsLoading] = useState(true);
  const [savingsError, setSavingsError] = useState('');
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loansLoading, setLoansLoading] = useState(true);
  const [loansError, setLoansError] = useState('');

  const reloadSavings = useCallback(async () => {
    if (!supabase) {
      setSavingsLoading(false);
      return;
    }
    setSavingsLoading(true);
    const { data, error: loadError } = await supabase
      .from('savings')
      .select('*')
      .eq('user_id', profile.id)
      .order('saving_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (loadError) {
      setSavings([]);
      setSavingsError(
        /savings|relation|table/i.test(loadError.message)
          ? 'Daily Savings is not set up in the database yet. Run supabase/migrations/002_wallet_loans.sql in Supabase, then refresh.'
          : loadError.message,
      );
    } else {
      setSavingsError('');
      setSavings((data ?? []) as Saving[]);
    }
    setSavingsLoading(false);
  }, [profile.id]);

  // Loans live at App level (like savings) so Overview's In Your Pocket can
  // include pending udhaar taken (adds). Udhaar given has zero pocket effect.
  const reloadLoans = useCallback(async () => {
    if (!supabase) {
      setLoansLoading(false);
      return;
    }
    setLoansLoading(true);
    const { data, error: loadError } = await supabase
      .from('loans')
      .select('*')
      .eq('user_id', profile.id)
      .order('loan_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (loadError) {
      setLoans([]);
      setLoansError(
        /loans|relation|table/i.test(loadError.message)
          ? 'Udhaar is not set up in the database yet. Run supabase/migrations/002_wallet_loans.sql in Supabase, then refresh.'
          : loadError.message,
      );
    } else {
      setLoansError('');
      setLoans((data ?? []) as Loan[]);
    }
    setLoansLoading(false);
  }, [profile.id]);

  useEffect(() => {
    void reloadSavings();
    void reloadLoans();
  }, [reloadSavings, reloadLoans]);

  const nav: { value: Page; label: string; icon: string }[] = [
    { value: 'overview', label: 'Overview', icon: '🏠' },
    { value: 'transactions', label: 'History', icon: '🧾' },
    { value: 'analytics', label: 'Analytics', icon: '📊' },
    { value: 'savings', label: 'Savings', icon: '🐷' },
    { value: 'loans', label: 'Udhaar', icon: '🤝' },
    { value: 'settings', label: 'Settings', icon: '⚙️' },
    ...(profile.role === 'admin' ? [{ value: 'admin' as Page, label: 'Admin', icon: '🛡️' }] : []),
  ];

  async function saveTransaction(values: TransactionValues) {
    if (!supabase) return;
    const payload = { ...values, note: values.note || null, user_id: profile.id };
    const result = modal?.editing
      ? await supabase.from('transactions').update(payload).eq('id', modal.editing.id)
      : await supabase.from('transactions').insert(payload);
    if (result.error) throw new Error(result.error.message);
    await reload();
  }

  async function deleteTransaction(tx: Transaction) {
    if (!supabase) return;
    if (!window.confirm(`Delete “${tx.title}” (${formatPKR(Number(tx.amount))})?`)) return;
    const { error } = await supabase.from('transactions').delete().eq('id', tx.id);
    if (error) {
      setActionError(error.message);
      return;
    }
    await reload();
  }

  const pageProps: PageProps = {
    profile,
    transactions,
    period,
    setPeriod,
    anchor,
    setAnchor,
    onAdd: (type) => setModal({ editing: null, defaultType: type }),
    onEdit: (tx) => setModal({ editing: tx, defaultType: tx.type }),
    onDelete: deleteTransaction,
    onProfileChange,
    savings,
    savingsLoading,
    savingsError,
    reloadSavings,
    onOpenSavings: () => setPage('savings'),
    onOpenLoans: () => setPage('loans'),
    loans,
    loansLoading,
    loansError,
    reloadLoans,
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <div className="sidebar-user">
          <strong>{profile.full_name || profile.email}</strong>
          <small>{profile.account_type === 'student' ? 'Student Account' : 'Job Account'}</small>
        </div>
        <nav aria-label="App">
          {nav.map((item) => (
            <button key={item.value} className={page === item.value ? 'nav-item active' : 'nav-item'} onClick={() => setPage(item.value)}>
              <span aria-hidden="true">{item.icon}</span> {item.value === 'transactions' ? 'Transactions' : item.label}
            </button>
          ))}
        </nav>
        <button className="btn btn-primary btn-block" onClick={() => setModal({ editing: null, defaultType: 'expense' })}>
          + Add expense
        </button>
        <button className="link-button sidebar-signout" onClick={onSignOut}>
          Sign out
        </button>
      </aside>

      <header className="mobile-topbar">
        <Logo />
        <button className="icon-button mobile-settings" aria-label="Settings" onClick={() => setPage('settings')}>⚙️</button>
      </header>

      <main className="app-main">
        {actionError && (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        )}
        {page === 'overview' && <OverviewPage {...pageProps} />}
        {page === 'transactions' && <TransactionsPage {...pageProps} />}
        {page === 'analytics' && <AnalyticsPage {...pageProps} />}
        {page === 'savings' && (
          <SavingsPage
            profile={profile}
            savings={savings}
            loading={savingsLoading}
            loadError={savingsError}
            reloadSavings={reloadSavings}
          />
        )}
        {page === 'loans' && (
          <LoansPage
            profile={profile}
            loans={loans}
            loading={loansLoading}
            loadError={loansError}
            reloadLoans={reloadLoans}
          />
        )}
        {page === 'settings' && (
          <SettingsPage profile={profile} onProfileChange={onProfileChange} onSignOut={onSignOut} />
        )}
        {page === 'admin' && profile.role === 'admin' && <AdminPage />}
      </main>

      <nav className="bottom-nav" aria-label="App">
        {nav.filter((item) => item.value !== 'settings' && item.value !== 'admin').map((item) => (
          <button key={item.value} className={page === item.value ? 'active' : ''} aria-current={page === item.value ? 'page' : undefined} onClick={() => setPage(item.value)}>
            <span className="bottom-nav-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <button
        className="fab"
        aria-label="Quick add expense"
        title="Quick add expense"
        onClick={() => setModal({ editing: null, defaultType: 'expense' })}
      >
        <span className="fab-plus" aria-hidden="true">+</span><span className="fab-label">Quick Add</span>
      </button>

      {modal && (
        <TransactionModal
          accountType={profile.account_type}
          initial={modal.editing}
          defaultType={modal.defaultType}
          onClose={() => setModal(null)}
          onSave={saveTransaction}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Root                                                                */
/* ------------------------------------------------------------------ */

export default function App() {
  const [view, setView] = useState<AuthView>('landing');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState('');

  const loadUserData = useCallback(async (userId: string) => {
    if (!supabase) return;
    const [profileRes, txRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false }),
    ]);
    if (profileRes.error) setLoadError(profileRes.error.message);
    else setProfile((profileRes.data as Profile | null) ?? null);
    if (!txRes.error) setTransactions((txRes.data ?? []) as Transaction[]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) await loadUserData(data.session.user.id);
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setView('reset');
      setSession(nextSession);
      if (nextSession) {
        await loadUserData(nextSession.user.id);
      } else {
        setProfile(null);
        setTransactions([]);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserData]);

  if (!supabase) return <SetupScreen />;

  if (loading) {
    return (
      <main className="setup-page">
        <div className="setup-card center">
          <Logo />
          <p className="muted">Loading Expenso…</p>
        </div>
      </main>
    );
  }

  if (view === 'reset' && session) {
    return <AuthPage view="reset" setView={setView} />;
  }

  if (!session) {
    if (view === 'landing') {
      return <Landing onLogin={() => setView('login')} onRegister={() => setView('register')} />;
    }
    return <AuthPage view={view} setView={setView} />;
  }

  if (loadError) {
    return (
      <main className="setup-page">
        <div className="setup-card">
          <Logo />
          <h1>We could not load your account</h1>
          <p className="form-error" role="alert">
            {loadError}
          </p>
          <p className="muted">
            If you are the site owner, check that the SQL migration in <code>supabase/migrations/001_init.sql</code>{' '}
            has been run in your Supabase project.
          </p>
          <button className="btn btn-primary" onClick={() => supabase?.auth.signOut()}>
            Sign out
          </button>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="setup-page">
        <div className="setup-card center">
          <Logo />
          <p className="muted">Preparing your account…</p>
          <button className="btn btn-outline" onClick={() => loadUserData(session.user.id)}>
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!profile.full_name.trim()) {
    return <CompleteProfile profile={profile} onSaved={setProfile} />;
  }

  return (
    <AppShell
      profile={profile}
      transactions={transactions}
      reload={() => loadUserData(session.user.id)}
      onProfileChange={setProfile}
      onSignOut={async () => {
        await supabase?.auth.signOut();
        setView('landing');
      }}
    />
  );
}
