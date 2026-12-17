var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import {
  CalendarPlus,
  ClipboardCheck,
  Database,
  FileBarChart2,
  FileSpreadsheet,
  Table2,
  UserPlus,
  Users
} from "lucide-react";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  getISTDateParts
} from "../../lib/attendanceMath";
import { LoadingSkeleton, PageHeader, StatCard } from "../../components/UI";
import { SrecCampusPhoto, SrecLetterheadBanner } from "../../components/BrandAssets";
const AdminDashboardPage = /* @__PURE__ */ __name(() => {
  const {
    loading,
    schemaMissing,
    refreshData,
    settings,
    students,
    teachers,
    departments,
    classes,
    subjects,
    sessions,
    records,
    holidays,
    auditLogs,
    generateDailySessionsForDate
  } = useData();
  const { showToast } = useToast();
  const [busyGen, setBusyGen] = useState(false);
  const { dateStr: todayStr } = getISTDateParts();
  const holidaySet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === todayStr).sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, todayStr]
  );
  const completedToday = todaySessions.filter((s) => s.submissionStatus === "submitted").length;
  const pendingToday = todaySessions.filter(
    (s) => s.submissionStatus === "pending" || s.submissionStatus === "draft"
  ).length;
  const overallSummary = useMemo(
    () => computeAttendanceSummary(records, settings, sessionsById, holidaySet),
    [records, settings, sessionsById, holidaySet]
  );
  const shortageStudentsCount = useMemo(() => {
    const threshold = settings.minAttendancePercent ?? 75;
    let count = 0;
    for (const stu of students) {
      const stuRecords = records.filter((r) => r.studentId === stu.id);
      if (stuRecords.length === 0) continue;
      const sum = computeAttendanceSummary(stuRecords, settings, sessionsById, holidaySet);
      if (sum.conducted > 0 && sum.percentage < threshold) count += 1;
    }
    return count;
  }, [students, records, settings, sessionsById, holidaySet]);
  const weeklyTrend = useMemo(() => {
    const byDate = /* @__PURE__ */ new Map();
    records.forEach((r) => {
      const arr = byDate.get(r.date) || [];
      arr.push(r);
      byDate.set(r.date, arr);
    });
    return Array.from(byDate.entries()).sort(([a], [b]) => (a || "").localeCompare(b || "")).slice(-7).map(([date, recs]) => {
      const s = computeAttendanceSummary(recs, settings, sessionsById, holidaySet);
      return { date: date.slice(5), attendance: s.percentage, conducted: s.conducted };
    });
  }, [records, settings, sessionsById, holidaySet]);
  const deptComparison = useMemo(() => {
    return departments.map((d) => {
      const deptRecs = records.filter((r) => r.departmentId === d.id);
      const s = computeAttendanceSummary(deptRecs, settings, sessionsById, holidaySet);
      return { name: d.code, percentage: s.percentage, records: s.conducted };
    });
  }, [departments, records, settings, sessionsById, holidaySet]);
  const subjectComparison = useMemo(() => {
    return subjects.slice(0, 8).map((sub) => {
      const subRecs = records.filter((r) => r.subjectId === sub.id);
      const s = computeAttendanceSummary(subRecs, settings, sessionsById, holidaySet);
      return { code: sub.code, percentage: s.percentage };
    });
  }, [subjects, records, settings, sessionsById, holidaySet]);
  const handleGenerateToday = /* @__PURE__ */ __name(async () => {
    setBusyGen(true);
    try {
      const created = await generateDailySessionsForDate(todayStr);
      showToast(
        created > 0 ? `Generated ${created} timetable sessions for ${todayStr}` : `All scheduled sessions for ${todayStr} already exist or today is a holiday`,
        "info"
      );
    } catch (err) {
      showToast("Failed to generate sessions", "error", err instanceof Error ? err.message : "");
    } finally {
      setBusyGen(false);
    }
  }, "handleGenerateToday");
  if (loading) return /* @__PURE__ */ jsx(LoadingSkeleton, { rows: 6 });
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Administrator Overview",
        subtitle: `${settings.institutionName} \xB7 IST Date: ${todayStr}`,
        actions: /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void refreshData(),
              className: "inline-flex items-center gap-2 rounded-full attenix-glass-card px-3.5 py-2 text-xs font-semibold hover:scale-[1.02] transition-transform",
              children: [
                /* @__PURE__ */ jsx(Database, { className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-300" }),
                "Refresh Database"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              disabled: busyGen,
              onClick: handleGenerateToday,
              className: "inline-flex items-center gap-2 rounded-full attenix-glass-card px-3.5 py-2 text-xs font-semibold hover:scale-[1.02] transition-transform",
              children: [
                /* @__PURE__ */ jsx(CalendarPlus, { className: "w-3.5 h-3.5 text-blue-600 dark:text-cyan-300" }),
                "Sync Today's Sessions"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/admin/attendance/overall",
              className: "inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:shadow-lg hover:scale-[1.02] transition-all",
              children: [
                /* @__PURE__ */ jsx(Table2, { className: "w-3.5 h-3.5" }),
                "Overall Attendance Table"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsx(SrecLetterheadBanner, {}),
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl attenix-glass-card overflow-hidden grid md:grid-cols-12 animate-fade-up", children: [
      /* @__PURE__ */ jsx("div", { className: "md:col-span-4 min-w-0 h-36 md:h-auto", children: /* @__PURE__ */ jsx(SrecCampusPhoto, { className: "w-full h-full object-cover" }) }),
      /* @__PURE__ */ jsxs("div", { className: "md:col-span-8 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#0F294A] to-teal-600 text-white mb-1.5", children: "Admin Console \xB7 Batch 2025" }),
          /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-[#0F294A] dark:text-cyan-200", children: "Sri Ramakrishna Engineering College \xB7 Even Sem 2026\u20132027" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed", children: "Live Supabase PostgreSQL institutional workspace managing II/IV EEE A (50 students) & II/IV EEE B (49 students), 23 assigned faculty members, and period-wise P / A / OD / Sus registers." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/admin/users",
              className: "rounded-full bg-gradient-to-r from-[#0F294A] to-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:scale-[1.02] transition-transform",
              children: "Provision Teacher Accounts"
            }
          ),
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/admin/reports/generate",
              className: "rounded-full attenix-glass-card px-3.5 py-1.5 text-xs font-semibold hover:scale-[1.02] transition-transform",
              children: "Download Student Report by Roll No"
            }
          )
        ] })
      ] })
    ] }),
    schemaMissing && /* @__PURE__ */ jsxs("div", { className: "rounded-xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-amber-900 dark:text-amber-200", children: "Supabase Database Tables Not Yet Created" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-1 text-xs text-amber-800 dark:text-amber-300", children: [
          "Your Supabase connection is active, but the SQL tables from ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "supabase/schema.sql" }),
          " have not been executed yet. Paste and run ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "supabase/schema.sql" }),
          " in Supabase SQL Editor, then click Check Connection & Sync."
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2 shrink-0", children: [
        /* @__PURE__ */ jsx(
          "a",
          {
            href: "https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/sql/new",
            target: "_blank",
            rel: "noreferrer",
            className: "rounded-lg bg-amber-700 hover:bg-amber-800 px-3.5 py-2 text-xs font-medium text-white",
            children: "Open Supabase SQL Editor \u2192"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void refreshData(),
            className: "rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium",
            children: "Recheck Tables"
          }
        )
      ] })
    ] }),
    !schemaMissing && students.length === 0 && departments.length === 0 && /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h2", { className: "text-base font-semibold", children: "Initial Database Population Required" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-1 text-sm text-slate-600 dark:text-slate-400", children: [
          "All records are stored strictly in PostgreSQL. Run ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "supabase/schema.sql" }),
          " inside Supabase SQL Editor to insert departments, teachers, logins, students, and timetables."
        ] })
      ] }),
      /* @__PURE__ */ jsxs(
        "a",
        {
          href: "https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/sql/new",
          target: "_blank",
          rel: "noreferrer",
          className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] shrink-0",
          children: [
            /* @__PURE__ */ jsx(Database, { className: "w-4 h-4" }),
            "Open Supabase SQL Editor \u2192"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Registered Students", value: students.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Faculty Members", value: teachers.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Departments", value: departments.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Classes", value: classes.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Subjects", value: subjects.length }),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Overall Attendance",
          value: `${overallSummary.percentage}%`,
          tone: overallSummary.percentage >= settings.minAttendancePercent ? "success" : "warning"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Today's Periods", value: todaySessions.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Completed Today", value: completedToday, tone: "success" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Pending Today", value: pendingToday, tone: pendingToday > 0 ? "warning" : "default" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Present Records", value: overallSummary.attended }),
      /* @__PURE__ */ jsx(StatCard, { label: "Absent Records", value: overallSummary.missed, tone: "danger" }),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Below Requirement",
          value: shortageStudentsCount,
          hint: `Threshold ${settings.minAttendancePercent}%`,
          tone: shortageStudentsCount > 0 ? "danger" : "default"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3", children: [
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/attendance/teachers",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(ClipboardCheck, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Teacher Tables"
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/attendance/overall",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(Table2, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Overall Table"
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/students/add",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(UserPlus, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Add Student"
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/teachers/add",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(Users, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Add Teacher"
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/students/import",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Import Roster"
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/admin/reports/generate",
          className: "flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
          children: [
            /* @__PURE__ */ jsx(FileBarChart2, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            "Generate Report"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "Recent Daily Attendance Trend (%)" }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 h-64 w-full min-w-0", children: weeklyTrend.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 pt-20 text-center", children: "No attendance submissions recorded yet." }) : /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(LineChart, { data: weeklyTrend, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#e2e8f0" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "date", tick: { fontSize: 11 } }),
          /* @__PURE__ */ jsx(YAxis, { domain: [0, 100], tick: { fontSize: 11 } }),
          /* @__PURE__ */ jsx(Tooltip, {}),
          /* @__PURE__ */ jsx(Line, { type: "monotone", dataKey: "attendance", stroke: "#0F294A", strokeWidth: 2 })
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "Department & Subject Attendance Comparison (%)" }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 h-64 w-full min-w-0", children: subjectComparison.length === 0 && deptComparison.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 pt-20 text-center", children: "Department and subject metrics will appear once sessions are marked." }) : /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(
          BarChart,
          {
            data: subjectComparison.length > 0 ? subjectComparison.map((s) => ({ label: s.code, percentage: s.percentage })) : deptComparison.map((d) => ({ label: d.name, percentage: d.percentage })),
            children: [
              /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#e2e8f0" }),
              /* @__PURE__ */ jsx(XAxis, { dataKey: "label", tick: { fontSize: 11 } }),
              /* @__PURE__ */ jsx(YAxis, { domain: [0, 100], tick: { fontSize: 11 } }),
              /* @__PURE__ */ jsx(Tooltip, {}),
              /* @__PURE__ */ jsx(Bar, { dataKey: "percentage", fill: "#0F294A", radius: [4, 4, 0, 0] })
            ]
          }
        ) }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "Today's Period Submission Status" }),
          /* @__PURE__ */ jsx(Link, { to: "/admin/attendance/daily", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Open Day-Wise Register" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 overflow-x-auto w-full", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
          /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
            /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Period" }),
            /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Subject" }),
            /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Faculty" }),
            /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Status" }),
            /* @__PURE__ */ jsx("th", { className: "py-2 text-right", children: "Present / Total" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: todaySessions.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 5, className: "py-6 text-center text-slate-500", children: [
            "No sessions generated for ",
            todayStr,
            ". Click \u201CSync Today's Sessions\u201D above."
          ] }) }) : todaySessions.map((s) => /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsxs("td", { className: "py-2.5 pr-3 font-mono", children: [
              "P",
              s.periodNumber
            ] }),
            /* @__PURE__ */ jsx("td", { className: "py-2.5 pr-3 font-medium", children: s.subjectName }),
            /* @__PURE__ */ jsx("td", { className: "py-2.5 pr-3 text-slate-600 dark:text-slate-400", children: s.teacherName }),
            /* @__PURE__ */ jsx("td", { className: "py-2.5 pr-3 capitalize", children: /* @__PURE__ */ jsx(
              "span",
              {
                className: s.submissionStatus === "submitted" ? "text-emerald-700 dark:text-emerald-400 font-medium" : s.submissionStatus === "cancelled" ? "text-slate-400" : "text-amber-700 dark:text-amber-400 font-medium",
                children: s.submissionStatus
              }
            ) }),
            /* @__PURE__ */ jsxs("td", { className: "py-2.5 text-right tabular-nums", children: [
              s.presentCount ?? 0,
              " / ",
              s.totalStudents ?? 0
            ] })
          ] }, s.id)) })
        ] }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "Recent Institutional Activity" }),
          /* @__PURE__ */ jsx(Link, { to: "/admin/audit-logs", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Audit Logs" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 divide-y divide-slate-100 dark:divide-slate-800", children: auditLogs.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-6 text-center text-xs text-slate-500", children: "No audit entries yet." }) : auditLogs.slice(0, 7).map((log) => /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between gap-4 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "font-medium truncate", children: log.action.replace(/_/g, " ") }),
            /* @__PURE__ */ jsx("p", { className: "text-slate-500 truncate", children: log.details || log.entityType })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "text-slate-400 shrink-0", children: log.actorRole })
        ] }, log.id)) })
      ] })
    ] })
  ] });
}, "AdminDashboardPage");
export {
  AdminDashboardPage
};
