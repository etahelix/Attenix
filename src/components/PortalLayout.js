var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import React, { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  X
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { useTheme } from "../contexts/ThemeContext";
import { OfflineIndicator, PWAInstallButton } from "./PWAComponents";
import { AttenixDuotoneTitle, EtaHelixAttribution, EtaHelixLogo, SrecLogo, StudentAvatar } from "./BrandAssets";
const ADMIN_NAV = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", to: "/admin/students", icon: GraduationCap },
  { label: "Teachers", to: "/admin/teachers", icon: Users },
  { label: "Departments", to: "/admin/departments", icon: Building2 },
  { label: "Classes", to: "/admin/classes", icon: Layers },
  { label: "Subjects", to: "/admin/subjects", icon: BookOpen },
  { label: "Academic Management", to: "/admin/academic-years", icon: CalendarDays },
  { label: "Timetable", to: "/admin/timetable", icon: Calendar },
  { label: "Attendance", to: "/admin/attendance", icon: ClipboardCheck },
  { label: "Teacher Registers", to: "/admin/attendance/teachers", icon: UserCheck },
  { label: "Overall Attendance", to: "/admin/attendance/overall", icon: Table2 },
  { label: "Leave and On Duty", to: "/admin/leave", icon: FileCheck2 },
  { label: "Corrections", to: "/admin/corrections", icon: CheckSquare },
  { label: "Reports", to: "/admin/reports", icon: FileBarChart2 },
  { label: "Notifications", to: "/admin/notifications", icon: Bell },
  { label: "User Management", to: "/admin/users", icon: UserCheck },
  { label: "Audit Logs", to: "/admin/audit-logs", icon: ShieldCheck },
  { label: "Settings", to: "/admin/settings", icon: Settings }
];
const TEACHER_NAV = [
  { label: "Dashboard", to: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "Today's Schedule", to: "/teacher/schedule", icon: Clock },
  { label: "Mark Attendance", to: "/teacher/attendance/register", icon: ClipboardCheck },
  { label: "My Classes", to: "/teacher/classes", icon: Layers },
  { label: "Timetable", to: "/teacher/timetable", icon: Calendar },
  { label: "Pending Attendance", to: "/teacher/attendance/pending", icon: FileWarning },
  { label: "Reports", to: "/teacher/reports", icon: FileBarChart2 },
  { label: "Profile", to: "/teacher/profile", icon: User },
  { label: "Settings", to: "/teacher/settings", icon: Settings }
];
const STUDENT_NAV = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Attendance", to: "/student/attendance/today", icon: ClipboardCheck },
  { label: "Subject Attendance", to: "/student/attendance/subject", icon: BookOpen },
  { label: "Attendance Calendar", to: "/student/calendar", icon: CalendarDays },
  { label: "Attendance Calculator", to: "/student/calculator", icon: Calculator },
  { label: "Timetable", to: "/student/timetable", icon: Calendar },
  { label: "Leave", to: "/student/leave/history", icon: FileCheck2 },
  { label: "On Duty", to: "/student/on-duty/history", icon: UserCheck },
  { label: "Corrections", to: "/student/corrections", icon: CheckSquare },
  { label: "Reports", to: "/student/reports", icon: FileBarChart2 },
  { label: "Notifications", to: "/student/notifications", icon: Bell },
  { label: "Profile", to: "/student/profile", icon: User },
  { label: "Settings", to: "/student/settings", icon: Settings }
];
const PortalLayout = /* @__PURE__ */ __name(({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    profile,
    canAdminPreview,
    effectiveRole,
    previewOverride,
    setPreviewOverride,
    logout
  } = useAuth();
  const { settings, notifications, teachers, students } = useData();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const role = effectiveRole || "student";
  const navItems = role === "admin" ? ADMIN_NAV : role === "teacher" ? TEACHER_NAV : STUDENT_NAV;
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );
  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split("/").filter(Boolean);
    return parts.map((segment, idx) => ({
      label: segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      to: "/" + parts.slice(0, idx + 1).join("/")
    }));
  }, [location.pathname]);
  const handleLogout = /* @__PURE__ */ __name(async () => {
    await logout();
    navigate("/login");
  }, "handleLogout");
  const handleSearchSubmit = /* @__PURE__ */ __name((e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (role === "admin") {
      navigate(`/admin/students?q=${encodeURIComponent(q)}`);
    } else if (role === "teacher") {
      navigate(`/teacher/classes?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/student/subjects?q=${encodeURIComponent(q)}`);
    }
  }, "handleSearchSubmit");
  const mobileBottomItems = navItems.slice(0, 4);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex bg-slate-50 dark:bg-slate-950 attenix-gradient-mesh text-slate-900 dark:text-slate-100", children: [
    /* @__PURE__ */ jsxs(
      "aside",
      {
        className: `hidden lg:flex flex-col border-r border-white/10 bg-gradient-to-b from-[#091C36] via-[#0F294A] to-[#0B3C49] text-white transition-all duration-200 shrink-0 no-print shadow-xl ${collapsed ? "w-[76px]" : "w-64"}`,
        children: [
          /* @__PURE__ */ jsxs("div", { className: "h-20 flex items-center justify-between px-3.5 border-b border-white/10", children: [
            /* @__PURE__ */ jsxs(Link, { to: `/${role}/dashboard`, className: "flex items-center gap-2.5 min-w-0", children: [
              /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-11 h-11 rounded-2xl object-contain bg-white p-1 shadow-md shrink-0" }),
              !collapsed && /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("span", { className: "font-brand text-sm font-extrabold tracking-[0.16em] whitespace-nowrap block truncate", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-white", children: "A T T E" }),
                  /* @__PURE__ */ jsx("span", { className: "text-teal-300", children: " N I X" })
                ] }),
                /* @__PURE__ */ jsx("span", { className: "text-[10px] text-teal-200/85 whitespace-nowrap block truncate", children: "Eta Helix · SREC" })
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setCollapsed((c) => !c),
                "aria-label": "Toggle sidebar",
                className: "p-1.5 rounded-full hover:bg-white/15 text-slate-200 hover:text-white transition-colors",
                children: collapsed ? /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
              }
            )
          ] }),
          /* @__PURE__ */ jsx("nav", { className: "flex-1 overflow-y-auto py-3 px-2.5 space-y-1", children: navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to || item.to !== `/${role}/dashboard` && location.pathname.startsWith(item.to + "/");
            return /* @__PURE__ */ jsxs(
              Link,
              {
                to: item.to,
                title: item.label,
                className: `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap ${active ? "bg-gradient-to-r from-teal-400/25 to-cyan-400/20 text-white border border-teal-300/35 shadow-sm translate-x-0.5" : "text-slate-300 hover:bg-white/10 hover:text-white"}`,
                children: [
                  /* @__PURE__ */ jsx(Icon, { className: `w-4 h-4 shrink-0 ${active ? "text-teal-300" : ""}` }),
                  !collapsed && /* @__PURE__ */ jsx("span", { className: "truncate", children: item.label })
                ]
              },
              item.to
            );
          }) }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 border-t border-white/10 space-y-1", children: [
            role !== "teacher" && /* @__PURE__ */ jsxs(
              Link,
              {
                to: `/${role === "admin" ? "help" : `${role}/help`}`,
                className: "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap",
                children: [
                  /* @__PURE__ */ jsx(HelpCircle, { className: "w-4 h-4 shrink-0" }),
                  !collapsed && /* @__PURE__ */ jsx("span", { children: "Help & Support" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: handleLogout,
                className: "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-red-500/20 hover:text-white whitespace-nowrap",
                children: [
                  /* @__PURE__ */ jsx(LogOut, { className: "w-4 h-4 shrink-0" }),
                  !collapsed && /* @__PURE__ */ jsx("span", { children: "Logout" })
                ]
              }
            )
          ] })
        ]
      }
    ),
    mobileOpen && /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-50 lg:hidden flex no-print", children: [
      /* @__PURE__ */ jsx("div", { className: "fixed inset-0 bg-slate-950/60 backdrop-blur-sm", onClick: () => setMobileOpen(false) }),
      /* @__PURE__ */ jsxs("aside", { className: "relative z-10 w-72 max-w-[85vw] m-2 rounded-3xl bg-gradient-to-b from-[#091C36] via-[#0F294A] to-[#0B3C49] text-white flex flex-col max-h-[calc(100vh-1rem)] shadow-2xl border border-white/15 animate-scale-in overflow-hidden", children: [
        /* @__PURE__ */ jsxs("div", { className: "h-20 flex items-center justify-between px-4 border-b border-white/10", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsx(SrecLogo, { className: "w-9 h-9 rounded-xl bg-white object-contain p-0.5 shrink-0" }),
            /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-10 h-10 rounded-xl bg-white object-contain p-0.5 ring-2 ring-teal-400/50 shrink-0" }),
            /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxs("span", { className: "font-brand text-sm font-extrabold tracking-[0.14em] block truncate", children: [
                /* @__PURE__ */ jsx("span", { className: "text-white", children: "A T T E" }),
                /* @__PURE__ */ jsx("span", { className: "text-teal-300", children: " N I X" })
              ] }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-teal-200/80 block truncate", children: "Eta Helix · SREC" })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setMobileOpen(false),
              "aria-label": "Close navigation menu",
              className: "p-1.5 rounded-full hover:bg-white/15",
              children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
            }
          )
        ] }),
        /* @__PURE__ */ jsx("nav", { className: "flex-1 overflow-y-auto py-3 px-3 space-y-1", children: navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return /* @__PURE__ */ jsxs(
            Link,
            {
              to: item.to,
              onClick: () => setMobileOpen(false),
              className: `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${active ? "bg-gradient-to-r from-teal-400/25 to-cyan-400/20 text-white border border-teal-300/35" : "text-slate-300 hover:bg-white/10"}`,
              children: [
                /* @__PURE__ */ jsx(Icon, { className: `w-4 h-4 shrink-0 ${active ? "text-teal-300" : ""}` }),
                /* @__PURE__ */ jsx("span", { children: item.label })
              ]
            },
            item.to
          );
        }) }),
        /* @__PURE__ */ jsx("div", { className: "p-3 border-t border-white/10", children: /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: handleLogout,
            className: "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-200 hover:bg-red-500/25 transition-colors",
            children: [
              /* @__PURE__ */ jsx(LogOut, { className: "w-4 h-4" }),
              /* @__PURE__ */ jsx("span", { children: "Logout" })
            ]
          }
        ) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col min-w-0 w-full", children: [
      /* @__PURE__ */ jsx("div", { className: "sticky top-2 sm:top-3 z-30 px-2 sm:px-4 lg:px-6 pt-2 sm:pt-3 no-print", children: /* @__PURE__ */ jsxs("header", { className: "h-14 sm:h-16 rounded-2xl lg:rounded-full attenix-glass-nav px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4 transition-all", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 sm:gap-3 min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setMobileOpen(true),
              "aria-label": "Open menu",
              className: "lg:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0 shadow-sm hover:scale-105 transition-transform",
              children: /* @__PURE__ */ jsx(Menu, { className: "w-4 h-4" })
            }
          ),
          /* @__PURE__ */ jsxs(Link, { to: `/${role}/dashboard`, className: "sm:hidden flex items-center gap-1.5 min-w-0", children: [
            /* @__PURE__ */ jsx(SrecLogo, { className: "w-7 h-7 rounded-full bg-white object-contain p-0.5 border border-slate-200 shrink-0" }),
            /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-7 h-7 rounded-full bg-white object-contain p-0.5 border border-teal-400/60 shrink-0" }),
            /* @__PURE__ */ jsxs("span", { className: "font-brand text-xs font-extrabold tracking-[0.14em] truncate", children: [
              /* @__PURE__ */ jsx("span", { className: "text-[#0F294A] dark:text-white", children: "A T T E" }),
              /* @__PURE__ */ jsx("span", { className: "text-teal-600 dark:text-teal-300", children: " N I X" })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("nav", { "aria-label": "Breadcrumb", className: "hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0 flex-1 overflow-hidden", children: [
            /* @__PURE__ */ jsx(SrecLogo, { className: "w-8 h-8 rounded-full bg-white object-contain shrink-0 border border-slate-200/90 dark:border-slate-700 p-0.5 shadow-sm" }),
            /* @__PURE__ */ jsx(AttenixDuotoneTitle, { className: "text-[11px] tracking-[0.14em] shrink-0" }),
            breadcrumbs.map((bc) => /* @__PURE__ */ jsxs(React.Fragment, { children: [
              /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "text-teal-500", children: "/" }),
              /* @__PURE__ */ jsx(
                Link,
                {
                  to: bc.to,
                  className: "hover:text-[#0F294A] dark:hover:text-teal-300 font-medium whitespace-nowrap transition-colors",
                  children: bc.label
                }
              )
            ] }, bc.to))
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 sm:gap-2.5 shrink-0", children: [
          /* @__PURE__ */ jsxs("form", { onSubmit: handleSearchSubmit, className: "hidden md:flex items-center relative", children: [
            /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400 absolute left-3 pointer-events-none" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "search",
                value: searchQuery,
                onChange: (e) => setSearchQuery(e.target.value),
                placeholder: "Search register no, name...",
                className: "w-44 lg:w-56 rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/60"
              }
            )
          ] }),
          canAdminPreview && /* @__PURE__ */ jsx("div", { className: "hidden xl:flex items-center gap-1.5", children: /* @__PURE__ */ jsxs(
            "select",
            {
              "aria-label": "Admin Role Preview",
              value: previewOverride ? `${previewOverride.role}:${previewOverride.teacherId || previewOverride.studentId || ""}` : "admin",
              onChange: (e) => {
                const val = e.target.value;
                if (val === "admin") {
                  setPreviewOverride(null);
                  navigate("/admin/dashboard");
                } else if (val.startsWith("teacher:")) {
                  const tId = val.split(":")[1];
                  const t = teachers.find((x) => x.id === tId);
                  setPreviewOverride({ role: "teacher", teacherId: tId, displayName: t?.name });
                  navigate("/teacher/dashboard");
                } else if (val.startsWith("student:")) {
                  const sId = val.split(":")[1];
                  const s = students.find((x) => x.id === sId);
                  setPreviewOverride({
                    role: "student",
                    studentId: sId,
                    sectionId: s?.sectionId,
                    displayName: s?.name
                  });
                  navigate("/student/dashboard");
                }
              },
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200",
              children: [
                /* @__PURE__ */ jsx("option", { value: "admin", children: "View: Administrator" }),
                teachers.map((t) => /* @__PURE__ */ jsxs("option", { value: `teacher:${t.id}`, children: [
                  "Preview Teacher: ",
                  t.name
                ] }, t.id)),
                students.slice(0, 8).map((s) => /* @__PURE__ */ jsxs("option", { value: `student:${s.id}`, children: [
                  "Preview Student: ",
                  s.registerNumber,
                  " (",
                  s.name,
                  ")"
                ] }, s.id))
              ]
            }
          ) }),
          /* @__PURE__ */ jsx("span", { className: "hidden sm:inline-flex", children: /* @__PURE__ */ jsx(PWAInstallButton, { compact: true }) }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: toggleTheme,
              "aria-label": "Toggle color theme",
              className: "p-2 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:scale-105 transition-all shadow-sm",
              children: theme === "dark" ? /* @__PURE__ */ jsx(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(Moon, { className: "w-4 h-4" })
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                },
                "aria-label": "Notifications",
                className: "relative p-2 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:scale-105 transition-all shadow-sm",
                children: [
                  /* @__PURE__ */ jsx(Bell, { className: "w-4 h-4" }),
                  unreadCount > 0 && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-rose-500 to-red-600 text-[10px] font-semibold text-white flex items-center justify-center tabular-nums animate-pulse", children: unreadCount })
                ]
              }
            ),
            notifOpen && /* @__PURE__ */ jsxs("div", { className: "fixed sm:absolute right-3 sm:right-0 top-20 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm rounded-2xl attenix-glass-nav p-3 z-40 animate-scale-in", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800", children: [
                /* @__PURE__ */ jsxs("span", { className: "text-xs font-semibold", children: [
                  "Notifications (",
                  unreadCount,
                  " unread)"
                ] }),
                /* @__PURE__ */ jsx(
                  Link,
                  {
                    to: `/${role}/notifications`,
                    onClick: () => setNotifOpen(false),
                    className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline",
                    children: "View all"
                  }
                )
              ] }),
              /* @__PURE__ */ jsx("div", { className: "max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800", children: notifications.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-6 text-center text-xs text-slate-500", children: "No notifications yet." }) : notifications.slice(0, 6).map((n) => /* @__PURE__ */ jsxs(
                Link,
                {
                  to: n.linkPath || `/${role}/notifications`,
                  onClick: () => setNotifOpen(false),
                  className: "block py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-1 rounded",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-slate-900 dark:text-slate-100", children: n.title }),
                    /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5", children: n.message })
                  ]
                },
                n.id
              )) })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                },
                className: "flex items-center gap-2 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-2 sm:px-3 py-1 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-all",
                children: [
                  role === "student" ? /* @__PURE__ */ jsx(
                    StudentAvatar,
                    {
                      name: previewOverride?.displayName || profile?.displayName || "",
                      gender: profile?.gender || "",
                      className: "w-6 h-6 rounded-full object-cover border border-slate-300 dark:border-slate-600 shrink-0"
                    }
                  ) : /* @__PURE__ */ jsx("span", { className: "w-6 h-6 rounded bg-[#0F294A] text-white flex items-center justify-center text-[11px] font-semibold", children: (previewOverride?.displayName || profile?.displayName || "U").slice(0, 1).toUpperCase() }),
                  /* @__PURE__ */ jsx("span", { className: "hidden sm:inline max-w-[120px] truncate", children: previewOverride?.displayName || profile?.displayName || "Account" })
                ]
              }
            ),
            profileOpen && /* @__PURE__ */ jsxs("div", { className: "absolute right-0 mt-2 w-56 rounded-2xl attenix-glass-nav p-2 z-40 animate-scale-in", children: [
              /* @__PURE__ */ jsxs("div", { className: "px-2.5 py-2 border-b border-slate-100 dark:border-slate-800", children: [
                /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold truncate", children: profile?.displayName }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 truncate", children: profile?.email }),
                /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 capitalize mt-0.5", children: [
                  "Role: ",
                  role
                ] })
              ] }),
              /* @__PURE__ */ jsx(
                Link,
                {
                  to: `/${role}/profile`,
                  onClick: () => setProfileOpen(false),
                  className: "block rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 mt-1",
                  children: "My Profile"
                }
              ),
              /* @__PURE__ */ jsx(
                Link,
                {
                  to: `/${role}/settings`,
                  onClick: () => setProfileOpen(false),
                  className: "block rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800",
                  children: "Account Settings"
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: handleLogout,
                  className: "w-full text-left rounded-lg px-2.5 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40",
                  children: "Sign Out"
                }
              )
            ] })
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxs(
        "main",
        {
          className: "flex-1 min-w-0 w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] mx-auto animate-page-enter",
          children: [
            children,
            /* @__PURE__ */ jsxs("footer", { className: "mt-10 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 no-print", children: [
              /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsx(AttenixDuotoneTitle, { className: "text-[11px] tracking-[0.14em]" }),
                /* @__PURE__ */ jsx("span", { children: "\xB7 Sri Ramakrishna Engineering College (SREC)" })
              ] }),
              /* @__PURE__ */ jsx(EtaHelixAttribution, {})
            ] })
          ]
        },
        location.pathname
      ),
      /* @__PURE__ */ jsx("nav", { "aria-label": "Mobile navigation bar", className: "lg:hidden fixed bottom-2.5 inset-x-3 z-30 rounded-full attenix-glass-nav grid grid-cols-4 gap-1 p-1.5 no-print", children: mobileBottomItems.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to || item.to !== `/${role}/dashboard` && location.pathname.startsWith(item.to + "/");
        return /* @__PURE__ */ jsxs(
          Link,
          {
            to: item.to,
            className: `flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full text-[10.5px] font-semibold transition-all duration-200 ${active ? "bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 text-white shadow-md scale-[1.03]" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/60"}`,
            children: [
              /* @__PURE__ */ jsx(Icon, { className: "w-4 h-4 shrink-0" }),
              /* @__PURE__ */ jsx("span", { className: "truncate max-w-[70px] leading-tight", children: item.label })
            ]
          },
          item.to
        );
      }) })
    ] }),
    /* @__PURE__ */ jsx(OfflineIndicator, {})
  ] });
}, "PortalLayout");
export {
  PortalLayout
};
