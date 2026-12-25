import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Droplets,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronDown,
  User as UserIcon,
  Stethoscope,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { formatHeaderDate, getGreeting } from '../utils/dateHelpers';

const PATIENT_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/readings', label: 'Blood Glucose', icon: Droplets },
  { to: '/insights', label: 'AI & Insights', icon: Sparkles },
  { to: '/reports', label: 'Reports & Trends', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const DOCTOR_NAV_ITEMS = [
  { to: '/doctor', label: 'Doctor Portal', icon: Stethoscope, end: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const isDoctor = user?.role === 'DOCTOR';
  const navItems = isDoctor ? DOCTOR_NAV_ITEMS : PATIENT_NAV_ITEMS;
  const homePath = isDoctor ? '/doctor' : '/';

  useEffect(() => {
    setSidebarOpen(false);
    setProfileMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`print:hidden fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-100 shrink-0">
          <Logo to={homePath} showTagline />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden h-8 w-8 rounded-[10px] flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto"
        >
          <p className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {isDoctor ? 'Clinical Workspace' : 'Patient Care'}
          </p>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-teal-50 text-teal-700 shadow-[inset_0_0_0_1px_rgba(13,148,136,0.18)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-teal-600' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3 shrink-0">
          {isDoctor ? (
            <div className="rounded-[14px] bg-slate-900 text-white px-3.5 py-3">
              <p className="text-xs font-semibold flex items-center gap-1.5 text-teal-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Clinician Mode
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                Review assigned patient trends and daily reminder dispatches.
              </p>
            </div>
          ) : (
            <div className="rounded-[14px] bg-emerald-50/80 border border-emerald-200/70 px-3.5 py-3">
              <p className="text-xs font-semibold text-emerald-800">
                Clinical Target Guide
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-700">
                Fasting: {user?.fastingTargetMin ?? 70}–{user?.fastingTargetMax ?? 100} mg/dL
                <br />
                Post-meal: &lt;{user?.postMealTargetMax ?? 140} mg/dL
              </p>
              {user?.doctor && (
                <p className="mt-2 pt-2 border-t border-emerald-200/60 text-[11px] font-medium text-emerald-800 truncate">
                  Doctor: {user.doctor.name}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="print:hidden sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 rounded-[12px] border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
                </p>
                <span
                  className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    isDoctor
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-teal-50 text-teal-700 border border-teal-200'
                  }`}
                >
                  {isDoctor ? 'Doctor' : 'Patient'}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500 truncate">
                {formatHeaderDate()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative h-10 w-10 rounded-[12px] border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors"
              >
                <Bell className="h-[18px] w-[18px]" />
                <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-teal-500 ring-2 ring-white" />
              </button>

              {notifOpen && (
                <div className="fixed left-4 right-4 top-[76px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-[16px] border border-slate-200 shadow-modal p-4 z-50">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900">
                      {isDoctor ? 'Care Alerts' : 'Health Reminders'}
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700">
                      BullMQ Active
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div className="p-2.5 rounded-[12px] bg-slate-50 border border-slate-100">
                      <p className="font-semibold text-slate-900">
                        {isDoctor
                          ? 'Automated daily check-in monitor'
                          : 'Track all 4 daily time slots'}
                      </p>
                      <p className="text-slate-500 mt-0.5 leading-relaxed">
                        {isDoctor
                          ? 'Patients with fewer than 4 readings are flagged in your reminder log.'
                          : 'Consistent Morning, Breakfast, Lunch, and Dinner checks unlock accurate A1C estimates.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-[12px] border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="h-7 w-7 rounded-[9px] bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:block text-left max-w-[130px] truncate text-sm font-semibold text-slate-900">
                  {user?.name || 'Account'}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-white rounded-[16px] border border-slate-200 shadow-modal py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {user?.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('/settings')}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors text-left"
                  >
                    <UserIcon className="h-4 w-4 text-slate-400" />
                    Profile &amp; Settings
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 animate-page-enter">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
