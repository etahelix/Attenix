var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from "react";
const ThemeContext = createContext(null);
const ThemeProvider = /* @__PURE__ */ __name(({ children }) => {
  const [theme, setThemeState] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("smartattend_theme");
      if (saved === "dark" || saved === "light") return saved;
    }
    return "light";
  });
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("smartattend_theme", theme);
  }, [theme]);
  const setTheme = /* @__PURE__ */ __name((t) => setThemeState(t), "setTheme");
  const toggleTheme = /* @__PURE__ */ __name(() => setThemeState((prev) => prev === "dark" ? "light" : "dark"), "toggleTheme");
  return /* @__PURE__ */ jsx(ThemeContext.Provider, { value: { theme, toggleTheme, setTheme }, children });
}, "ThemeProvider");
function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
__name(useTheme, "useTheme");
export {
  ThemeProvider,
  useTheme
};
