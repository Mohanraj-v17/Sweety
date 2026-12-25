import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Stethoscope,
  User,
  Activity,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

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
      const loggedUser = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${loggedUser.name.split(' ')[0]}!`);
      navigate(loggedUser.role === 'DOCTOR' ? '/doctor' : '/', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Clinical Hero Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-900 text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <Logo to="/login" size="lg" showTagline light />
          <div className="mt-14 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Clinical Diabetes Companion
            </span>
            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
              Turn daily glucose logs into clear clinical insights.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Record Morning Fasting and post-meal readings, track Time-in-Range &amp;
              estimated A1C, and connect seamlessly with your care doctor.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-3 pt-10">
          <div className="rounded-[16px] bg-white/5 border border-white/10 p-4 flex items-start gap-3">
            <Activity className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">4-Slot Daily Tracking &amp; Insights</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Instant feedback on fasting and post-meal patterns with Redis-cached reports.
              </p>
            </div>
          </div>
          <div className="rounded-[16px] bg-white/5 border border-white/10 p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Doctor Care Portal &amp; BullMQ Alerts</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Assigned physicians monitor patient trends and daily reminder dispatches.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="lg:col-span-7 flex flex-col justify-center py-10 px-4 sm:px-8">
        <div className="w-full max-w-[460px] mx-auto">
          <div className="flex justify-center lg:hidden mb-7">
            <Logo to="/login" size="lg" showTagline />
          </div>

          <div className="bg-white rounded-[22px] border border-slate-200/90 shadow-card p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Sign in to Sweety
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Choose a demo account below or enter your credentials
              </p>
            </div>

            {/* Dual Demo Account Quick-Fill */}
            <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('demo@sweety.health')}
                className="text-left rounded-[14px] border border-teal-200 bg-teal-50/70 hover:bg-teal-50 p-3 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-teal-600" />
                    Patient Demo
                  </span>
                  <span className="text-[10px] font-semibold text-teal-700 underline">
                    Fill
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 truncate mt-1">
                  demo@sweety.health
                </p>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('doctor@sweety.health')}
                className="text-left rounded-[14px] border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 p-3 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-indigo-600" />
                    Doctor Demo
                  </span>
                  <span className="text-[10px] font-semibold text-indigo-700 underline">
                    Fill
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 truncate mt-1">
                  doctor@sweety.health
                </p>
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-slate-900 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.email
                        ? 'border-rose-400 focus:ring-rose-400/20'
                        : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-slate-900 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.password
                        ? 'border-rose-400 focus:ring-rose-400/20'
                        : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 mt-2 rounded-[12px] bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2"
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

            <p className="mt-6 text-center text-sm text-slate-500">
              New to Sweety?{' '}
              <Link
                to="/register"
                className="font-semibold text-teal-600 hover:text-teal-700"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
