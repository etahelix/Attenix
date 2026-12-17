var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Preferences } from "@capacitor/preferences";
import supabaseConfig from "../../supabase-config.json";
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || supabaseConfig.supabaseUrl;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || supabaseConfig.supabasePublishableKey;
const SUPABASE_PROJECT_URL = SUPABASE_URL;
const SUPABASE_GOOGLE_CALLBACK_URL = `${SUPABASE_URL}/auth/v1/callback`;
const NATIVE_OAUTH_REDIRECT_URL = "com.etahelix.attenix://auth-callback";
const PROFILE_CACHE_PREFIX = "attenix_profile_cache_";
const persistentAuthStorage = {
  getItem: async (key) => {
    try {
      if (typeof window !== "undefined") {
        const localVal = window.localStorage.getItem(key);
        if (localVal !== null) return localVal;
      }
      const { value } = await Preferences.get({ key });
      if (value !== null && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(key, value);
        } catch {
        }
      }
      return value;
    } catch {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    }
  },
  setItem: async (key, value) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(key, value);
      } catch {
      }
    }
    try {
      await Preferences.set({ key, value });
    } catch {
    }
  },
  removeItem: async (key) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(key);
      } catch {
      }
    }
    try {
      await Preferences.remove({ key });
    } catch {
    }
  }
};
async function saveCachedProfile(uid, payload) {
  if (!uid) return;
  await persistentAuthStorage.setItem(`${PROFILE_CACHE_PREFIX}${uid}`, JSON.stringify(payload));
}
__name(saveCachedProfile, "saveCachedProfile");
async function loadCachedProfile(uid) {
  if (!uid) return null;
  try {
    const raw = await persistentAuthStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
__name(loadCachedProfile, "loadCachedProfile");
async function clearCachedProfile(uid) {
  if (!uid) return;
  await persistentAuthStorage.removeItem(`${PROFILE_CACHE_PREFIX}${uid}`);
}
__name(clearCachedProfile, "clearCachedProfile");
function isTransientTrafficError(error) {
  if (!error || typeof error !== "object") return false;
  const err = error;
  const msg = (err.message || "").toLowerCase();
  return err.status === 429 || err.status === 502 || err.status === 503 || err.status === 504 || err.code === "57014" || err.code === "53300" || msg.includes("rate limit") || msg.includes("too many requests") || msg.includes("timeout") || msg.includes("failed to fetch");
}
__name(isTransientTrafficError, "isTransientTrafficError");
async function withTrafficRetry(fn, maxAttempts = 3, baseDelayMs = 250) {
  let lastErr;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === maxAttempts - 1 || !isTransientTrafficError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 250);
      const waitMs = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
  throw lastErr;
}
__name(withTrafficRetry, "withTrafficRetry");
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
    storage: persistentAuthStorage
  }
});
var OperationType = /* @__PURE__ */ ((OperationType2) => {
  OperationType2["CREATE"] = "create";
  OperationType2["UPDATE"] = "update";
  OperationType2["DELETE"] = "delete";
  OperationType2["LIST"] = "list";
  OperationType2["GET"] = "get";
  OperationType2["WRITE"] = "write";
  return OperationType2;
})(OperationType || {});
function isSchemaMissingError(error) {
  if (!error || typeof error !== "object") return false;
  const err = error;
  const code = err.code || "";
  const msg = (err.message || "").toLowerCase();
  return code === "PGRST205" || code === "42P01" || msg.includes("could not find the table") || msg.includes("does not exist");
}
__name(isSchemaMissingError, "isSchemaMissingError");
function handleSupabaseError(error, operationType, table) {
  const errObj = error;
  const errInfo = {
    error: errObj?.message || (error instanceof Error ? error.message : String(error)),
    code: errObj?.code,
    operationType,
    table
  };
  console.error("Supabase Error:", JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}
__name(handleSupabaseError, "handleSupabaseError");
function toSnakeCaseKey(key) {
  return key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
}
__name(toSnakeCaseKey, "toSnakeCaseKey");
function toCamelCaseKey(key) {
  return key.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase());
}
__name(toCamelCaseKey, "toCamelCaseKey");
function toSnakeRow(obj) {
  const out = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== void 0) {
      out[toSnakeCaseKey(k)] = v;
    }
  });
  return out;
}
__name(toSnakeRow, "toSnakeRow");
function toCamelRow(row) {
  const out = {};
  Object.entries(row).forEach(([k, v]) => {
    out[toCamelCaseKey(k)] = v === null ? void 0 : v;
  });
  return out;
}
__name(toCamelRow, "toCamelRow");
async function testSupabaseConnection() {
  try {
    const { error } = await supabase.from("institution_settings").select("id").limit(1);
    if (error) {
      if (isSchemaMissingError(error)) {
        return { connected: true, schemaReady: false };
      }
      return { connected: true, schemaReady: true };
    }
    return { connected: true, schemaReady: true };
  } catch {
    return { connected: false, schemaReady: false };
  }
}
__name(testSupabaseConnection, "testSupabaseConnection");
const signInWithGoogleOAuth = /* @__PURE__ */ __name(async (redirectPath = "/login") => {
  const isNative = Capacitor.isNativePlatform();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const redirectTo = isNative
    ? NATIVE_OAUTH_REDIRECT_URL
    : origin && origin.startsWith("http")
    ? `${origin}${redirectPath}`
    : NATIVE_OAUTH_REDIRECT_URL;
  const inIframe = !isNative && typeof window !== "undefined" && window.self !== window.top;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: isNative || inIframe,
      queryParams: {
        prompt: "select_account"
      }
    }
  });
  if (error) throw error;
  if (isNative && data?.url) {
    await Browser.open({ url: data.url, windowName: "_self" });
    return { url: data.url, inIframe: false, nativeBrowser: true };
  }
  if (inIframe && data?.url && typeof window !== "undefined") {
    try {
      if (window.top) {
        window.top.location.href = data.url;
      }
    } catch {
    }
    return { url: data.url, inIframe: true };
  }
  return { url: data?.url, inIframe: false };
}, "signInWithGoogleOAuth");
const setupNativeOAuthListener = /* @__PURE__ */ __name((onOAuthError) => {
  if (!Capacitor.isNativePlatform()) return () => {};
  let removed = false;
  let handle = null;
  void CapacitorApp.addListener("appUrlOpen", async ({ url }) => {
    if (!url || !url.startsWith(NATIVE_OAUTH_REDIRECT_URL)) return;
    try {
      await Browser.close();
    } catch {
    }
    try {
      const parsed = new URL(url.replace("#", "?"));
      const errDesc = parsed.searchParams.get("error_description") || parsed.searchParams.get("error");
      if (errDesc) {
        onOAuthError?.(errDesc.replace(/\+/g, " "));
        return;
      }
      const code = parsed.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) onOAuthError?.(error.message);
        return;
      }
      const accessToken = parsed.searchParams.get("access_token");
      const refreshToken = parsed.searchParams.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
        if (error) onOAuthError?.(error.message);
      }
    } catch (err) {
      onOAuthError?.(err instanceof Error ? err.message : "Failed to complete Google sign-in.");
    }
  }).then((listener) => {
    if (removed) {
      void listener.remove();
    } else {
      handle = listener;
    }
  });
  return () => {
    removed = true;
    if (handle) void handle.remove();
  };
}, "setupNativeOAuthListener");
const signInWithCredentials = /* @__PURE__ */ __name(async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  if (error) throw error;
  return data;
}, "signInWithCredentials");
const sendResetEmail = /* @__PURE__ */ __name(async (email) => {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: origin ? `${origin}/reset-password` : void 0
  });
  if (error) throw error;
}, "sendResetEmail");
const changeCurrentPassword = /* @__PURE__ */ __name(async (newPassword) => {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  });
  if (error) throw error;
  return data;
}, "changeCurrentPassword");
const logOut = /* @__PURE__ */ __name(async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}, "logOut");
function isEligibleAuthUser(user) {
  if (!user) return false;
  const provider = user.app_metadata?.provider;
  if (provider === "email") return true;
  return Boolean(user.email_confirmed_at || user.confirmed_at);
}
__name(isEligibleAuthUser, "isEligibleAuthUser");
const provisionEmailPasswordAccount = /* @__PURE__ */ __name(async (email, password, metadata) => {
  const provisioner = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "sb-provisioner-temp"
    }
  });
  const { data, error } = await provisioner.auth.signUp({
    email,
    password,
    options: metadata ? { data: metadata } : void 0
  });
  if (error) throw error;
  if (!data.user?.id) {
    throw new Error("Account creation did not return a user ID.");
  }
  return {
    uid: data.user.id,
    needsEmailConfirm: !data.session
  };
}, "provisionEmailPasswordAccount");
const ADMIN_MASTER_KEY_ENV = import.meta.env.VITE_ADMIN_MASTER_KEY?.trim() || "";
const DEFAULT_ADMIN_MASTER_KEY_HASH = "141f7b6a433edeea269f15e776027c62ceee638d2e92773e5fddaaae0718f1e9";
async function hashSecretSha256(value) {
  const encoded = new TextEncoder().encode(value.trim());
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashSecretSha256, "hashSecretSha256");
export {
  ADMIN_MASTER_KEY_ENV,
  DEFAULT_ADMIN_MASTER_KEY_HASH,
  NATIVE_OAUTH_REDIRECT_URL,
  OperationType,
  SUPABASE_GOOGLE_CALLBACK_URL,
  SUPABASE_PROJECT_URL,
  changeCurrentPassword,
  clearCachedProfile,
  handleSupabaseError,
  hashSecretSha256,
  isEligibleAuthUser,
  isSchemaMissingError,
  isTransientTrafficError,
  loadCachedProfile,
  logOut,
  provisionEmailPasswordAccount,
  saveCachedProfile,
  sendResetEmail,
  setupNativeOAuthListener,
  signInWithCredentials,
  signInWithGoogleOAuth,
  supabase,
  testSupabaseConnection,
  toCamelCaseKey,
  toCamelRow,
  toSnakeCaseKey,
  toSnakeRow,
  withTrafficRetry
};
