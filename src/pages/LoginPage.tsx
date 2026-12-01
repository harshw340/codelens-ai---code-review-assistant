import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Code2, Loader2 } from 'lucide-react';
import { extractApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { isAuthenticated, demoEnabled, login, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setFormError('Please enter both your email and password.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Invalid email or password.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setFormError('');
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/', { replace: true });
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to launch sample workspace.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-8">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        {/* Left editorial overview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 text-slate-900">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">CodeLens AI</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Structured AI code reviews in seconds.
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-slate-600">
            Paste JavaScript, Python, Java, C++, or C into a Monaco editor and receive an
            actionable quality score, clear explanation, targeted improvements, and a refactored
            version saved to your project history.
          </p>

          <dl className="grid grid-cols-3 gap-6 border-t border-slate-200 pt-6">
            <div>
              <dt className="text-xs text-slate-500">Languages</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">5</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Review scale</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                0–100
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">History</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-slate-900">Saved</dd>
            </div>
          </dl>
        </div>

        {/* Right sign-in card */}
        <div className="lg:col-span-6">
          <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-slate-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Access your projects and saved code reviews.
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              </button>
            </form>

            {demoEnabled && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={submitting || demoLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{demoLoading ? 'Opening sample workspace...' : 'Explore sample workspace'}</span>
                </button>
              </div>
            )}

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
