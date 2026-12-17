var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { isEligibleAuthUser, useAuth } from "../contexts/AuthContext";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  Lock,
  Menu,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X
} from "lucide-react";
import { OfflineIndicator, PWAInstallButton } from "../components/PWAComponents";
import {
  AttenixDuotoneTitle,
  CenteredBrandLogoTrio,
  EtaHelixAttribution,
  EtaHelixLogo,
  SnrTrustLogo,
  SrecCampusPhoto,
  SrecLogo
} from "../components/BrandAssets";
const PublicTopBar = /* @__PURE__ */ __name(() => {
  const [menuOpen, setMenuOpen] = useState(false);
  return /* @__PURE__ */ jsxs("header", { className: "border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur sticky top-0 z-30 w-full", children: [
    /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0", children: [
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/",
          className: "flex flex-col font-display text-sm sm:text-lg font-bold tracking-tight text-[#0F294A] dark:text-white min-w-0 flex-1",
          children: [
            /* @__PURE__ */ jsx("span", { className: "leading-none truncate", children: /* @__PURE__ */ jsx(AttenixDuotoneTitle, {}) }),
            /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-none truncate", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-[#0F294A] dark:text-blue-300", children: "Eta Helix" }),
              " \xB7 Sri Ramakrishna Engineering College (SREC)"
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("nav", { className: "hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 shrink-0", children: [
        /* @__PURE__ */ jsx(Link, { to: "/", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Home" }),
        /* @__PURE__ */ jsx(Link, { to: "/features", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Features" }),
        /* @__PURE__ */ jsx("a", { href: "/#portals", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Role Portals" }),
        /* @__PURE__ */ jsx(Link, { to: "/privacy", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Privacy Policy" }),
        /* @__PURE__ */ jsx(Link, { to: "/terms", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Terms" }),
        /* @__PURE__ */ jsx(Link, { to: "/help", className: "hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap", children: "Help" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/login",
            className: "rounded-lg bg-[#0F294A] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#173B69] transition-colors whitespace-nowrap shrink-0",
            children: "Portal Sign In"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setMenuOpen((o) => !o),
            "aria-label": menuOpen ? "Close navigation menu" : "Open navigation menu",
            className: "lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800",
            children: menuOpen ? /* @__PURE__ */ jsx(X, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(Menu, { className: "w-4 h-4" })
          }
        )
      ] })
    ] }),
    menuOpen && /* @__PURE__ */ jsxs("nav", { className: "lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 grid grid-cols-2 gap-2 text-xs font-medium text-slate-700 dark:text-slate-200", children: [
      /* @__PURE__ */ jsx(Link, { to: "/", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Home" }),
      /* @__PURE__ */ jsx(Link, { to: "/features", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Features" }),
      /* @__PURE__ */ jsx("a", { href: "/#portals", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Role Portals" }),
      /* @__PURE__ */ jsx(Link, { to: "/privacy", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Privacy Policy" }),
      /* @__PURE__ */ jsx(Link, { to: "/terms", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Terms of Use" }),
      /* @__PURE__ */ jsx(Link, { to: "/help", onClick: () => setMenuOpen(false), className: "rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800", children: "Help & Support" })
    ] })
  ] });
}, "PublicTopBar");
const PublicFooter = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsx("footer", { className: "border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 sm:py-12 w-full", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6", children: [
  /* @__PURE__ */ jsxs("div", { className: "flex items-start sm:items-center gap-3 sm:gap-4 min-w-0", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
      /* @__PURE__ */ jsx(SrecLogo, { className: "w-12 h-12 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0" }),
      /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-12 h-12 sm:w-16 sm:h-16 rounded-xl border-2 border-teal-500/40 bg-white object-contain p-1 shrink-0 shadow-sm" }),
      /* @__PURE__ */ jsx(SnrTrustLogo, { className: "w-11 h-11 sm:w-14 sm:h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0 hidden sm:block" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
      /* @__PURE__ */ jsxs("p", { className: "text-sm sm:text-base font-bold tracking-[0.12em] sm:tracking-[0.16em] break-words", children: [
        /* @__PURE__ */ jsx(AttenixDuotoneTitle, {}),
        /* @__PURE__ */ jsx("span", { className: "font-display text-slate-800 dark:text-slate-200", children: " \xB7 Powered by " }),
        /* @__PURE__ */ jsx("span", { className: "font-brand text-[#0F294A] dark:text-blue-300", children: "Eta " }),
        /* @__PURE__ */ jsx("span", { className: "font-brand text-teal-700 dark:text-teal-400", children: "Helix" })
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-slate-500 dark:text-slate-400 break-words", children: [
        "Sri Ramakrishna Engineering College (SREC), Coimbatore \xB7",
        " ",
        /* @__PURE__ */ jsx(EtaHelixAttribution, {})
      ] })
    ] })
  ] }),
  /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-slate-600 dark:text-slate-400", children: [
    /* @__PURE__ */ jsx(Link, { to: "/", className: "hover:text-slate-900 dark:hover:text-white", children: "Home" }),
    /* @__PURE__ */ jsx(Link, { to: "/features", className: "hover:text-slate-900 dark:hover:text-white", children: "Features" }),
    /* @__PURE__ */ jsx(Link, { to: "/login/admin", className: "hover:text-slate-900 dark:hover:text-white", children: "Administrator Login" }),
    /* @__PURE__ */ jsx(Link, { to: "/login/teacher", className: "hover:text-slate-900 dark:hover:text-white", children: "Teacher Login" }),
    /* @__PURE__ */ jsx(Link, { to: "/login/student", className: "hover:text-slate-900 dark:hover:text-white", children: "Student Login" }),
    /* @__PURE__ */ jsx(Link, { to: "/help", className: "hover:text-slate-900 dark:hover:text-white", children: "Help & Support" }),
    /* @__PURE__ */ jsx(Link, { to: "/privacy", className: "hover:text-slate-900 dark:hover:text-white", children: "Privacy Policy" }),
    /* @__PURE__ */ jsx(Link, { to: "/terms", className: "hover:text-slate-900 dark:hover:text-white", children: "Terms of Use" })
  ] })
] }) }), "PublicFooter");
const LandingPage = /* @__PURE__ */ __name(() => {
  const { authReady, authUser, profile, effectiveRole } = useAuth();
  if (authReady && authUser && isEligibleAuthUser(authUser) && profile && effectiveRole) {
    return /* @__PURE__ */ jsx(Navigate, { to: `/${effectiveRole}/dashboard`, replace: true });
  }
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100", children: [
  /* @__PURE__ */ jsx(PublicTopBar, {}),
  /* @__PURE__ */ jsxs("main", { className: "flex-1 min-w-0 w-full", children: [
    /* @__PURE__ */ jsx("section", { className: "max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-4", children: /* @__PURE__ */ jsx(
      CenteredBrandLogoTrio,
      {
        size: "lg",
        showTitle: true,
        subtitle: "Department of Electrical & Electronics Engineering \xB7 Coimbatore"
      }
    ) }),
    /* @__PURE__ */ jsx("section", { className: "max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10", children: /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-6 min-w-0 flex flex-col justify-center animate-fade-up", children: [
        /* @__PURE__ */ jsxs("h1", { className: "mt-1 font-brand text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0F294A] dark:text-white leading-tight break-words", children: [
          "Every Student.",
          " ",
          /* @__PURE__ */ jsx("span", { className: "font-editorial italic font-bold text-teal-700 dark:text-teal-400", children: "Every Period. Every Day." })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl", children: [
          "An institutional attendance platform from ",
          /* @__PURE__ */ jsx("span", { className: "font-brand font-semibold text-[#0F294A] dark:text-blue-300", children: "Eta" }),
          " ",
          /* @__PURE__ */ jsx("span", { className: "font-brand font-semibold text-teal-700 dark:text-teal-400", children: "Helix" }),
          " by",
          " ",
          /* @__PURE__ */ jsx("span", { className: "font-editorial italic font-semibold text-slate-800 dark:text-slate-100", children: "Surya Narayanan K S" }),
          " & Co-Developer ",
          /* @__PURE__ */ jsx("span", { className: "font-editorial italic font-semibold text-slate-800 dark:text-slate-100", children: "Nithin Annamalai R" }),
          " for Sri Ramakrishna Engineering College (SREC) \u2014 unifying period-wise faculty registers, consolidated class matrices, and student portal analytics in real time."
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-6 sm:mt-7 grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3", children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/teacher",
              className: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-white hover:bg-[#173B69] transition-all hover:-translate-y-0.5 whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(Users, { className: "w-4 h-4 shrink-0" }),
                "Teacher Login"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/student",
              className: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all hover:-translate-y-0.5 whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(GraduationCap, { className: "w-4 h-4 shrink-0" }),
                "Student Login"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/admin",
              className: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all hover:-translate-y-0.5 whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(Shield, { className: "w-4 h-4 shrink-0" }),
                "Administrator Login"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/features",
              className: "inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F294A] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(Sparkles, { className: "w-4 h-4 shrink-0" }),
                "Explore Features"
              ]
            }
          ),
          /* @__PURE__ */ jsx(PWAInstallButton, {})
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "lg:col-span-6 min-w-0 animate-scale-in animate-delay-1", children: /* @__PURE__ */ jsx("div", { className: "h-full min-h-[220px] sm:min-h-[320px] rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 relative shadow-md", children: /* @__PURE__ */ jsx(SrecCampusPhoto, { className: "w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]" }) }) })
    ] }) }),
    /* @__PURE__ */ jsx("section", { id: "portals", className: "border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 py-14", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-4 sm:px-6", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up", children: "Dedicated Institutional Role Portals" }),
      /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl animate-fade-up animate-delay-1", children: "Role permissions are strictly enforced at the Supabase PostgreSQL Row Level Security (RLS) layer." }),
      /* @__PURE__ */ jsxs("div", { className: "mt-8 grid md:grid-cols-3 gap-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-card-hover", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold", children: "01. Subject Teacher Portal" }),
            /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "Automatically detects the active period in Asia/Kolkata time, loads the enrolled SREC roster, supports compact dark-filled P / A / OD / Sus marking, and commits directly to Supabase." })
          ] }),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/teacher",
              className: "mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: [
                "Open Teacher Sign In ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-delay-1 animate-card-hover", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold", children: "02. Student Portal (@srec.ac.in)" }),
            /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "Authenticate securely with your official @srec.ac.in Google account to view period-by-period attendance, subject percentages, 75% calculator, and submit leave or OD requests." })
          ] }),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/student",
              className: "mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: [
                "Open Student Sign In ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-delay-2 animate-card-hover", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-semibold", children: "03. Administrator Console" }),
            /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "Protected by Administrator Email/Password and Master Key. Create teacher login credentials, manage SREC timetables, inspect overall registers, and export reports by roll number." })
          ] }),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/login/admin",
              className: "mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: [
                "Open Admin Sign In ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })
              ]
            }
          )
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxs("section", { id: "features", className: "max-w-7xl mx-auto px-4 sm:px-6 py-16", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up", children: "Core Academic Capabilities" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-600 dark:text-slate-400", children: "Complete workflow coverage for SREC Department of EEE II Year A & B and campus-wide expansion." })
        ] }),
        /* @__PURE__ */ jsxs(
          Link,
          {
            to: "/features",
            className: "inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F294A] dark:text-blue-400 hover:underline whitespace-nowrap",
            children: [
              "View All Features Page ",
              /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-card-hover", children: [
          /* @__PURE__ */ jsx(ClipboardCheck, { className: "w-5 h-5 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("h3", { className: "mt-3 text-sm font-semibold", children: "Compact P / A / OD / Sus Grid" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed", children: "Thick-bordered Excel-style register with high-contrast dark fills for Present, Absent, On Duty, and Suspended statuses." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1 animate-card-hover", children: [
          /* @__PURE__ */ jsx(Calendar, { className: "w-5 h-5 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("h3", { className: "mt-3 text-sm font-semibold", children: "Conflict-Free SREC Timetables" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed", children: "8-period Mon\u2013Fri SREC schedule matrix assigning each teacher their exact periods and sections automatically." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-2 animate-card-hover", children: [
          /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-5 h-5 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("h3", { className: "mt-3 text-sm font-semibold", children: "Multi-Format Roster Import" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed", children: "Parse Excel, CSV, Word, and PDF student lists with column mapping and duplicate verification." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-3 animate-card-hover", children: [
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-5 h-5 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("h3", { className: "mt-3 text-sm font-semibold", children: "Roll Number PDF & Excel Exports" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed", children: "Look up any student by Roll Number (e.g. 71812503001 or 2503132) and export official PDF, Excel, or CSV reports." })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("section", { id: "pages", className: "border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 py-14", children: /* @__PURE__ */ jsxs("div", { className: "max-w-7xl mx-auto px-4 sm:px-6", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up", children: "All A T T E N I X Pages & Documentation" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-sm text-slate-600 dark:text-slate-400", children: "Quick access to every public module, policy, guide, and role login portal." }),
      /* @__PURE__ */ jsx("div", { className: "mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-4", children: [
        { title: "Features & Capabilities Page", desc: "Explore attendance registers, timetables, roll-number downloads, and Supabase sync.", to: "/features", icon: Sparkles },
        { title: "Privacy Policy Page", desc: "Review institutional RLS isolation, @srec.ac.in student auth, and audit log retention.", to: "/privacy", icon: Lock },
        { title: "Terms & Conditions Page", desc: "Institutional usage rules, account provisioning, and 75% attendance computation policy.", to: "/terms", icon: FileText },
        { title: "Help & Support Center", desc: "Operational walkthroughs for Admins, Subject Teachers, and Students.", to: "/help", icon: HelpCircle },
        { title: "Teacher Login Portal", desc: "Faculty sign-in using Admin-provisioned username or @srec.ac.in email & password.", to: "/login/teacher", icon: Users },
        { title: "Student Login Portal", desc: "Direct @srec.ac.in Google Workspace sign-in for SREC students.", to: "/login/student", icon: GraduationCap },
        { title: "Administrator Login Console", desc: "Protected Email/Password & Master Key access for institution coordinators.", to: "/login/admin", icon: ShieldCheck },
        { title: "Portal Role Switcher", desc: "Unified sign-in hub for choosing Student, Teacher, or Admin access.", to: "/login", icon: BookOpen },
        { title: "Password Recovery Page", desc: "Reset teacher or administrator credentials via Supabase email recovery.", to: "/forgot-password", icon: Database }
      ].map((item) => {
        const Icon = item.icon;
        return /* @__PURE__ */ jsxs(
          Link,
          {
            to: item.to,
            className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-3.5 animate-card-hover",
            children: [
              /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-lg bg-[#0F294A]/10 dark:bg-blue-500/10 text-[#0F294A] dark:text-blue-400 flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(Icon, { className: "w-5 h-5" }) }),
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900 dark:text-white", children: item.title }),
                /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed", children: item.desc })
              ] })
            ]
          },
          item.to
        );
      }) })
    ] }) }),
    /* @__PURE__ */ jsx("section", { id: "privacy", className: "max-w-7xl mx-auto px-4 sm:px-6 py-14", children: /* @__PURE__ */ jsxs("div", { className: "grid md:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-fade-up animate-card-hover", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 text-[#0F294A] dark:text-blue-400", children: [
          /* @__PURE__ */ jsx(Lock, { className: "w-5 h-5" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: "Privacy Policy & Data Isolation" })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: [
          "A T T E N I X enforces strict PostgreSQL Row Level Security across all 31 Supabase tables. Students sign in exclusively with ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "@srec.ac.in" }),
          " Google accounts and view only their own records; faculty access only assigned sections and periods; administrators require credentials plus Master Key verification."
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-5 flex flex-wrap gap-3", children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/privacy",
              className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                "Read Full Privacy Policy ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5" })
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/terms",
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Terms of Use"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { id: "help", className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-fade-up animate-delay-1 animate-card-hover", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 text-[#0F294A] dark:text-blue-400", children: [
          /* @__PURE__ */ jsx(HelpCircle, { className: "w-5 h-5" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: "Help, Onboarding & Support" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "Need help setting up faculty credentials, importing SREC class sheets, downloading a student's period-wise register by Roll Number, or configuring Supabase? Visit our dedicated Help Center for step-by-step guides." }),
        /* @__PURE__ */ jsxs("div", { className: "mt-5 flex flex-wrap gap-3", children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/help",
              className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                "Open Help Center ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5" })
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/features",
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Explore All Features"
            }
          )
        ] })
      ] })
    ] }) })
  ] }),
  /* @__PURE__ */ jsx(PublicFooter, {}),
  /* @__PURE__ */ jsx(OfflineIndicator, {})
] });
}, "LandingPage");
const FeaturesPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100", children: [
  /* @__PURE__ */ jsx(PublicTopBar, {}),
  /* @__PURE__ */ jsxs("main", { className: "flex-1 w-full min-w-0 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10 animate-page-enter", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6 sm:pb-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs font-bold tracking-[0.2em] text-[#0F294A] dark:text-blue-400 uppercase", children: "A T T E N I X \xB7 Platform Capabilities" }),
        /* @__PURE__ */ jsx("h1", { className: "mt-2 font-display text-2xl sm:text-4xl font-bold", children: "Complete Features for Sri Ramakrishna Engineering College (SREC)" }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl", children: "Built by Eta Helix for SREC institutions to streamline period-wise marking, teacher registers, roll-number student reporting, and 75% eligibility tracking." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [
        /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1" }),
        /* @__PURE__ */ jsx(SrecLogo, { className: "w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1" })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid sm:grid-cols-2 lg:grid-cols-3 gap-6", children: [
      {
        title: "Excel-Style Period Marking Grid",
        desc: "Thick-bordered, compact high-contrast marking sheet supporting Present (P), Absent (A), On Duty (OD), and Suspended (Sus) with dark solid cell fills."
      },
      {
        title: "Separate Teacher Attendance Pages",
        desc: "Each SREC faculty member gets a dedicated period register showing only their assigned classes, subjects, and periods from the official timetable."
      },
      {
        title: "Overall Consolidated Register",
        desc: "Live section-wide overall matrix summing conducted periods, attended counts, percentage eligibility, and shortage alerts."
      },
      {
        title: "Download Any Student by Roll Number",
        desc: "Enter any student roll number in Reports to preview subject-wise and period-wise history and export official PDF, Excel, CSV, or print sheets."
      },
      {
        title: "Strict Role Authentication",
        desc: "Students authenticate exclusively with @srec.ac.in Google accounts; Teachers sign in with Admin-provisioned credentials; Admins authenticate with Email/Password + Master Key."
      },
      {
        title: "75% Eligibility & Recovery Calculator",
        desc: "Interactive student calculator computing safe skip margins or exact consecutive periods needed to recover above institutional thresholds."
      }
    ].map((feat, idx) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-fade-up animate-card-hover",
        style: { animationDelay: `${idx * 60}ms` },
        children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-base font-bold text-[#0F294A] dark:text-white", children: feat.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: feat.desc })
        ]
      },
      feat.title
    )) }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "font-display text-lg font-bold", children: "Ready to access your SREC portal?" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-1", children: "Choose Teacher, Student (@srec.ac.in), or Administrator sign in." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-3", children: [
        /* @__PURE__ */ jsx(Link, { to: "/login", className: "rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]", children: "Go to Portal Sign In" }),
        /* @__PURE__ */ jsx(Link, { to: "/privacy", className: "rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium", children: "Privacy Policy" })
      ] })
    ] })
  ] }),
  /* @__PURE__ */ jsx(PublicFooter, {})
] }), "FeaturesPage");
const PrivacyPolicyPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100", children: [
  /* @__PURE__ */ jsx(PublicTopBar, {}),
  /* @__PURE__ */ jsxs("main", { className: "flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 sm:gap-4 min-w-0", children: [
      /* @__PURE__ */ jsx(SrecLogo, { className: "w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0" }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs font-bold tracking-[0.2em] text-[#0F294A] dark:text-blue-400 uppercase", children: "A T T E N I X \xB7 Privacy & Governance" }),
        /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl sm:text-3xl font-bold", children: "Privacy Policy" })
      ] })
    ] }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "A T T E N I X (built by Eta Helix for Sri Ramakrishna Engineering College) processes institutional academic records strictly for verified administrators, faculty members, and enrolled students. Student attendance records, roll numbers, and academic profiles are never exposed on public routes or shared caches." }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: [
      /* @__PURE__ */ jsxs("section", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "1. Data Isolation & Supabase Row Level Security (RLS)" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-1", children: [
          "Students sign in exclusively with verified ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "@srec.ac.in" }),
          " Google accounts and may only view their own attendance records, leave requests, and on-duty history. Teachers access only classes and periods explicitly assigned to them or authorized via official substitute assignments."
        ] })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "2. Administrator & Master Key Protection" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Administrative access is protected by dedicated email/password authentication and optional Master Key verification without public Google auto-provisioning. All attendance submissions, corrections, and administrative modifications are recorded in an append-only institutional audit log." })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-2", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "3. Retention & Official Institutional Exports" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Attendance registers and Roll Number PDF/Excel exports are logged under institutional audit trails so SREC Department of EEE coordinators can verify semester compliance accurately." })
      ] })
    ] })
  ] }),
  /* @__PURE__ */ jsx(PublicFooter, {})
] }), "PrivacyPolicyPage");
const TermsPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100", children: [
  /* @__PURE__ */ jsx(PublicTopBar, {}),
  /* @__PURE__ */ jsxs("main", { className: "flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl sm:text-3xl font-bold", children: "Terms and Conditions" }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: "Use of A T T E N I X is restricted to authorized Sri Ramakrishna Engineering College (SREC) personnel and enrolled students. Unauthorized account sharing, proxy attendance marking, or automated scraping is prohibited and audit-logged." }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: [
      /* @__PURE__ */ jsxs("section", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "1. Institutional Account Provisioning" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Main Administrators provision teacher usernames/passwords under Admin \u2192 User Management. Students authenticate with official @srec.ac.in Google accounts." })
      ] }),
      /* @__PURE__ */ jsxs("section", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "2. Attendance Calculation Policy" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Attendance percentages are computed strictly from conducted eligible periods excluding institutional holidays, free periods, and cancelled sessions." })
      ] })
    ] })
  ] }),
  /* @__PURE__ */ jsx(PublicFooter, {})
] }), "TermsPage");
const HelpSupportPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100", children: [
  /* @__PURE__ */ jsx(PublicTopBar, {}),
  /* @__PURE__ */ jsxs("main", { className: "flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl sm:text-3xl font-bold", children: "Help and Support" }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 dark:text-slate-300", children: "Guidance for SREC Administrators, Subject Teachers, and Students using A T T E N I X." }),
    /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-card-hover", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "For Subject Teachers" }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed", children: "Sign in at /login/teacher using the username/email and password provisioned by your Administrator. Mark Present (P), Absent (A), On Duty (OD), or Suspended (Sus) in the compact Excel-style grid and submit to save to Supabase and view your Register & Overall Attendance." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1 animate-card-hover", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-semibold text-slate-900 dark:text-white", children: "For Students (@srec.ac.in)" }),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed", children: "Sign in at /login/student with your official @srec.ac.in Google account to review period-wise logs, subject percentages, and use the 75% Attendance Calculator." })
      ] })
    ] })
  ] }),
  /* @__PURE__ */ jsx(PublicFooter, {})
] }), "HelpSupportPage");
const AccessDeniedPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in", children: [
  /* @__PURE__ */ jsx("p", { className: "font-mono text-sm font-semibold text-red-600", children: "HTTP 403" }),
  /* @__PURE__ */ jsx("h1", { className: "mt-2 font-display text-2xl font-bold", children: "Access Denied" }),
  /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400", children: "Your institutional account does not have permission to view this resource." }),
  /* @__PURE__ */ jsx(
    Link,
    {
      to: "/login",
      className: "mt-6 inline-block rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]",
      children: "Return to Portal"
    }
  )
] }) }), "AccessDeniedPage");
const NotFoundPage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in", children: [
  /* @__PURE__ */ jsx("p", { className: "font-mono text-sm font-semibold text-slate-500", children: "HTTP 404" }),
  /* @__PURE__ */ jsx("h1", { className: "mt-2 font-display text-2xl font-bold", children: "Page Not Found" }),
  /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400", children: "The requested A T T E N I X route could not be located." }),
  /* @__PURE__ */ jsx(
    Link,
    {
      to: "/",
      className: "mt-6 inline-block rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]",
      children: "Back to A T T E N I X Home"
    }
  )
] }) }), "NotFoundPage");
const MaintenancePage = /* @__PURE__ */ __name(() => /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in", children: [
  /* @__PURE__ */ jsx(Wrench, { className: "w-8 h-8 text-[#0F294A] dark:text-blue-400 mx-auto" }),
  /* @__PURE__ */ jsx("h1", { className: "mt-3 font-display text-2xl font-bold", children: "Scheduled Maintenance" }),
  /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400", children: "A T T E N I X is undergoing scheduled institutional maintenance. Please check back shortly." }),
  /* @__PURE__ */ jsx(
    Link,
    {
      to: "/",
      className: "mt-6 inline-block rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2 text-sm font-medium",
      children: "Return Home"
    }
  )
] }) }), "MaintenancePage");
export {
  AccessDeniedPage,
  FeaturesPage,
  HelpSupportPage,
  LandingPage,
  MaintenancePage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage
};
