var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Download, WifiOff } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../lib/pwa";
const PWAInstallButton = /* @__PURE__ */ __name(({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  if (isInstalled) return null;
  if (isInstallable) {
    return /* @__PURE__ */ jsxs(
      "button",
      {
        type: "button",
        onClick: install,
        className: "inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0",
        children: [
          /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
          compact ? "Install" : "Install App"
        ]
      }
    );
  }
  if (isIOS) {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => setShowIOSGuide(true),
          className: "inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0",
          children: [
            /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
            "Install iOS"
          ]
        }
      ),
      showIOSGuide && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900 dark:text-white", children: "Install SmartAttend on iPhone or iPad" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed", children: [
          "1. Tap the Share icon in the Safari toolbar.",
          /* @__PURE__ */ jsx("br", {}),
          "2. Scroll down and select Add to Home Screen."
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setShowIOSGuide(false),
            className: "mt-4 w-full rounded-lg bg-[#0F294A] py-2 text-sm font-medium text-white hover:bg-[#173B69]",
            children: "Close"
          }
        )
      ] }) })
    ] });
  }
  return null;
}, "PWAInstallButton");
const OfflineIndicator = /* @__PURE__ */ __name(() => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return /* @__PURE__ */ jsxs("div", { className: "fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-lg no-print", children: [
    /* @__PURE__ */ jsx(WifiOff, { className: "w-3.5 h-3.5 shrink-0" }),
    /* @__PURE__ */ jsx("span", { children: "Offline \u2014 Cached assets active; sync resumes when connected." })
  ] });
}, "OfflineIndicator");
export {
  OfflineIndicator,
  PWAInstallButton
};
