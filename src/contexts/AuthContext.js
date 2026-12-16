var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  isEligibleAuthUser,
  isSchemaMissingError,
  logOut,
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
    const onStudentRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/login/student");
    let adminExists = false;
    let schemaMissing = false;
    try {
      const { data: adminRow, error: adminErr } = await supabase.from("admins").select("uid").eq("uid", user.id).maybeSingle();
      if (adminErr) {
        if (isSchemaMissingError(adminErr)) schemaMissing = true;
      } else {
        adminExists = Boolean(adminRow);
      }
    } catch {
      adminExists = false;
    }
    const adminFlag = isBootstrapAdmin || adminExists;
    if (!adminFlag && !isPasswordProvider && (oauthIntent === "student" || onStudentRoute) && !email.endsWith(ALLOWED_STUDENT_DOMAIN)) {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
      }
      await logOut();
      setAuthUser(null);
      setProfile(null);
      setIsRealAdmin(false);
      setAuthError(
        `Student sign-in requires an official ${ALLOWED_STUDENT_DOMAIN} Google account. You signed in with ${email}.`
      );
      return;
    }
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
      if (!adminFlag && !isPasswordProvider && fb.role === "student" && !email.endsWith(ALLOWED_STUDENT_DOMAIN)) {
        await logOut();
        setAuthUser(null);
        setProfile(null);
        setAuthError(
          `Student sign-in is restricted to official ${ALLOWED_STUDENT_DOMAIN} Google accounts.`
        );
        return;
      }
      setProfile(fb);
      return;
    }
    try {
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
        if (!adminFlag && !isPasswordProvider && existing.role === "student" && !email.endsWith(ALLOWED_STUDENT_DOMAIN)) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
          }
          await logOut();
          setAuthUser(null);
          setProfile(null);
          setIsRealAdmin(false);
          setAuthError(
            `Student sign-in is restricted to official ${ALLOWED_STUDENT_DOMAIN} Google accounts.`
          );
          return;
        }
        if (adminFlag && existing.role !== "admin") {
          await supabase.from("users").update({ role: "admin", is_active: true, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("uid", user.id);
          setProfile({ ...existing, role: "admin", isActive: true });
        } else {
          setProfile(existing);
        }
      } else {
        const candidate = buildFallbackProfile();
        if (!adminFlag && !isPasswordProvider && candidate.role === "student" && !email.endsWith(ALLOWED_STUDENT_DOMAIN)) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
          }
          await logOut();
          setAuthUser(null);
          setProfile(null);
          setIsRealAdmin(false);
          setAuthError(
            `Student sign-in is restricted to official ${ALLOWED_STUDENT_DOMAIN} Google accounts.`
          );
          return;
        }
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
      }
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
      }
      const resolvedNow = userRow ? toCamelRow(userRow) : null;
      if (!adminFlag && !isPasswordProvider && email.endsWith(ALLOWED_STUDENT_DOMAIN) && (!resolvedNow || !resolvedNow.studentId)) {
        try {
          const emailLocal = email.split("@")[0] || "";
          const { data: liveStudent } = await supabase.from("students").select("id, register_number, name, department_id, section_id").or(`email.ilike.${email},register_number.ilike.${emailLocal}`).limit(1).maybeSingle();
          if (liveStudent) {
            const linked = liveStudent;
            await supabase.from("users").update({
              student_id: linked.id,
              register_number: linked.register_number,
              department_id: linked.department_id,
              section_id: linked.section_id,
              display_name: linked.name,
              updated_at: (/* @__PURE__ */ new Date()).toISOString()
            }).eq("uid", user.id);
            setProfile(
              (prev) => prev ? {
                ...prev,
                studentId: linked.id,
                registerNumber: linked.register_number,
                departmentId: linked.department_id,
                sectionId: linked.section_id,
                displayName: linked.name
              } : prev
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
              (prev) => prev ? {
                ...prev,
                role: "teacher",
                teacherId: linked.id,
                employeeId: linked.employee_id,
                departmentId: linked.department_id,
                assignedSectionIds: linked.assigned_section_ids || [],
                displayName: linked.name
              } : prev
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
      setProfile(buildFallbackProfile());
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
  const loginWithEmail = /* @__PURE__ */ __name(async (email, password) => {
    setAuthError("");
    await signInWithCredentials(email, password);
  }, "loginWithEmail");
  const logout = /* @__PURE__ */ __name(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(OAUTH_ROLE_STORAGE_KEY);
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
