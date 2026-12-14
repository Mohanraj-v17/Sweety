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
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { formatHeaderDate, getGreeting } from '../utils/dateHelpers';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/readings', label: 'Blood Glucose', icon: Droplets },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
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
    <div className="min-h-screen bg-[#F8F9FC] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#ECECF4] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[72px] px-6 flex items-center justify-between border-b border-[#F2F2F8] shrink-0">
          <Logo to="/" showTagline />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden h-8 w-8 rounded-[10px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[#F4F5FA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-lavender-50 text-lavender-600 shadow-[inset_0_0_0_1px_rgba(129,117,229,0.16)]'
                    : 'text-ink-muted hover:text-ink hover:bg-[#F6F6FB]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-lavender-500' : 'text-ink-subtle'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#F2F2F8] space-y-3 shrink-0">
          <div className="rounded-[14px] bg-mint-50 border border-mint-200/70 px-3.5 py-3">
            <p className="text-xs font-semibold text-mint-700">
              Daily Target Guide
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-mint-700/85">
              Fasting: 70–100 mg/dL
              <br />
              Post-meal: &lt;140 mg/dL
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-semibold text-coral-600 hover:bg-coral-50 transition-colors"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-[72px] bg-white/95 backdrop-blur-sm border-b border-[#ECECF4] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 rounded-[12px] border border-[#ECECF4] flex items-center justify-center text-ink hover:bg-[#F6F6FB] shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">
                {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
              </p>
              <p className="text-xs font-medium text-ink-muted truncate">
                {formatHeaderDate()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative h-10 w-10 rounded-[12px] border border-[#ECECF4] bg-white hover:bg-[#F8F9FC] flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
              >
                <Bell className="h-[18px] w-[18px]" />
                <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-lavender-500 ring-2 ring-white" />
              </button>

              {notifOpen && (
                <div className="fixed left-4 right-4 top-[76px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-[16px] border border-[#ECECF4] shadow-modal p-4 z-50">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#F2F2F8]">
                    <p className="text-sm font-bold text-ink">Health Reminders</p>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-lavender-50 text-lavender-600">
                      Active
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div className="p-2.5 rounded-[12px] bg-[#F8F9FC] border border-[#EFEFF6]">
                      <p className="font-semibold text-ink">
                        Track all 4 daily time slots
                      </p>
                      <p className="text-ink-muted mt-0.5 leading-relaxed">
                        Consistent Morning, Breakfast, Lunch, and Dinner checks
                        give clearer monthly trends.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-[12px] border border-[#ECECF4] bg-white hover:bg-[#F8F9FC] transition-colors"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="h-7 w-7 rounded-[9px] bg-lavender-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:block text-left max-w-[130px] truncate text-sm font-semibold text-ink">
                  {user?.name || 'Account'}
                </span>
                <ChevronDown className="h-4 w-4 text-ink-subtle shrink-0" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-white rounded-[16px] border border-[#ECECF4] shadow-modal py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#F2F2F8]">
                    <p className="text-sm font-bold text-ink truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {user?.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('/settings')}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink hover:bg-[#F8F9FC] transition-colors text-left"
                  >
                    <UserIcon className="h-4 w-4 text-ink-muted" />
                    Profile &amp; Settings
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-coral-600 hover:bg-coral-50 transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-page-enter">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
