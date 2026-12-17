var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import etaHelixImg from "../assets/images/eta-helix-logo.png";
import srecLogoImg from "../assets/images/srec-logo.png";
import snrTrustImg from "../assets/images/snr-trust-logo.png";
import srecCampusImg from "../assets/images/srec-campus.png";
import studentBoyImg from "../assets/images/student-boy-avatar.jpg";
import studentGirlImg from "../assets/images/student-girl-avatar.jpg";
const BRAND_IMAGES = {
  etaHelix: etaHelixImg,
  srecLogo: srecLogoImg,
  snrTrustLogo: snrTrustImg,
  srecCampus: srecCampusImg,
  studentBoy: studentBoyImg,
  studentGirl: studentGirlImg
};
const FEMALE_STUDENT_NAMES = new Set([
  "akarsha", "arya", "boopana", "divyadharshini", "gowri", "priya", "harshavardini",
  "ishani", "janani", "kaniska", "kavipriya", "meenalochini", "neena", "neha",
  "nidarshana", "pavithra", "pranetha", "preethi", "prithika", "rakshana", "sandheya",
  "sashmithasree", "sathya", "sharulatha", "sivani", "subasri", "swathi", "tanisha",
  "tharani", "vaibhavi", "varshini", "vikaashini", "vithya", "vizali",
  "aishwarya", "anjali", "archana", "bhavana", "chitra", "deepika", "divya",
  "gayathri", "geetha", "harini", "kavya", "keerthana", "keethana", "lakshmi",
  "meena", "meghna", "monika", "nandhini", "nivetha", "pooja", "radha", "ramya",
  "revathi", "riya", "diya", "shreya", "shruthi", "sindhu", "sneha", "sowmya",
  "subha", "sujatha", "uma", "vidya", "anusha", "ishwarya", "vasanthi", "allirani",
  "ezhilarasi", "chindamani", "ragavapriya", "ranganayaki", "rubiagandhi", "maheswari"
]);
function inferStudentGender(name = "", explicitGender = "") {
  const g = String(explicitGender || "").trim().toLowerCase();
  if (g === "female" || g === "girl" || g === "f") return "female";
  if (g === "male" || g === "boy" || g === "m") return "male";
  const tokens = String(name || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.some((t) => FEMALE_STUDENT_NAMES.has(t))) return "female";
  const first = tokens[0] || "";
  if (
    /(priya|sri|sree|shri|lakshmi|devi|dharshini|varshini|vardini|latha|mathi|vani|rani|mitha|nisha|isha)$/.test(first)
  ) {
    return "female";
  }
  return "male";
}
__name(inferStudentGender, "inferStudentGender");
const StudentAvatar = /* @__PURE__ */ __name(({
  name = "",
  gender = "",
  className = "w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
}) => {
  const resolved = inferStudentGender(name, gender);
  const src = resolved === "female" ? BRAND_IMAGES.studentGirl : BRAND_IMAGES.studentBoy;
  const alt = resolved === "female" ? `${name || "Girl Student"} profile photo` : `${name || "Boy Student"} profile photo`;
  return /* @__PURE__ */ jsx(
    ResilientImg,
    {
      src,
      alt,
      fallbackText: (name || "ST").slice(0, 2).toUpperCase(),
      className
    }
  );
}, "StudentAvatar");
const ResilientImg = /* @__PURE__ */ __name(({ src, alt, fallbackText, className = "" }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        className: `flex items-center justify-center bg-[#0F294A] text-white font-semibold text-xs text-center px-2 ${className}`,
        "aria-label": alt,
        children: fallbackText
      }
    );
  }
  return /* @__PURE__ */ jsx(
    "img",
    {
      src,
      alt,
      referrerPolicy: "no-referrer",
      onError: () => setFailed(true),
      className
    }
  );
}, "ResilientImg");
const EtaHelixLogo = /* @__PURE__ */ __name(({
  className = "w-16 h-16 rounded-xl bg-white object-contain p-1"
}) => /* @__PURE__ */ jsx(
  ResilientImg,
  {
    src: BRAND_IMAGES.etaHelix,
    alt: "Eta Helix Company Logo",
    fallbackText: "EH",
    className: `transition-transform duration-300 hover:scale-105 ${className}`
  }
), "EtaHelixLogo");
const SrecLogo = /* @__PURE__ */ __name(({
  className = "w-16 h-16 rounded-xl bg-white object-contain p-1"
}) => /* @__PURE__ */ jsx(
  ResilientImg,
  {
    src: BRAND_IMAGES.srecLogo,
    alt: "Sri Ramakrishna Engineering College Logo",
    fallbackText: "SREC",
    className: `transition-transform duration-300 hover:scale-105 ${className}`
  }
), "SrecLogo");
const SnrTrustLogo = /* @__PURE__ */ __name(({
  className = "w-16 h-16 rounded-xl bg-white object-contain p-1"
}) => /* @__PURE__ */ jsx(
  ResilientImg,
  {
    src: BRAND_IMAGES.snrTrustLogo,
    alt: "SNR Sons Charitable Trust Logo",
    fallbackText: "SNR",
    className: `transition-transform duration-300 hover:scale-105 ${className}`
  }
), "SnrTrustLogo");
const SrecCampusPhoto = /* @__PURE__ */ __name(({
  className = "w-full h-full object-cover"
}) => /* @__PURE__ */ jsx(
  ResilientImg,
  {
    src: BRAND_IMAGES.srecCampus,
    alt: "Sri Ramakrishna Engineering College Campus",
    fallbackText: "Sri Ramakrishna Engineering College Campus",
    className
  }
), "SrecCampusPhoto");
const GITHUB_PROFILE_URL = "https://github.com/Surya-Narayanan-K-S";
const AttenixDuotoneTitle = /* @__PURE__ */ __name(({ className = "" }) => /* @__PURE__ */ jsxs("span", { className: `font-brand font-extrabold tracking-[0.2em] uppercase ${className}`, children: [
  /* @__PURE__ */ jsx("span", { className: "text-[#0F294A] dark:text-white", children: "A T T E" }),
  /* @__PURE__ */ jsx("span", { className: "text-teal-600 dark:text-teal-400", children: " N I X" })
] }), "AttenixDuotoneTitle");
const EtaHelixAttribution = /* @__PURE__ */ __name(({
  className = "",
  compact = false
}) => /* @__PURE__ */ jsxs("span", { className: `inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 ${className}`, children: [
  /* @__PURE__ */ jsx("span", { className: "font-brand font-semibold text-[#0F294A] dark:text-blue-300", children: "Eta" }),
  /* @__PURE__ */ jsx("span", { className: "font-brand font-semibold text-teal-700 dark:text-teal-400", children: "Helix" }),
  /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "\xB7" }),
  /* @__PURE__ */ jsx("span", { className: "font-editorial italic text-slate-700 dark:text-slate-200", children: compact ? "Surya Narayanan K S & Nithin Annamalai R" : "by Surya Narayanan K S · Co-Dev: Nithin Annamalai R" }),
  /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "\xB7" }),
  /* @__PURE__ */ jsxs(
    "a",
    {
      href: GITHUB_PROFILE_URL,
      target: "_blank",
      rel: "noopener noreferrer",
      className: "inline-flex items-center gap-1 font-mono text-[11px] font-medium text-teal-700 dark:text-teal-300 hover:text-[#0F294A] dark:hover:text-white underline underline-offset-2",
      children: [
        /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", className: "w-3.5 h-3.5 fill-current shrink-0", children: /* @__PURE__ */ jsx("path", { d: "M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" }) }),
        /* @__PURE__ */ jsx("span", { children: "GitHub" })
      ]
    }
  )
] }), "EtaHelixAttribution");
const CenteredBrandLogoTrio = /* @__PURE__ */ __name(({
  size = "lg",
  showTitle = true,
  subtitle,
  className = ""
}) => {
  const badgeClasses = {
    sm: "w-12 h-12 sm:w-14 sm:h-14 p-1 rounded-xl",
    md: "w-16 h-16 sm:w-20 sm:h-20 p-1.5 rounded-2xl",
    lg: "w-20 h-20 sm:w-28 sm:h-28 p-2 rounded-2xl sm:rounded-3xl",
    xl: "w-24 h-24 sm:w-36 sm:h-36 p-2.5 rounded-3xl"
  }[size];
  const logoClasses = {
    sm: "w-full h-full object-contain",
    md: "w-full h-full object-contain",
    lg: "w-full h-full object-contain",
    xl: "w-full h-full object-contain"
  }[size];
  return /* @__PURE__ */ jsxs("div", { className: `w-full flex flex-col items-center justify-center text-center animate-fade-up ${className}`, children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-center gap-3 sm:gap-6 md:gap-8 py-2", children: [
      /* @__PURE__ */ jsx(
        "div",
        {
          className: `brand-badge-squircle animate-float-1 bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-700/80 shadow-md sm:shadow-lg backdrop-blur-sm shrink-0 flex items-center justify-center cursor-pointer ${badgeClasses}`,
          title: "Sri Ramakrishna Engineering College (SREC)",
          children: /* @__PURE__ */ jsx(SrecLogo, { className: logoClasses })
        }
      ),
      /* @__PURE__ */ jsx(
        "div",
        {
          className: `brand-badge-squircle animate-float-2 animate-pulse-glow bg-white dark:bg-slate-900 border-2 border-teal-600/35 dark:border-teal-400/45 shadow-lg sm:shadow-xl shrink-0 flex items-center justify-center scale-105 cursor-pointer ${badgeClasses}`,
          title: "Eta Helix \xB7 Technology Partner",
          children: /* @__PURE__ */ jsx(EtaHelixLogo, { className: logoClasses })
        }
      ),
      /* @__PURE__ */ jsx(
        "div",
        {
          className: `brand-badge-squircle animate-float-3 bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-700/80 shadow-md sm:shadow-lg backdrop-blur-sm shrink-0 flex items-center justify-center cursor-pointer ${badgeClasses}`,
          title: "SNR Sons Charitable Trust",
          children: /* @__PURE__ */ jsx(SnrTrustLogo, { className: logoClasses })
        }
      )
    ] }),
    showTitle && /* @__PURE__ */ jsxs("div", { className: "mt-3.5 sm:mt-5 max-w-2xl px-2", children: [
      /* @__PURE__ */ jsxs("p", { className: "text-xs sm:text-sm tracking-[0.22em] sm:tracking-[0.28em]", children: [
        /* @__PURE__ */ jsx(AttenixDuotoneTitle, {}),
        /* @__PURE__ */ jsx("span", { className: "font-display font-bold text-[#0F294A] dark:text-blue-400", children: " \xB7 SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)" })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-medium tracking-wide", children: subtitle || "Autonomous Institution \xB7 Affiliated to Anna University \xB7 Department of EEE \xB7 Coimbatore" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-[11px] sm:text-xs", children: /* @__PURE__ */ jsx(EtaHelixAttribution, {}) })
    ] })
  ] });
}, "CenteredBrandLogoTrio");
const SrecLetterheadBanner = /* @__PURE__ */ __name(({ subtitle, rightSlot }) => /* @__PURE__ */ jsxs("div", { className: "relative w-full min-w-0 overflow-hidden rounded-2xl attenix-glass-card p-3.5 sm:p-5 animate-fade-up", children: [
  /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "pointer-events-none absolute -top-12 -left-10 w-40 h-40 rounded-full bg-teal-400/15 blur-2xl animate-orb-drift" }),
  /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "pointer-events-none absolute -bottom-14 -right-8 w-44 h-44 rounded-full bg-blue-500/15 blur-2xl animate-orb-drift" }),
  /* @__PURE__ */ jsx("div", { className: "relative h-1 w-full rounded-full bg-gradient-to-r from-[#0F294A] via-teal-500 to-indigo-500 animate-gradient-flow mb-3 sm:mb-4 attenix-shimmer-line" }),
  /* @__PURE__ */ jsxs("div", { className: "relative flex flex-col lg:flex-row lg:items-center justify-between gap-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1 space-y-1.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(AttenixDuotoneTitle, { className: "text-[11px] sm:text-xs tracking-[0.2em]" }),
        /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#0F294A] to-teal-600 text-white shadow-sm", children: "SREC · EEE" }),
        rightSlot
      ] }),
      /* @__PURE__ */ jsxs("h2", { className: "font-brand text-sm sm:text-lg font-extrabold tracking-tight text-[#0F294A] dark:text-white leading-snug break-words", children: [
        "Sri Ramakrishna Engineering College ",
        /* @__PURE__ */ jsx("span", { className: "bg-gradient-to-r from-teal-600 to-cyan-600 dark:from-teal-300 dark:to-cyan-300 bg-clip-text text-transparent", children: "(Autonomous)" })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 font-medium break-words", children: subtitle || "Department of Electrical & Electronics Engineering \xB7 Smart Institutional Attendance" }),
      /* @__PURE__ */ jsx("p", { className: "text-[11px] pt-0.5", children: /* @__PURE__ */ jsx(EtaHelixAttribution, { compact: true }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-center sm:justify-start lg:justify-end gap-2.5 sm:gap-3.5 shrink-0", children: [
      /* @__PURE__ */ jsx(
        "div",
        {
          className: "brand-badge-squircle animate-float-1 w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/95 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 p-1.5 shadow-md flex items-center justify-center",
          title: "Sri Ramakrishna Engineering College (SREC)",
          children: /* @__PURE__ */ jsx(SrecLogo, { className: "w-full h-full object-contain" })
        }
      ),
      /* @__PURE__ */ jsx(
        "div",
        {
          className: "brand-badge-squircle animate-float-2 animate-pulse-glow w-14 h-14 sm:w-[4.5rem] sm:h-[4.5rem] rounded-2xl bg-white dark:bg-slate-900 border-2 border-teal-500/50 p-1.5 shadow-lg flex items-center justify-center",
          title: "Eta Helix",
          children: /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-full h-full object-contain" })
        }
      ),
      /* @__PURE__ */ jsx(
        "div",
        {
          className: "brand-badge-squircle animate-float-3 w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/95 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 p-1.5 shadow-md flex items-center justify-center",
          title: "SNR Sons Charitable Trust",
          children: /* @__PURE__ */ jsx(SnrTrustLogo, { className: "w-full h-full object-contain" })
        }
      )
    ] })
  ] })
] }), "SrecLetterheadBanner");
const AppIconLoadingScreen = /* @__PURE__ */ __name(({ subtitle = "Loading Institutional Workspace..." }) => /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#0F294A] via-[#13355E] to-[#0B1E38] text-white px-6", children: [
  /* @__PURE__ */ jsxs("div", { className: "relative flex items-center justify-center", children: [
    /* @__PURE__ */ jsx("div", { className: "absolute -inset-4 rounded-[2rem] bg-teal-400/20 blur-xl animate-pulse" }),
    /* @__PURE__ */ jsx("div", { className: "relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white p-2.5 shadow-2xl border-2 border-teal-300/40 animate-float-2 flex items-center justify-center", children: /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-full h-full object-contain" }) })
  ] }),
  /* @__PURE__ */ jsxs("p", { className: "mt-6 font-brand text-xl sm:text-2xl font-extrabold tracking-[0.26em] uppercase", children: [
    /* @__PURE__ */ jsx("span", { className: "text-white", children: "A T T E" }),
    /* @__PURE__ */ jsx("span", { className: "text-teal-300", children: " N I X" })
  ] }),
  /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-xs text-blue-100/90 font-medium tracking-wide text-center", children: "Eta Helix \xB7 Sri Ramakrishna Engineering College (SREC)" }),
  /* @__PURE__ */ jsx("div", { className: "mt-6 w-44 h-1.5 rounded-full bg-white/15 overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "h-full w-1/2 rounded-full bg-gradient-to-r from-teal-300 via-white to-teal-300 animate-pulse" }) }),
  /* @__PURE__ */ jsx("p", { className: "mt-3 text-[11px] text-teal-200/90 tracking-wide", children: subtitle })
] }), "AppIconLoadingScreen");
export {
  AppIconLoadingScreen,
  AttenixDuotoneTitle,
  BRAND_IMAGES,
  CenteredBrandLogoTrio,
  EtaHelixAttribution,
  EtaHelixLogo,
  GITHUB_PROFILE_URL,
  SnrTrustLogo,
  SrecCampusPhoto,
  SrecLetterheadBanner,
  SrecLogo,
  StudentAvatar,
  inferStudentGender
};
