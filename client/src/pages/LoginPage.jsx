import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Welcome back to Sweety!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('demo@sweety.health');
    setPassword('Password123!');
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="w-full max-w-[440px] mx-auto">
        <div className="flex justify-center mb-7">
          <Logo to="/login" size="lg" showTagline />
        </div>

        <div className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-ink tracking-tight">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Sign in to monitor your daily blood glucose readings
            </p>
          </div>

          {/* Demo Account Helper */}
          <div className="mb-6 rounded-[14px] bg-lavender-50/80 border border-lavender-200/70 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-lavender-700 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                Demo Patient Account
              </p>
              <p className="text-[11px] text-ink-muted truncate mt-0.5">
                demo@sweety.health / Password123!
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="shrink-0 h-8 px-3 rounded-[10px] bg-white border border-lavender-200 text-xs font-semibold text-lavender-600 hover:bg-lavender-50 transition-colors"
            >
              Auto-fill
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.email
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password)
                      setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.password
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-ink-subtle hover:text-ink transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 rounded-[12px] bg-lavender-500 hover:bg-lavender-600 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            New to Sweety?{' '}
            <Link
              to="/register"
              className="font-semibold text-lavender-600 hover:text-lavender-700"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
