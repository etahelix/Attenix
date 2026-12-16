var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
const ToastContext = createContext(null);
const ToastProvider = /* @__PURE__ */ __name(({ children }) => {
  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((title, type = "info", description) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);
  const remove = /* @__PURE__ */ __name((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), "remove");
  return /* @__PURE__ */ jsxs(ToastContext.Provider, { value: { showToast }, children: [
    children,
    /* @__PURE__ */ jsx("div", { className: "fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print px-4 sm:px-0", children: toasts.map((t) => /* @__PURE__ */ jsxs(
      "div",
      {
        role: "status",
        className: "pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-lg text-slate-900 dark:text-slate-100",
        children: [
          t.type === "success" && /* @__PURE__ */ jsx(CheckCircle2, { className: "w-5 h-5 text-emerald-600 shrink-0 mt-0.5" }),
          t.type === "error" && /* @__PURE__ */ jsx(XCircle, { className: "w-5 h-5 text-red-600 shrink-0 mt-0.5" }),
          t.type === "warning" && /* @__PURE__ */ jsx(AlertTriangle, { className: "w-5 h-5 text-amber-600 shrink-0 mt-0.5" }),
          t.type === "info" && /* @__PURE__ */ jsx(Info, { className: "w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm font-medium leading-snug", children: t.title }),
            t.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5", children: t.description })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => remove(t.id),
              "aria-label": "Dismiss notification",
              className: "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5",
              children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
            }
          )
        ]
      },
      t.id
    )) })
  ] });
}, "ToastProvider");
function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
__name(useToast, "useToast");
export {
  ToastProvider,
  useToast
};
