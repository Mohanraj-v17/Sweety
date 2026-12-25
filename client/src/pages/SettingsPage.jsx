import { useEffect, useState } from 'react';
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
  Stethoscope,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import {
  changePassword,
  fetchDoctors,
  updateProfile,
} from '../services/authService';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [doctorId, setDoctorId] = useState(user?.doctorId || '');
  const [fastingTargetMin, setFastingTargetMin] = useState(
    String(user?.fastingTargetMin ?? 70)
  );
  const [fastingTargetMax, setFastingTargetMax] = useState(
    String(user?.fastingTargetMax ?? 100)
  );
  const [postMealTargetMax, setPostMealTargetMax] = useState(
    String(user?.postMealTargetMax ?? 140)
  );
  const [doctors, setDoctors] = useState([]);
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

  useEffect(() => {
    if (user?.role !== 'PATIENT') return;
    fetchDoctors()
      .then(setDoctors)
      .catch(() => {});
  }, [user?.role]);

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
      const payload = {
        name: name.trim(),
        email: email.trim(),
      };
      if (user?.role === 'PATIENT') {
        payload.doctorId = doctorId || null;
        payload.fastingTargetMin = Number.parseInt(fastingTargetMin, 10);
        payload.fastingTargetMax = Number.parseInt(fastingTargetMax, 10);
        payload.postMealTargetMax = Number.parseInt(postMealTargetMax, 10);
      }
      const updated = await updateProfile(payload);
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
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile, assigned care doctor, and account security
        </p>
      </div>

      {/* Profile Overview Card */}
      <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-[16px] bg-slate-900 text-white text-lg font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {user?.name}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
                {user?.role || 'PATIENT'}
              </span>
            </div>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
            {user?.createdAt && (
              <p className="mt-1 text-xs text-slate-400">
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
          className="h-10 px-4 rounded-[12px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-center"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Profile Information Form */}
        <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-[11px] bg-teal-50 text-teal-600 flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Profile Information
              </h2>
              <p className="text-xs text-slate-500">
                Update your name, email, and assigned physician
              </p>
            </div>
          </div>

          <form
            onSubmit={handleProfileSubmit}
            noValidate
            className="flex-1 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="settings-name"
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
                    id="settings-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (profileErrors.name)
                        setProfileErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                      profileErrors.name
                        ? 'border-rose-400 focus:ring-rose-400/20'
                        : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                    }`}
                  />
                </div>
                {profileErrors.name && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {profileErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="settings-email"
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
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (profileErrors.email)
                        setProfileErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                      profileErrors.email
                        ? 'border-rose-400 focus:ring-rose-400/20'
                        : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                    }`}
                  />
                </div>
                {profileErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    {profileErrors.email}
                  </p>
                )}
              </div>

              {user?.role === 'PATIENT' && (
                <div>
                  <label
                    htmlFor="settings-doctor"
                    className="block text-sm font-semibold text-slate-900 mb-1.5"
                  >
                    Assigned Care Doctor
                  </label>
                  <div className="relative">
                    <Stethoscope
                      className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <select
                      id="settings-doctor"
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      className="w-full h-11 pl-10 pr-8 rounded-[12px] border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value="">No doctor assigned</option>
                      {doctors.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.name} ({doc.email})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {user?.role === 'PATIENT' && (
                <div className="pt-1">
                  <p className="block text-sm font-semibold text-slate-900 mb-2">
                    Personal Glucose Targets (mg/dL)
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="settings-fmin"
                        className="block text-[11px] font-medium text-slate-500 mb-1"
                      >
                        Fasting Min
                      </label>
                      <input
                        id="settings-fmin"
                        type="number"
                        min={50}
                        max={120}
                        value={fastingTargetMin}
                        onChange={(e) => setFastingTargetMin(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-[10px] border border-slate-200 text-sm font-semibold text-slate-900 tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="settings-fmax"
                        className="block text-[11px] font-medium text-slate-500 mb-1"
                      >
                        Fasting Max
                      </label>
                      <input
                        id="settings-fmax"
                        type="number"
                        min={80}
                        max={180}
                        value={fastingTargetMax}
                        onChange={(e) => setFastingTargetMax(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-[10px] border border-slate-200 text-sm font-semibold text-slate-900 tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="settings-pmax"
                        className="block text-xs font-medium text-slate-500 mb-1 truncate"
                      >
                        Post-Meal Max
                      </label>
                      <input
                        id="settings-pmax"
                        type="number"
                        min={100}
                        max={260}
                        value={postMealTargetMax}
                        onChange={(e) => setPostMealTargetMax(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-[10px] border border-slate-200 text-sm font-semibold text-slate-900 tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="h-11 px-5 rounded-[12px] bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="bg-white rounded-[20px] border border-slate-200/80 shadow-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-9 w-9 rounded-[11px] bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Change Password
              </h2>
              <p className="text-xs text-slate-500">
                Keep your health account protected
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.currentPassword
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, current: !prev.current }))
                  }
                  aria-label="Toggle current password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-slate-400 hover:text-slate-900"
                >
                  {showPwd.current ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.currentPassword && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {pwdErrors.currentPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.newPassword
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, next: !prev.next }))
                  }
                  aria-label="Toggle new password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-slate-400 hover:text-slate-900"
                >
                  {showPwd.next ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.newPassword && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {pwdErrors.newPassword}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className={`w-full h-11 pl-10 pr-11 rounded-[12px] border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                    pwdErrors.confirmPassword
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPwd((prev) => ({ ...prev, confirm: !prev.confirm }))
                  }
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-slate-400 hover:text-slate-900"
                >
                  {showPwd.confirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {pwdErrors.confirmPassword && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {pwdErrors.confirmPassword}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingPwd}
                className="h-11 px-5 rounded-[12px] bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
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
