import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Loader2, Moon, Sun, Users, ShieldCheck, Network } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@ems.com', password: 'Admin@123' },
  { label: 'HR Manager', email: 'hr@ems.com', password: 'Hr@12345' },
];

const FEATURES = [
  { icon: Users, text: 'A single source of truth for every employee record' },
  { icon: Network, text: 'Visual reporting lines that update as your org grows' },
  { icon: ShieldCheck, text: 'Role-based access so people see just what they need' },
];

export default function Login() {
  const { login } = useAuth();
  const { dark, toggleDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: Location })?.from?.pathname || '/dashboard';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  }

  return (
    <div className="relative flex min-h-screen bg-slate-50 dark:bg-[#10151C]">
      <button
        onClick={toggleDark}
        className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-card transition-transform hover:scale-105 dark:border-white/10 dark:bg-[#151B24] dark:text-slate-300"
        aria-label="Toggle dark mode"
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      {/* Hero panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-ink lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 top-10 h-72 w-72 animate-blob rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-96 w-96 animate-blob rounded-full bg-brand-100/10 blur-3xl [animation-delay:-4s]" />
          <div className="absolute left-1/3 top-1/2 h-56 w-56 animate-blob rounded-full bg-accent-500/10 blur-3xl [animation-delay:-8s]" />
        </div>

        <div className="relative animate-fade-in-up">
          <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 font-display text-xl font-bold text-white backdrop-blur">
            E
          </div>
          <h1 className="max-w-md font-display text-3xl font-semibold leading-tight tracking-tight text-white">
            Run your organization with confidence.
          </h1>
          <p className="mt-3 max-w-sm text-sm text-white/70">
            One place for people, reporting lines, and the day-to-day of managing a team.
          </p>

          <ul className="mt-10 space-y-4">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <li
                key={text}
                className="flex items-start gap-3 text-sm text-white/85 animate-fade-in-up"
                style={{ animationDelay: `${150 + i * 100}ms` }}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon size={16} />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-1 items-center justify-center px-4 py-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center animate-fade-in-up">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 font-display text-lg font-bold text-white shadow-card lg:hidden">
              E
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink dark:text-slate-100">
              Sign in to EMS
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Manage your team, roles, and reporting lines.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl2 border border-slate-100 bg-white p-6 shadow-card animate-fade-in-up dark:border-white/5 dark:bg-[#151B24]"
            style={{ animationDelay: '80ms' }}
          >
            {error && (
              <div
                className="animate-shake rounded-lg bg-danger-500/10 px-3 py-2 text-sm text-danger-500"
                role="alert"
              >
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink dark:text-slate-200">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring dark:border-white/10 dark:bg-transparent dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink dark:text-slate-200">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-10 text-sm focus-ring dark:border-white/10 dark:bg-transparent dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-600 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div
            className="mt-6 flex flex-wrap items-center justify-center gap-2 animate-fade-in-up"
            style={{ animationDelay: '160ms' }}
          >
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-500 transition-colors hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700 dark:border-white/10 dark:text-slate-400 dark:hover:bg-brand-500/10 dark:hover:text-brand-500"
              >
                Try as {account.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
