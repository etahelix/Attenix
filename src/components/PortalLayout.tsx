import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarDays,
  Calculator,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileBarChart2,
  FileCheck2,
  FileWarning,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Table2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { OfflineIndicator, PWAInstallButton } from './PWAComponents';
import { EtaHelixLogo, SrecLogo } from './BrandAssets';
import type { UserRole } from '../types/domain';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Students', to: '/admin/students', icon: GraduationCap },
  { label: 'Teachers', to: '/admin/teachers', icon: Users },
  { label: 'Departments', to: '/admin/departments', icon: Building2 },
  { label: 'Classes', to: '/admin/classes', icon: Layers },
  { label: 'Subjects', to: '/admin/subjects', icon: BookOpen },
  { label: 'Academic Management', to: '/admin/academic-years', icon: CalendarDays },
  { label: 'Timetable', to: '/admin/timetable', icon: Calendar },
  { label: 'Attendance', to: '/admin/attendance', icon: ClipboardCheck },
  { label: 'Teacher Registers', to: '/admin/attendance/teachers', icon: UserCheck },
  { label: 'Overall Attendance', to: '/admin/attendance/overall', icon: Table2 },
  { label: 'Leave and On Duty', to: '/admin/leave', icon: FileCheck2 },
  { label: 'Corrections', to: '/admin/corrections', icon: CheckSquare },
  { label: 'Reports', to: '/admin/reports', icon: FileBarChart2 },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  { label: 'User Management', to: '/admin/users', icon: UserCheck },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ShieldCheck },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const TEACHER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/teacher/dashboard', icon: LayoutDashboard },
  { label: "Today's Schedule", to: '/teacher/schedule', icon: Clock },
  { label: 'Mark Attendance', to: '/teacher/attendance/register', icon: ClipboardCheck },
  { label: 'My Classes', to: '/teacher/classes', icon: Layers },
  { label: 'Timetable', to: '/teacher/timetable', icon: Calendar },
  { label: 'Pending Attendance', to: '/teacher/attendance/pending', icon: FileWarning },
  { label: 'Reports', to: '/teacher/reports', icon: FileBarChart2 },
  { label: 'Profile', to: '/teacher/profile', icon: User },
  { label: 'Settings', to: '/teacher/settings', icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'My Attendance', to: '/student/attendance/today', icon: ClipboardCheck },
  { label: 'Subject Attendance', to: '/student/attendance/subject', icon: BookOpen },
  { label: 'Attendance Calendar', to: '/student/calendar', icon: CalendarDays },
  { label: 'Attendance Calculator', to: '/student/calculator', icon: Calculator },
  { label: 'Timetable', to: '/student/timetable', icon: Calendar },
  { label: 'Leave', to: '/student/leave/history', icon: FileCheck2 },
  { label: 'On Duty', to: '/student/on-duty/history', icon: UserCheck },
  { label: 'Corrections', to: '/student/corrections', icon: CheckSquare },
  { label: 'Reports', to: '/student/reports', icon: FileBarChart2 },
  { label: 'Notifications', to: '/student/notifications', icon: Bell },
  { label: 'Profile', to: '/student/profile', icon: User },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export const PortalLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    profile,
    canAdminPreview,
    effectiveRole,
    previewOverride,
    setPreviewOverride,
    logout,
  } = useAuth();
  const { settings, notifications, teachers, students } = useData();
  const { theme, toggleTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const role: UserRole = effectiveRole || 'student';
  const navItems =
    role === 'admin' ? ADMIN_NAV : role === 'teacher' ? TEACHER_NAV : STUDENT_NAV;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.map((segment, idx) => ({
      label: segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      to: '/' + parts.slice(0, idx + 1).join('/'),
    }));
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (role === 'admin') {
      navigate(`/admin/students?q=${encodeURIComponent(q)}`);
    } else if (role === 'teacher') {
      navigate(`/teacher/classes?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/student/subjects?q=${encodeURIComponent(q)}`);
    }
  };

  const mobileBottomItems = navItems.slice(0, 4);

  return (
    <div className="min-h-screen w-full overflow-x-clip flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-[#0F294A] text-white transition-all duration-150 shrink-0 no-print ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-20 flex items-center justify-between px-3.5 border-b border-white/10">
          <Link to={`/${role}/dashboard`} className="flex items-center gap-2.5 min-w-0">
            <EtaHelixLogo className="w-12 h-12 rounded-lg object-contain bg-white p-0.5 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-display text-sm font-bold tracking-[0.16em] whitespace-nowrap block truncate">
                  A T T E N I X
                </span>
                <span className="text-[10px] text-slate-300 whitespace-nowrap block truncate">
                  Eta Helix · SREC
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to !== `/${role}/dashboard` && location.pathname.startsWith(item.to + '/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                title={item.label}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/10 space-y-1">
          {role !== 'teacher' && (
            <Link
              to={`/${role === 'admin' ? 'help' : `${role}/help`}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Help &amp; Support</span>}
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-red-500/20 hover:text-white whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0F294A] text-white flex flex-col h-full">
            <div className="h-20 flex items-center justify-between px-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <EtaHelixLogo className="w-11 h-11 rounded-lg bg-white object-contain p-0.5" />
                <SrecLogo className="w-11 h-11 rounded-lg bg-white object-contain p-0.5" />
                <span className="font-display text-sm font-bold tracking-[0.14em]">A T T E N I X</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-md hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-red-500/20"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* Top Bar */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="sm:hidden font-display text-xs font-bold tracking-[0.14em] text-[#0F294A] dark:text-white truncate">
              A T T E N I X
            </span>
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0 flex-1 overflow-hidden">
              <SrecLogo className="w-8 h-8 rounded-md object-contain shrink-0 border border-slate-200 dark:border-slate-700 p-0.5" />
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                {settings.institutionName}
              </span>
              {breadcrumbs.map((bc) => (
                <React.Fragment key={bc.to}>
                  <span aria-hidden="true">/</span>
                  <Link
                    to={bc.to}
                    className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                  >
                    {bc.label}
                  </Link>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search register no, name..."
                className="w-48 lg:w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              />
            </form>

            {canAdminPreview && (
              <div className="hidden xl:flex items-center gap-1.5">
                <select
                  aria-label="Admin Role Preview"
                  value={
                    previewOverride
                      ? `${previewOverride.role}:${previewOverride.teacherId || previewOverride.studentId || ''}`
                      : 'admin'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'admin') {
                      setPreviewOverride(null);
                      navigate('/admin/dashboard');
                    } else if (val.startsWith('teacher:')) {
                      const tId = val.split(':')[1];
                      const t = teachers.find((x) => x.id === tId);
                      setPreviewOverride({ role: 'teacher', teacherId: tId, displayName: t?.name });
                      navigate('/teacher/dashboard');
                    } else if (val.startsWith('student:')) {
                      const sId = val.split(':')[1];
                      const s = students.find((x) => x.id === sId);
                      setPreviewOverride({
                        role: 'student',
                        studentId: sId,
                        sectionId: s?.sectionId,
                        displayName: s?.name,
                      });
                      navigate('/student/dashboard');
                    }
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  <option value="admin">View: Administrator</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={`teacher:${t.id}`}>
                      Preview Teacher: {t.name}
                    </option>
                  ))}
                  {students.slice(0, 8).map((s) => (
                    <option key={s.id} value={`student:${s.id}`}>
                      Preview Student: {s.registerNumber} ({s.name})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <span className="hidden sm:inline-flex">
              <PWAInstallButton compact />
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded bg-red-600 text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-3 z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold">Notifications ({unreadCount} unread)</span>
                    <Link
                      to={`/${role}/notifications`}
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <Link
                          key={n.id}
                          to={n.linkPath || `/${role}/notifications`}
                          onClick={() => setNotifOpen(false)}
                          className="block py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-1 rounded"
                        >
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="w-6 h-6 rounded bg-[#0F294A] text-white flex items-center justify-center text-[11px] font-semibold">
                  {(previewOverride?.displayName || profile?.displayName || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {previewOverride?.displayName || profile?.displayName || 'Account'}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-2 z-40">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold truncate">{profile?.displayName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{profile?.email}</p>
                    <p className="text-[11px] text-slate-500 capitalize mt-0.5">Role: {role}</p>
                  </div>
                  <Link
                    to={`/${role}/profile`}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 mt-1"
                  >
                    My Profile
                  </Link>
                  <Link
                    to={`/${role}/settings`}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Account Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left rounded-lg px-2.5 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          key={location.pathname}
          className="flex-1 min-w-0 w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 pb-20 lg:pb-8 max-w-[1440px] mx-auto animate-page-enter"
        >
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-4 h-14 no-print">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-[#0F294A] dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-[76px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <OfflineIndicator />
    </div>
  );
};
