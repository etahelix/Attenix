var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Save,
  Search,
  Send,
  Table2,
  Users
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  computeLectureHoursSummary,
  detectCurrentPeriod,
  detectNextPeriod,
  filterRosterForAttendanceSlot,
  getISTDateParts,
  isElectronicsProductDesignSubject
} from "../../lib/attendanceMath";
import {
  exportToCSV,
  exportToExcel,
  exportToPDF
} from "../../lib/reportExport";
import {
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META
} from "../../components/UI";
import { SrecLetterheadBanner } from "../../components/BrandAssets";
const DAY_NAMES = [
  "",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];
const MARK_STATUSES = [
  "P",
  "A",
  "OD",
  "Sus"
];
function getDayOfWeekFromDateStr(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 1;
  return getISTDateParts(new Date(Date.UTC(y, m - 1, d, 6, 0, 0))).dayOfWeek;
}
__name(getDayOfWeekFromDateStr, "getDayOfWeekFromDateStr");
function buildTeacherSlots(teacherId, timetables, assignments, periods, sections) {
  if (!teacherId) return [];
  const map = /* @__PURE__ */ new Map();
  const perMap = new Map(periods.map((p) => [p.periodNumber, p]));
  const secMap = new Map(sections.map((s) => [s.id, s]));
  assignments.filter((a) => a.isActive && a.teacherId === teacherId).forEach((a) => {
    const key = `${a.sectionId}_d${a.dayOfWeek}_p${a.periodNumber}`;
    const tt = timetables.find(
      (t) => t.isActive && t.sectionId === a.sectionId && t.dayOfWeek === a.dayOfWeek && t.periodNumber === a.periodNumber
    );
    const per = perMap.get(a.periodNumber);
    const sec = secMap.get(a.sectionId);
    map.set(key, {
      key,
      sectionId: a.sectionId,
      classId: a.classId || sec?.classId || "",
      departmentId: a.departmentId || sec?.departmentId || "dept_eee",
      dayOfWeek: a.dayOfWeek,
      periodNumber: a.periodNumber,
      subjectId: a.subjectId,
      subjectCode: a.subjectCode || tt?.subjectCode || "",
      subjectName: a.subjectName || tt?.subjectName || "Subject",
      startTime: a.startTime || per?.startTime || "",
      endTime: a.endTime || per?.endTime || "",
      room: tt?.room || (a.sectionId === "sec_eee_2a" ? "Hall C202" : "Hall C203"),
      primaryTeacherId: tt?.teacherId || teacherId,
      slotType: tt?.slotType || "regular"
    });
  });
  timetables.filter(
    (t) => t.isActive && t.subjectId && (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
  ).forEach((t) => {
    const key = `${t.sectionId}_d${t.dayOfWeek}_p${t.periodNumber}`;
    if (map.has(key)) return;
    const per = perMap.get(t.periodNumber);
    map.set(key, {
      key,
      sectionId: t.sectionId,
      classId: t.classId,
      departmentId: t.departmentId || "dept_eee",
      dayOfWeek: t.dayOfWeek,
      periodNumber: t.periodNumber,
      subjectId: t.subjectId || "",
      subjectCode: t.subjectCode || "",
      subjectName: t.subjectName || "Subject",
      startTime: t.startTime || per?.startTime || "",
      endTime: t.endTime || per?.endTime || "",
      room: t.room || "",
      primaryTeacherId: t.teacherId || teacherId,
      slotType: t.slotType
    });
  });
  return Array.from(map.values()).sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.periodNumber - b.periodNumber || (a.sectionId || "").localeCompare(b.sectionId || "")
  );
}
__name(buildTeacherSlots, "buildTeacherSlots");
const TeacherAttendanceDirectoryPage = /* @__PURE__ */ __name(() => {
  const {
    teachers,
    departments,
    subjects,
    sections,
    timetables,
    assignments,
    periods,
    sessions,
    settings
  } = useData();
  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const subMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const secMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.map((t) => {
      const slots = buildTeacherSlots(t.id, timetables, assignments, periods, sections);
      const teacherSectionIds = Array.from(new Set(slots.map((s) => s.sectionId)));
      const teacherSubjectCodes = Array.from(
        new Set(
          slots.map((s) => s.subjectCode || subMap.get(s.subjectId)?.code || "").filter(Boolean)
        )
      );
      const submittedCount = sessions.filter(
        (s) => (s.teacherId === t.id || s.coTeacherIds?.includes(t.id)) && s.submissionStatus === "submitted"
      ).length;
      return {
        teacher: t,
        slots,
        teacherSectionIds,
        teacherSubjectCodes,
        submittedCount
      };
    }).filter((row) => {
      if (sectionFilter && !row.teacherSectionIds.includes(sectionFilter)) return false;
      if (q) {
        const matchName = row.teacher.name.toLowerCase().includes(q);
        const matchEmp = row.teacher.employeeId.toLowerCase().includes(q);
        const matchSub = row.teacherSubjectCodes.some((c) => c.toLowerCase().includes(q));
        if (!matchName && !matchEmp && !matchSub) return false;
      }
      return true;
    });
  }, [teachers, timetables, assignments, periods, sections, subMap, sessions, search, sectionFilter]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, { subtitle: "Department of EEE \xB7 Faculty Attendance Registers" }),
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Teacher-Wise Attendance Registers",
        subtitle: `${settings.institutionName} \xB7 Separate table-format attendance register for each of the ${teachers.length} faculty members`,
        actions: /* @__PURE__ */ jsxs(
          Link,
          {
            to: "/admin/attendance/overall",
            className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
            children: [
              /* @__PURE__ */ jsx(Table2, { className: "w-4 h-4" }),
              "Overall Attendance Table"
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative flex-1 max-w-md", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "search",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search teacher name, ID, or course code...",
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: sectionFilter,
          onChange: (e) => setSectionFilter(e.target.value),
          className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm",
          children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "All Classes (II EEE A & B)" }),
            sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
          ]
        }
      )
    ] }),
    rows.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No faculty registers match",
        description: "Clear search or section filters to view all assigned SREC faculty members."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs text-left", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 w-12", children: "S.No" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Faculty ID" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Faculty Name" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Dept / Designation" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Classes" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Assigned Courses" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Periods / Week" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Submitted" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Attendance Register" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: rows.map(({ teacher, slots, teacherSectionIds, teacherSubjectCodes, submittedCount }, idx) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/70 dark:hover:bg-slate-800/40", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 tabular-nums text-slate-500", children: idx + 1 }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono", children: teacher.employeeId }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-semibold text-slate-900 dark:text-slate-100", children: teacher.name }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-slate-600 dark:text-slate-400", children: [
          deptMap.get(teacher.departmentId)?.code || teacher.departmentId,
          " \xB7",
          " ",
          teacher.designation || "Faculty"
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: teacherSectionIds.map((sid) => secMap.get(sid)?.name || sid).join(", ") || "\u2014" }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300", children: teacherSubjectCodes.join(", ") || "\u2014" }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right tabular-nums font-medium", children: slots.length }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right tabular-nums", children: submittedCount }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right whitespace-nowrap", children: /* @__PURE__ */ jsxs(
          Link,
          {
            to: `/admin/attendance/teacher/${teacher.id}`,
            className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]",
            children: [
              /* @__PURE__ */ jsx(ClipboardCheck, { className: "w-3.5 h-3.5" }),
              "Open Table"
            ]
          }
        ) })
      ] }, teacher.id)) })
    ] }) })
  ] });
}, "TeacherAttendanceDirectoryPage");
const TeacherAttendanceTablePage = /* @__PURE__ */ __name(({
  portal
}) => {
  const { teacherId: paramTeacherId } = useParams();
  const navigate = useNavigate();
  const { effectiveTeacherId, isRealAdmin } = useAuth();
  const {
    settings,
    teachers,
    departments,
    classes,
    sections,
    subjects,
    students,
    periods,
    timetables,
    assignments,
    sessions,
    records,
    drafts,
    holidays,
    saveAttendanceDraft,
    submitAttendanceTransaction,
    recordReportExport
  } = useData();
  const { showToast } = useToast();
  const resolvedTeacherId = useMemo(() => {
    if (paramTeacherId) return paramTeacherId;
    if (effectiveTeacherId) return effectiveTeacherId;
    if (isRealAdmin && teachers[0]) return teachers[0].id;
    return teachers[0]?.id || "";
  }, [paramTeacherId, effectiveTeacherId, isRealAdmin, teachers]);
  const teacher = useMemo(
    () => teachers.find((t) => t.id === resolvedTeacherId) || null,
    [teachers, resolvedTeacherId]
  );
  const [selectedDate, setSelectedDate] = useState(() => getISTDateParts().dateStr);
  const [selectedSlotKey, setSelectedSlotKey] = useState("");
  const [showAllWeekSlots, setShowAllWeekSlots] = useState(false);
  const [tab, setTab] = useState("mark");
  const [search, setSearch] = useState("");
  const [entriesMap, setEntriesMap] = useState({});
  const [saving, setSaving] = useState(false);
  const allTeacherSlots = useMemo(
    () => buildTeacherSlots(resolvedTeacherId, timetables, assignments, periods, sections),
    [resolvedTeacherId, timetables, assignments, periods, sections]
  );
  const selectedDayOfWeek = useMemo(() => getDayOfWeekFromDateStr(selectedDate), [selectedDate]);
  const daySlots = useMemo(
    () => allTeacherSlots.filter((s) => s.dayOfWeek === selectedDayOfWeek),
    [allTeacherSlots, selectedDayOfWeek]
  );
  const uniqueCourseSectionSlots = useMemo(() => {
    const seen = /* @__PURE__ */ new Set();
    const list = [];
    allTeacherSlots.forEach((s) => {
      const uniqueKey = `${s.sectionId}_${s.subjectId}_${s.periodNumber}`;
      if (!seen.has(uniqueKey)) {
        seen.add(uniqueKey);
        list.push(s);
      }
    });
    return list;
  }, [allTeacherSlots]);
  const selectableSlots = useMemo(() => {
    if (!showAllWeekSlots && daySlots.length > 0) return daySlots;
    return showAllWeekSlots ? allTeacherSlots : uniqueCourseSectionSlots;
  }, [showAllWeekSlots, daySlots, allTeacherSlots, uniqueCourseSectionSlots]);
  useEffect(() => {
    if (selectableSlots.length === 0) {
      setSelectedSlotKey("");
      return;
    }
    if (!selectableSlots.some((s) => s.key === selectedSlotKey)) {
      const todayStr = getISTDateParts().dateStr;
      if (selectedDate === todayStr && daySlots.length > 0) {
        const curP = detectCurrentPeriod(periods);
        const nextP = detectNextPeriod(periods);
        const curMatch = curP && selectableSlots.find((s) => s.periodNumber === curP.periodNumber);
        const nextMatch = nextP && selectableSlots.find((s) => s.periodNumber === nextP.periodNumber);
        const picked = curMatch || nextMatch || selectableSlots[0];
        setSelectedSlotKey(picked.key);
        return;
      }
      setSelectedSlotKey(selectableSlots[0].key);
    }
  }, [selectableSlots, selectedSlotKey, selectedDate, daySlots.length, periods]);
  const activeSlot = useMemo(
    () => selectableSlots.find((s) => s.key === selectedSlotKey) || selectableSlots[0] || null,
    [selectableSlots, selectedSlotKey]
  );
  const activeSession = useMemo(() => {
    if (!activeSlot || !teacher) return null;
    const baseSessionId = `${selectedDate}_${activeSlot.sectionId}_p${activeSlot.periodNumber}`.replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );
    const teacherSpecificSessionId = `${baseSessionId}_${teacher.id}`.replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );
    const existingTeacherSpecific = sessions.find((s) => s.id === teacherSpecificSessionId);
    if (existingTeacherSpecific) return existingTeacherSpecific;
    const existingBase = sessions.find((s) => s.id === baseSessionId);
    if (existingBase && existingBase.teacherId === teacher.id) {
      return existingBase;
    }
    const useBase = activeSlot.primaryTeacherId === teacher.id && !existingBase;
    const secStudentsCount = students.filter(
      (st) => st.sectionId === activeSlot.sectionId && st.isActive
    ).length;
    return {
      id: useBase ? baseSessionId : teacherSpecificSessionId,
      date: selectedDate,
      periodNumber: activeSlot.periodNumber,
      subjectId: activeSlot.subjectId,
      subjectCode: activeSlot.subjectCode,
      subjectName: activeSlot.subjectName,
      teacherId: teacher.id,
      teacherName: teacher.name,
      classId: activeSlot.classId,
      sectionId: activeSlot.sectionId,
      departmentId: activeSlot.departmentId,
      submissionStatus: "pending",
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      onDutyCount: 0,
      leaveCount: 0,
      suspendedCount: 0,
      totalStudents: secStudentsCount
    };
  }, [activeSlot, teacher, selectedDate, sessions, students]);
  const roster = useMemo(
    () => filterRosterForAttendanceSlot(students, activeSlot),
    [activeSlot, students]
  );
  useEffect(() => {
    if (!activeSession) {
      setEntriesMap({});
      return;
    }
    const existingRecords = records.filter((r) => r.sessionId === activeSession.id);
    const existingDraft = drafts.find((d) => d.sessionId === activeSession.id);
    const nextMap = {};
    roster.forEach((stu) => {
      const rec = existingRecords.find((r) => r.studentId === stu.id);
      const draftEntry = existingDraft?.entries.find((e) => e.studentId === stu.id);
      if (rec) {
        nextMap[stu.id] = { studentId: stu.id, status: rec.status, remarks: rec.remarks || "" };
      } else if (draftEntry) {
        nextMap[stu.id] = { ...draftEntry };
      } else {
        nextMap[stu.id] = { studentId: stu.id, status: "P", remarks: "" };
      }
    });
    setEntriesMap(nextMap);
  }, [activeSession?.id, roster.length, records.length, drafts.length]);
  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (s) => s.name.toLowerCase().includes(q) || s.registerNumber.toLowerCase().includes(q)
    );
  }, [roster, search]);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const studentSubjectStats = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    if (!activeSlot) return map;
    roster.forEach((stu) => {
      const recs = records.filter(
        (r) => r.studentId === stu.id && r.subjectId === activeSlot.subjectId && (r.teacherId === resolvedTeacherId || r.sectionId === activeSlot.sectionId)
      );
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      map.set(stu.id, {
        attended: sum.attended,
        conducted: sum.conducted,
        percentage: sum.percentage
      });
    });
    return map;
  }, [roster, activeSlot, records, resolvedTeacherId, settings, sessionsById, holidaysSet]);
  const studentCumulativeStats = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    roster.forEach((stu) => {
      const recs = records.filter((r) => r.studentId === stu.id);
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      map.set(stu.id, {
        attended: sum.attended,
        conducted: sum.conducted,
        percentage: sum.percentage
      });
    });
    return map;
  }, [roster, records, settings, sessionsById, holidaysSet]);
  const counts = useMemo(() => {
    const c = { P: 0, A: 0, L: 0, OD: 0, LV: 0, Sus: 0, NM: 0 };
    roster.forEach((stu) => {
      const st = entriesMap[stu.id]?.status || "P";
      c[st] += 1;
    });
    return c;
  }, [roster, entriesMap]);
  const setStudentStatus = /* @__PURE__ */ __name((studentId, status) => {
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId] || { studentId, remarks: "" }, status }
    }));
  }, "setStudentStatus");
  const markAll = /* @__PURE__ */ __name((status) => {
    setEntriesMap((prev) => {
      const copy = { ...prev };
      roster.forEach((stu) => {
        copy[stu.id] = { ...copy[stu.id] || { studentId: stu.id, remarks: "" }, status };
      });
      return copy;
    });
  }, "markAll");
  const handleSaveDraft = /* @__PURE__ */ __name(async () => {
    if (!activeSession || roster.length === 0) return;
    setSaving(true);
    try {
      const list = roster.map((stu) => entriesMap[stu.id] || { studentId: stu.id, status: "P", remarks: "" });
      await saveAttendanceDraft(activeSession, list);
      showToast("Draft saved", "success", `${teacher?.name} \xB7 ${activeSession.subjectCode}`);
    } catch (err) {
      showToast("Could not save draft", "error", err instanceof Error ? err.message : "");
    } finally {
      setSaving(false);
    }
  }, "handleSaveDraft");
  const handleSaveToDatabase = /* @__PURE__ */ __name(async () => {
    if (!activeSession || roster.length === 0) return;
    setSaving(true);
    try {
      const list = roster.map((stu) => {
        const e = entriesMap[stu.id] || { studentId: stu.id, status: "P", remarks: "" };
        return { ...e, status: e.status === "NM" ? "P" : e.status };
      });
      await submitAttendanceTransaction(activeSession, list);
      showToast(
        "Saved attendance to database",
        "success",
        `${activeSession.subjectCode} P${activeSession.periodNumber} (${roster.length} students)`
      );
    } catch (err) {
      showToast("Failed to save to database", "error", err instanceof Error ? err.message : "");
    } finally {
      setSaving(false);
    }
  }, "handleSaveToDatabase");
  const activeSectionId = activeSlot?.sectionId || allTeacherSlots[0]?.sectionId || "";
  const teacherHistorySessions = useMemo(
    () => sessions.filter(
      (s) => (s.teacherId === resolvedTeacherId || s.coTeacherIds?.includes(resolvedTeacherId)) && (!activeSectionId || s.sectionId === activeSectionId) && s.submissionStatus === "submitted"
    ).sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.periodNumber - b.periodNumber),
    [sessions, resolvedTeacherId, activeSectionId]
  );
  const exportRegister = /* @__PURE__ */ __name(async (format) => {
    if (!activeSession || !teacher) return;
    const secName = sections.find((s) => s.id === activeSession.sectionId)?.name || activeSession.sectionId;
    const payload = {
      title: `${teacher.name} \u2014 ${activeSession.subjectCode} ${activeSession.subjectName} (${secName})`,
      institutionName: settings.institutionName,
      dateRange: `${activeSession.date} \xB7 Period ${activeSession.periodNumber} (${activeSlot?.startTime || ""}\u2013${activeSlot?.endTime || ""})`,
      columns: ["S.No", "Roll Number", "Name of the Student", "Status", "Total Attendance", "Subject %"],
      rows: filteredRoster.map((stu, idx) => {
        const entry = entriesMap[stu.id];
        const st = entry?.status || "P";
        const subStat = studentSubjectStats.get(stu.id);
        const cumStat = studentCumulativeStats.get(stu.id);
        return [
          idx + 1,
          stu.registerNumber,
          stu.name,
          st,
          cumStat && cumStat.conducted > 0 ? `${cumStat.percentage}% (${cumStat.attended}/${cumStat.conducted})` : "\u2014",
          subStat && subStat.conducted > 0 ? `${subStat.percentage}% (${subStat.attended}/${subStat.conducted})` : "\u2014"
        ];
      }),
      filenameBase: `teacher-${teacher.employeeId || teacher.id}-${activeSession.date}-p${activeSession.periodNumber}`
    };
    if (format === "print") window.print();
    else if (format === "pdf") exportToPDF(payload);
    else if (format === "excel") exportToExcel(payload);
    else exportToCSV(payload);
    await recordReportExport({
      reportType: "teacher_attendance_table",
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length
    });
    showToast(`Exported ${format.toUpperCase()}`, "success");
  }, "exportRegister");
  if (!teacher) {
    return /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "Teacher profile not found",
        description: "Select a faculty member or ensure SREC data has been synced to the database.",
        action: /* @__PURE__ */ jsx(Link, { to: portal === "admin" ? "/admin/attendance/teachers" : "/teacher/dashboard", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Go Back" })
      }
    );
  }
  const deptName = departments.find((d) => d.id === teacher.departmentId)?.name || "EEE";
  const activeSec = sections.find((s) => s.id === activeSlot?.sectionId);
  const activeCls = classes.find((c) => c.id === activeSlot?.classId);
  const activeSub = subjects.find((s) => s.id === activeSlot?.subjectId);
  const isSavedInDb = activeSession ? sessions.some((s) => s.id === activeSession.id && s.submissionStatus === "submitted") : false;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: `Attendance Register \xB7 ${teacher.name}`,
        subtitle: `${teacher.employeeId} \xB7 ${teacher.designation || "Faculty"} \xB7 ${deptName}`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 no-print", children: [
          portal === "admin" && /* @__PURE__ */ jsx(
            "select",
            {
              "aria-label": "Switch Teacher Register",
              value: teacher.id,
              onChange: (e) => navigate(`/admin/attendance/teacher/${e.target.value}`),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium",
              children: teachers.map((t) => /* @__PURE__ */ jsxs("option", { value: t.id, children: [
                t.name,
                " (",
                t.employeeId,
                ")"
              ] }, t.id))
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: portal === "admin" ? "/admin/attendance/overall" : "/teacher/attendance/overall",
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Table2, { className: "w-3.5 h-3.5" }),
                "Overall Attendance"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsx(
      SrecLetterheadBanner,
      {
        subtitle: activeSlot ? `${activeCls?.name || ""} ${isElectronicsProductDesignSubject(activeSlot) ? "II EEE A & B (EPD \xB7 36)" : activeSec?.name || ""} (${activeSlot.room || "Hall"}) \xB7 ${activeSlot.subjectCode} \u2014 ${activeSub?.name || activeSlot.subjectName}` : "Department of Electrical & Electronics Engineering \xB7 Period Attendance Register",
        rightSlot: /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 text-xs", children: isSavedInDb ? /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1.5 border border-emerald-700 bg-emerald-800 px-2.5 py-1 font-semibold text-white", children: [
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
          " Saved in DB"
        ] }) : /* @__PURE__ */ jsx("span", { className: "inline-flex items-center gap-1.5 border border-amber-600 bg-amber-600 px-2.5 py-1 font-semibold text-white", children: "Pending" }) })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 no-print", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: [
            "Date (",
            DAY_NAMES[selectedDayOfWeek] || "Day",
            ")"
          ] }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              value: selectedDate,
              onChange: (e) => setSelectedDate(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "lg:col-span-2", children: [
          /* @__PURE__ */ jsxs("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: [
            "Faculty's Scheduled Period & Class (",
            daySlots.length,
            " on ",
            DAY_NAMES[selectedDayOfWeek],
            ")"
          ] }),
          /* @__PURE__ */ jsx(
            "select",
            {
              value: activeSlot?.key || "",
              onChange: (e) => setSelectedSlotKey(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs",
              children: selectableSlots.length === 0 ? /* @__PURE__ */ jsxs("option", { value: "", children: [
                "No periods assigned to ",
                teacher.name
              ] }) : selectableSlots.map((slot) => {
                const sec = sections.find((s) => s.id === slot.sectionId);
                const slotSecLabel = isElectronicsProductDesignSubject(slot) ? "II EEE A & B (EPD \xB7 36)" : sec?.name || slot.sectionId;
                return /* @__PURE__ */ jsxs("option", { value: slot.key, children: [
                  DAY_NAMES[slot.dayOfWeek].slice(0, 3),
                  " \xB7 P",
                  slot.periodNumber,
                  " (",
                  slot.startTime,
                  "\u2013",
                  slot.endTime,
                  ") \xB7 ",
                  slot.subjectCode,
                  " ",
                  slot.subjectName,
                  " \u2014 ",
                  slotSecLabel
                ] }, slot.key);
              })
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "flex items-center justify-between gap-2", children: /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: showAllWeekSlots,
              onChange: (e) => setShowAllWeekSlots(e.target.checked)
            }
          ),
          "Show all weekly periods"
        ] }) })
      ] }),
      selectableSlots.length > 0 && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2 pt-1", children: selectableSlots.map((slot) => {
        const isCurrent = activeSlot?.key === slot.key;
        const sec = sections.find((s) => s.id === slot.sectionId);
        const secName = isElectronicsProductDesignSubject(slot) ? "II EEE A & B (EPD)" : sec?.name || slot.sectionId;
        const isEeeB = (slot.sectionId || "").includes("2b") || secName.toUpperCase().includes("EEE B");
        return /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSelectedSlotKey(slot.key),
            className: `inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${isCurrent ? "bg-[#0F294A] text-white border-[#0F294A] shadow-sm ring-2 ring-teal-400/50" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
            children: [
              /* @__PURE__ */ jsxs("span", { className: "font-bold", children: [
                DAY_NAMES[slot.dayOfWeek]?.slice(0, 3),
                " \xB7 P",
                slot.periodNumber
              ] }),
              /* @__PURE__ */ jsx("span", { className: `px-1.5 py-0.5 rounded text-[10px] font-bold ${isCurrent ? "bg-teal-400 text-[#0F294A]" : isEeeB ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200" : "bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200"}`, children: secName }),
              /* @__PURE__ */ jsx("span", { className: "opacity-80 truncate max-w-[140px]", children: slot.subjectCode || slot.subjectName })
            ]
          },
          slot.key
        );
      }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setTab("mark"),
              className: `rounded-lg px-3.5 py-2 text-xs font-medium border ${tab === "mark" ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
              children: [
                "Period Table Register (",
                roster.length,
                " Students)"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setTab("matrix"),
              className: `rounded-lg px-3.5 py-2 text-xs font-medium border ${tab === "matrix" ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
              children: [
                "Date-Period History Matrix (",
                teacherHistorySessions.length,
                " Saved)"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => exportRegister("excel"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
                " Excel"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => exportRegister("csv"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
                " CSV"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => exportRegister("pdf"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(FileText, { className: "w-3.5 h-3.5" }),
                " PDF"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => exportRegister("print"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
                " Print"
              ]
            }
          )
        ] })
      ] })
    ] }),
    !activeSlot ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No assigned periods found",
        description: `No periods are mapped in the timetable for ${teacher.name}.`
      }
    ) : tab === "mark" ? /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => markAll("P"),
              className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-2 text-xs font-medium text-white",
              children: [
                /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5" }),
                " Mark All Present"
              ]
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => markAll("A"),
              className: "inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 px-3 py-2 text-xs font-medium",
              children: "Mark All Absent"
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "search",
                value: search,
                onChange: (e) => setSearch(e.target.value),
                placeholder: "Filter Roll No or Name...",
                className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs tabular-nums font-semibold", children: [
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 border border-slate-300 dark:border-slate-700", children: [
            "Total: ",
            roster.length
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-emerald-800 text-white", children: [
            "P: ",
            counts.P
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-red-800 text-white", children: [
            "A: ",
            counts.A
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-blue-800 text-white", children: [
            "OD: ",
            counts.OD
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-purple-900 text-white", children: [
            "Sus: ",
            counts.Sus
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleSaveDraft,
              disabled: saving || roster.length === 0,
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(Save, { className: "w-3.5 h-3.5" }),
                " Save Draft"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleSaveToDatabase,
              disabled: saving || roster.length === 0,
              className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                saving ? "Saving..." : "Save Attendance to Database"
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "attenix-table-shell", children: /* @__PURE__ */ jsxs("table", { className: "attenix-table text-left", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsxs("th", { className: "w-[7%] sm:w-14 text-center", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "#" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "S.No" })] }),
          /* @__PURE__ */ jsx("th", { className: "hidden sm:table-cell", children: "Roll / Register No" }),
          /* @__PURE__ */ jsxs("th", { className: "w-[34%] sm:w-auto", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "Student" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Name of the Student" })] }),
          /* @__PURE__ */ jsxs("th", { className: "w-[35%] sm:w-auto text-center", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "P / A / OD / S" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Attendance (P / A / OD / Sus)" })] }),
          /* @__PURE__ */ jsxs("th", { className: "w-[12%] sm:w-auto sm:min-w-[160px] text-right", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "Tot" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Total Attendance" })] }),
          /* @__PURE__ */ jsxs("th", { className: "w-[12%] sm:w-auto sm:min-w-[120px] text-right", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "Sub" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Subject %" })] })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { children: filteredRoster.map((stu, idx) => {
          const entry = entriesMap[stu.id] || { studentId: stu.id, status: "P", remarks: "" };
          const subStat = studentSubjectStats.get(stu.id);
          const cumStat = studentCumulativeStats.get(stu.id);
          const isLowCum = cumStat && cumStat.conducted > 0 && cumStat.percentage < settings.minAttendancePercent;
          const statusAccent = entry.status === "P" ? "border-l-[3px] sm:border-l-4 border-l-emerald-600" : entry.status === "A" ? "border-l-[3px] sm:border-l-4 border-l-red-600" : entry.status === "OD" ? "border-l-[3px] sm:border-l-4 border-l-blue-600" : entry.status === "Sus" ? "border-l-[3px] sm:border-l-4 border-l-purple-600" : "border-l-[3px] sm:border-l-4 border-l-slate-300 dark:border-l-slate-700";
          return /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("td", { className: `tabular-nums text-center font-semibold text-slate-600 dark:text-slate-300 ${statusAccent}`, children: idx + 1 }),
            /* @__PURE__ */ jsx("td", { className: "hidden sm:table-cell whitespace-nowrap", children: /* @__PURE__ */ jsxs("span", { className: "attenix-reg-pill", children: [
              stu.rollNumber ? /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0F294A] text-white dark:bg-teal-600", children: [
                "#",
                stu.rollNumber
              ] }) : null,
              /* @__PURE__ */ jsx("span", { children: stu.registerNumber || stu.rollNumber || "\u2014" })
            ] }) }),
            /* @__PURE__ */ jsxs("td", { className: "font-semibold text-slate-900 dark:text-slate-100 whitespace-normal sm:whitespace-nowrap leading-tight", children: [
              /* @__PURE__ */ jsx("div", { className: "text-[11px] sm:text-[13px] font-semibold break-words", children: stu.name }),
              /* @__PURE__ */ jsxs("div", { className: "sm:hidden mt-0.5 font-mono text-[9.5px] text-slate-500 dark:text-teal-300/90 leading-none truncate", children: [
                stu.rollNumber ? `#${stu.rollNumber} \xB7 ` : "",
                stu.registerNumber || stu.rollNumber || "\u2014"
              ] })
            ] }),
            /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-0.5 sm:gap-1.5 min-w-0 sm:min-w-[205px]", children: MARK_STATUSES.map((code) => {
              const selected = entry.status === code;
              const meta = STATUS_META[code];
              return /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setStudentStatus(stu.id, code),
                  title: meta.label,
                  className: `attenix-att-btn w-full px-0.5 sm:px-2 border ${selected ? `${meta.bg} ${meta.text} border-transparent attenix-att-btn-active ring-1 sm:ring-2 ring-offset-0 sm:ring-offset-1 ring-[#0F294A]/25 dark:ring-white/30` : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-slate-400"}`,
                  children: meta.short
                },
                code
              );
            }) }) }),
            /* @__PURE__ */ jsx("td", { className: "text-right whitespace-nowrap", children: cumStat && cumStat.conducted > 0 ? /* @__PURE__ */ jsxs("div", { className: "inline-flex flex-col items-end gap-0.5 sm:gap-1", children: [
              /* @__PURE__ */ jsxs("div", { className: "inline-flex flex-col sm:flex-row items-end sm:items-center gap-0.5 sm:gap-1.5 tabular-nums", children: [
                /* @__PURE__ */ jsxs(
                  "span",
                  {
                    className: `px-1 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-xs font-bold leading-tight ${isLowCum ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"}`,
                    children: [
                      cumStat.percentage,
                      "%"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxs("span", { className: "text-[9px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none", children: [
                  cumStat.attended,
                  "/",
                  cumStat.conducted
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "hidden sm:block w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden", children: /* @__PURE__ */ jsx(
                "div",
                {
                  className: `h-full rounded-full transition-all ${isLowCum ? "bg-red-600" : "bg-emerald-600"}`,
                  style: { width: `${Math.min(100, Math.max(0, cumStat.percentage))}%` }
                }
              ) })
            ] }) : /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-1 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[11px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400", children: "0/0" }) }),
            /* @__PURE__ */ jsx("td", { className: "text-right tabular-nums font-semibold whitespace-nowrap", children: subStat && subStat.conducted > 0 ? /* @__PURE__ */ jsxs("div", { className: "inline-flex flex-col sm:inline items-end gap-0.5", children: [
              /* @__PURE__ */ jsxs(
                "span",
                {
                  className: `px-1 sm:px-2 py-0.5 rounded-md text-[9.5px] sm:text-xs ${subStat.percentage < settings.minAttendancePercent ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300" : "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300"}`,
                  children: [
                    subStat.percentage,
                    "%"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs("span", { className: "text-[9px] sm:text-xs sm:ml-1 font-normal text-slate-500 dark:text-slate-400 leading-none", children: [
                subStat.attended,
                "/",
                subStat.conducted
              ] })
            ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400 font-normal", children: "\u2014" }) })
          ] }, stu.id);
        }) })
      ] }) })
    ] }) : (
      /* Date-Period Matrix View for Teacher */
      /* @__PURE__ */ jsx("div", { className: "bg-white dark:bg-slate-900 overflow-x-auto", children: teacherHistorySessions.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500", children: [
        "No attendance registers have been submitted yet for ",
        teacher.name,
        " in",
        " ",
        activeSec?.name || "this section",
        ". Mark a period above and click \u201CSave Attendance to Database\u201D."
      ] }) : /* @__PURE__ */ jsxs("table", { className: "w-full text-xs text-left border-collapse border-2 border-slate-900 dark:border-slate-500", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100", children: [
          /* @__PURE__ */ jsx("th", { className: "py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold text-center", children: "S.No" }),
          /* @__PURE__ */ jsx("th", { className: "py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold", children: "Roll Number" }),
          /* @__PURE__ */ jsx("th", { className: "py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold", children: "Student Name" }),
          teacherHistorySessions.map((sess) => /* @__PURE__ */ jsxs(
            "th",
            {
              className: "py-1 px-1.5 text-center border-2 border-slate-900 dark:border-slate-500 whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx("div", { className: "font-mono font-bold", children: sess.date.slice(5) }),
                /* @__PURE__ */ jsxs("div", { className: "text-[10px] font-medium", children: [
                  "P",
                  sess.periodNumber,
                  " \xB7 ",
                  sess.subjectCode
                ] })
              ]
            },
            sess.id
          )),
          /* @__PURE__ */ jsx("th", { className: "py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold", children: "Attended / Total" }),
          /* @__PURE__ */ jsx("th", { className: "py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold", children: "%" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { children: roster.map((stu, idx) => {
          const stuRecs = teacherHistorySessions.map(
            (sess) => records.find((r) => r.sessionId === sess.id && r.studentId === stu.id)
          ).filter((r) => Boolean(r));
          const sum = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
          return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50 dark:hover:bg-slate-800/40", children: [
            /* @__PURE__ */ jsx("td", { className: "py-0.5 px-2 tabular-nums text-center border-2 border-slate-800 dark:border-slate-600", children: idx + 1 }),
            /* @__PURE__ */ jsx("td", { className: "py-0.5 px-2 font-mono font-medium border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap", children: stu.registerNumber }),
            /* @__PURE__ */ jsx("td", { className: "py-0.5 px-2 font-medium border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap", children: stu.name }),
            teacherHistorySessions.map((sess) => {
              const rec = records.find(
                (r) => r.sessionId === sess.id && r.studentId === stu.id
              );
              const code = rec?.status || "NM";
              const meta = STATUS_META[code];
              return /* @__PURE__ */ jsx(
                "td",
                {
                  className: `py-0.5 px-1 text-center border-2 border-slate-800 dark:border-slate-600 font-bold text-[11px] ${meta.bg} ${meta.text}`,
                  children: meta.short
                },
                sess.id
              );
            }),
            /* @__PURE__ */ jsxs("td", { className: "py-0.5 px-2 text-right tabular-nums border-2 border-slate-800 dark:border-slate-600", children: [
              sum.attended,
              " / ",
              sum.conducted
            ] }),
            /* @__PURE__ */ jsx(
              "td",
              {
                className: `py-0.5 px-2 text-right tabular-nums font-bold border-2 border-slate-800 dark:border-slate-600 ${sum.conducted > 0 && sum.percentage < settings.minAttendancePercent ? "text-red-700 dark:text-red-400" : "text-emerald-800 dark:text-emerald-400"}`,
                children: sum.conducted > 0 ? `${sum.percentage}%` : "\u2014"
              }
            )
          ] }, stu.id);
        }) })
      ] }) })
    )
  ] });
}, "TeacherAttendanceTablePage");
const OverallAttendanceTablePage = /* @__PURE__ */ __name(({
  portal
}) => {
  const { effectiveTeacherId } = useAuth();
  const {
    settings,
    sections,
    subjects,
    students,
    sessions,
    records,
    holidays,
    periods,
    timetables,
    assignments,
    recordReportExport
  } = useData();
  const { showToast } = useToast();
  const visibleSections = useMemo(() => {
    if (portal === "admin" || !effectiveTeacherId) return sections;
    const mySecIds = /* @__PURE__ */ new Set();
    assignments.filter((a) => a.isActive && a.teacherId === effectiveTeacherId).forEach((a) => mySecIds.add(a.sectionId));
    timetables.filter((t) => t.isActive && (t.teacherId === effectiveTeacherId || t.coTeacherIds?.includes(effectiveTeacherId))).forEach((t) => mySecIds.add(t.sectionId));
    const list = sections.filter((s) => mySecIds.has(s.id));
    return list.length > 0 ? list : sections;
  }, [portal, effectiveTeacherId, sections, assignments, timetables]);
  const [sectionId, setSectionId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [onlyShortage, setOnlyShortage] = useState(false);
  const selectedSectionId = sectionId || visibleSections[0]?.id || "ALL";
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const courseColumns = useMemo(() => {
    const seen = /* @__PURE__ */ new Set();
    timetables.filter(
      (t) => t.isActive && t.subjectId && (selectedSectionId === "ALL" || t.sectionId === selectedSectionId)
    ).forEach((t) => seen.add(t.subjectId));
    const cols = subjects.filter((s) => s.isActive && (seen.size === 0 || seen.has(s.id)));
    return cols;
  }, [timetables, subjects, selectedSectionId]);
  const studentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      if (!st.isActive) return false;
      if (selectedSectionId !== "ALL" && st.sectionId !== selectedSectionId) return false;
      if (q) {
        if (!(st.name || "").toLowerCase().includes(q) && !(st.registerNumber || "").toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => (a.registerNumber || "").localeCompare(b.registerNumber || "")).map((stu) => {
      const stuRecs = records.filter((r) => {
        if (r.studentId !== stu.id) return false;
        if (dateFrom && r.date < dateFrom) return false;
        if (dateTo && r.date > dateTo) return false;
        return true;
      });
      const overall = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
      const lectureHours = computeLectureHoursSummary({
        records: stuRecs,
        periods,
        timetables,
        settings,
        sessionsById,
        holidaysSet,
        fromDate: dateFrom || settings?.effectiveFromDate || "2026-12-17"
      });
      const bySubject = courseColumns.map((sub) => {
        const subRecs = stuRecs.filter((r) => r.subjectId === sub.id);
        const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
        return {
          subjectId: sub.id,
          code: sub.code,
          attended: sum.attended,
          conducted: sum.conducted,
          percentage: sum.percentage
        };
      });
      return {
        student: stu,
        sectionName: sections.find((s) => s.id === stu.sectionId)?.name || stu.sectionId,
        overall,
        lectureHours,
        bySubject
      };
    }).filter((row) => {
      if (!onlyShortage) return true;
      return row.overall.conducted > 0 && row.overall.percentage < settings.minAttendancePercent;
    });
  }, [
    students,
    selectedSectionId,
    search,
    records,
    dateFrom,
    dateTo,
    settings,
    sessionsById,
    holidaysSet,
    periods,
    timetables,
    courseColumns,
    sections,
    onlyShortage
  ]);
  const classStats = useMemo(() => {
    const conductedRows = studentRows.filter((r) => r.overall.conducted > 0);
    const shortage = conductedRows.filter(
      (r) => r.overall.percentage < settings.minAttendancePercent
    ).length;
    const totalConducted = studentRows.reduce((s, r) => s + r.overall.conducted, 0);
    const totalAttended = studentRows.reduce((s, r) => s + r.overall.attended, 0);
    const avgPct = totalConducted > 0 ? Math.round(totalAttended / totalConducted * 1e3) / 10 : 0;
    return {
      totalStudents: studentRows.length,
      shortage,
      eligible: conductedRows.length - shortage,
      avgPct
    };
  }, [studentRows, settings.minAttendancePercent]);
  const handleExport = /* @__PURE__ */ __name(async (format) => {
    const activeSecLabel = selectedSectionId === "ALL" ? "All Sections (II/IV EEE A & B)" : sections.find((s) => s.id === selectedSectionId)?.name || selectedSectionId;
    const payload = {
      title: `Overall Attendance Register \u2014 ${activeSecLabel}`,
      institutionName: settings.institutionName,
      dateRange: dateFrom || dateTo ? `${dateFrom || "Start"} to ${dateTo || "Present"}` : "Even Semester 2026-2027",
      columns: [
        "S.No",
        "Roll Number",
        "Student Name",
        "Class",
        ...courseColumns.map((c) => c.code),
        "Attended",
        "Conducted",
        "Lecture Hours",
        "Overall %",
        "Status"
      ],
      rows: studentRows.map((row, idx) => [
        idx + 1,
        row.student.registerNumber,
        row.student.name,
        row.sectionName,
        ...row.bySubject.map(
          (s) => s.conducted > 0 ? `${s.attended}/${s.conducted} (${s.percentage}%)` : "\u2014"
        ),
        row.overall.attended,
        row.overall.conducted,
        `${row.lectureHours.attendedHours}/${row.lectureHours.conductedHours} hrs`,
        `${row.overall.percentage}%`,
        row.overall.conducted === 0 ? "Pending" : row.overall.percentage >= settings.minAttendancePercent ? "Eligible" : "Shortage"
      ]),
      filenameBase: `overall-attendance-${selectedSectionId.toLowerCase()}`
    };
    if (format === "print") window.print();
    else if (format === "pdf") exportToPDF(payload);
    else if (format === "excel") exportToExcel(payload);
    else exportToCSV(payload);
    await recordReportExport({
      reportType: "overall_attendance_table",
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length
    });
    showToast(`Exported Overall Attendance (${format.toUpperCase()})`, "success");
  }, "handleExport");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, { subtitle: "Consolidated Cumulative Attendance Sheet \xB7 II/IV EEE" }),
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Overall Attendance Consolidated Table",
        subtitle: `${settings.institutionName} \xB7 Department of EEE \xB7 Course-wise & cumulative attendance percentage`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 no-print", children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: portal === "admin" ? "/admin/attendance/teachers" : "/teacher/attendance/register",
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5" }),
                "Teacher Registers"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleExport("excel"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
                " Excel"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleExport("csv"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
                " CSV"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleExport("pdf"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(FileText, { className: "w-3.5 h-3.5" }),
                " PDF"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleExport("print"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
                " Print"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Students Listed", value: classStats.totalStudents }),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Cumulative Class %",
          value: `${classStats.avgPct}%`,
          tone: classStats.avgPct >= settings.minAttendancePercent ? "success" : "warning"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: `Eligible (>= ${settings.minAttendancePercent}%)`,
          value: classStats.eligible,
          tone: "success"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: `Shortage (< ${settings.minAttendancePercent}%)`,
          value: classStats.shortage,
          tone: classStats.shortage > 0 ? "danger" : "default"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end no-print", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Class / Section" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: selectedSectionId,
            onChange: (e) => setSectionId(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs",
            children: [
              visibleSections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id)),
              /* @__PURE__ */ jsx("option", { value: "ALL", children: "All Sections (99 Students)" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "From Date" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: dateFrom,
            onChange: (e) => setDateFrom(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "To Date" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: dateTo,
            onChange: (e) => setDateTo(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Search Roll No / Name" }),
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "search",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "e.g. 2503132 or SURYA...",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-2 text-xs"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-medium pb-2 cursor-pointer", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "checkbox",
            checked: onlyShortage,
            onChange: (e) => setOnlyShortage(e.target.checked)
          }
        ),
        "Only below ",
        settings.minAttendancePercent,
        "%"
      ] })
    ] }),
    studentRows.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No student attendance records match",
        description: "Adjust your class or shortage filter to display the consolidated student attendance table."
      }
    ) : /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("div", { className: "md:hidden attenix-table-shell", children: /* @__PURE__ */ jsxs("table", { className: "attenix-table text-left", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "w-[9%] text-center", children: "#" }),
          /* @__PURE__ */ jsx("th", { className: "w-[45%]", children: "Student" }),
          /* @__PURE__ */ jsx("th", { className: "w-[22%] text-right", children: "Att / Hrs" }),
          /* @__PURE__ */ jsx("th", { className: "w-[24%] text-right", children: "Overall" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { children: studentRows.map((row, idx) => {
          const isShortage = row.overall.conducted > 0 && row.overall.percentage < settings.minAttendancePercent;
          return /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("td", { className: "text-center tabular-nums font-semibold text-slate-600 dark:text-slate-300", children: idx + 1 }),
            /* @__PURE__ */ jsxs("td", { className: "whitespace-normal leading-tight", children: [
              /* @__PURE__ */ jsx("div", { className: "text-[11px] font-semibold text-slate-900 dark:text-white break-words", children: row.student.name }),
              /* @__PURE__ */ jsxs("div", { className: "mt-0.5 font-mono text-[9.5px] text-slate-500 dark:text-teal-300 truncate", children: [
                row.student.registerNumber,
                " \xB7 ",
                row.sectionName
              ] })
            ] }),
            /* @__PURE__ */ jsxs("td", { className: "text-right tabular-nums leading-tight", children: [
              /* @__PURE__ */ jsxs("div", { className: "text-[10.5px] font-semibold", children: [
                row.overall.attended,
                "/",
                row.overall.conducted
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "text-[9.5px] text-slate-500", children: [
                row.lectureHours.attendedHours,
                "/",
                row.lectureHours.conductedHours,
                "h"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("td", { className: "text-right tabular-nums", children: [
              /* @__PURE__ */ jsx(
                "span",
                {
                  className: `inline-block px-1.5 py-0.5 rounded-full text-[10px] font-bold ${row.overall.conducted === 0 ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" : isShortage ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"}`,
                  children: row.overall.conducted > 0 ? `${row.overall.percentage}%` : "Pending"
                }
              )
            ] })
          ] }, row.student.id);
        }) })
      ] }) }),
      /* @__PURE__ */ jsx("div", { className: "hidden md:block attenix-table-shell", children: /* @__PURE__ */ jsxs("table", { className: "attenix-table text-left", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "sticky left-0 font-bold text-center", children: "S.No" }),
        /* @__PURE__ */ jsx("th", { className: "font-bold", children: "Roll Number" }),
        /* @__PURE__ */ jsx("th", { className: "min-w-[160px] font-bold", children: "Name of the Student" }),
        selectedSectionId === "ALL" && /* @__PURE__ */ jsx("th", { className: "font-bold", children: "Class" }),
        courseColumns.map((sub) => /* @__PURE__ */ jsx(
          "th",
          {
            title: sub.name,
            className: "text-center whitespace-nowrap font-bold",
            children: /* @__PURE__ */ jsx("div", { className: "font-mono", children: sub.code })
          },
          sub.id
        )),
        /* @__PURE__ */ jsx("th", { className: "text-right whitespace-nowrap font-bold", children: "Attended / Total" }),
        /* @__PURE__ */ jsx("th", { className: "text-right whitespace-nowrap font-bold", children: "Lecture Hrs" }),
        /* @__PURE__ */ jsx("th", { className: "text-right font-bold", children: "Overall %" }),
        /* @__PURE__ */ jsx("th", { className: "text-right font-bold", children: "Standing" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: studentRows.map((row, idx) => {
        const isShortage = row.overall.conducted > 0 && row.overall.percentage < settings.minAttendancePercent;
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "tabular-nums text-center sticky left-0 bg-inherit", children: idx + 1 }),
          /* @__PURE__ */ jsx("td", { className: "font-mono font-semibold whitespace-nowrap", children: row.student.registerNumber }),
          /* @__PURE__ */ jsx("td", { className: "font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap", children: row.student.name }),
          selectedSectionId === "ALL" && /* @__PURE__ */ jsx("td", { className: "text-slate-600 dark:text-slate-300 whitespace-nowrap", children: row.sectionName }),
          row.bySubject.map((sub) => /* @__PURE__ */ jsx(
            "td",
            {
              className: "text-center tabular-nums whitespace-nowrap",
              children: sub.conducted > 0 ? /* @__PURE__ */ jsxs(
                "span",
                {
                  className: sub.percentage < settings.minAttendancePercent ? "text-red-700 dark:text-red-400 font-semibold" : "text-slate-800 dark:text-slate-200",
                  children: [
                    sub.attended,
                    "/",
                    sub.conducted,
                    " (",
                    sub.percentage,
                    "%)"
                  ]
                }
              ) : /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "\u2014" })
            },
            sub.subjectId
          )),
          /* @__PURE__ */ jsxs("td", { className: "text-right tabular-nums whitespace-nowrap", children: [
            row.overall.attended,
            " / ",
            row.overall.conducted
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "text-right tabular-nums whitespace-nowrap", children: [
            row.lectureHours.attendedHours,
            " / ",
            row.lectureHours.conductedHours,
            "h"
          ] }),
          /* @__PURE__ */ jsx(
            "td",
            {
              className: `text-right tabular-nums font-bold whitespace-nowrap ${row.overall.conducted === 0 ? "text-slate-400" : isShortage ? "bg-red-800 text-white" : "bg-emerald-800 text-white"}`,
              children: row.overall.conducted > 0 ? `${row.overall.percentage}%` : "\u2014"
            }
          ),
          /* @__PURE__ */ jsx("td", { className: "text-right whitespace-nowrap font-bold", children: row.overall.conducted === 0 ? /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "Pending" }) : isShortage ? /* @__PURE__ */ jsx("span", { className: "text-red-700 dark:text-red-400", children: "Shortage" }) : /* @__PURE__ */ jsx("span", { className: "text-emerald-800 dark:text-emerald-400", children: "Eligible" }) })
        ] }, row.student.id);
      }) })
    ] }) })
    ] })
  ] });
}, "OverallAttendanceTablePage");
export {
  OverallAttendanceTablePage,
  TeacherAttendanceDirectoryPage,
  TeacherAttendanceTablePage
};
