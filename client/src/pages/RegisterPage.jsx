import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
  Stethoscope,
  Activity,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'PATIENT',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim() || !EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters long.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
      });
      toast.success('Your Sweety account is ready!');
      navigate(created.role === 'DOCTOR' ? '/doctor' : '/', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="w-full max-w-[460px] mx-auto">
        <div className="flex justify-center mb-7">
          <Logo to="/register" size="lg" showTagline />
        </div>

        <div className="bg-white rounded-[22px] border border-slate-200/90 shadow-card p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Start tracking daily glucose readings or manage assigned patients
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Account Type Selector */}
            <div>
              <span className="block text-sm font-semibold text-slate-900 mb-1.5">
                Account Type
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: 'PATIENT' }))}
                  className={`h-11 rounded-[12px] border text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                    form.role === 'PATIENT'
                      ? 'bg-teal-50 border-teal-500 text-teal-800 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  Patient
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: 'DOCTOR' }))}
                  className={`h-11 rounded-[12px] border text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                    form.role === 'DOCTOR'
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-800 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Stethoscope className="h-4 w-4" />
                  Doctor
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-name"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder={form.role === 'DOCTOR' ? 'Dr. Aarav Nair' : 'Maya Lin'}
                  value={form.name}
                  onChange={handleChange('name')}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.name
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
              </div>
              {errors.name && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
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
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange('email')}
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
                htmlFor="reg-password"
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
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange('password')}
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

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.confirmPassword
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-slate-400 hover:text-slate-900 transition-colors"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.confirmPassword}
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
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-teal-600 hover:text-teal-700"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
