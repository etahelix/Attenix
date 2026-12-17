var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, GraduationCap, KeyRound, Shield, Users } from "lucide-react";
import { isEligibleAuthUser, useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  ADMIN_MASTER_KEY_ENV,
  DEFAULT_ADMIN_MASTER_KEY_HASH,
  NATIVE_OAUTH_REDIRECT_URL,
  SUPABASE_GOOGLE_CALLBACK_URL,
  changeCurrentPassword,
  hashSecretSha256,
  logOut,
  provisionEmailPasswordAccount,
  sendResetEmail,
  supabase
} from "../lib/supabase";
import {
  CenteredBrandLogoTrio,
  EtaHelixAttribution,
  EtaHelixLogo,
  SnrTrustLogo,
  SrecCampusPhoto,
  SrecLogo
} from "../components/BrandAssets";
const INSTITUTION_ADMIN_EMAIL = "suryanarayananks2007@gmail.com";
const SUPABASE_AUTH_SETTINGS_URL = "https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/auth/providers";
async function resolveTeacherLoginIdentifier(input) {
  const trimmed = input.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  try {
    const { data, error } = await supabase.rpc("resolve_teacher_login_email", {
      identifier: trimmed
    });
    if (!error && typeof data === "string" && data.includes("@")) {
      return data.toLowerCase();
    }
  } catch {
  }
  return `${trimmed.toLowerCase().replace(/\s+/g, ".")}@srec.ac.in`;
}
__name(resolveTeacherLoginIdentifier, "resolveTeacherLoginIdentifier");
async function resolveStudentLoginIdentifier(input) {
  const trimmed = input.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  try {
    const { data, error } = await supabase.rpc("resolve_student_login_email", {
      identifier: trimmed
    });
    if (!error && typeof data === "string" && data.includes("@")) {
      return data.toLowerCase();
    }
  } catch {
  }
  return `${trimmed.toLowerCase().replace(/\s+/g, "")}@srec.ac.in`;
}
__name(resolveStudentLoginIdentifier, "resolveStudentLoginIdentifier");
const LoginPortalPage = /* @__PURE__ */ __name(({ forcedRole }) => {
  const navigate = useNavigate();
  const {
    authUser,
    profile,
    authError,
    clearAuthError,
    effectiveRole,
    loginWithGoogle,
    loginWithEmail
  } = useAuth();
  const { showToast } = useToast();
  const [selectedRole, setSelectedRole] = useState(forcedRole || "teacher");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [masterKey, setMasterKey] = useState("");
  const [adminSetupMode, setAdminSetupMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [iframeOAuthUrl, setIframeOAuthUrl] = useState("");
  const [studentPasswordMode, setStudentPasswordMode] = useState(false);
  useEffect(() => {
    if (forcedRole) setSelectedRole(forcedRole);
  }, [forcedRole]);
  useEffect(() => {
    if (authError) setErrorMsg(authError);
  }, [authError]);
  useEffect(() => {
    if (authUser && isEligibleAuthUser(authUser) && profile && effectiveRole) {
      navigate(`/${effectiveRole}/dashboard`, { replace: true });
    }
  }, [authUser, profile, effectiveRole, navigate]);
  const handleAuthError = /* @__PURE__ */ __name((err, fallbackMsg) => {
    const msg = err instanceof Error ? err.message : fallbackMsg;
    const lower = msg.toLowerCase();
    if (lower.includes("invalid login credentials")) {
      setErrorMsg(
        selectedRole === "teacher"
          ? "Invalid teacher email/ID or password (passwords are case-sensitive). Please verify your password or ask your Administrator under Admin -> User Management to reset it."
          : selectedRole === "student"
          ? "Invalid student email/roll number or password. Please use Continue with Google (@srec.ac.in) or verify your portal password."
          : 'Invalid admin credentials. If this is your first login with Email & Password, click "First-Time Admin Setup" below to initialize your common admin password.'
      );
    } else if (lower.includes("provider is not enabled")) {
      setErrorMsg(
        "Google Sign-In is not yet enabled in Supabase Dashboard -> Authentication -> Providers -> Google."
      );
    } else {
      setErrorMsg(msg);
    }
  }, "handleAuthError");
  const handleGoogleSignIn = /* @__PURE__ */ __name(async (expectedRole) => {
    setErrorMsg("");
    setIframeOAuthUrl("");
    clearAuthError();
    setBusy(true);
    try {
      const res = await loginWithGoogle(expectedRole);
      if (res?.inIframe && res.url) {
        setIframeOAuthUrl(res.url);
        setBusy(false);
      } else if (res?.nativeBrowser) {
        setBusy(false);
      }
    } catch (err) {
      handleAuthError(err, "Unable to start Google Sign-In.");
      setBusy(false);
    }
  }, "handleGoogleSignIn");
  const verifyEnvMasterKey = /* @__PURE__ */ __name(async (enteredKey) => {
    const trimmed = enteredKey.trim();
    if (!trimmed) return false;
    if (ADMIN_MASTER_KEY_ENV) {
      return trimmed === ADMIN_MASTER_KEY_ENV;
    }
    const enteredHash = await hashSecretSha256(trimmed);
    return enteredHash === DEFAULT_ADMIN_MASTER_KEY_HASH;
  }, "verifyEnvMasterKey");
  const verifyDbMasterKeyAfterLogin = /* @__PURE__ */ __name(async (enteredKey) => {
    const trimmed = enteredKey.trim();
    if (!trimmed) return false;
    const enteredHash = await hashSecretSha256(trimmed);
    try {
      const { data } = await supabase.from("institution_settings").select("admin_master_key_hash").eq("id", "default").maybeSingle();
      const dbHash = data?.admin_master_key_hash;
      if (dbHash) {
        return enteredHash === dbHash || enteredHash === DEFAULT_ADMIN_MASTER_KEY_HASH;
      }
      return enteredHash === DEFAULT_ADMIN_MASTER_KEY_HASH;
    } catch {
      return enteredHash === DEFAULT_ADMIN_MASTER_KEY_HASH;
    }
  }, "verifyDbMasterKeyAfterLogin");
  const handleCredentialSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setErrorMsg("");
    clearAuthError();
    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setErrorMsg("Please enter your institutional username/email and password.");
      return;
    }
    let resolvedEmail = trimmed;
    if (selectedRole === "student") {
      setBusy(true);
      resolvedEmail = await resolveStudentLoginIdentifier(trimmed);
    } else if (selectedRole === "admin") {
      resolvedEmail = !trimmed.includes("@") && trimmed.toLowerCase() === "admin" ? INSTITUTION_ADMIN_EMAIL : trimmed.toLowerCase();
      const masterValid = await verifyEnvMasterKey(masterKey);
      if (!masterValid) {
        setErrorMsg("Invalid Administrator Master Key.");
        return;
      }
      if (adminSetupMode) {
        if (resolvedEmail !== INSTITUTION_ADMIN_EMAIL) {
          setErrorMsg(
            `First-time setup is restricted to the institutional bootstrap admin email (${INSTITUTION_ADMIN_EMAIL}) or username "admin".`
          );
          return;
        }
        if (password.length < 8) {
          setErrorMsg("Administrator password must be at least 8 characters.");
          return;
        }
        setBusy(true);
        try {
          const { needsEmailConfirm } = await provisionEmailPasswordAccount(
            resolvedEmail,
            password,
            { role: "admin", full_name: "SREC Institution Administrator" }
          );
          if (needsEmailConfirm) {
            showToast(
              "Admin password created",
              "warning",
              'Confirm email in your inbox or disable "Confirm email" in Supabase Auth -> Providers -> Email, then sign in.'
            );
            setAdminSetupMode(false);
          } else {
            await loginWithEmail(resolvedEmail, password, "admin");
            showToast("Administrator account activated & signed in", "success");
          }
        } catch (err) {
          handleAuthError(err, "Unable to initialize administrator password.");
        } finally {
          setBusy(false);
        }
        return;
      }
    } else if (selectedRole === "teacher") {
      setBusy(true);
      try {
        resolvedEmail = await resolveTeacherLoginIdentifier(trimmed);
      } catch {
        resolvedEmail = trimmed.includes("@") ? trimmed.toLowerCase() : `${trimmed.toLowerCase()}@srec.ac.in`;
      }
    }
    setBusy(true);
    try {
      await loginWithEmail(resolvedEmail, password, selectedRole);
      if (selectedRole === "admin") {
        const masterOk = await verifyDbMasterKeyAfterLogin(masterKey);
        if (!masterOk) {
          await logOut();
          setErrorMsg("Invalid Administrator Master Key.");
          setBusy(false);
          return;
        }
      }
      showToast("Authenticated", "success");
    } catch (err) {
      handleAuthError(err, "Credential sign-in failed.");
    } finally {
      setBusy(false);
    }
  }, "handleCredentialSubmit");
  const roleLabels = {
    admin: {
      title: adminSetupMode ? "Initialize Administrator Password" : "Administrator Sign In",
      subtitle: 'Email/Password only with common username ("admin") and Master Key verification.',
      idLabel: 'Admin Email or Common Username ("admin")',
      placeholder: "admin or your admin email"
    },
    teacher: {
      title: "Subject Teacher Sign In",
      subtitle: "Enter your Employee ID, faculty name, or @srec.ac.in email & password.",
      idLabel: "Teacher Employee ID / Name / Email",
      placeholder: "FAC-EEE01 or faculty@srec.ac.in"
    },
    student: {
      title: "Student Sign In",
      subtitle: "Continue with Google (@srec.ac.in or Gmail) to auto-link your student record by name or email.",
      idLabel: "Roll Number, Name, or Email",
      placeholder: "71812503001 or your name"
    }
  };
  const meta = roleLabels[selectedRole];
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen w-full overflow-x-clip flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-3 sm:p-4 py-8", children: [
    /* @__PURE__ */ jsx("div", { className: "mb-6 w-full max-w-md", children: /* @__PURE__ */ jsx(
      CenteredBrandLogoTrio,
      {
        size: "md",
        showTitle: true,
        subtitle: "Autonomous Institution \xB7 Department of EEE \xB7 Coimbatore"
      }
    ) }),
    /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl animate-scale-in", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative h-36 sm:h-40 bg-[#0F294A]", children: [
        /* @__PURE__ */ jsx(SrecCampusPhoto, { className: "w-full h-full object-cover opacity-70" }),
        /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-gradient-to-t from-[#0F294A] via-[#0F294A]/50 to-transparent" }),
        /* @__PURE__ */ jsxs("div", { className: "absolute inset-x-3 sm:inset-x-4 bottom-2.5 sm:bottom-3 flex items-center justify-between gap-2 min-w-0", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 sm:gap-3 min-w-0 flex-1", children: [
            /* @__PURE__ */ jsx(SrecLogo, { className: "w-11 h-11 sm:w-16 sm:h-16 rounded-xl bg-white object-contain p-1 shrink-0 shadow" }),
            /* @__PURE__ */ jsxs("div", { className: "text-white min-w-0", children: [
              /* @__PURE__ */ jsx("p", { className: "text-[10px] font-bold tracking-[0.2em] uppercase text-blue-200", children: "A T T E N I X" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs sm:text-sm font-bold truncate", children: "Sri Ramakrishna Engineering College" }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] sm:text-[11px] text-slate-200 truncate", children: "SREC \xB7 Coimbatore" })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 sm:gap-2 shrink-0", children: [
            /* @__PURE__ */ jsx(SnrTrustLogo, { className: "w-9 h-9 sm:w-12 sm:h-12 rounded-lg bg-white object-contain p-0.5 shadow" }),
            /* @__PURE__ */ jsx(EtaHelixLogo, { className: "w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-white object-contain p-1 shadow" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-4 sm:p-7", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx(Link, { to: "/", className: "font-display text-sm font-bold tracking-[0.18em] text-[#0F294A] dark:text-white", children: "A T T E N I X PORTAL" }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            forcedRole && /* @__PURE__ */ jsx(Link, { to: "/login", className: "text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline", children: "\u2190 Change Role" }),
            /* @__PURE__ */ jsx(Link, { to: "/help", className: "text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white", children: "Help" })
          ] })
        ] }),
        !forcedRole ? /* @__PURE__ */ jsxs("div", { className: "mt-5 space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: "Who is signing in?" }),
            /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-slate-400", children: "Select Student, Teacher, or Admin first to open your dedicated sign-in portal." })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: [
            {
              id: "student",
              title: "Student",
              desc: "Sign in with @srec.ac.in or Gmail (auto-linked to your register number)",
              icon: GraduationCap,
              accent: "border-teal-200 dark:border-teal-800/70 hover:border-teal-500 bg-teal-50/40 dark:bg-teal-950/20"
            },
            {
              id: "teacher",
              title: "Teacher / Faculty",
              desc: "Subject teacher attendance registers, live period sync & reports",
              icon: Users,
              accent: "border-blue-200 dark:border-blue-800/70 hover:border-[#0F294A] bg-blue-50/40 dark:bg-blue-950/20"
            },
            {
              id: "admin",
              title: "Administrator",
              desc: "Institutional control console with Admin credentials & Master Key",
              icon: Shield,
              accent: "border-slate-200 dark:border-slate-700 hover:border-slate-500 bg-slate-50 dark:bg-slate-800/60"
            }
          ].map((item) => {
            const Icon = item.icon;
            return /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  setErrorMsg("");
                  clearAuthError();
                  navigate(`/login/${item.id}`);
                },
                className: `w-full flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 shadow-sm ${item.accent}`,
                children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
                    /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-lg bg-[#0F294A] text-white flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(Icon, { className: "w-5 h-5" }) }),
                    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsx("p", { className: "font-display text-sm font-bold text-slate-900 dark:text-white", children: item.title }),
                      /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 dark:text-slate-300 mt-0.5", children: item.desc })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-[#0F294A] dark:text-teal-300 shrink-0", children: "Continue \u2192" })
                ]
              },
              item.id
            );
          }) })
        ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("h1", { className: "mt-5 font-display text-xl font-bold text-slate-900 dark:text-white", children: meta.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-slate-400", children: meta.subtitle }),
        errorMsg && /* @__PURE__ */ jsxs("div", { className: "mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-700 dark:text-red-300 space-y-1.5", children: [
          /* @__PURE__ */ jsx("p", { children: errorMsg }),
          selectedRole === "student" && (errorMsg.toLowerCase().includes("redirect") || errorMsg.toLowerCase().includes("oauth")) && /* @__PURE__ */ jsxs("div", { className: "mt-2 rounded border border-red-200/80 dark:border-red-900 bg-white/80 dark:bg-slate-900/70 p-2 text-[11px] text-slate-700 dark:text-slate-300 space-y-1", children: [
            /* @__PURE__ */ jsx("p", { className: "font-semibold", children: "Google OAuth Redirect URI Setup:" }),
            /* @__PURE__ */ jsxs("p", { children: [
              "Add this Authorized Redirect URI in Google Cloud Console: ",
              /* @__PURE__ */ jsx("code", { className: "font-mono break-all select-all text-[#0F294A] dark:text-blue-300", children: SUPABASE_GOOGLE_CALLBACK_URL })
            ] }),
            /* @__PURE__ */ jsxs("p", { children: [
              "Add to Supabase Auth Redirect URLs: ",
              /* @__PURE__ */ jsx("code", { className: "font-mono break-all select-all text-[#0F294A] dark:text-blue-300", children: NATIVE_OAUTH_REDIRECT_URL })
            ] })
          ] }),
          errorMsg.includes("Supabase Dashboard") && /* @__PURE__ */ jsx(
            "a",
            {
              href: SUPABASE_AUTH_SETTINGS_URL,
              target: "_blank",
              rel: "noreferrer",
              className: "inline-block font-semibold underline",
              children: "Open Supabase Auth Providers \u2192"
            }
          )
        ] }),
        selectedRole === "student" && /* @__PURE__ */ jsxs("div", { className: "mt-5 space-y-3", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              disabled: busy,
              onClick: () => void handleGoogleSignIn("student"),
              className: "w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 sm:px-4 py-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700/70 shadow-sm disabled:opacity-60 transition-colors text-center",
              children: [
                /* @__PURE__ */ jsxs("svg", { className: "w-4 h-4 shrink-0", viewBox: "0 0 24 24", "aria-hidden": "true", children: [
                  /* @__PURE__ */ jsx(
                    "path",
                    {
                      fill: "#4285F4",
                      d: "M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "path",
                    {
                      fill: "#34A853",
                      d: "M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "path",
                    {
                      fill: "#FBBC05",
                      d: "M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "path",
                    {
                      fill: "#EA4335",
                      d: "M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("span", { children: busy ? "Redirecting to Google..." : "Continue with Google (Student / Gmail)" })
              ]
            }
          ),
          iframeOAuthUrl && /* @__PURE__ */ jsxs(
            "a",
            {
              href: iframeOAuthUrl,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#173B69] transition-colors text-center",
              children: [
                /* @__PURE__ */ jsx(GraduationCap, { className: "w-4 h-4 shrink-0" }),
                /* @__PURE__ */ jsx("span", { children: "Open Google Sign-In in New Tab \u2192" })
              ]
            }
          ),
          /* @__PURE__ */ jsxs("p", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300", children: [
            "Signing in with Google (",
            /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold", children: "@srec.ac.in" }),
            " or ",
            /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold", children: "@gmail.com" }),
            ") automatically creates your user profile and fetches your student attendance & timetable by email, roll number, or name."
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setStudentPasswordMode((v) => !v),
              className: "w-full text-center text-[11px] font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: studentPasswordMode ? "Hide Roll Number / Password Sign In" : "Or Sign In with Roll Number / Name / Email & Password"
            }
          ),
          studentPasswordMode && /* @__PURE__ */ jsxs("form", { onSubmit: handleCredentialSubmit, className: "space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1", children: "Roll Number, Student Name, or Email" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: identifier,
                  onChange: (e) => setIdentifier(e.target.value),
                  placeholder: "71812503001 or 71812503001@srec.ac.in",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1", children: "Password" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: showPassword ? "text" : "password",
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  placeholder: "Enter your portal password",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                }
              )
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "submit",
                disabled: busy,
                className: "w-full rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-60 transition-colors",
                children: busy ? "Signing In..." : "Sign In as Student"
              }
            )
          ] })
        ] }),
        (selectedRole === "teacher" || selectedRole === "admin") && /* @__PURE__ */ jsxs("form", { onSubmit: handleCredentialSubmit, className: "mt-5 space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1", children: meta.idLabel }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: identifier,
                onChange: (e) => setIdentifier(e.target.value),
                placeholder: meta.placeholder,
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1", children: "Password" }),
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: showPassword ? "text" : "password",
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  placeholder: adminSetupMode ? "Choose strong password (min 8 chars)" : "Enter your password",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setShowPassword((v) => !v),
                  "aria-label": "Toggle password visibility",
                  className: "absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600",
                  children: showPassword ? /* @__PURE__ */ jsx(EyeOff, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(Eye, { className: "w-4 h-4" })
                }
              )
            ] })
          ] }),
          selectedRole === "admin" && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1", children: [
              /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5 text-[#0F294A] dark:text-blue-400" }),
              /* @__PURE__ */ jsx("span", { children: "Administrator Master Key (Required)" })
            ] }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "password",
                required: true,
                value: masterKey,
                onChange: (e) => setMasterKey(e.target.value),
                placeholder: "Enter Administrator Master Key...",
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs", children: [
            /* @__PURE__ */ jsx(Link, { to: "/forgot-password", className: "text-[#0F294A] dark:text-blue-400 hover:underline", children: "Forgot password?" }),
            selectedRole === "admin" ? /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setAdminSetupMode((v) => !v);
                  setErrorMsg("");
                },
                className: "text-[#0F294A] dark:text-blue-400 font-medium hover:underline",
                children: adminSetupMode ? "Back to Admin Sign In" : "First-Time Admin Setup"
              }
            ) : /* @__PURE__ */ jsx(Link, { to: "/privacy", className: "text-slate-500 hover:underline", children: "Privacy Policy" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: busy,
              className: "w-full rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-60 transition-colors",
              children: busy ? adminSetupMode ? "Creating Admin Account..." : "Signing In..." : adminSetupMode ? "Initialize Admin Password" : "Sign In"
            }
          )
        ] }),
        selectedRole === "admin" && /* @__PURE__ */ jsxs("p", { className: "mt-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300", children: [
          "Admin sign-in accepts your admin email or common username ",
          /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold", children: "admin" }),
          " with password and Master Key verification. Configure or rotate the Master Key under Admin \u2192 Profile."
        ] }),
        selectedRole === "teacher" && /* @__PURE__ */ jsx("p", { className: "mt-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300", children: "Faculty accounts (username/email and password) are created and managed exclusively by the Main Administrator under Admin \u2192 User Management." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500", children: [
          /* @__PURE__ */ jsx(EtaHelixAttribution, {}),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsx(Link, { to: "/login/student", className: "text-[#0F294A] dark:text-blue-400 hover:underline", children: "Student" }),
            /* @__PURE__ */ jsx(Link, { to: "/login/teacher", className: "text-[#0F294A] dark:text-blue-400 hover:underline", children: "Teacher" }),
            /* @__PURE__ */ jsx(Link, { to: "/login/admin", className: "text-[#0F294A] dark:text-blue-400 hover:underline", children: "Admin" })
          ] })
        ] })
      ] })
    ] })
  ] });
}, "LoginPortalPage");
const ForgotPasswordPage = /* @__PURE__ */ __name(() => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setError("");
    try {
      await sendResetEmail(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send recovery email.");
    }
  }, "handleSubmit");
  return /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold", children: "Password Recovery" }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Enter your institutional email address to receive a Supabase password reset link." }),
    sent ? /* @__PURE__ */ jsxs("div", { className: "mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800", children: [
      "Recovery instructions have been sent if an account exists for ",
      email,
      "."
    ] }) : /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "mt-5 space-y-4", children: [
      error && /* @__PURE__ */ jsx("p", { className: "text-xs text-red-600", children: error }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "email",
          required: true,
          value: email,
          onChange: (e) => setEmail(e.target.value),
          placeholder: "name@srec.ac.in",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white hover:bg-[#173B69]",
          children: "Send Reset Link"
        }
      )
    ] }),
    /* @__PURE__ */ jsx(Link, { to: "/login", className: "mt-4 inline-block text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Back to Sign In" })
  ] }) });
}, "ForgotPasswordPage");
const ResetPasswordPage = /* @__PURE__ */ __name(() => {
  const [newPass, setNewPass] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password: newPass });
      if (updateErr) throw updateErr;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset password.");
    }
  }, "handleSubmit");
  return /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold", children: "Reset Password" }),
    done ? /* @__PURE__ */ jsxs("div", { className: "mt-4 space-y-3", children: [
      /* @__PURE__ */ jsx("p", { className: "text-xs text-emerald-700", children: "Your password has been updated." }),
      /* @__PURE__ */ jsx(Link, { to: "/login", className: "inline-block rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Sign In" })
    ] }) : /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "mt-5 space-y-4", children: [
      error && /* @__PURE__ */ jsx("p", { className: "text-xs text-red-600", children: error }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "password",
          required: true,
          minLength: 8,
          value: newPass,
          onChange: (e) => setNewPass(e.target.value),
          placeholder: "New password (min 8 characters)",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white",
          children: "Update Password"
        }
      )
    ] })
  ] }) });
}, "ResetPasswordPage");
const ChangePasswordPage = /* @__PURE__ */ __name(() => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setError("");
    if (newPass.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setError("Passwords do not match.");
      return;
    }
    try {
      await changeCurrentPassword(newPass);
      showToast("Password changed successfully", "success");
      navigate(-1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update password.");
    }
  }, "handleSubmit");
  return /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in", children: [
    /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold", children: "Change Password" }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Set a strong institutional password for your account." }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "mt-5 space-y-4", children: [
      error && /* @__PURE__ */ jsx("p", { className: "text-xs text-red-600", children: error }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "password",
          required: true,
          value: newPass,
          onChange: (e) => setNewPass(e.target.value),
          placeholder: "New password",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
        }
      ),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "password",
          required: true,
          value: confirmPass,
          onChange: (e) => setConfirmPass(e.target.value),
          placeholder: "Confirm new password",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white hover:bg-[#173B69]",
          children: "Save New Password"
        }
      )
    ] })
  ] }) });
}, "ChangePasswordPage");
export {
  ChangePasswordPage,
  ForgotPasswordPage,
  LoginPortalPage,
  ResetPasswordPage
};
