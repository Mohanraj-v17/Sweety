import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Save,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { changePassword, updateProfile } from '../services/authService';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters long.';
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        email: email.trim(),
      });
      updateUser(updated);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!passwords.currentPassword) {
      errs.currentPassword = 'Current password is required.';
    }
    if (passwords.newPassword.length < 6) {
      errs.newPassword = 'New password must be at least 6 characters long.';
    }
    if (passwords.confirmPassword !== passwords.newPassword) {
      errs.confirmPassword = 'New passwords do not match.';
    }
    setPwdErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPwd(true);
    try {
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
        confirmPassword: passwords.confirmPassword,
      });
      toast.success('Password updated successfully');
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not change password.'));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage your patient profile, account security, and session preferences
        </p>
      </div>

      {/* Profile Overview Card */}
      <section className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-[16px] bg-lavender-500 text-white text-lg font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-ink truncate">
              {user?.name}
            </h2>
            <p className="text-sm text-ink-muted truncate">{user?.email}</p>
            {user?.createdAt && (
              <p className="mt-1 text-xs text-ink-subtle">
                Member since{' '}
                {new Date(user.createdAt).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="h-10 px-4 rounded-[12px] border border-coral-100 bg-coral-50 hover:bg-coral-100 text-coral-600 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-center"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Profile Information Form */}
        <section className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-[11px] bg-lavender-50 text-lavender-600 flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                Profile Information
              </h2>
              <p className="text-xs text-ink-muted">
                Update your display name and email address
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="settings-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (profileErrors.name)
                      setProfileErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 ${
                    profileErrors.name
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
              </div>
              {profileErrors.name && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {profileErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="settings-email"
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
                  id="settings-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (profileErrors.email)
                      setProfileErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 ${
                    profileErrors.email
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
              </div>
              {profileErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {profileErrors.email}
                </p>
              )}
            </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="h-11 px-5 rounded-[12px] bg-lavender-500 hover:bg-lavender-600 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-[11px] bg-mint-100 text-mint-700 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">Change Password</h2>
              <p className="text-xs text-ink-muted">
                Keep your health account protected
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="current-password"
                  type={showPwd.current ? 'text' : 'password'}
                  value={passwords.currentPassword}
                  onChange={(e) => {
                    setPasswords((prev) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }));
                    if (pwdErrors.currentPassword)
                      setPwdErrors((prev) => ({ ...prev, currentPassword: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.currentPassword
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, current: !prev.current }))
                  }
                  aria-label="Toggle current password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-ink-subtle hover:text-ink"
                >
                  {showPwd.current ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.currentPassword && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {pwdErrors.currentPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="new-password"
                  type={showPwd.next ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={passwords.newPassword}
                  onChange={(e) => {
                    setPasswords((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }));
                    if (pwdErrors.newPassword)
                      setPwdErrors((prev) => ({ ...prev, newPassword: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.newPassword
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, next: !prev.next }))
                  }
                  aria-label="Toggle new password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-ink-subtle hover:text-ink"
                >
                  {showPwd.next ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.newPassword && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {pwdErrors.newPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="confirm-new-password"
                  type={showPwd.confirm ? 'text' : 'password'}
                  value={passwords.confirmPassword}
                  onChange={(e) => {
                    setPasswords((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }));
                    if (pwdErrors.confirmPassword)
                      setPwdErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-ink bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.confirmPassword
                      ? 'border-coral-400 focus:ring-coral-400/20'
                      : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, confirm: !prev.confirm }))
                  }
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-ink-subtle hover:text-ink"
                >
                  {showPwd.confirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.confirmPassword && (
                <p className="mt-1.5 text-xs font-medium text-coral-600">
                  {pwdErrors.confirmPassword}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingPwd}
                className="h-11 px-5 rounded-[12px] bg-ink hover:bg-ink/90 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
