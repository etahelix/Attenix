var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
class ErrorBoundary extends React.Component {
  static {
    __name(this, "ErrorBoundary");
  }
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error.message || "An unexpected error occurred."
    };
  }
  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Database permission or sync issue (${parsed.operationType || "operation"} on ${parsed.path || "record"}): ${parsed.error}`;
        }
      } catch {
      }
      return /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6", children: /* @__PURE__ */ jsxs("div", { className: "max-w-lg w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 text-red-600 dark:text-red-400", children: [
          /* @__PURE__ */ jsx(AlertTriangle, { className: "w-6 h-6 shrink-0" }),
          /* @__PURE__ */ jsx("h1", { className: "text-lg font-semibold text-slate-900 dark:text-slate-100", children: "Unable to complete operation" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words", children: friendly }),
        /* @__PURE__ */ jsxs("div", { className: "mt-5 flex items-center gap-3", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => window.location.reload(),
              className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69] transition-colors",
              children: [
                /* @__PURE__ */ jsx(RefreshCw, { className: "w-4 h-4" }),
                "Reload SmartAttend"
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            "a",
            {
              href: "/",
              className: "rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Return Home"
            }
          )
        ] })
      ] }) });
    }
    return this.props.children;
  }
}
export {
  ErrorBoundary
};
