var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { createClient } from "@supabase/supabase-js";
import supabaseConfig from "../../supabase-config.json";
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || supabaseConfig.supabaseUrl;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || supabaseConfig.supabasePublishableKey;
const SUPABASE_PROJECT_URL = SUPABASE_URL;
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
    flowType: "pkce"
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
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const redirectTo = origin ? `${origin}${redirectPath}` : void 0;
  const inIframe = typeof window !== "undefined" && window.self !== window.top;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: inIframe,
      queryParams: {
        prompt: "select_account"
      }
    }
  });
  if (error) throw error;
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
async function hashSecretSha256(value) {
  const encoded = new TextEncoder().encode(value.trim());
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashSecretSha256, "hashSecretSha256");
export {
  ADMIN_MASTER_KEY_ENV,
  OperationType,
  SUPABASE_PROJECT_URL,
  changeCurrentPassword,
  handleSupabaseError,
  hashSecretSha256,
  isEligibleAuthUser,
  isSchemaMissingError,
  isTransientTrafficError,
  logOut,
  provisionEmailPasswordAccount,
  sendResetEmail,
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
