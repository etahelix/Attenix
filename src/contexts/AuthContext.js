var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  clearCachedProfile,
  isEligibleAuthUser,
  isSchemaMissingError,
  loadCachedProfile,
  logOut,
  saveCachedProfile,
  setupNativeOAuthListener,
  signInWithCredentials,
  signInWithGoogleOAuth,
  supabase,
  testSupabaseConnection,
  toCamelRow,
  toSnakeRow
} from "../lib/supabase";
const BOOTSTRAP_ADMIN_EMAIL = "suryanarayananks2007@gmail.com";
const ALLOWED_STUDENT_DOMAIN = "@srec.ac.in";
const OAUTH_ROLE_STORAGE_KEY = "smartattend_oauth_role";
function findBestStudentMatch(rows, { email = "", displayName = "", identifier = "" }) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const cleanEmail = email.toLowerCase().trim();
  const emailLocal = cleanEmail.split("@")[0] || "";
  const alphaLocal = emailLocal.replace(/[^a-z]/gi, "").toLowerCase();
  const cleanId = (identifier || "").toLowerCase().trim();
  const normId = cleanId.replace(/[^a-z0-9]/g, "");
  const cleanName = (displayName || "").toLowerCase().trim();
  const normName = cleanName.replace(/[^a-z0-9]/g, "");
  const alphaName = cleanName.replace(/[^a-z]/g, "");
  const nameWords = cleanName.split(/[^a-z]+/).filter((w) => w.length >= 3);
  let best = null;
  let bestScore = 0;
  for (const stu of rows) {
    const sEmail = (stu.email || "").toLowerCase().trim();
    const sReg = (stu.register_number || stu.registerNumber || "").toLowerCase().trim();
    const sNameRaw = (stu.name || "").toLowerCase().trim();
    const sNameNorm = sNameRaw.replace(/[^a-z0-9]/g, "");
    const sNameAlpha = sNameRaw.replace(/[^a-z]/g, "");
    let score = 0;
    if (cleanId) {
      if (sReg === cleanId || sEmail === cleanId || sReg.replace(/[^a-z0-9]/g, "") === normId) score = 100;
      else if (normId.length >= 4 && sNameNorm === normId) score = 95;
      else if (normId.length >= 4 && sNameNorm.includes(normId)) score = 85;
      else {
        const idWords = cleanId.split(/[^a-z]+/).filter((w) => w.length >= 3);
        if (idWords.length > 0 && idWords.every((w) => sNameRaw.includes(w))) score = 80;
      }
    } else {
      if (cleanEmail && sEmail === cleanEmail) score = 100;
      else if (emailLocal && sReg === emailLocal) score = 98;
      else if (normName.length >= 4 && sNameNorm === normName) score = 95;
      else if (alphaName.length >= 4 && sNameAlpha === alphaName) score = 92;
      else if (alphaLocal.length >= 5 && sNameAlpha === alphaLocal) score = 90;
      else if (nameWords.length >= 2 && nameWords.every((w) => sNameRaw.includes(w))) score = 85;
      else if (alphaLocal.length >= 5 && (sNameAlpha.includes(alphaLocal) || alphaLocal.includes(sNameAlpha))) score = 80;
      else if (normName.length >= 5 && sNameNorm.includes(normName)) score = 75;
    }
    if (score > bestScore) {
      bestScore = score;
      best = stu;
    }
  }
  return bestScore > 0 ? best : null;
}
__name(findBestStudentMatch, "findBestStudentMatch");
const AuthContext = createContext(null);
const AuthProvider = /* @__PURE__ */ __name(({ children }) => {
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isRealAdmin, setIsRealAdmin] = useState(false);
  const [previewOverride, setPreviewOverride] = useState(null);
  useEffect(() => {
    void testSupabaseConnection();
  }, []);
  const clearAuthError = useCallback(() => setAuthError(""), []);
  const syncUserRecord = useCallback(async (user) => {
    const email = (user.email || "").toLowerCase().trim();
    const isPasswordProvider = user.app_metadata?.provider === "email";
    const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL && isEligibleAuthUser(user);
    const oauthIntent = typeof window !== "undefined" ? window.localStorage.getItem(OAUTH_ROLE_STORAGE_KEY) : null;
    const pathNow = typeof window !== "undefined" ? window.location.pathname : "";
    const onStudentRoute = pathNow.startsWith("/login/student") || pathNow.startsWith("/student");
    const roleHint = oauthIntent || (onStudentRoute ? "student" : null);
    const cached = await loadCachedProfile(user.id);
    if (cached?.profile) {
      setProfile(cached.profile);
      setIsRealAdmin(Boolean(cached.isRealAdmin || (isBootstrapAdmin && roleHint !== "student")));
    }
    let adminExists = Boolean(cached?.isRealAdmin);
    let schemaMissing = false;
    try {
      const { data: adminRow, error: adminErr } = await supabase.from("admins").select("uid").eq("uid", user.id).maybeSingle();
      if (adminErr) {
        if (isSchemaMissingError(adminErr)) schemaMissing = true;
      } else {
        adminExists = Boolean(adminRow);
      }
    } catch {
      adminExists = Boolean(cached?.isRealAdmin);
    }
    const adminFlag = (isBootstrapAdmin || adminExists) && roleHint !== "student";
    setIsRealAdmin(adminFlag);
    if (isBootstrapAdmin && !adminExists && !schemaMissing) {
      try {
        await supabase.from("admins").upsert(
          {
            uid: user.id,
            email: user.email || BOOTSTRAP_ADMIN_EMAIL,
            display_name: user.user_metadata?.full_name || "Institution Administrator"
          },
          { onConflict: "uid" }
        );
      } catch (err) {
        console.warn("Admin bootstrap upsert note:", err);
      }
    }
    const buildFallbackProfile = /* @__PURE__ */ __name(() => {
      const metaTeacherId = user.user_metadata?.teacher_id;
      const metaEmployeeId = user.user_metadata?.employee_id;
      const displayNameMeta = user.user_metadata?.full_name || "";
      if (adminFlag) {
        return {
          uid: user.id,
          email: user.email || "",
          displayName: displayNameMeta || email.split("@")[0] || "Administrator",
          role: "admin",
          isActive: true,
          theme: "light",
          language: "en-IN",
          notificationsEnabled: true
        };
      }
      if (isPasswordProvider) {
        return {
          uid: user.id,
          email: user.email || "",
          displayName: displayNameMeta || email.split("@")[0] || "Faculty Member",
          role: "teacher",
          ...metaTeacherId ? { teacherId: metaTeacherId } : {},
          ...metaEmployeeId ? { employeeId: metaEmployeeId } : {},
          assignedSectionIds: [],
          isActive: true,
          theme: "light",
          language: "en-IN",
          notificationsEnabled: true
        };
      }
      return {
        uid: user.id,
        email: user.email || "",
        displayName: displayNameMeta || email.split("@")[0] || "Student",
        role: "student",
        isActive: true,
        theme: "light",
        language: "en-IN",
        notificationsEnabled: true
      };
    }, "buildFallbackProfile");
    if (schemaMissing) {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
      }
      const fb = buildFallbackProfile();
      setProfile(fb);
      return;
    }
    try {
      const googleDisplayName = user.user_metadata?.full_name || user.user_metadata?.name || "";
      try {
        const { data: rpcLinked, error: rpcErr } = await supabase.rpc("link_user_profile_by_identity", {
          p_role_hint: roleHint,
          p_display_name: googleDisplayName
        });
        if (!rpcErr && rpcLinked && typeof rpcLinked === "object") {
          const linkedProfile = toCamelRow(rpcLinked);
          const resolvedAdminFlag = adminFlag || linkedProfile.role === "admin";
          setIsRealAdmin(resolvedAdminFlag);
          setProfile(linkedProfile);
          void saveCachedProfile(user.id, { profile: linkedProfile, isRealAdmin: resolvedAdminFlag });
          if (linkedProfile.role === "student" && linkedProfile.studentId) {
            return;
          }
          if (linkedProfile.role !== "student") {
            return;
          }
        }
      } catch {
      }
      const { data: userRow, error: userErr } = await supabase.from("users").select("*").eq("uid", user.id).maybeSingle();
      if (userErr) {
        if (isSchemaMissingError(userErr)) {
          setProfile(buildFallbackProfile());
          return;
        }
        throw userErr;
      }
      if (userRow) {
        const existing = toCamelRow(userRow);
        if (adminFlag && existing.role !== "admin") {
          await supabase.from("users").update({ role: "admin", is_active: true, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("uid", user.id);
          const resolvedAdmin = { ...existing, role: "admin", isActive: true };
          setProfile(resolvedAdmin);
          void saveCachedProfile(user.id, { profile: resolvedAdmin, isRealAdmin: adminFlag });
        } else {
          setProfile(existing);
          void saveCachedProfile(user.id, { profile: existing, isRealAdmin: adminFlag });
        }
      } else {
        const candidate = buildFallbackProfile();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const { error: upsertErr } = await supabase.from("users").upsert(
          toSnakeRow({
            ...candidate,
            createdAt: nowIso,
            updatedAt: nowIso
          }),
          { onConflict: "uid" }
        );
        if (upsertErr && !isSchemaMissingError(upsertErr)) {
          console.warn("User profile insert note:", upsertErr);
        }
        setProfile(candidate);
        void saveCachedProfile(user.id, { profile: candidate, isRealAdmin: adminFlag });
      }
      const resolvedNow = userRow ? toCamelRow(userRow) : null;
      if (!adminFlag && (!resolvedNow || !resolvedNow.studentId) && roleHint !== "teacher") {
        try {
          const emailLocal = email.split("@")[0] || "";
          const cleanName = (googleDisplayName || "").trim();
          const nameTokens = cleanName.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3);
          const emailTokens = emailLocal.toLowerCase().replace(/[0-9]+/g, " ").split(/[^a-z]+/).filter((w) => w.length >= 4);
          const searchWords = Array.from(/* @__PURE__ */ new Set([...nameTokens, ...emailTokens])).slice(0, 4);
          const orClauses = [
            email ? `email.ilike.${email}` : null,
            emailLocal ? `register_number.ilike.${emailLocal}` : null,
            cleanName ? `name.ilike.%${cleanName}%` : null,
            ...searchWords.map((w) => `name.ilike.%${w}%`)
          ].filter(Boolean);
          const { data: candidateRows } = await supabase.from("students").select("id, register_number, name, email, department_id, section_id").or(orClauses.join(",")).limit(50);
          const linked = findBestStudentMatch(candidateRows || [], { email, displayName: cleanName });
          if (linked) {
            await supabase.from("students").update({ uid: user.id, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", linked.id);
            await supabase.from("users").update({
              student_id: linked.id,
              register_number: linked.register_number,
              department_id: linked.department_id,
              section_id: linked.section_id,
              display_name: linked.name,
              role: "student",
              updated_at: (/* @__PURE__ */ new Date()).toISOString()
            }).eq("uid", user.id);
            setProfile(
              (prev) => {
                const next = prev ? {
                  ...prev,
                  role: "student",
                  studentId: linked.id,
                  registerNumber: linked.register_number,
                  departmentId: linked.department_id,
                  sectionId: linked.section_id,
                  displayName: linked.name
                } : {
                  uid: user.id,
                  email: user.email || "",
                  role: "student",
                  studentId: linked.id,
                  registerNumber: linked.register_number,
                  departmentId: linked.department_id,
                  sectionId: linked.section_id,
                  displayName: linked.name,
                  isActive: true,
                  theme: "light",
                  language: "en-IN",
                  notificationsEnabled: true
                };
                void saveCachedProfile(user.id, { profile: next, isRealAdmin: adminFlag });
                return next;
              }
            );
          }
        } catch {
        }
      }
      if (!adminFlag && (isPasswordProvider || oauthIntent === "teacher" || !resolvedNow?.studentId && !email.endsWith(ALLOWED_STUDENT_DOMAIN))) {
        const emailLocal = email.split("@")[0] || "";
        try {
          const { data: liveTeacher } = await supabase.from("teachers").select("id, employee_id, name, department_id, assigned_section_ids").or(`email.ilike.${email},employee_id.ilike.${emailLocal},id.ilike.${emailLocal}`).limit(1).maybeSingle();
          if (liveTeacher) {
            const linked = liveTeacher;
            await supabase.from("users").update({
              teacher_id: linked.id,
              employee_id: linked.employee_id,
              department_id: linked.department_id,
              assigned_section_ids: linked.assigned_section_ids || [],
              display_name: linked.name,
              role: "teacher",
              updated_at: (/* @__PURE__ */ new Date()).toISOString()
            }).eq("uid", user.id);
            setProfile(
              (prev) => {
                const next = prev ? {
                  ...prev,
                  role: "teacher",
                  teacherId: linked.id,
                  employeeId: linked.employee_id,
                  departmentId: linked.department_id,
                  assignedSectionIds: linked.assigned_section_ids || [],
                  displayName: linked.name
                } : prev;
                if (next) void saveCachedProfile(user.id, { profile: next, isRealAdmin: adminFlag });
                return next;
              }
            );
          } else if (email.includes("balamurugan") || emailLocal.toLowerCase() === "fac-eee01") {
            setProfile(
              (prev) => prev ? {
                ...prev,
                role: "teacher",
                teacherId: "tch_balamurugan",
                employeeId: "FAC-EEE01",
                departmentId: "dept_eee",
                assignedSectionIds: ["sec_eee_2a", "sec_eee_2b"],
                displayName: "Dr.K.Balamurugan"
              } : prev
            );
          }
        } catch {
          if (email.includes("balamurugan") || emailLocal.toLowerCase() === "fac-eee01") {
            setProfile(
              (prev) => prev ? {
                ...prev,
                role: "teacher",
                teacherId: "tch_balamurugan",
                employeeId: "FAC-EEE01",
                departmentId: "dept_eee",
                assignedSectionIds: ["sec_eee_2a", "sec_eee_2b"],
                displayName: "Dr.K.Balamurugan"
              } : prev
            );
          }
        }
      }
    } catch (err) {
      console.error("Failed to sync Supabase user profile:", err);
      if (cached?.profile) {
        setProfile(cached.profile);
      } else {
        const fb = buildFallbackProfile();
        setProfile(fb);
        void saveCachedProfile(user.id, { profile: fb, isRealAdmin: adminFlag });
      }
    }
  }, []);
  useEffect(() => {
    let active = true;
    const initSession = /* @__PURE__ */ __name(async () => {
      try {
        if (typeof window !== "undefined") {
          const searchParams = new URLSearchParams(window.location.search);
          const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
          const oauthErr = searchParams.get("error_description") || hashParams.get("error_description") || searchParams.get("error") || hashParams.get("error");
          if (oauthErr) {
            setAuthError(oauthErr.replace(/\+/g, " "));
          }
        }
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user ?? null;
        if (!active) return;
        setAuthUser(sessionUser);
        if (isEligibleAuthUser(sessionUser) && sessionUser) {
          await syncUserRecord(sessionUser);
        } else {
          setProfile(null);
          setIsRealAdmin(false);
        }
      } catch (err) {
        console.warn("Supabase session init warning:", err);
      } finally {
        if (active) setAuthReady(true);
      }
    }, "initSession");
    void initSession();
    const removeNativeOAuth = setupNativeOAuthListener((errMsg) => {
      if (active && errMsg) setAuthError(errMsg);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      if (isEligibleAuthUser(nextUser) && nextUser) {
        void syncUserRecord(nextUser).finally(() => {
          if (active) setAuthReady(true);
        });
      } else {
        setProfile(null);
        setIsRealAdmin(false);
        setPreviewOverride(null);
        if (active) setAuthReady(true);
      }
    });
    return () => {
      active = false;
      removeNativeOAuth();
      sub.subscription.unsubscribe();
    };
  }, [syncUserRecord]);
  const loginWithGoogle = /* @__PURE__ */ __name(async (expectedRole) => {
    setAuthError("");
    if (typeof window !== "undefined") {
      if (expectedRole) {
        window.localStorage.setItem(OAUTH_ROLE_STORAGE_KEY, expectedRole);
      } else {
        window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
      }
    }
    const redirectPath = expectedRole ? `/login/${expectedRole}` : "/login";
    return signInWithGoogleOAuth(redirectPath);
  }, "loginWithGoogle");
  const loginWithEmail = /* @__PURE__ */ __name(async (email, password, expectedRole) => {
    setAuthError("");
    if (typeof window !== "undefined") {
      if (expectedRole) {
        window.localStorage.setItem(OAUTH_ROLE_STORAGE_KEY, expectedRole);
      } else {
        window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
      }
    }
    await signInWithCredentials(email, password);
  }, "loginWithEmail");
  const linkStudentAccount = /* @__PURE__ */ __name(async (identifier) => {
    const clean = (identifier || "").trim();
    if (!clean || !authUser?.id) return { ok: false, error: "Enter your Register Number or full student name." };
    try {
      const { data: rpcRow, error: rpcErr } = await supabase.rpc("link_student_self_by_register", { p_identifier: clean });
      if (!rpcErr && rpcRow && typeof rpcRow === "object" && rpcRow.student_id) {
        const nextProfile = toCamelRow(rpcRow);
        setProfile(nextProfile);
        void saveCachedProfile(authUser.id, { profile: nextProfile, isRealAdmin });
        return { ok: true, profile: nextProfile };
      }
    } catch {
    }
    try {
      const words = clean.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
      const clauses = [
        `register_number.ilike.${clean}`,
        `email.ilike.${clean}`,
        `name.ilike.%${clean}%`,
        ...words.slice(0, 3).map((w) => `name.ilike.%${w}%`)
      ];
      const { data: candidates } = await supabase.from("students").select("id, register_number, name, email, department_id, section_id").or(clauses.join(",")).limit(50);
      const matched = findBestStudentMatch(candidates || [], { identifier: clean });
      if (!matched) {
        return { ok: false, error: `No active student found matching "${clean}". Enter your SREC Register Number (e.g. 2503132 or 71812503001).` };
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      await supabase.from("students").update({ uid: authUser.id, updated_at: nowIso }).eq("id", matched.id);
      await supabase.from("users").upsert(
        toSnakeRow({
          uid: authUser.id,
          email: authUser.email || "",
          displayName: matched.name,
          role: "student",
          studentId: matched.id,
          registerNumber: matched.register_number,
          departmentId: matched.department_id,
          sectionId: matched.section_id,
          isActive: true,
          theme: profile?.theme || "light",
          language: profile?.language || "en-IN",
          notificationsEnabled: profile?.notificationsEnabled ?? true,
          updatedAt: nowIso
        }),
        { onConflict: "uid" }
      );
      const nextProfile = {
        ...profile,
        uid: authUser.id,
        email: authUser.email || profile?.email || "",
        role: "student",
        studentId: matched.id,
        registerNumber: matched.register_number,
        departmentId: matched.department_id,
        sectionId: matched.section_id,
        displayName: matched.name,
        isActive: true
      };
      setProfile(nextProfile);
      void saveCachedProfile(authUser.id, { profile: nextProfile, isRealAdmin });
      return { ok: true, profile: nextProfile };
    } catch (err) {
      return { ok: false, error: err?.message || "Unable to link student profile right now." };
    }
  }, "linkStudentAccount");
  const logout = /* @__PURE__ */ __name(async () => {
    const currentUid = authUser?.id;
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
    }
    if (currentUid) {
      await clearCachedProfile(currentUid);
    }
    setPreviewOverride(null);
    setProfile(null);
    setIsRealAdmin(false);
    setAuthUser(null);
    setAuthError("");
    await logOut();
  }, "logout");
  const refreshProfile = /* @__PURE__ */ __name(async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user ?? authUser;
    if (isEligibleAuthUser(user) && user) {
      await syncUserRecord(user);
    }
  }, "refreshProfile");
  const canAdminPreview = isRealAdmin;
  const effectiveRole = canAdminPreview && previewOverride ? previewOverride.role : profile?.role ?? null;
  const effectiveTeacherId = canAdminPreview && previewOverride?.role === "teacher" ? previewOverride.teacherId : profile?.teacherId;
  const effectiveStudentId = canAdminPreview && previewOverride?.role === "student" ? previewOverride.studentId : profile?.studentId;
  const effectiveSectionId = canAdminPreview && previewOverride?.role === "student" ? previewOverride.sectionId : profile?.sectionId;
  const effectiveAssignedSectionIds = canAdminPreview && previewOverride?.role === "teacher" ? [] : profile?.assignedSectionIds || [];
  return /* @__PURE__ */ jsx(
    AuthContext.Provider,
    {
      value: {
        authUser,
        profile,
        authReady,
        authError,
        clearAuthError,
        isRealAdmin,
        canAdminPreview,
        effectiveRole,
        effectiveTeacherId,
        effectiveStudentId,
        effectiveSectionId,
        effectiveAssignedSectionIds,
        previewOverride,
        setPreviewOverride,
        loginWithGoogle,
        loginWithEmail,
        linkStudentAccount,
        logout,
        refreshProfile
      },
      children
    }
  );
}, "AuthProvider");
function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
__name(useAuth, "useAuth");
export {
  AuthProvider,
  isEligibleAuthUser,
  useAuth
};
