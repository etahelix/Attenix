var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useAuth } from "../../contexts/AuthContext";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  getISTDateParts
} from "../../lib/attendanceMath";
import { exportToCSV, exportToExcel, exportToPDF } from "../../lib/reportExport";
import {
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META,
  StatusLabel
} from "../../components/UI";
function useScopedAttendanceData(portal) {
  const { effectiveTeacherId } = useAuth();
  const data = useData();
  const { dateStr } = getISTDateParts();
  const scopedSessions = useMemo(() => {
    if (portal === "admin" || !effectiveTeacherId) return data.sessions;
    return data.sessions.filter(
      (s) => s.teacherId === effectiveTeacherId || s.substituteTeacherId === effectiveTeacherId || s.coTeacherIds?.includes(effectiveTeacherId)
    );
  }, [portal, effectiveTeacherId, data.sessions]);
  const scopedRecords = useMemo(() => {
    if (portal === "admin" || !effectiveTeacherId) return data.records;
    const allowedSessionIds = new Set(scopedSessions.map((s) => s.id));
    return data.records.filter(
      (r) => r.teacherId === effectiveTeacherId || allowedSessionIds.has(r.sessionId)
    );
  }, [portal, effectiveTeacherId, data.records, scopedSessions]);
  const scopedSectionIds = useMemo(() => {
    if (portal === "admin" || !effectiveTeacherId) {
      return new Set(data.sections.map((s) => s.id));
    }
    const set = /* @__PURE__ */ new Set();
    data.timetables.filter((t) => t.teacherId === effectiveTeacherId || t.coTeacherIds?.includes(effectiveTeacherId)).forEach((t) => set.add(t.sectionId));
    data.assignments.filter((a) => a.teacherId === effectiveTeacherId).forEach((a) => set.add(a.sectionId));
    scopedSessions.forEach((s) => set.add(s.sectionId));
    return set;
  }, [portal, effectiveTeacherId, data.sections, data.timetables, data.assignments, scopedSessions]);
  const scopedStudents = useMemo(
    () => data.students.filter((s) => s.isActive && (portal === "admin" || scopedSectionIds.has(s.sectionId))).sort((a, b) => (a.registerNumber || "").localeCompare(b.registerNumber || "")),
    [data.students, portal, scopedSectionIds]
  );
  const sessionsById = useMemo(
    () => new Map(data.sessions.map((s) => [s.id, s])),
    [data.sessions]
  );
  const holidaysSet = useMemo(() => buildHolidayDateSet(data.holidays), [data.holidays]);
  return {
    ...data,
    todayStr: dateStr,
    scopedSessions,
    scopedRecords,
    scopedStudents,
    sessionsById,
    holidaysSet
  };
}
__name(useScopedAttendanceData, "useScopedAttendanceData");
function useExportActions() {
  const { recordReportExport } = useData();
  const { showToast } = useToast();
  const runExport = /* @__PURE__ */ __name(async (format, payload, reportType) => {
    if (format === "print") {
      window.print();
    } else if (format === "pdf") {
      exportToPDF(payload);
    } else if (format === "excel") {
      exportToExcel(payload);
    } else {
      exportToCSV(payload);
    }
    await recordReportExport({
      reportType,
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length
    });
    showToast(`Exported ${format.toUpperCase()}`, "success", `${payload.rows.length} rows processed.`);
  }, "runExport");
  return { runExport };
}
__name(useExportActions, "useExportActions");
const AttendanceOverviewPage = /* @__PURE__ */ __name(() => {
  const {
    sessions,
    records,
    students,
    holidays,
    settings,
    generateDailySessionsForDate,
    sections
  } = useData();
  const { dateStr: todayStr } = getISTDateParts();
  const { showToast } = useToast();
  const [generating, setGenerating] = useState(false);
  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === todayStr).sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, todayStr]
  );
  const submittedCount = todaySessions.filter((s) => s.submissionStatus === "submitted").length;
  const pendingCount = todaySessions.filter(
    (s) => s.submissionStatus === "pending" || s.submissionStatus === "draft"
  ).length;
  const todayRecords = useMemo(() => records.filter((r) => r.date === todayStr), [records, todayStr]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const summary = useMemo(
    () => computeAttendanceSummary(todayRecords, settings, new Map(sessions.map((s) => [s.id, s])), holidaysSet),
    [todayRecords, settings, sessions, holidaysSet]
  );
  const handleGenerateToday = /* @__PURE__ */ __name(async () => {
    setGenerating(true);
    try {
      const count = await generateDailySessionsForDate(todayStr);
      showToast(
        count > 0 ? "Sessions generated" : "No new sessions created",
        count > 0 ? "success" : "info",
        count > 0 ? `Created ${count} timetable period sessions for ${todayStr}.` : "Check that today is a working day, not a holiday, and timetable slots exist."
      );
    } finally {
      setGenerating(false);
    }
  }, "handleGenerateToday");
  const quickViews = [
    { title: "Teacher Attendance Tables", desc: "Separate table register per faculty member for their periods.", to: "/admin/attendance/teachers" },
    { title: "Overall Attendance Table", desc: "Consolidated 99-student course & cumulative attendance table.", to: "/admin/attendance/overall" },
    { title: "Day-wise Matrix", desc: "Period 1 to 8 grid per student with color-coded statuses.", to: "/admin/attendance/daily" },
    { title: "Period-wise Sessions", desc: "Inspect period submissions by section and teacher.", to: "/admin/attendance/period" },
    { title: "Subject-wise Summary", desc: "Conducted hours and percentages across all courses.", to: "/admin/attendance/subject" },
    { title: "Monthly Register", desc: "Calendar month consolidation and CSV/PDF export.", to: "/admin/attendance/monthly" },
    { title: "Semester Register", desc: "Full semester compliance across all active students.", to: "/admin/attendance/semester" },
    { title: "Daily Absentees", desc: "Students marked Absent, Leave, or Suspended across periods.", to: "/admin/attendance/absentees" },
    { title: "Shortage Watchlist", desc: `Students below ${settings.minAttendancePercent}% threshold.`, to: "/admin/attendance/shortage" },
    { title: "Pending Submissions", desc: "Faculty sessions awaiting attendance submission.", to: "/admin/attendance/pending" }
  ];
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Attendance Overview",
        subtitle: `Real-time consolidation for ${todayStr} \xB7 Active students: ${students.filter((s) => s.isActive).length}`,
        actions: /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: handleGenerateToday,
            disabled: generating,
            className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-50 whitespace-nowrap",
            children: [
              /* @__PURE__ */ jsx(Calendar, { className: "w-4 h-4" }),
              generating ? "Generating..." : "Generate Today's Sessions"
            ]
          }
        )
      }
    ),
    holidaysSet.has(todayStr) && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-4 text-sm text-blue-800 dark:text-blue-200", children: [
      "Today (",
      todayStr,
      ") is marked as an institutional holiday and excluded from attendance denominator calculations."
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Today's Overall Attendance",
          value: `${summary.percentage}%`,
          hint: `${summary.attended} / ${summary.conducted} student-periods`,
          tone: summary.percentage >= settings.minAttendancePercent ? "success" : "warning"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Sessions Submitted Today",
          value: `${submittedCount} / ${todaySessions.length}`,
          hint: "Completed faculty registers"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Pending / Draft Sessions",
          value: pendingCount,
          hint: "Awaiting submission",
          tone: pendingCount > 0 ? "warning" : "default"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Active Sections",
          value: sections.filter((s) => s.isActive).length,
          hint: `${settings.periodsPerDay} periods/day`
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4", children: quickViews.map((item) => /* @__PURE__ */ jsxs(
      Link,
      {
        to: item.to,
        className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-[#0F294A] dark:hover:border-blue-500 transition-colors",
        children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold text-slate-900 dark:text-slate-100", children: item.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-slate-400", children: item.desc })
        ]
      },
      item.to
    )) })
  ] });
}, "AttendanceOverviewPage");
const DayWiseAttendancePage = /* @__PURE__ */ __name(({ portal }) => {
  const {
    todayStr,
    settings,
    departments,
    classes,
    sections,
    periods,
    scopedStudents,
    scopedSessions,
    scopedRecords,
    sessionsById,
    holidaysSet
  } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [deptFilter, setDeptFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [search, setSearch] = useState("");
  const activeSectionId = sectionFilter || sections[0]?.id || "";
  const filteredStudents = useMemo(() => {
    return scopedStudents.filter((s) => {
      if (deptFilter && s.departmentId !== deptFilter) return false;
      if (classFilter && s.classId !== classFilter) return false;
      if (activeSectionId && s.sectionId !== activeSectionId) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!s.name.toLowerCase().includes(q) && !s.registerNumber.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [scopedStudents, deptFilter, classFilter, activeSectionId, search]);
  const activePeriods = useMemo(() => {
    const classPeriods = periods.filter((p) => p.isActive && (p.type === "class" || p.type === "lab")).sort((a, b) => a.periodNumber - b.periodNumber);
    if (classPeriods.length > 0) return classPeriods;
    return Array.from({ length: settings.periodsPerDay || 8 }, (_, idx) => ({
      id: `p${idx + 1}`,
      periodNumber: idx + 1,
      label: `Period ${idx + 1}`,
      startTime: "",
      endTime: "",
      type: "class",
      isActive: true
    }));
  }, [periods, settings.periodsPerDay]);
  const daySessionsByPeriod = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    scopedSessions.filter((s) => s.date === selectedDate && (!activeSectionId || s.sectionId === activeSectionId)).forEach((s) => map.set(s.periodNumber, s));
    return map;
  }, [scopedSessions, selectedDate, activeSectionId]);
  const recordLookup = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    scopedRecords.filter((r) => r.date === selectedDate).forEach((r) => map.set(`${r.studentId}_p${r.periodNumber}`, r));
    return map;
  }, [scopedRecords, selectedDate]);
  const periodStats = useMemo(() => {
    return activePeriods.map((p) => {
      const sess = daySessionsByPeriod.get(p.periodNumber);
      let present = 0;
      let absent = 0;
      let unmarked = 0;
      filteredStudents.forEach((stu) => {
        const rec = recordLookup.get(`${stu.id}_p${p.periodNumber}`);
        if (!rec || rec.status === "NM") unmarked += 1;
        else if (rec.status === "P" || rec.status === "OD" || rec.status === "L") present += 1;
        else if (rec.status === "A" || rec.status === "LV" || rec.status === "Sus") absent += 1;
      });
      return { periodNumber: p.periodNumber, sess, present, absent, unmarked };
    });
  }, [activePeriods, daySessionsByPeriod, filteredStudents, recordLookup]);
  const handleExport = /* @__PURE__ */ __name((format) => {
    const secName = sections.find((s) => s.id === activeSectionId)?.name || "All Sections";
    const cols = [
      "Register No",
      "Student Name",
      ...activePeriods.map((p) => `P${p.periodNumber}`),
      "Conducted",
      "Attended",
      "%"
    ];
    const rows = filteredStudents.map((stu) => {
      const recs = activePeriods.map((p) => recordLookup.get(`${stu.id}_p${p.periodNumber}`)).filter((r) => Boolean(r));
      const summary = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      return [
        stu.registerNumber,
        stu.name,
        ...activePeriods.map((p) => {
          const sess = daySessionsByPeriod.get(p.periodNumber);
          if (sess?.submissionStatus === "cancelled") return "CX";
          return recordLookup.get(`${stu.id}_p${p.periodNumber}`)?.status || "NM";
        }),
        summary.conducted,
        summary.attended,
        `${summary.percentage}%`
      ];
    });
    void runExport(
      format,
      {
        institutionName: settings.institutionName,
        institutionAddress: settings.address,
        title: `Day-wise Period Attendance Register \u2014 ${secName}`,
        dateRange: selectedDate,
        columns: cols,
        rows,
        filenameBase: `day-attendance-${selectedDate}-${secName.replace(/\s+/g, "_")}`
      },
      "day_wise_attendance"
    );
  }, "handleExport");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Day-wise Attendance Matrix",
        subtitle: "Period 1\u20138 consolidation per student with subject headers and unsubmitted vs absent status.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 no-print", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleExport("excel"),
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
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
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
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
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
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
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
                " Print"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 no-print", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Date" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: selectedDate,
            onChange: (e) => setSelectedDate(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Department" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: deptFilter,
            onChange: (e) => setDeptFilter(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Departments" }),
              departments.map((d) => /* @__PURE__ */ jsxs("option", { value: d.id, children: [
                d.code,
                " \u2014 ",
                d.name
              ] }, d.id))
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Class" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: classFilter,
            onChange: (e) => setClassFilter(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Classes" }),
              classes.filter((c) => !deptFilter || c.departmentId === deptFilter).map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Section" }),
        /* @__PURE__ */ jsx(
          "select",
          {
            value: activeSectionId,
            onChange: (e) => setSectionFilter(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: sections.filter((s) => (!deptFilter || s.departmentId === deptFilter) && (!classFilter || s.classId === classFilter)).map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Search Student" }),
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "search",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "Name or Reg No...",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-sm"
            }
          )
        ] })
      ] })
    ] }),
    holidaysSet.has(selectedDate) && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-800 dark:text-blue-200", children: [
      selectedDate,
      " is a scheduled institutional holiday."
    ] }),
    filteredStudents.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No students match this filter",
        description: "Select a section with enrolled students or clear the search filter."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60", children: [
        /* @__PURE__ */ jsx("th", { className: "p-3 font-semibold text-slate-700 dark:text-slate-200 sticky left-0 bg-slate-50 dark:bg-slate-800 min-w-[200px]", children: "Student" }),
        activePeriods.map((p) => {
          const sess = daySessionsByPeriod.get(p.periodNumber);
          return /* @__PURE__ */ jsxs("th", { className: "p-2.5 text-center font-semibold min-w-[96px]", children: [
            /* @__PURE__ */ jsxs("div", { className: "text-slate-900 dark:text-slate-100", children: [
              "P",
              p.periodNumber
            ] }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] font-normal text-slate-500 truncate max-w-[90px] mx-auto", children: sess?.subjectCode || sess?.subjectName || "Unscheduled" }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] font-normal text-slate-400 truncate max-w-[90px] mx-auto", children: sess?.teacherName || "\u2014" })
          ] }, p.periodNumber);
        }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right font-semibold", children: "Summary" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filteredStudents.map((stu) => {
        const stuRecs = activePeriods.map((p) => recordLookup.get(`${stu.id}_p${p.periodNumber}`)).filter((r) => Boolean(r));
        const summary = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/70 dark:hover:bg-slate-800/40", children: [
          /* @__PURE__ */ jsxs("td", { className: "p-3 sticky left-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800", children: [
            /* @__PURE__ */ jsx(
              Link,
              {
                to: `/${portal}/${portal === "admin" ? "attendance/student" : "students"}/${stu.id}${portal === "teacher" ? "/attendance" : ""}`,
                className: "font-medium text-slate-900 dark:text-slate-100 hover:underline block",
                children: stu.name
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px] text-slate-500", children: stu.registerNumber })
          ] }),
          activePeriods.map((p) => {
            const sess = daySessionsByPeriod.get(p.periodNumber);
            if (sess?.submissionStatus === "cancelled") {
              const meta2 = STATUS_META.CANCELLED;
              return /* @__PURE__ */ jsx("td", { className: "p-2 text-center", children: /* @__PURE__ */ jsx("span", { className: `inline-block rounded border px-2 py-0.5 font-mono ${meta2.bg} ${meta2.text} ${meta2.border}`, children: "CX" }) }, p.periodNumber);
            }
            const rec = recordLookup.get(`${stu.id}_p${p.periodNumber}`);
            const code = rec?.status || "NM";
            const meta = STATUS_META[code];
            return /* @__PURE__ */ jsx("td", { className: "p-2 text-center", title: rec?.remarks || meta.label, children: /* @__PURE__ */ jsx("span", { className: `inline-block rounded border px-2 py-0.5 font-mono font-medium ${meta.bg} ${meta.text} ${meta.border}`, children: meta.short }) }, p.periodNumber);
          }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 text-right tabular-nums whitespace-nowrap", children: [
            /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 dark:text-slate-100", children: summary.conducted > 0 ? `${summary.percentage}%` : "\u2014" }),
            /* @__PURE__ */ jsxs("span", { className: "block text-[11px] text-slate-500", children: [
              summary.attended,
              "/",
              summary.conducted
            ] })
          ] })
        ] }, stu.id);
      }) }),
      /* @__PURE__ */ jsx("tfoot", { children: /* @__PURE__ */ jsxs("tr", { className: "border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-medium", children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 sticky left-0 bg-slate-50 dark:bg-slate-800", children: "Period Totals (P / A / NM)" }),
        periodStats.map((ps) => /* @__PURE__ */ jsxs("td", { className: "p-2 text-center tabular-nums", children: [
          /* @__PURE__ */ jsxs("div", { className: "text-emerald-700 dark:text-emerald-400", children: [
            "P: ",
            ps.present
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "text-red-600 dark:text-red-400", children: [
            "A: ",
            ps.absent
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "text-slate-500", children: [
            "NM: ",
            ps.unmarked
          ] })
        ] }, ps.periodNumber)),
        /* @__PURE__ */ jsxs("td", { className: "p-3 text-right text-slate-500", children: [
          filteredStudents.length,
          " students"
        ] })
      ] }) })
    ] }) })
  ] });
}, "DayWiseAttendancePage");
const PeriodWiseAttendancePage = /* @__PURE__ */ __name(({ portal }) => {
  const {
    todayStr,
    sections,
    settings,
    records,
    sessionsById,
    holidaysSet,
    scopedSessions,
    scopedRecords
  } = useScopedAttendanceData(portal);
  const studentTotalMap = useMemo(() => {
    const byStu = /* @__PURE__ */ new Map();
    records.forEach((r) => {
      const arr = byStu.get(r.studentId) || [];
      arr.push(r);
      byStu.set(r.studentId, arr);
    });
    const out = /* @__PURE__ */ new Map();
    byStu.forEach((arr, stuId) => {
      out.set(stuId, computeAttendanceSummary(arr, settings, sessionsById, holidaysSet));
    });
    return out;
  }, [records, settings, sessionsById, holidaysSet]);
  const [dateFilter, setDateFilter] = useState(todayStr);
  const [sectionFilter, setSectionFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const filteredSessions = useMemo(
    () => scopedSessions.filter((s) => (!dateFilter || s.date === dateFilter) && (!sectionFilter || s.sectionId === sectionFilter)).sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.periodNumber - b.periodNumber),
    [scopedSessions, dateFilter, sectionFilter]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Period-wise Attendance History",
        subtitle: "Inspect individual period registers, submission timestamps, and per-student marks."
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Date (clear for all)" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: dateFilter,
            onChange: (e) => setDateFilter(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Section" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: sectionFilter,
            onChange: (e) => setSectionFilter(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Sections" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ]
          }
        )
      ] }),
      dateFilter && /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => setDateFilter(""),
          className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: "Show All Dates"
        }
      )
    ] }),
    filteredSessions.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No period sessions found",
        description: "Generate daily sessions from Attendance Overview or choose another date."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: filteredSessions.map((sess) => {
      const sec = sections.find((s) => s.id === sess.sectionId);
      const sessRecs = scopedRecords.filter((r) => r.sessionId === sess.id);
      const isExpanded = expandedId === sess.id;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100", children: [
                  /* @__PURE__ */ jsx("span", { children: sess.date }),
                  /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    "Period ",
                    sess.periodNumber
                  ] }),
                  /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    sess.subjectCode ? `${sess.subjectCode} ` : "",
                    sess.subjectName
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [
                  sec?.name || sess.sectionId,
                  " \xB7 Faculty: ",
                  sess.teacherName,
                  " \xB7 Status:",
                  " ",
                  /* @__PURE__ */ jsx("span", { className: "capitalize font-medium text-slate-700 dark:text-slate-300", children: sess.submissionStatus })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3 text-xs tabular-nums", children: [
                /* @__PURE__ */ jsxs("span", { className: "text-emerald-700 dark:text-emerald-400 font-medium", children: [
                  "P: ",
                  sess.presentCount ?? 0
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "text-red-600 dark:text-red-400 font-medium", children: [
                  "A: ",
                  sess.absentCount ?? 0
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "text-amber-600 dark:text-amber-400 font-medium", children: [
                  "L: ",
                  sess.lateCount ?? 0
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "text-blue-600 dark:text-blue-400 font-medium", children: [
                  "OD: ",
                  sess.onDutyCount ?? 0
                ] }),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setExpandedId(isExpanded ? null : sess.id),
                    className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
                    children: isExpanded ? "Hide Roster" : `View Roster (${sessRecs.length})`
                  }
                ),
                portal === "teacher" && sess.submissionStatus !== "cancelled" && /* @__PURE__ */ jsx(
                  Link,
                  {
                    to: `/teacher/attendance/mark/${sess.id}`,
                    className: "rounded-lg bg-[#0F294A] px-3 py-1.5 font-medium text-white hover:bg-[#173B69]",
                    children: sess.submissionStatus === "submitted" ? "Edit" : "Mark"
                  }
                )
              ] })
            ] }),
            isExpanded && /* @__PURE__ */ jsx("div", { className: "border-t border-slate-100 dark:border-slate-800 overflow-x-auto", children: sessRecs.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-4 text-xs text-slate-500", children: "No student attendance records saved for this session yet." }) : /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs", children: [
              /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
                /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Register No" }),
                /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Student Name" }),
                /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Status" }),
                /* @__PURE__ */ jsx("th", { className: "p-2.5 text-right", children: "Total Attendance" })
              ] }) }),
              /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: sessRecs.map((r) => {
                const tot = studentTotalMap.get(r.studentId);
                return /* @__PURE__ */ jsxs("tr", { children: [
                  /* @__PURE__ */ jsx("td", { className: "p-2.5 font-mono", children: r.registerNumber }),
                  /* @__PURE__ */ jsx("td", { className: "p-2.5 font-medium", children: r.studentName }),
                  /* @__PURE__ */ jsx("td", { className: "p-2.5", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
                  /* @__PURE__ */ jsx("td", { className: "p-2.5 text-right tabular-nums font-semibold text-slate-700 dark:text-slate-200", children: tot && tot.conducted > 0 ? `${tot.percentage}% (${tot.attended}/${tot.conducted})` : "\u2014" })
                ] }, r.id);
              }) })
            ] }) })
          ]
        },
        sess.id
      );
    }) })
  ] });
}, "PeriodWiseAttendancePage");
const SubjectWiseAttendancePage = /* @__PURE__ */ __name(({ portal }) => {
  const { subjects, settings, scopedRecords, sessionsById, holidaysSet } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();
  const subjectRows = useMemo(() => {
    return subjects.map((sub) => {
      const subRecs = scopedRecords.filter((r) => r.subjectId === sub.id);
      const summary = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      const distinctSessions = new Set(subRecs.map((r) => r.sessionId)).size;
      return { subject: sub, distinctSessions, summary };
    });
  }, [subjects, scopedRecords, settings, sessionsById, holidaysSet]);
  const handleExport = /* @__PURE__ */ __name((fmt) => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: "Subject-wise Attendance Summary",
        dateRange: "Current Term",
        columns: ["Code", "Subject Name", "Type", "Periods Held", "Attended Marks", "Missed Marks", "Percentage"],
        rows: subjectRows.map((r) => [
          r.subject.code,
          r.subject.name,
          r.subject.type.toUpperCase(),
          r.distinctSessions,
          r.summary.attended,
          r.summary.missed,
          `${r.summary.percentage}%`
        ]),
        filenameBase: "subject-wise-attendance"
      },
      "subject_wise_attendance"
    );
  }, "handleExport");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Subject-wise Attendance",
        subtitle: "Cumulative attendance compliance across individual courses and laboratories.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("excel"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export Excel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("pdf"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export PDF"
            }
          )
        ] })
      }
    ),
    subjectRows.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No subjects found", description: "Create subjects in Academic Management first." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject Code" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject Name" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Type" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Sessions Recorded" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Attended" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Missed" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Overall %" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: subjectRows.map(({ subject, distinctSessions, summary }) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: subject.code }),
        /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: subject.name }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs capitalize text-slate-500", children: subject.type }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: distinctSessions }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400", children: summary.attended }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-red-600 dark:text-red-400", children: summary.missed }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums font-semibold", children: summary.conducted > 0 ? `${summary.percentage}%` : "Provisional (0)" })
      ] }, subject.id)) })
    ] }) })
  ] });
}, "SubjectWiseAttendancePage");
const PeriodRangeAttendancePage = /* @__PURE__ */ __name(({
  portal,
  mode
}) => {
  const {
    todayStr,
    settings,
    semesters,
    sections,
    scopedStudents,
    scopedRecords,
    sessionsById,
    holidaysSet
  } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();
  const [month, setMonth] = useState(todayStr.slice(0, 7));
  const [semesterId, setSemesterId] = useState(semesters[0]?.id || "");
  const [sectionId, setSectionId] = useState("");
  const filteredStudents = useMemo(
    () => scopedStudents.filter((s) => !sectionId || s.sectionId === sectionId),
    [scopedStudents, sectionId]
  );
  const selectedSem = semesters.find((s) => s.id === semesterId);
  const registerRows = useMemo(() => {
    return filteredStudents.map((stu) => {
      const stuRecords = scopedRecords.filter((r) => {
        if (r.studentId !== stu.id) return false;
        if (mode === "monthly") return r.date.startsWith(month);
        if (selectedSem?.startDate && selectedSem?.endDate) {
          return r.date >= selectedSem.startDate && r.date <= selectedSem.endDate;
        }
        return true;
      });
      const summary = computeAttendanceSummary(stuRecords, settings, sessionsById, holidaysSet);
      return { student: stu, summary };
    });
  }, [filteredStudents, scopedRecords, mode, month, selectedSem, settings, sessionsById, holidaysSet]);
  const rangeLabel = mode === "monthly" ? month : selectedSem ? `${selectedSem.name} (${selectedSem.startDate || ""} to ${selectedSem.endDate || ""})` : "Current Semester";
  const handleExport = /* @__PURE__ */ __name((fmt) => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: mode === "monthly" ? "Monthly Attendance Register" : "Semester Attendance Consolidation",
        dateRange: rangeLabel,
        columns: ["Register No", "Student Name", "Conducted", "Attended", "Missed", "Late", "OD", "Leave", "Percentage", "Status"],
        rows: registerRows.map(({ student, summary }) => [
          student.registerNumber,
          student.name,
          summary.conducted,
          summary.attended,
          summary.missed,
          summary.late,
          summary.onDuty,
          summary.leave,
          `${summary.percentage}%`,
          summary.conducted === 0 ? "Provisional" : summary.percentage >= settings.minAttendancePercent ? "Eligible" : "Shortage"
        ]),
        filenameBase: `${mode}-register-${rangeLabel.replace(/[^a-zA-Z0-9_-]/g, "_")}`
      },
      `${mode}_attendance`
    );
  }, "handleExport");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: mode === "monthly" ? "Monthly Attendance Register" : "Semester Attendance Register",
        subtitle: `Consolidated attendance register (${rangeLabel})`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("excel"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export Excel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("pdf"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export PDF"
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
      mode === "monthly" ? /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Month" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "month",
            value: month,
            onChange: (e) => setMonth(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          }
        )
      ] }) : /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Semester" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: semesterId,
            onChange: (e) => setSemesterId(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Term Records" }),
              semesters.map((sem) => /* @__PURE__ */ jsx("option", { value: sem.id, children: sem.name }, sem.id))
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Section" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: sectionId,
            onChange: (e) => setSectionId(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Sections" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ]
          }
        )
      ] })
    ] }),
    registerRows.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No students to consolidate", description: "Enrol students to view registers." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Register No" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Student" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Conducted" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Attended" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Missed" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "OD / LV / L" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Percentage" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Compliance" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: registerRows.map(({ student, summary }) => {
        const isShortage = summary.conducted > 0 && summary.percentage < settings.minAttendancePercent;
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: student.registerNumber }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: /* @__PURE__ */ jsx(
            Link,
            {
              to: `/${portal}/${portal === "admin" ? "attendance/student" : "students"}/${student.id}${portal === "teacher" ? "/attendance" : ""}`,
              className: "hover:underline",
              children: student.name
            }
          ) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: summary.conducted }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400", children: summary.attended }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-red-600 dark:text-red-400", children: summary.missed }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 text-right tabular-nums text-xs text-slate-500", children: [
            summary.onDuty,
            " / ",
            summary.leave,
            " / ",
            summary.late
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums font-semibold", children: summary.conducted > 0 ? `${summary.percentage}%` : "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs font-medium", children: summary.conducted === 0 ? /* @__PURE__ */ jsx("span", { className: "text-slate-500", children: "Provisional" }) : isShortage ? /* @__PURE__ */ jsxs("span", { className: "text-red-600 dark:text-red-400", children: [
            "Shortage (< ",
            settings.minAttendancePercent,
            "%)"
          ] }) : /* @__PURE__ */ jsx("span", { className: "text-emerald-700 dark:text-emerald-400", children: "Eligible" }) })
        ] }, student.id);
      }) })
    ] }) })
  ] });
}, "PeriodRangeAttendancePage");
const IndividualStudentAttendancePage = /* @__PURE__ */ __name(({ portal }) => {
  const { id } = useParams();
  const {
    students,
    sections,
    subjects,
    settings,
    scopedRecords,
    sessionsById,
    holidaysSet
  } = useScopedAttendanceData(portal);
  const student = students.find((s) => s.id === id);
  const stuRecords = useMemo(
    () => scopedRecords.filter((r) => r.studentId === id).sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.periodNumber - a.periodNumber),
    [scopedRecords, id]
  );
  const overall = useMemo(
    () => computeAttendanceSummary(stuRecords, settings, sessionsById, holidaysSet),
    [stuRecords, settings, sessionsById, holidaysSet]
  );
  const subjectChartData = useMemo(() => {
    const bySub = /* @__PURE__ */ new Map();
    stuRecords.forEach((r) => {
      const list = bySub.get(r.subjectId) || [];
      list.push(r);
      bySub.set(r.subjectId, list);
    });
    return Array.from(bySub.entries()).map(([subId, recs]) => {
      const sub = subjects.find((s) => s.id === subId);
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      return {
        subject: sub?.code || sub?.name || recs[0]?.subjectName || subId,
        name: sub?.name || recs[0]?.subjectName || subId,
        percentage: sum.percentage,
        conducted: sum.conducted,
        attended: sum.attended
      };
    });
  }, [stuRecords, subjects, settings, sessionsById, holidaysSet]);
  if (!student) {
    return /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "Student record not found",
        description: "This student ID could not be located in your current access scope.",
        action: /* @__PURE__ */ jsx(
          Link,
          {
            to: `/${portal}/attendance/daily`,
            className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white",
            children: "Back to Attendance"
          }
        )
      }
    );
  }
  const section = sections.find((s) => s.id === student.sectionId);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: `${student.name} (${student.registerNumber})`,
        subtitle: `Section: ${section?.name || student.sectionId} \xB7 Target: ${settings.minAttendancePercent}%${overall.provisional ? " \xB7 Provisional (includes unmarked/0 conducted)" : ""}`,
        actions: /* @__PURE__ */ jsxs(
          Link,
          {
            to: `/${portal}/attendance/daily`,
            className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium",
            children: [
              /* @__PURE__ */ jsx(ArrowLeft, { className: "w-3.5 h-3.5" }),
              " Back"
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Overall Attendance",
          value: `${overall.percentage}%`,
          tone: overall.percentage >= settings.minAttendancePercent ? "success" : "danger"
        }
      ),
      /* @__PURE__ */ jsx(StatCard, { label: "Conducted Periods", value: overall.conducted }),
      /* @__PURE__ */ jsx(StatCard, { label: "Attended Periods", value: overall.attended, tone: "success" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Missed Periods", value: overall.missed, tone: overall.missed > 0 ? "warning" : "default" })
    ] }),
    subjectChartData.length > 0 && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold mb-4", children: "Subject-wise Attendance (%)" }),
      /* @__PURE__ */ jsx("div", { className: "h-64 w-full", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: subjectChartData, children: [
        /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#e2e8f0" }),
        /* @__PURE__ */ jsx(XAxis, { dataKey: "subject", tick: { fontSize: 12 } }),
        /* @__PURE__ */ jsx(YAxis, { domain: [0, 100], tick: { fontSize: 12 } }),
        /* @__PURE__ */ jsx(Tooltip, {}),
        /* @__PURE__ */ jsx(Bar, { dataKey: "percentage", fill: "#0F294A", radius: [4, 4, 0, 0] })
      ] }) }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-100 dark:border-slate-800 font-semibold text-sm", children: [
        "Period-by-Period History (",
        stuRecords.length,
        " entries)"
      ] }),
      /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Total Attendance" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: stuRecords.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono", children: r.date }),
          /* @__PURE__ */ jsxs("td", { className: "p-3", children: [
            "Period ",
            r.periodNumber
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 font-medium", children: [
            r.subjectCode ? `${r.subjectCode} ` : "",
            r.subjectName
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums font-semibold text-slate-700 dark:text-slate-200", children: overall.conducted > 0 ? `${overall.percentage}% (${overall.attended}/${overall.conducted})` : "\u2014" })
        ] }, r.id)) })
      ] })
    ] })
  ] });
}, "IndividualStudentAttendancePage");
const AbsenteesPage = /* @__PURE__ */ __name(({ portal }) => {
  const { todayStr, sections, settings, records, sessionsById, holidaysSet, scopedRecords } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();
  const [dateFilter, setDateFilter] = useState(todayStr);
  const [sectionFilter, setSectionFilter] = useState("");
  const studentTotalMap = useMemo(() => {
    const byStu = /* @__PURE__ */ new Map();
    records.forEach((r) => {
      const arr = byStu.get(r.studentId) || [];
      arr.push(r);
      byStu.set(r.studentId, arr);
    });
    const out = /* @__PURE__ */ new Map();
    byStu.forEach((arr, stuId) => {
      out.set(stuId, computeAttendanceSummary(arr, settings, sessionsById, holidaysSet));
    });
    return out;
  }, [records, settings, sessionsById, holidaysSet]);
  const absentees = useMemo(
    () => scopedRecords.filter(
      (r) => (r.status === "A" || r.status === "LV" || r.status === "Sus") && (!dateFilter || r.date === dateFilter) && (!sectionFilter || r.sectionId === sectionFilter)
    ).sort((a, b) => a.periodNumber - b.periodNumber || (a.registerNumber || "").localeCompare(b.registerNumber || "")),
    [scopedRecords, dateFilter, sectionFilter]
  );
  const handleExport = /* @__PURE__ */ __name((fmt) => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: "Absentee & Leave Report",
        dateRange: dateFilter || "All Dates",
        columns: ["Date", "Period", "Register No", "Student Name", "Subject", "Status", "Total Attendance"],
        rows: absentees.map((r) => {
          const tot = studentTotalMap.get(r.studentId);
          return [
            r.date,
            `P${r.periodNumber}`,
            r.registerNumber || "",
            r.studentName || "",
            r.subjectName || "",
            r.status,
            tot && tot.conducted > 0 ? `${tot.percentage}% (${tot.attended}/${tot.conducted})` : "\u2014"
          ];
        }),
        filenameBase: `absentees-${dateFilter || "all"}`
      },
      "absentee_report"
    );
  }, "handleExport");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Absentee Report",
        subtitle: "Students marked Absent (A), Leave (LV), or Suspended (Sus) by date and period.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("excel"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export Excel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => handleExport("pdf"),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export PDF"
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Date" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: dateFilter,
            onChange: (e) => setDateFilter(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Section" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: sectionFilter,
            onChange: (e) => setSectionFilter(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Sections" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ]
          }
        )
      ] })
    ] }),
    absentees.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No absentees recorded",
        description: "No Absent or Leave entries match the selected date and section."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Register No" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Student" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Total Attendance" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: absentees.map((r) => {
        const tot = studentTotalMap.get(r.studentId);
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: r.date }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 text-xs", children: [
            "P",
            r.periodNumber
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: r.registerNumber }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: r.studentName }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: r.subjectName }),
          /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200", children: tot && tot.conducted > 0 ? `${tot.percentage}% (${tot.attended}/${tot.conducted})` : "\u2014" })
        ] }, r.id);
      }) })
    ] }) })
  ] });
}, "AbsenteesPage");
const ShortageListPage = /* @__PURE__ */ __name(({ portal }) => {
  const { settings, sections, scopedStudents, scopedRecords, sessionsById, holidaysSet } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();
  const [threshold, setThreshold] = useState(settings.minAttendancePercent || 75);
  const shortageStudents = useMemo(() => {
    return scopedStudents.map((stu) => {
      const recs = scopedRecords.filter((r) => r.studentId === stu.id);
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      const calc = calculateAttendanceTarget({
        conducted: sum.conducted,
        attended: sum.attended,
        requiredPercentage: threshold,
        futureTotalClasses: 0,
        futureAttendedClasses: 0,
        provisional: sum.provisional
      });
      return { student: stu, sum, calc };
    }).filter((x) => x.sum.conducted > 0 && x.sum.percentage < threshold).sort((a, b) => a.sum.percentage - b.sum.percentage);
  }, [scopedStudents, scopedRecords, settings, sessionsById, holidaysSet, threshold]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Attendance Shortage Watchlist",
        subtitle: `Students currently below ${threshold}% minimum institutional threshold.`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs text-slate-500", children: "Threshold %:" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1,
              max: 100,
              value: threshold,
              onChange: (e) => setThreshold(Number(e.target.value) || 75),
              className: "w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs tabular-nums"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => void runExport(
                "pdf",
                {
                  institutionName: settings.institutionName,
                  title: `Attendance Shortage List (< ${threshold}%)`,
                  dateRange: "Current Term",
                  columns: ["Register No", "Name", "Section", "Conducted", "Attended", "%", "Classes Needed"],
                  rows: shortageStudents.map(({ student, sum, calc }) => [
                    student.registerNumber,
                    student.name,
                    sections.find((s) => s.id === student.sectionId)?.name || student.sectionId,
                    sum.conducted,
                    sum.attended,
                    `${sum.percentage}%`,
                    Number.isFinite(calc.additionalNeeded) ? calc.additionalNeeded : "Unreachable"
                  ]),
                  filenameBase: `shortage-below-${threshold}`
                },
                "shortage_list"
              ),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium",
              children: "Export PDF"
            }
          )
        ] })
      }
    ),
    shortageStudents.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No shortage alerts",
        description: `All students with conducted periods currently meet or exceed ${threshold}%.`
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Register No" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Student" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Conducted" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Attended" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Current %" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Recovery Needed" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: shortageStudents.map(({ student, sum, calc }) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: student.registerNumber }),
        /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: /* @__PURE__ */ jsx(
          Link,
          {
            to: `/${portal}/${portal === "admin" ? "attendance/student" : "students"}/${student.id}${portal === "teacher" ? "/attendance" : ""}`,
            className: "hover:underline",
            children: student.name
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs text-slate-500", children: sections.find((s) => s.id === student.sectionId)?.name || student.sectionId }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: sum.conducted }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: sum.attended }),
        /* @__PURE__ */ jsxs("td", { className: "p-3 text-right tabular-nums font-semibold text-red-600 dark:text-red-400", children: [
          sum.percentage,
          "%"
        ] }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-xs", children: Number.isFinite(calc.additionalNeeded) ? `Next ${calc.additionalNeeded} consecutive classes` : "Unreachable" })
      ] }, student.id)) })
    ] }) })
  ] });
}, "ShortageListPage");
const PendingSubmissionsPage = /* @__PURE__ */ __name(({ portal }) => {
  const { scopedSessions, sections } = useScopedAttendanceData(portal);
  const pending = useMemo(
    () => scopedSessions.filter((s) => s.submissionStatus === "pending" || s.submissionStatus === "draft").sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.periodNumber - b.periodNumber),
    [scopedSessions]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Pending Attendance Submissions",
        subtitle: "Timetable period sessions awaiting final attendance submission."
      }
    ),
    pending.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "All attendance registers submitted",
        description: "There are zero pending or draft attendance sessions right now."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Faculty" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: pending.map((sess) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: sess.date }),
        /* @__PURE__ */ jsxs("td", { className: "p-3 text-xs", children: [
          "Period ",
          sess.periodNumber
        ] }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sections.find((s) => s.id === sess.sectionId)?.name || sess.sectionId }),
        /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: sess.subjectName }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sess.teacherName }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium capitalize", children: [
          sess.submissionStatus === "draft" ? /* @__PURE__ */ jsx(Clock, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ jsx(AlertTriangle, { className: "w-3.5 h-3.5" }),
          sess.submissionStatus
        ] }) }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right", children: portal === "teacher" ? /* @__PURE__ */ jsxs(
          Link,
          {
            to: `/teacher/attendance/mark/${sess.id}`,
            className: "inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]",
            children: [
              /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
              " Mark Now"
            ]
          }
        ) : /* @__PURE__ */ jsx(
          Link,
          {
            to: "/admin/attendance/period",
            className: "text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
            children: "Inspect Session"
          }
        ) })
      ] }, sess.id)) })
    ] }) })
  ] });
}, "PendingSubmissionsPage");
export {
  AbsenteesPage,
  AttendanceOverviewPage,
  DayWiseAttendancePage,
  IndividualStudentAttendancePage,
  PendingSubmissionsPage,
  PeriodRangeAttendancePage,
  PeriodWiseAttendancePage,
  ShortageListPage,
  SubjectWiseAttendancePage
};
