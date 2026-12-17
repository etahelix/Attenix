var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  handleSupabaseError,
  isSchemaMissingError,
  OperationType,
  supabase,
  toCamelRow,
  toSnakeRow,
  withTrafficRetry
} from "../lib/supabase";
import { getISTDateParts } from "../lib/attendanceMath";
import { isEligibleAuthUser, useAuth } from "./AuthContext";
const DEFAULT_SETTINGS = {
  institutionName: "A T T E N I X",
  address: "",
  timezone: "Asia/Kolkata",
  minAttendancePercent: 75,
  periodsPerDay: 8,
  workingDays: [1, 2, 3, 4, 5],
  submissionWindowMinutes: 180,
  lateCountsAsPresent: true,
  lateWeight: 1,
  leaveCountsAsPresent: false,
  onDutyCountsAsPresent: true,
  maintenanceMode: false
};
const LEGACY_DEMO_STUDENT_NAMES = new Set([
  "aarav kumar",
  "ananya ramesh",
  "bharath sundar",
  "deepika sri",
  "eshwar prasad"
]);
function filterActiveRealStudents(rows) {
  return (rows || []).filter((s) => {
    const norm = (s?.name || "").trim().toLowerCase();
    if (LEGACY_DEMO_STUDENT_NAMES.has(norm)) return false;
    const hasReg = Boolean((s?.registerNumber || "").trim());
    const hasRoll = Boolean((s?.rollNumber || "").trim());
    return hasReg || hasRoll;
  });
}
__name(filterActiveRealStudents, "filterActiveRealStudents");
function stripUndefined(obj) {
  const out = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== void 0) out[k] = v;
  });
  return out;
}
__name(stripUndefined, "stripUndefined");
const DataContext = createContext(null);
const DataProvider = /* @__PURE__ */ __name(({ children }) => {
  const { authUser, profile, authReady, isRealAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [departments, setDepartments] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [teacherDirectory, setTeacherDirectory] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [timetables, setTimetables] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [substitutions, setSubstitutions] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [records, setRecords] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [onDutyRequests, setOnDutyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [reportExports, setReportExports] = useState([]);
  const [importHistory, setImportHistory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [backups, setBackups] = useState([]);
  const uid = authUser?.id || "";
  const role = isRealAdmin ? "admin" : profile?.role;
  const teacherId = profile?.teacherId || "";
  const studentId = profile?.studentId || "";
  const sectionId = profile?.sectionId || "";
  const assignedSectionsKey = (profile?.assignedSectionIds || []).join(",");
  const inFlightRefreshRef = useRef(null);
  const refreshData = useCallback(async () => {
    if (!authReady || !authUser || !isEligibleAuthUser(authUser) || !profile) {
      setLoading(false);
      return;
    }
    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }
    const runRefresh = /* @__PURE__ */ __name(async () => {
      let missingSchemaDetected = false;
      const queryList = /* @__PURE__ */ __name(async (table, maxRows = 500, filterFn) => {
        try {
          const { data, error } = await withTrafficRetry(async () => {
            let q = supabase.from(table).select("*");
            if (filterFn) q = filterFn(q);
            q = q.limit(maxRows);
            const res = await q;
            if (res.error && !isSchemaMissingError(res.error)) {
              const msg = (res.error.message || "").toLowerCase();
              if (msg.includes("rate") || msg.includes("timeout") || msg.includes("too many")) {
                throw res.error;
              }
            }
            return res;
          });
          if (error) {
            if (isSchemaMissingError(error)) {
              missingSchemaDetected = true;
              return [];
            }
            console.warn(`Supabase select ${table} note:`, error.message);
            return [];
          }
          return (data || []).map((row) => toCamelRow(row));
        } catch (err) {
          console.warn(`Supabase select ${table} exception:`, err);
          return [];
        }
      }, "queryList");
      try {
        const settingsPromise = supabase.from("institution_settings").select("*").eq("id", "default").maybeSingle().then(({ data, error }) => {
          if (error) {
            if (isSchemaMissingError(error)) missingSchemaDetected = true;
            return null;
          }
          return data ? toCamelRow(data) : null;
        });
        const [
          settingsRes,
          deptsRes,
          ayRes,
          semRes,
          clsRes,
          secRes,
          subRes,
          perRes,
          holRes,
          tdRes,
          notifRes,
          annRes,
          expRes,
          rolesRes
        ] = await Promise.all([
          settingsPromise,
          queryList("departments", 100),
          queryList("academic_years", 50),
          queryList("semesters", 50),
          queryList("classes", 100),
          queryList("sections", 150),
          queryList("subjects", 200),
          queryList("periods", 30),
          queryList("holidays", 150),
          queryList("teacher_directory", 200),
          queryList(
            "notifications",
            200,
            (q) => isRealAdmin ? q : q.eq("recipient_uid", uid)
          ),
          queryList(
            "announcements",
            100,
            (q) => isRealAdmin ? q : q.in("target_role", ["all", role || "student"])
          ),
          queryList(
            "report_exports",
            100,
            (q) => isRealAdmin ? q : q.eq("generated_by_uid", uid)
          ),
          queryList("roles", 30)
        ]);
        if (missingSchemaDetected) {
          setSchemaMissing(true);
          setLoading(false);
          return;
        }
        setSchemaMissing(false);
        if (settingsRes) setSettings({ ...DEFAULT_SETTINGS, ...settingsRes });
        setDepartments(deptsRes);
        setAcademicYears(ayRes);
        setSemesters(semRes);
        setClasses(clsRes);
        setSections(secRes);
        setSubjects(subRes);
        setPeriods(perRes);
        setHolidays(holRes);
        setTeacherDirectory(tdRes);
        setNotifications(notifRes);
        setAnnouncements(annRes);
        setReportExports(expRes);
        setRoles(rolesRes);
        if (isRealAdmin) {
          const [
            stuRes,
            teaRes,
            asgRes,
            ttRes,
            ovRes,
            subAsgRes,
            sessRes,
            recRes,
            draftRes,
            corRes,
            lvRes,
            odRes,
            impRes,
            audRes,
            usrRes,
            bakRes
          ] = await Promise.all([
            queryList("students", 500),
            queryList("teachers", 200),
            queryList("teacher_assignments", 500),
            queryList("timetables", 500),
            queryList("timetable_overrides", 200),
            queryList("substitute_assignments", 200),
            queryList("attendance_sessions", 500),
            queryList("attendance_records", 2e3),
            queryList("attendance_drafts", 150),
            queryList("attendance_corrections", 200),
            queryList("leave_requests", 200),
            queryList("on_duty_requests", 200),
            queryList("import_history", 100),
            queryList("audit_logs", 200, (q) => q.order("created_at", { ascending: false })),
            queryList("users", 300),
            queryList("backups", 50)
          ]);
          setStudents(filterActiveRealStudents(stuRes));
          setTeachers(teaRes);
          setAssignments(asgRes);
          setTimetables(ttRes);
          setOverrides(ovRes);
          setSubstitutions(subAsgRes);
          setSessions(sessRes);
          setRecords(recRes);
          setDrafts(draftRes);
          setCorrections(corRes);
          setLeaveRequests(lvRes);
          setOnDutyRequests(odRes);
          setImportHistory(impRes);
          setAuditLogs(audRes);
          setUsers(usrRes);
          setBackups(bakRes);
        } else if (role === "teacher" && teacherId) {
          const assignedSections = assignedSectionsKey ? assignedSectionsKey.split(",").filter(Boolean) : [];
          const [
            stuRes,
            lvRes,
            odRes,
            teaRes,
            asgRes,
            ttRes,
            subAsgRes,
            sessRes,
            recRes,
            draftRes,
            corRes
          ] = await Promise.all([
            assignedSections.length > 0 ? queryList("students", 300, (q) => q.in("section_id", assignedSections)) : queryList("students", 300),
            assignedSections.length > 0 ? queryList("leave_requests", 150, (q) => q.in("section_id", assignedSections)) : Promise.resolve([]),
            assignedSections.length > 0 ? queryList("on_duty_requests", 150, (q) => q.in("section_id", assignedSections)) : Promise.resolve([]),
            queryList("teachers", 10, (q) => q.eq("id", teacherId)),
            queryList("teacher_assignments", 150, (q) => q.eq("teacher_id", teacherId)),
            queryList("timetables", 200),
            queryList(
              "substitute_assignments",
              50,
              (q) => q.eq("substitute_teacher_id", teacherId)
            ),
            queryList("attendance_sessions", 300),
            queryList("attendance_records", 1e3),
            queryList("attendance_drafts", 100),
            queryList(
              "attendance_corrections",
              150,
              (q) => q.eq("teacher_id", teacherId)
            )
          ]);
          setStudents(filterActiveRealStudents(stuRes));
          setLeaveRequests(lvRes);
          setOnDutyRequests(odRes);
          setTeachers(teaRes);
          setAssignments(asgRes);
          setTimetables(ttRes);
          setSubstitutions(subAsgRes);
          setSessions(sessRes);
          setRecords(recRes);
          setDrafts(draftRes);
          setCorrections(corRes);
        } else if (role === "student") {
          const [stuRes, asgRes, ttRes, sessRes, recRes, corRes, lvRes, odRes] = await Promise.all([
            studentId ? queryList("students", 5, (q) => q.eq("id", studentId)) : queryList("students", 5, (q) => q.eq("uid", uid)),
            sectionId ? queryList("teacher_assignments", 150, (q) => q.eq("section_id", sectionId)) : Promise.resolve([]),
            sectionId ? queryList("timetables", 150, (q) => q.eq("section_id", sectionId)) : Promise.resolve([]),
            sectionId ? queryList("attendance_sessions", 300, (q) => q.eq("section_id", sectionId)) : Promise.resolve([]),
            studentId ? queryList("attendance_records", 600, (q) => q.eq("student_id", studentId)) : Promise.resolve([]),
            queryList("attendance_corrections", 100, (q) => q.eq("student_uid", uid)),
            queryList("leave_requests", 100, (q) => q.eq("student_uid", uid)),
            queryList("on_duty_requests", 100, (q) => q.eq("student_uid", uid))
          ]);
          setStudents(filterActiveRealStudents(stuRes));
          setAssignments(asgRes);
          setTimetables(ttRes);
          setSessions(sessRes);
          setRecords(recRes);
          setCorrections(corRes);
          setLeaveRequests(lvRes);
          setOnDutyRequests(odRes);
        }
      } finally {
        setLoading(false);
      }
    }, "runRefresh");
    const promise = runRefresh().finally(() => {
      inFlightRefreshRef.current = null;
    });
    inFlightRefreshRef.current = promise;
    return promise;
  }, [authReady, authUser, profile, isRealAdmin, uid, role, teacherId, studentId, sectionId, assignedSectionsKey]);
  useEffect(() => {
    setLoading(true);
    void refreshData();
  }, [refreshData]);
  useEffect(() => {
    if (!authReady || !authUser || !isEligibleAuthUser(authUser) || !profile || schemaMissing) return;
    let timer = null;
    const scheduleRefresh = /* @__PURE__ */ __name(() => {
      if (timer) clearTimeout(timer);
      const jitteredMs = 450 + Math.floor(Math.random() * 550);
      timer = setTimeout(() => {
        void refreshData();
      }, jitteredMs);
    }, "scheduleRefresh");
    const channel = supabase.channel(`smartattend-sync-${uid}`).on("postgres_changes", { event: "*", schema: "public", table: "attendance_sessions" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "attendance_records" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "attendance_drafts" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "attendance_corrections" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "leave_requests" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "on_duty_requests" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, scheduleRefresh).on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, scheduleRefresh).subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [authReady, authUser, profile, schemaMissing, uid, refreshData]);
  const makeId = /* @__PURE__ */ __name((prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, "_"), "makeId");
  const logAudit = /* @__PURE__ */ __name(async (action, entityType, entityId = "", details = "") => {
    if (!authUser || schemaMissing) return;
    const id = makeId("log");
    try {
      await supabase.from("audit_logs").insert(
        toSnakeRow({
          id,
          actorUid: authUser.id,
          actorEmail: authUser.email || "",
          actorRole: isRealAdmin ? "admin" : profile?.role || "user",
          action: action.slice(0, 120),
          entityType: entityType.slice(0, 64),
          entityId: entityId.slice(0, 128),
          details: details.slice(0, 500),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        })
      );
    } catch (err) {
      console.warn("Audit log write skipped:", err);
    }
  }, "logAudit");
  const saveSettings = /* @__PURE__ */ __name(async (next) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const merged = {
      ...settings,
      ...next,
      updatedAt: nowIso
    };
    const { error } = await supabase.from("institution_settings").upsert(toSnakeRow({ ...merged, id: "default" }), { onConflict: "id" });
    if (error) handleSupabaseError(error, OperationType.WRITE, "institution_settings");
    setSettings(merged);
    await logAudit("update_institution_settings", "institution_settings", "default", merged.institutionName);
  }, "saveSettings");
  const upsertDoc = /* @__PURE__ */ __name(async (col, data) => {
    const cleanPayload = stripUndefined({ ...data });
    if (col === "users") {
      const targetUid = cleanPayload.uid || data.id;
      delete cleanPayload.id;
      cleanPayload.uid = targetUid;
      cleanPayload.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      const { error: error2 } = await supabase.from("users").upsert(toSnakeRow(cleanPayload), { onConflict: "uid" });
      if (error2) handleSupabaseError(error2, OperationType.WRITE, `users/${targetUid}`);
      await logAudit(`upsert_${col}`, col, targetUid);
      await refreshData();
      return;
    }
    const { error } = await supabase.from(col).upsert(toSnakeRow(cleanPayload), { onConflict: "id" });
    if (error) handleSupabaseError(error, OperationType.WRITE, `${col}/${data.id}`);
    await logAudit(`upsert_${col}`, col, data.id);
    await refreshData();
  }, "upsertDoc");
  const removeDoc = /* @__PURE__ */ __name(async (col, id) => {
    const pk = col === "users" ? "uid" : "id";
    const { error } = await supabase.from(col).delete().eq(pk, id);
    if (error) handleSupabaseError(error, OperationType.DELETE, `${col}/${id}`);
    await logAudit(`delete_${col}`, col, id);
    await refreshData();
  }, "removeDoc");
  const saveStudent = /* @__PURE__ */ __name(async (student) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const payload = stripUndefined({
      ...student,
      updatedAt: nowIso
    });
    const { error } = await supabase.from("students").upsert(toSnakeRow(payload), { onConflict: "id" });
    if (error) handleSupabaseError(error, OperationType.WRITE, `students/${student.id}`);
    await logAudit("save_student", "students", student.id, `${student.registerNumber} ${student.name}`);
    await refreshData();
  }, "saveStudent");
  const bulkImportStudents = /* @__PURE__ */ __name(async (rows, meta) => {
    if (!authUser) throw new Error("Must be signed in");
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let imported = 0;
    const chunkSize = 200;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize).map((s) => {
        const cleanReg = s.registerNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
        const id = `stu_${cleanReg}`;
        imported += 1;
        return toSnakeRow(
          stripUndefined({
            ...s,
            id,
            createdAt: nowIso,
            updatedAt: nowIso
          })
        );
      });
      const { error } = await supabase.from("students").upsert(chunk, { onConflict: "id" });
      if (error) handleSupabaseError(error, OperationType.WRITE, "students");
    }
    const histId = makeId("imp");
    const { error: histErr } = await supabase.from("import_history").insert(
      toSnakeRow({
        id: histId,
        fileName: meta.fileName,
        sourceType: meta.sourceType,
        totalRows: meta.totalRows,
        importedCount: imported,
        skippedCount: meta.skippedCount,
        targetSectionId: meta.targetSectionId || "",
        importedByUid: authUser.id,
        createdAt: nowIso
      })
    );
    if (histErr) console.warn("Import history note:", histErr.message);
    await logAudit("bulk_import_students", "students", histId, `Imported ${imported} students from ${meta.fileName}`);
    await refreshData();
    return imported;
  }, "bulkImportStudents");
  const saveTeacher = /* @__PURE__ */ __name(async (teacher) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error: teaErr } = await supabase.from("teachers").upsert(toSnakeRow(stripUndefined({ ...teacher, updatedAt: nowIso })), { onConflict: "id" });
    if (teaErr) handleSupabaseError(teaErr, OperationType.WRITE, `teachers/${teacher.id}`);
    const { error: dirErr } = await supabase.from("teacher_directory").upsert(
      toSnakeRow({
        id: teacher.id,
        employeeId: teacher.employeeId,
        name: teacher.name,
        departmentId: teacher.departmentId,
        designation: teacher.designation || "Faculty",
        isActive: teacher.isActive
      }),
      { onConflict: "id" }
    );
    if (dirErr) console.warn("Teacher directory sync note:", dirErr.message);
    await logAudit("save_teacher", "teachers", teacher.id, `${teacher.employeeId} ${teacher.name}`);
    await refreshData();
  }, "saveTeacher");
  const generateDailySessionsForDate = /* @__PURE__ */ __name(async (dateStr) => {
    if (holidays.some((h) => h.date === dateStr)) return 0;
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
    const { dayOfWeek } = getISTDateParts(dt);
    if (!settings.workingDays.includes(dayOfWeek)) return 0;
    const existingMap = new Map(sessions.map((s) => [s.id, s]));
    const activeSlots = timetables.filter(
      (t) => t.isActive && t.dayOfWeek === dayOfWeek && t.subjectId && t.teacherId && t.slotType !== "break" && t.slotType !== "lunch" && t.slotType !== "free"
    );
    const newSessions = [];
    for (const slot of activeSlots) {
      const sessId = `${dateStr}_${slot.sectionId}_p${slot.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
      if (existingMap.has(sessId)) continue;
      const override = overrides.find(
        (o) => o.date === dateStr && o.sectionId === slot.sectionId && o.periodNumber === slot.periodNumber
      );
      const sub = substitutions.find(
        (s) => s.date === dateStr && s.sectionId === slot.sectionId && s.periodNumber === slot.periodNumber && s.status === "assigned"
      );
      const sectionStudents = students.filter((st) => st.sectionId === slot.sectionId && st.isActive);
      newSessions.push({
        id: sessId,
        date: dateStr,
        periodNumber: slot.periodNumber,
        subjectId: override?.subjectId || slot.subjectId,
        subjectCode: slot.subjectCode || "",
        subjectName: slot.subjectName || "Subject",
        teacherId: override?.teacherId || slot.teacherId,
        teacherName: slot.teacherName || "Faculty",
        coTeacherIds: slot.coTeacherIds || [],
        substituteTeacherId: sub?.substituteTeacherId || "",
        classId: slot.classId,
        sectionId: slot.sectionId,
        departmentId: slot.departmentId || "",
        submissionStatus: override?.overrideType === "cancelled" ? "cancelled" : "pending",
        totalStudents: sectionStudents.length,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        onDutyCount: 0,
        leaveCount: 0,
        suspendedCount: 0
      });
    }
    if (newSessions.length === 0) return 0;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const rows = newSessions.map(
      (s) => toSnakeRow({
        ...s,
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
    const { error } = await supabase.from("attendance_sessions").upsert(rows, { onConflict: "id" });
    if (error) handleSupabaseError(error, OperationType.WRITE, "attendance_sessions");
    await logAudit("generate_daily_sessions", "attendance_sessions", dateStr, `Generated ${newSessions.length} sessions`);
    await refreshData();
    return newSessions.length;
  }, "generateDailySessionsForDate");
  const saveAttendanceDraft = /* @__PURE__ */ __name(async (session, entries) => {
    if (!authUser) return;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const draftId = session.id;
    const { error } = await supabase.from("attendance_drafts").upsert(
      toSnakeRow({
        id: draftId,
        sessionId: session.id,
        teacherId: session.teacherId,
        sectionId: session.sectionId,
        date: session.date,
        periodNumber: session.periodNumber,
        entries,
        savedByUid: authUser.id,
        updatedAt: nowIso
      }),
      { onConflict: "id" }
    );
    if (error) handleSupabaseError(error, OperationType.WRITE, `attendance_drafts/${draftId}`);
    if (session.submissionStatus === "pending") {
      await supabase.from("attendance_sessions").upsert(
        toSnakeRow({
          ...session,
          submissionStatus: "draft",
          updatedAt: nowIso
        }),
        { onConflict: "id" }
      );
    }
    await refreshData();
  }, "saveAttendanceDraft");
  const submitAttendanceTransaction = /* @__PURE__ */ __name(async (session, entries) => {
    if (!authUser) throw new Error("Must be signed in");
    const studentById = new Map(students.map((s) => [s.id, s]));
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { data: existingRecs } = await supabase.from("attendance_records").select("id, status, original_status").eq("session_id", session.id);
    const existingMap = /* @__PURE__ */ new Map();
    (existingRecs || []).forEach((r) => {
      const row = r;
      existingMap.set(row.id, row);
    });
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let onDutyCount = 0;
    let leaveCount = 0;
    let suspendedCount = 0;
    const upsertRecordsPayload = entries.map((entry) => {
      if (entry.status === "P") presentCount += 1;
      else if (entry.status === "A") absentCount += 1;
      else if (entry.status === "L") lateCount += 1;
      else if (entry.status === "OD") onDutyCount += 1;
      else if (entry.status === "LV") leaveCount += 1;
      else if (entry.status === "Sus") suspendedCount += 1;
      const stu = studentById.get(entry.studentId);
      const recId = `${session.id}_${entry.studentId}`;
      const prev = existingMap.get(recId);
      const originalStatus = prev?.original_status || prev?.status || entry.status;
      return toSnakeRow({
        id: recId,
        sessionId: session.id,
        date: session.date,
        periodNumber: session.periodNumber,
        subjectId: session.subjectId,
        subjectCode: session.subjectCode || "",
        subjectName: session.subjectName || "",
        teacherId: session.teacherId,
        classId: session.classId,
        sectionId: session.sectionId,
        departmentId: session.departmentId || "",
        studentId: entry.studentId,
        registerNumber: stu?.registerNumber || "",
        studentName: stu?.name || "",
        status: entry.status,
        remarks: entry.remarks || "",
        originalStatus,
        recordedByUid: authUser.id,
        modifiedByUid: authUser.id,
        updatedAt: nowIso
      });
    });
    const chunkSize = 200;
    for (let i = 0; i < upsertRecordsPayload.length; i += chunkSize) {
      const chunk = upsertRecordsPayload.slice(i, i + chunkSize);
      const { error: recErr } = await supabase.from("attendance_records").upsert(chunk, { onConflict: "id" });
      if (recErr) handleSupabaseError(recErr, OperationType.WRITE, "attendance_records");
    }
    const sessionPayload = toSnakeRow({
      id: session.id,
      date: session.date,
      periodNumber: session.periodNumber,
      subjectId: session.subjectId,
      subjectCode: session.subjectCode || "",
      subjectName: session.subjectName || "",
      teacherId: session.teacherId,
      teacherName: session.teacherName || "",
      coTeacherIds: session.coTeacherIds || [],
      substituteTeacherId: session.substituteTeacherId || "",
      classId: session.classId,
      sectionId: session.sectionId,
      departmentId: session.departmentId || "",
      submissionStatus: "submitted",
      presentCount,
      absentCount,
      lateCount,
      onDutyCount,
      leaveCount,
      suspendedCount,
      totalStudents: entries.length,
      submittedAt: nowIso,
      submittedByUid: authUser.id,
      updatedAt: nowIso
    });
    const { error: sessErr } = await supabase.from("attendance_sessions").upsert(sessionPayload, { onConflict: "id" });
    if (sessErr) handleSupabaseError(sessErr, OperationType.WRITE, `attendance_sessions/${session.id}`);
    await supabase.from("attendance_drafts").delete().eq("id", session.id);
    await logAudit(
      "submit_attendance",
      "attendance_sessions",
      session.id,
      `${session.subjectName} Period ${session.periodNumber} (${entries.length} students)`
    );
    await refreshData();
  }, "submitAttendanceTransaction");
  const submitCorrection = /* @__PURE__ */ __name(async (payload) => {
    const id = makeId("cor");
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("attendance_corrections").insert(
      toSnakeRow({
        ...payload,
        id,
        status: "pending",
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `attendance_corrections/${id}`);
    await logAudit("request_correction", "attendance_corrections", id, `${payload.date} P${payload.periodNumber}`);
    await refreshData();
  }, "submitCorrection");
  const reviewCorrection = /* @__PURE__ */ __name(async (correction, decision, reviewReason) => {
    if (!authUser) return;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("attendance_corrections").update({
      status: decision,
      review_reason: reviewReason,
      reviewed_by_uid: authUser.id,
      updated_at: nowIso
    }).eq("id", correction.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `attendance_corrections/${correction.id}`);
    if (decision === "approved" && correction.recordId) {
      const { data: recRow } = await supabase.from("attendance_records").select("status, original_status").eq("id", correction.recordId).maybeSingle();
      if (recRow) {
        const orig = recRow.original_status || recRow.status;
        await supabase.from("attendance_records").update({
          status: correction.requestedStatus,
          original_status: orig,
          modified_by_uid: authUser.id,
          remarks: `Correction approved: ${reviewReason}`.slice(0, 300),
          updated_at: nowIso
        }).eq("id", correction.recordId);
      }
    }
    if (correction.studentUid) {
      const notifId = makeId("notif");
      await supabase.from("notifications").insert(
        toSnakeRow({
          id: notifId,
          recipientUid: correction.studentUid,
          recipientRole: "student",
          title: `Correction ${decision}`,
          message: `Your attendance correction for ${correction.subjectName || "period"} on ${correction.date} was ${decision}.`,
          category: "correction",
          linkPath: "/student/corrections",
          isRead: false,
          createdAt: nowIso
        })
      );
    }
    await logAudit(`correction_${decision}`, "attendance_corrections", correction.id, reviewReason);
    await refreshData();
  }, "reviewCorrection");
  const submitLeave = /* @__PURE__ */ __name(async (payload) => {
    const id = makeId("lv");
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("leave_requests").insert(
      toSnakeRow({
        ...payload,
        id,
        status: "pending",
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `leave_requests/${id}`);
    await logAudit("submit_leave", "leave_requests", id, `${payload.startDate} to ${payload.endDate}`);
    await refreshData();
  }, "submitLeave");
  const reviewLeave = /* @__PURE__ */ __name(async (leave, decision, reviewNotes) => {
    if (!authUser) return;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("leave_requests").update({
      status: decision,
      review_notes: reviewNotes,
      reviewed_by_uid: authUser.id,
      updated_at: nowIso
    }).eq("id", leave.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `leave_requests/${leave.id}`);
    if (leave.studentUid) {
      const notifId = makeId("notif");
      await supabase.from("notifications").insert(
        toSnakeRow({
          id: notifId,
          recipientUid: leave.studentUid,
          recipientRole: "student",
          title: `Leave request ${decision}`,
          message: `Your leave request (${leave.startDate} to ${leave.endDate}) was ${decision}.`,
          category: "leave",
          linkPath: "/student/leave/history",
          isRead: false,
          createdAt: nowIso
        })
      );
    }
    await logAudit(`leave_${decision}`, "leave_requests", leave.id, reviewNotes);
    await refreshData();
  }, "reviewLeave");
  const cancelLeave = /* @__PURE__ */ __name(async (leaveId) => {
    const { error } = await supabase.from("leave_requests").update({ status: "cancelled", updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", leaveId);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `leave_requests/${leaveId}`);
    await refreshData();
  }, "cancelLeave");
  const submitOnDuty = /* @__PURE__ */ __name(async (payload) => {
    const id = makeId("od");
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("on_duty_requests").insert(
      toSnakeRow({
        ...payload,
        id,
        status: "pending",
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `on_duty_requests/${id}`);
    await logAudit("submit_on_duty", "on_duty_requests", id, payload.eventTitle);
    await refreshData();
  }, "submitOnDuty");
  const reviewOnDuty = /* @__PURE__ */ __name(async (od, decision, reviewNotes) => {
    if (!authUser) return;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { error } = await supabase.from("on_duty_requests").update({
      status: decision,
      review_notes: reviewNotes,
      reviewed_by_uid: authUser.id,
      updated_at: nowIso
    }).eq("id", od.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `on_duty_requests/${od.id}`);
    if (od.studentUid) {
      const notifId = makeId("notif");
      await supabase.from("notifications").insert(
        toSnakeRow({
          id: notifId,
          recipientUid: od.studentUid,
          recipientRole: "student",
          title: `On-Duty request ${decision}`,
          message: `Your on-duty request for ${od.eventTitle} (${od.date}) was ${decision}.`,
          category: "on_duty",
          linkPath: "/student/on-duty/history",
          isRead: false,
          createdAt: nowIso
        })
      );
    }
    await logAudit(`on_duty_${decision}`, "on_duty_requests", od.id, reviewNotes);
    await refreshData();
  }, "reviewOnDuty");
  const cancelOnDuty = /* @__PURE__ */ __name(async (odId) => {
    const { error } = await supabase.from("on_duty_requests").update({ status: "cancelled", updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", odId);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `on_duty_requests/${odId}`);
    await refreshData();
  }, "cancelOnDuty");
  const markNotificationRead = /* @__PURE__ */ __name(async (id) => {
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `notifications/${id}`);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
  }, "markNotificationRead");
  const publishAnnouncement = /* @__PURE__ */ __name(async (payload) => {
    if (!authUser) return;
    const id = makeId("ann");
    const { error } = await supabase.from("announcements").insert(
      toSnakeRow({
        id,
        ...payload,
        publishedByUid: authUser.id,
        publishedByName: profile?.displayName || authUser.email || "Administrator",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `announcements/${id}`);
    await logAudit("publish_announcement", "announcements", id, payload.title);
    await refreshData();
  }, "publishAnnouncement");
  const recordReportExport = /* @__PURE__ */ __name(async (payload) => {
    if (!authUser || schemaMissing) return;
    const id = makeId("exp");
    try {
      await supabase.from("report_exports").insert(
        toSnakeRow({
          id,
          ...payload,
          generatedByUid: authUser.id,
          generatedByName: profile?.displayName || authUser.email || "User",
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        })
      );
    } catch (err) {
      console.warn("Report export log note:", err);
    }
  }, "recordReportExport");
  const createBackupSnapshot = /* @__PURE__ */ __name(async (label) => {
    if (!authUser) return;
    const id = makeId("bak");
    const summary = `Students: ${students.length}, Teachers: ${teachers.length}, Sessions: ${sessions.length}, Records: ${records.length}`;
    const { error } = await supabase.from("backups").insert(
      toSnakeRow({
        id,
        label,
        summary,
        createdByUid: authUser.id,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `backups/${id}`);
    await logAudit("create_backup", "backups", id, summary);
    await refreshData();
  }, "createBackupSnapshot");
  const hydratedTimetables = useMemo(() => {
    const bySlotKey = /* @__PURE__ */ new Map();
    assignments.forEach((a) => {
      if (!a.isActive) return;
      const key = `${a.sectionId}_${a.dayOfWeek}_${a.periodNumber}`;
      const list = bySlotKey.get(key) || [];
      list.push(a);
      bySlotKey.set(key, list);
    });
    return timetables.map((slot) => {
      const slotAssigns = bySlotKey.get(`${slot.sectionId}_${slot.dayOfWeek}_${slot.periodNumber}`) || [];
      const coIds = Array.from(
        /* @__PURE__ */ new Set([...slot.coTeacherIds || [], ...slotAssigns.map((a) => a.teacherId)])
      ).filter(Boolean);
      const coNames = coIds.map((id) => {
        const a = slotAssigns.find((x) => x.teacherId === id);
        return a?.teacherName || id;
      });
      return coIds.length > 0 ? {
        ...slot,
        coTeacherIds: coIds,
        coTeacherNames: slot.coTeacherNames?.length ? slot.coTeacherNames : coNames
      } : slot;
    });
  }, [timetables, assignments]);
  const hydratedSessions = useMemo(() => {
    const ttByKey = /* @__PURE__ */ new Map();
    hydratedTimetables.forEach((t) => {
      ttByKey.set(`${t.sectionId}_${t.dayOfWeek}_${t.periodNumber}`, t);
    });
    return sessions.map((sess) => {
      if (sess.coTeacherIds && sess.coTeacherIds.length > 0) return sess;
      const [y, m, d] = sess.date.split("-").map(Number);
      if (!y || !m || !d) return sess;
      const { dayOfWeek } = getISTDateParts(new Date(Date.UTC(y, m - 1, d, 6, 0, 0)));
      const slot = ttByKey.get(`${sess.sectionId}_${dayOfWeek}_${sess.periodNumber}`);
      return slot?.coTeacherIds?.length ? { ...sess, coTeacherIds: slot.coTeacherIds } : sess;
    });
  }, [sessions, hydratedTimetables]);
  return /* @__PURE__ */ jsx(
    DataContext.Provider,
    {
      value: {
        loading,
        schemaMissing,
        refreshData,
        settings,
        departments,
        academicYears,
        semesters,
        classes,
        sections,
        subjects,
        students,
        teachers,
        teacherDirectory,
        assignments,
        periods,
        timetables: hydratedTimetables,
        overrides,
        substitutions,
        holidays,
        sessions: hydratedSessions,
        records,
        drafts,
        corrections,
        leaveRequests,
        onDutyRequests,
        notifications,
        announcements,
        reportExports,
        importHistory,
        auditLogs,
        users,
        roles,
        backups,
        saveSettings,
        upsertDoc,
        removeDoc,
        saveStudent,
        bulkImportStudents,
        saveTeacher,
        generateDailySessionsForDate,
        saveAttendanceDraft,
        submitAttendanceTransaction,
        submitCorrection,
        reviewCorrection,
        submitLeave,
        reviewLeave,
        cancelLeave,
        submitOnDuty,
        reviewOnDuty,
        cancelOnDuty,
        markNotificationRead,
        publishAnnouncement,
        recordReportExport,
        createBackupSnapshot,
        logAudit
      },
      children
    }
  );
}, "DataProvider");
function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
__name(useData, "useData");
export {
  DataProvider,
  useData
};
