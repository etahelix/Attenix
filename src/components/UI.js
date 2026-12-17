var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { Loader2 } from "lucide-react";
const STATUS_META = {
  P: {
    label: "Present",
    short: "P",
    bg: "bg-emerald-800 dark:bg-emerald-700",
    text: "text-white",
    border: "border-emerald-950 dark:border-emerald-500"
  },
  A: {
    label: "Absent",
    short: "A",
    bg: "bg-red-800 dark:bg-red-700",
    text: "text-white",
    border: "border-red-950 dark:border-red-500"
  },
  L: {
    label: "Late",
    short: "L",
    bg: "bg-amber-700 dark:bg-amber-600",
    text: "text-white",
    border: "border-amber-950 dark:border-amber-500"
  },
  OD: {
    label: "On Duty",
    short: "OD",
    bg: "bg-blue-800 dark:bg-blue-700",
    text: "text-white",
    border: "border-blue-950 dark:border-blue-500"
  },
  LV: {
    label: "Leave",
    short: "LV",
    bg: "bg-indigo-800 dark:bg-indigo-700",
    text: "text-white",
    border: "border-indigo-950 dark:border-indigo-500"
  },
  Sus: {
    label: "Suspended",
    short: "Sus",
    bg: "bg-purple-900 dark:bg-purple-800",
    text: "text-white",
    border: "border-purple-950 dark:border-purple-500"
  },
  NM: {
    label: "Not Marked",
    short: "NM",
    bg: "bg-slate-600 dark:bg-slate-700",
    text: "text-white",
    border: "border-slate-800 dark:border-slate-500"
  },
  CANCELLED: {
    label: "Cancelled",
    short: "CX",
    bg: "bg-slate-500 dark:bg-slate-800",
    text: "text-white dark:text-slate-200",
    border: "border-slate-700 dark:border-slate-600"
  }
};
const PageHeader = /* @__PURE__ */ __name(({ title, subtitle, actions }) => /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800/80 animate-fade-up min-w-0", children: [
  /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-brand text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 dark:from-white dark:via-cyan-200 dark:to-teal-300 bg-clip-text text-transparent break-words", children: title }),
    subtitle && /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 break-words", children: subtitle })
  ] }),
  actions && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center gap-2 shrink-0 max-w-full", children: actions })
] }), "PageHeader");
const StatCard = /* @__PURE__ */ __name(({ label, value, hint, tone = "default" }) => {
  const toneText = tone === "success" ? "text-emerald-700 dark:text-emerald-300" : tone === "warning" ? "text-amber-600 dark:text-amber-300" : tone === "danger" ? "text-rose-700 dark:text-rose-300" : "text-[#0F294A] dark:text-cyan-200";
  const toneBar = tone === "success" ? "from-emerald-500 to-teal-500" : tone === "warning" ? "from-amber-500 to-orange-500" : tone === "danger" ? "from-rose-500 to-red-600" : "from-[#0F294A] via-blue-600 to-teal-500";
  const toneDot = tone === "success" ? "bg-emerald-500" : tone === "warning" ? "bg-amber-500" : tone === "danger" ? "bg-rose-500" : "bg-teal-500";
  return /* @__PURE__ */ jsxs("div", { className: "relative min-w-0 overflow-hidden rounded-2xl attenix-glass-card p-3.5 sm:p-4 animate-fade-up animate-card-hover", children: [
    /* @__PURE__ */ jsx("div", { className: `absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${toneBar}` }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 pt-0.5", children: [
      /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-slate-600 dark:text-slate-300 truncate", children: label }),
      /* @__PURE__ */ jsx("span", { className: `w-2 h-2 rounded-full ${toneDot} shrink-0` })
    ] }),
    /* @__PURE__ */ jsx("p", { className: `mt-1.5 font-brand text-xl sm:text-2xl font-extrabold tabular-nums ${toneText}`, children: value }),
    hint && /* @__PURE__ */ jsx("p", { className: "mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate", children: hint })
  ] });
}, "StatCard");
const EmptyState = /* @__PURE__ */ __name(({ title, description, action }) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center", children: [
  /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
  /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto", children: description }),
  action && /* @__PURE__ */ jsx("div", { className: "mt-5 flex justify-center", children: action })
] }), "EmptyState");
const LoadingSkeleton = /* @__PURE__ */ __name(({ rows = 5 }) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3", children: [
  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400", children: [
    /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin" }),
    /* @__PURE__ */ jsx("span", { children: "Loading institutional records..." })
  ] }),
  Array.from({ length: rows }).map((_, i) => /* @__PURE__ */ jsx(
    "div",
    {
      className: "h-9 w-full rounded bg-slate-100 dark:bg-slate-800 animate-pulse"
    },
    i
  ))
] }), "LoadingSkeleton");
const ConfirmDialog = /* @__PURE__ */ __name(({ open, title, description, confirmLabel = "Confirm", destructive = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl", children: [
    /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900 dark:text-slate-100", children: title }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: description }),
    /* @__PURE__ */ jsxs("div", { className: "mt-5 flex items-center justify-end gap-2", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onCancel,
          className: "rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
          children: "Cancel"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: onConfirm,
          className: `rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${destructive ? "bg-red-600 hover:bg-red-700" : "bg-[#0F294A] hover:bg-[#173B69]"}`,
          children: confirmLabel
        }
      )
    ] })
  ] }) });
}, "ConfirmDialog");
const StatusLabel = /* @__PURE__ */ __name(({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.NM;
  return /* @__PURE__ */ jsxs(
    "span",
    {
      className: `inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`,
      children: [
        /* @__PURE__ */ jsx("span", { className: "font-mono", children: meta.short }),
        /* @__PURE__ */ jsx("span", { children: "\xB7" }),
        /* @__PURE__ */ jsx("span", { children: meta.label })
      ]
    }
  );
}, "StatusLabel");
export {
  ConfirmDialog,
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  STATUS_META,
  StatCard,
  StatusLabel
};
