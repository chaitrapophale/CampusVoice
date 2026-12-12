import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarClock,
  Compass,
  FileText,
  GraduationCap,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useApp } from '@/context/AppContext';

export const AppShell: React.FC = () => {
  const {
    user,
    currentCollege,
    theme,
    toggleTheme,
    notifications,
    markAllNotificationsRead,
    logout,
    isFirebaseMode,
  } = useApp();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/discover', label: 'Find College', icon: Compass },
    { to: '/community', label: 'My Community', icon: Users },
    { to: '/subcommunities', label: 'Subcommunities', icon: Layers },
    { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
    { to: '/resources', label: 'Notes & Resources', icon: BookOpen },
    { to: '/notices', label: 'Notices', icon: FileText },
    { to: '/deadlines', label: 'Deadlines', icon: CalendarClock },
    { to: '/admissions', label: 'Admissions', icon: GraduationCap },
    { to: '/history', label: 'History', icon: History },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#F8F7FC] dark:bg-[#0D0B14] text-slate-900 dark:text-slate-100">
      {/* Desktop Persistent Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#151221] border-r border-[#E8E4F3] dark:border-[#2B2442] z-30">
        <div className="px-5 py-5 border-b border-[#E8E4F3] dark:border-[#2B2442]">
          <NavLink to="/dashboard">
            <BrandLogo size="md" />
          </NavLink>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {(user?.role === 'admin' || user?.role === 'super_admin') && (
            <div className="pt-3 mt-3 border-t border-[#E8E4F3] dark:border-[#2B2442] space-y-1">
              <p className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Administration
              </p>
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </NavLink>
              {user.role === 'super_admin' && (
                <NavLink
                  to="/super-admin"
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`
                  }
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Super Admin</span>
                </NavLink>
              )}
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-[#E8E4F3] dark:border-[#2B2442]">
          <div className="p-3 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
              {currentCollege?.name || 'No College Selected'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {user?.branch} · {user?.academicYear}
            </p>
            <button
              onClick={handleLogout}
              className="mt-2.5 w-full flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 py-1.5 rounded-lg hover:bg-white dark:hover:bg-white/5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 bg-white/85 dark:bg-[#151221]/85 backdrop-blur-md border-b border-[#E8E4F3] dark:border-[#2B2442] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-600 dark:text-slate-300"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9] dark:bg-[#A78BFA]" />
              {isFirebaseMode ? 'Firebase Connected' : 'Local Demo Mode (No Firebase Keys)'}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] transition"
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#6D28D9] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#151221] rounded-2xl shadow-xl border border-[#E8E4F3] dark:border-[#2B2442] p-3 z-50">
                  <div className="flex items-center justify-between px-2 pb-2 border-b border-[#E8E4F3] dark:border-[#2B2442]">
                    <span className="text-sm font-semibold">Notifications</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-xs text-[#6D28D9] dark:text-[#A78BFA] font-medium hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-[#E8E4F3] dark:divide-[#2B2442] max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.link);
                        }}
                        className="w-full text-left p-2.5 hover:bg-[#FAF8FF] dark:hover:bg-white/5 rounded-xl transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {n.title}
                          </span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#6D28D9]" />}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {n.body}
                        </p>
                        <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[#E8E4F3] dark:border-[#2B2442] hover:bg-[#FAF8FF] dark:hover:bg-white/5 transition"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white text-xs font-bold flex items-center justify-center">
                {user?.name?.charAt(0).toUpperCase() || 'S'}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                {user?.name || 'Student'}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#151221] h-full flex flex-col p-4 shadow-2xl z-10">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E4F3] dark:border-[#2B2442]">
              <BrandLogo size="sm" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              {(user?.role === 'admin' || user?.role === 'super_admin') && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#6D28D9] dark:text-[#C4B5FD]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin Console</span>
                </NavLink>
              )}
              {user?.role === 'super_admin' && (
                <NavLink
                  to="/super-admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-amber-600"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Super Admin</span>
                </NavLink>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="mt-2 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-sm font-medium text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#151221]/95 backdrop-blur-md border-t border-[#E8E4F3] dark:border-[#2B2442] px-2 py-1.5 flex items-center justify-around">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-[#6D28D9] dark:text-[#C4B5FD]' : 'text-slate-500'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/community"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-[#6D28D9] dark:text-[#C4B5FD]' : 'text-slate-500'
            }`
          }
        >
          <Users className="w-5 h-5" />
          <span>Community</span>
        </NavLink>
        <NavLink
          to="/assistant"
          className="flex items-center justify-center -mt-6 w-13 h-13 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white shadow-lg shadow-violet-600/35"
          aria-label="AI Voice Assistant"
        >
          <Mic className="w-6 h-6" />
        </NavLink>
        <NavLink
          to="/resources"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-[#6D28D9] dark:text-[#C4B5FD]' : 'text-slate-500'
            }`
          }
        >
          <BookOpen className="w-5 h-5" />
          <span>Notes</span>
        </NavLink>
        <NavLink
          to="/deadlines"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium ${
              isActive ? 'text-[#6D28D9] dark:text-[#C4B5FD]' : 'text-slate-500'
            }`
          }
        >
          <CalendarClock className="w-5 h-5" />
          <span>Deadlines</span>
        </NavLink>
      </nav>
    </div>
  );
};
