var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap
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
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  computeLectureHoursSummary,
  getISTDateParts,
  isStudentEnrolledInSubject
} from "../../lib/attendanceMath";
import { EmptyState, PageHeader, StatCard, STATUS_META, StatusLabel } from "../../components/UI";
import { SrecLetterheadBanner, StudentAvatar } from "../../components/BrandAssets";
const DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function AutoLinkStudentCard() {
  const { authUser, profile, linkStudentAccount, refreshProfile } = useAuth();
  const { refreshData } = useData();
  const [identifier, setIdentifier] = useState(profile?.registerNumber || "");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const autoRetriedRef = useRef(false);
  useEffect(() => {
    if (autoRetriedRef.current || !authUser?.id) return;
    autoRetriedRef.current = true;
    void refreshProfile?.();
  }, [authUser?.id, refreshProfile]);
  const handleAutoLink = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!identifier.trim()) {
      setErrorMsg("Enter your Register Number (e.g. 2503132) or your full student name.");
      return;
    }
    setBusy(true);
    try {
      const res = await linkStudentAccount(identifier.trim());
      if (!res?.ok) {
        setErrorMsg(res?.error || "Could not match that Register Number or name. Check spelling and try again.");
      } else {
        setSuccessMsg(`Linked automatically to ${res.profile?.displayName || "your student profile"} (${res.profile?.registerNumber || ""}). Loading your dashboard...`);
        void refreshData?.();
      }
    } catch (err) {
      setErrorMsg(err?.message || "Auto-linking failed.");
    } finally {
      setBusy(false);
    }
  }, "handleAutoLink");
  return /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-4 sm:p-5 space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-amber-900 dark:text-amber-200", children: "Link Your Student Register Number Automatically" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-amber-800/90 dark:text-amber-300/90 mt-1", children: "Your Google account name/email did not match a register number automatically. Enter your SREC Register Number (e.g. 2503132 or 71812503001) or your full student name to link your dashboard immediately." })
    ] }),
    errorMsg && /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300", children: errorMsg }),
    successMsg && /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300", children: successMsg }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleAutoLink, className: "flex flex-col sm:flex-row gap-2.5", children: [
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "text",
          value: identifier,
          onChange: (e) => setIdentifier(e.target.value),
          placeholder: "Register Number or Full Name (e.g. 2503132)",
          className: "flex-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          disabled: busy,
          className: "inline-flex items-center justify-center rounded-lg bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-60 px-4 py-2 text-sm font-medium text-white whitespace-nowrap",
          children: busy ? "Linking..." : "Link My Register Number"
        }
      )
    ] })
  ] });
}
__name(AutoLinkStudentCard, "AutoLinkStudentCard");
function useCurrentStudent() {
  const { effectiveStudentId, effectiveSectionId, isRealAdmin } = useAuth();
  const { students } = useData();
  const student = useMemo(() => {
    if (effectiveStudentId) return students.find((s) => s.id === effectiveStudentId) || null;
    if (isRealAdmin && students.length > 0) return students[0];
    return null;
  }, [effectiveStudentId, students, isRealAdmin]);
  return {
    student,
    studentId: student?.id || effectiveStudentId || "",
    sectionId: student?.sectionId || effectiveSectionId || ""
  };
}
__name(useCurrentStudent, "useCurrentStudent");
const StudentDashboardPage = /* @__PURE__ */ __name(() => {
  const { student, studentId, sectionId } = useCurrentStudent();
  const {
    settings,
    classes,
    sections,
    semesters,
    subjects,
    sessions,
    records,
    holidays,
    periods,
    timetables,
    notifications,
    announcements
  } = useData();
  const { dateStr, dayOfWeek } = getISTDateParts();
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const myRecords = useMemo(
    () => records.filter((r) => r.studentId === studentId),
    [records, studentId]
  );
  const overall = useMemo(
    () => computeAttendanceSummary(myRecords, settings, sessionsById, holidaysSet),
    [myRecords, settings, sessionsById, holidaysSet]
  );
  const lectureHours = useMemo(
    () =>
      computeLectureHoursSummary({
        records: myRecords,
        periods,
        timetables,
        settings,
        sessionsById,
        holidaysSet,
        fromDate: settings?.effectiveFromDate || "2026-12-17"
      }),
    [myRecords, periods, timetables, settings, sessionsById, holidaysSet]
  );
  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === dateStr && (!sectionId || s.sectionId === sectionId)).sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, dateStr, sectionId]
  );
  const subjectCards = useMemo(() => {
    const activeSubjects = subjects.filter((s) => (!student?.classId || s.classId === student.classId) && isStudentEnrolledInSubject(student, s));
    const list = activeSubjects.length > 0 ? activeSubjects : subjects.filter((s) => isStudentEnrolledInSubject(student, s));
    return list.map((sub) => {
      const subRecs = myRecords.filter((r) => r.subjectId === sub.id);
      const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      return { subject: sub, sum };
    });
  }, [subjects, student, myRecords, settings, sessionsById, holidaysSet]);
  const cls = classes.find((c) => c.id === student?.classId);
  const sec = sections.find((s) => s.id === sectionId);
  const sem = semesters.find((s) => s.id === student?.semesterId);
  const isShortage = overall.conducted > 0 && overall.percentage < settings.minAttendancePercent;
  const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;
  const todaySlots = timetables.filter((t) => t.sectionId === sectionId && t.dayOfWeek === activeDay && t.isActive).sort((a, b) => a.periodNumber - b.periodNumber);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, { subtitle: student ? `${cls?.name || "II/IV EEE"} ${sec ? `\xB7 ${sec.name}` : ""} \xB7 Student Portal` : "Department of Electrical & Electronics Engineering \xB7 Student Portal" }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl attenix-glass-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3.5 sm:gap-4 min-w-0", children: [
        /* @__PURE__ */ jsx("div", { className: "p-0.5 rounded-2xl bg-gradient-to-br from-[#0F294A] via-teal-500 to-cyan-400 shadow-md shrink-0", children: /* @__PURE__ */ jsx(
          StudentAvatar,
          {
            name: student?.name || "",
            gender: student?.gender || "",
            className: "w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] object-cover bg-white"
          }
        ) }),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 space-y-1", children: [
          /* @__PURE__ */ jsx("h1", { className: "font-brand text-base sm:text-xl font-extrabold bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 dark:from-white dark:via-cyan-200 dark:to-teal-300 bg-clip-text text-transparent break-words leading-snug", children: student ? student.name : "Student Portal" }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1.5 text-[11px]", children: [
            student?.registerNumber && /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-full font-mono font-bold bg-[#0F294A]/10 text-[#0F294A] dark:bg-teal-500/20 dark:text-teal-200", children: student.registerNumber }),
            sec && /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-full font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300", children: sec.name }),
            sem && /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-full font-semibold bg-teal-500/10 text-teal-700 dark:text-teal-300", children: sem.name }),
            /* @__PURE__ */ jsxs("span", { className: "px-2 py-0.5 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300", children: [
              "Min ",
              settings.minAttendancePercent,
              "%"
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs(
        Link,
        {
          to: "/student/calculator",
          className: "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:shadow-lg hover:scale-[1.02] transition-all whitespace-nowrap shrink-0",
          children: [
            /* @__PURE__ */ jsx(Calculator, { className: "w-4 h-4" }),
            "Attendance Calculator"
          ]
        }
      )
    ] }),
    !studentId && /* @__PURE__ */ jsx(AutoLinkStudentCard, {}),
    isShortage && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200", children: [
        /* @__PURE__ */ jsx(AlertTriangle, { className: "w-5 h-5 shrink-0 mt-0.5" }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold", children: "Attendance Shortage Warning" }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs mt-0.5", children: [
            "Your overall attendance is ",
            overall.percentage,
            "%, below the required ",
            settings.minAttendancePercent,
            "%."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx(
        Link,
        {
          to: "/student/calculator",
          className: "rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap self-start",
          children: "Calculate Recovery Plan"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-5 gap-4", children: [
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Overall Attendance",
          value: overall.conducted > 0 ? `${overall.percentage}%` : "Provisional",
          hint: overall.provisional ? "Includes unmarked/0 periods" : "Verified consolidated",
          tone: isShortage ? "danger" : "success"
        }
      ),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Lecture Hours (w.e.f)",
          value: `${lectureHours.attendedHours} / ${lectureHours.conductedHours} hrs`,
          hint: `${lectureHours.hoursPercentage}% from ${lectureHours.effectiveFromDate}`,
          tone: lectureHours.conductedHours > 0 && lectureHours.hoursPercentage < settings.minAttendancePercent ? "warning" : "success"
        }
      ),
      /* @__PURE__ */ jsx(StatCard, { label: "Periods Conducted", value: overall.conducted, hint: "Excluding holidays/cancelled" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Periods Attended", value: overall.attended, tone: "success" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Periods Missed", value: overall.missed, tone: overall.missed > 0 ? "warning" : "default" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl attenix-glass-card p-5 animate-fade-up", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-3", children: [
        /* @__PURE__ */ jsxs("h3", { className: "text-sm font-semibold", children: [
          "Today's Period Attendance (",
          dateStr,
          ")"
        ] }),
        /* @__PURE__ */ jsx(Link, { to: "/student/attendance/today", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Detailed view" })
      ] }),
      todaySessions.length === 0 && todaySlots.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 py-4", children: "No timetable classes found for today." }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5", children: (todaySessions.length > 0 ? todaySessions : todaySlots).map((item) => {
        const pNum = item.periodNumber;
        const rec = myRecords.find((r) => r.date === dateStr && r.periodNumber === pNum);
        const sess = todaySessions.find((s) => s.periodNumber === pNum);
        const status = sess?.submissionStatus === "cancelled" ? "CANCELLED" : rec?.status || "NM";
        const meta = STATUS_META[status];
        return /* @__PURE__ */ jsxs(
          "div",
          {
            className: `rounded-lg border p-2.5 ${meta.bg} ${meta.border}`,
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs font-semibold", children: [
                /* @__PURE__ */ jsxs("span", { children: [
                  "P",
                  pNum
                ] }),
                /* @__PURE__ */ jsx("span", { className: `font-mono ${meta.text}`, children: meta.short })
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium mt-1 truncate text-slate-800 dark:text-slate-100", children: item.subjectCode || item.subjectName || "Class" }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500 truncate", children: meta.label })
            ]
          },
          pNum
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-2 min-w-0 rounded-2xl attenix-glass-card p-4 sm:p-5 space-y-4 animate-fade-up", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Subject-wise Breakdown" }),
          /* @__PURE__ */ jsx(Link, { to: "/student/attendance/subject", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "All subjects" })
        ] }),
        subjectCards.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "No subjects available." }) : /* @__PURE__ */ jsx("div", { className: "h-56 w-full min-w-0", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(
          BarChart,
          {
            data: subjectCards.map((c) => ({
              code: c.subject.code,
              percentage: c.sum.percentage
            })),
            children: [
              /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#e2e8f0" }),
              /* @__PURE__ */ jsx(XAxis, { dataKey: "code", tick: { fontSize: 11 } }),
              /* @__PURE__ */ jsx(YAxis, { domain: [0, 100], tick: { fontSize: 11 } }),
              /* @__PURE__ */ jsx(Tooltip, {}),
              /* @__PURE__ */ jsx(Bar, { dataKey: "percentage", fill: "#0D9488", radius: [6, 6, 0, 0] })
            ]
          }
        ) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-2xl attenix-glass-card p-4 sm:p-5 space-y-3 animate-fade-up", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Recent Notices" }),
          /* @__PURE__ */ jsx(Link, { to: "/student/notifications", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "View all" })
        ] }),
        announcements.slice(0, 3).map((a) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold", children: a.title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5 line-clamp-2", children: a.body })
        ] }, a.id)),
        notifications.slice(0, 3).map((n) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-medium", children: n.title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: n.message })
        ] }, n.id)),
        announcements.length === 0 && notifications.length === 0 && /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "No new notifications." })
      ] })
    ] })
  ] });
}, "StudentDashboardPage");
const StudentAttendanceViewsPage = /* @__PURE__ */ __name(({ view }) => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").toLowerCase();
  const { student, studentId, sectionId } = useCurrentStudent();
  const {
    settings,
    subjects,
    periods,
    timetables,
    sessions,
    records,
    holidays,
    teacherDirectory,
    assignments,
    semesters
  } = useData();
  const { dateStr, dayOfWeek } = getISTDateParts();
  const [selectedMonth, setSelectedMonth] = useState(dateStr.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(dateStr);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const myRecords = useMemo(
    () => records.filter((r) => r.studentId === studentId).sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.periodNumber - a.periodNumber),
    [records, studentId]
  );
  const myOverall = useMemo(
    () => computeAttendanceSummary(myRecords, settings, sessionsById, holidaysSet),
    [myRecords, settings, sessionsById, holidaysSet]
  );
  if (view === "today" || view === "period") {
    const targetDate = view === "today" ? dateStr : selectedDate;
    const dayRecs = myRecords.filter((r) => r.date === targetDate).sort((a, b) => a.periodNumber - b.periodNumber);
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: view === "today" ? "Today's Attendance" : "Period-wise Attendance",
          subtitle: `Date: ${targetDate} \xB7 Student: ${student?.name || "\u2014"}`
        }
      ),
      view === "period" && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-w-xs", children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Select Date" }),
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
      dayRecs.length === 0 ? /* @__PURE__ */ jsx(
        EmptyState,
        {
          title: "No submitted periods for this date",
          description: "Once subject teachers submit their registers, your period statuses appear here immediately."
        }
      ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Total Attendance" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: dayRecs.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsxs("td", { className: "p-3 font-medium", children: [
            "Period ",
            r.periodNumber
          ] }),
          /* @__PURE__ */ jsxs("td", { className: "p-3", children: [
            r.subjectCode ? `${r.subjectCode} ` : "",
            r.subjectName
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200", children: myOverall.conducted > 0 ? `${myOverall.percentage}% (${myOverall.attended}/${myOverall.conducted})` : "\u2014" })
        ] }, r.id)) })
      ] }) })
    ] });
  }
  if (view === "daily") {
    const byDate = /* @__PURE__ */ new Map();
    myRecords.forEach((r) => {
      const list = byDate.get(r.date) || [];
      list.push(r);
      byDate.set(r.date, list);
    });
    const dates = Array.from(byDate.keys()).sort((a, b) => (b || "").localeCompare(a || ""));
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(PageHeader, { title: "Day-wise Consolidated Attendance", subtitle: "Daily period summary across the term." }),
      dates.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No daily records yet", description: "Your daily consolidated register will appear after attendance is submitted." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Periods" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Attended / Conducted" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Day %" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: dates.map((dt) => {
          const recs = byDate.get(dt) || [];
          const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
          return /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: dt }),
            /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: recs.slice().sort((a, b) => a.periodNumber - b.periodNumber).map((r) => /* @__PURE__ */ jsxs(
              "span",
              {
                className: `rounded border px-1.5 py-0.5 text-[11px] font-mono ${STATUS_META[r.status].bg} ${STATUS_META[r.status].text} ${STATUS_META[r.status].border}`,
                title: `${r.subjectName}: ${STATUS_META[r.status].label}`,
                children: [
                  "P",
                  r.periodNumber,
                  ":",
                  r.status
                ]
              },
              r.id
            )) }) }),
            /* @__PURE__ */ jsxs("td", { className: "p-3 text-right tabular-nums text-xs", children: [
              sum.attended,
              " / ",
              sum.conducted
            ] }),
            /* @__PURE__ */ jsxs("td", { className: "p-3 text-right tabular-nums font-semibold", children: [
              sum.percentage,
              "%"
            ] })
          ] }, dt);
        }) })
      ] }) })
    ] });
  }
  if (view === "subject" || view === "subjects" || view === "shortage") {
    const classSubjects = subjects.filter(
      (s) => (!student?.classId || s.classId === student.classId) && isStudentEnrolledInSubject(student, s) && (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
    );
    const list = classSubjects.length > 0 ? classSubjects : subjects.filter((s) => isStudentEnrolledInSubject(student, s));
    const rows = list.map((sub) => {
      const subRecs = myRecords.filter((r) => r.subjectId === sub.id);
      const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      const req = sub.minAttendancePercent || settings.minAttendancePercent;
      const calc = calculateAttendanceTarget({
        conducted: sum.conducted,
        attended: sum.attended,
        requiredPercentage: req,
        futureTotalClasses: 0,
        futureAttendedClasses: 0,
        provisional: sum.provisional
      });
      return { sub, sum, req, calc };
    }).filter((x) => view === "shortage" ? x.sum.conducted > 0 && x.sum.percentage < x.req : true);
    const title = view === "shortage" ? "Shortage Alerts" : view === "subjects" ? "My Enrolled Subjects" : "Subject-wise Attendance";
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(PageHeader, { title, subtitle: `Minimum attendance threshold: ${settings.minAttendancePercent}%` }),
      rows.length === 0 ? /* @__PURE__ */ jsx(
        EmptyState,
        {
          title: view === "shortage" ? "No subject shortages" : "No subjects found",
          description: view === "shortage" ? "All subjects with conducted classes meet your required attendance percentage." : "Subjects will appear once configured for your class."
        }
      ) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: rows.map(({ sub, sum, req, calc }) => {
        const short = sum.conducted > 0 && sum.percentage < req;
        return /* @__PURE__ */ jsxs(
          Link,
          {
            to: `/student/subjects/${sub.id}`,
            className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#0F294A] transition-colors block",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
                /* @__PURE__ */ jsx("span", { className: "font-mono text-xs text-slate-500", children: sub.code }),
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: `text-sm font-semibold tabular-nums ${sum.conducted === 0 ? "text-slate-500" : short ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`,
                    children: sum.conducted > 0 ? `${sum.percentage}%` : "Provisional"
                  }
                )
              ] }),
              /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold mt-1", children: sub.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [
                "Attended ",
                sum.attended,
                " / ",
                sum.conducted,
                " periods"
              ] }),
              /* @__PURE__ */ jsx("div", { className: "mt-3 h-2 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden", children: /* @__PURE__ */ jsx(
                "div",
                {
                  className: `h-full ${short ? "bg-red-600" : "bg-emerald-600"}`,
                  style: { width: `${Math.min(100, sum.percentage)}%` }
                }
              ) }),
              /* @__PURE__ */ jsx("p", { className: "mt-2.5 text-xs text-slate-500", children: calc.status === "safe" ? `Safe \xB7 Can miss up to ${calc.canSkip} classes` : calc.status === "shortage" ? `Attend next ${calc.additionalNeeded} classes to reach ${req}%` : "0 periods conducted yet" })
            ]
          },
          sub.id
        );
      }) })
    ] });
  }
  if (view === "subjectDetail") {
    const sub = subjects.find((s) => s.id === id);
    const subRecs = myRecords.filter((r) => r.subjectId === id);
    const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
    const req = sub?.minAttendancePercent || settings.minAttendancePercent;
    const calc = calculateAttendanceTarget({
      conducted: sum.conducted,
      attended: sum.attended,
      requiredPercentage: req,
      futureTotalClasses: 0,
      futureAttendedClasses: 0,
      provisional: sum.provisional
    });
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: sub ? `${sub.code} \xB7 ${sub.name}` : "Subject Attendance Details",
          subtitle: `Required: ${req}% \xB7 ${calc.status === "shortage" ? `Attend next ${calc.additionalNeeded} classes` : calc.status === "safe" ? `Safe margin: ${calc.canSkip} classes` : "Provisional (0 conducted)"}`,
          actions: /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/student/attendance/subject",
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium",
              children: [
                /* @__PURE__ */ jsx(ArrowLeft, { className: "w-3.5 h-3.5" }),
                " Back to Subjects"
              ]
            }
          )
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
        /* @__PURE__ */ jsx(StatCard, { label: "Attendance %", value: sum.conducted > 0 ? `${sum.percentage}%` : "\u2014" }),
        /* @__PURE__ */ jsx(StatCard, { label: "Conducted", value: sum.conducted }),
        /* @__PURE__ */ jsx(StatCard, { label: "Attended", value: sum.attended, tone: "success" }),
        /* @__PURE__ */ jsx(StatCard, { label: "Missed", value: sum.missed, tone: sum.missed > 0 ? "warning" : "default" })
      ] }),
      subRecs.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No classes recorded yet", description: "Period logs for this subject will appear after submission." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Total Attendance" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: subRecs.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: r.date }),
          /* @__PURE__ */ jsxs("td", { className: "p-3", children: [
            "Period ",
            r.periodNumber
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200", children: sum.conducted > 0 ? `${sum.percentage}% (${sum.attended}/${sum.conducted})` : "\u2014" })
        ] }, r.id)) })
      ] }) })
    ] });
  }
  if (view === "monthly" || view === "semester" || view === "history") {
    const filtered = myRecords.filter(
      (r) => view === "monthly" ? r.date.startsWith(selectedMonth) : true
    );
    const sum = computeAttendanceSummary(filtered, settings, sessionsById, holidaysSet);
    const title = view === "monthly" ? "Monthly Attendance Summary" : view === "semester" ? "Semester Attendance Summary" : "Complete Attendance History";
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title,
          subtitle: `${semesters.find((s) => s.isCurrent)?.name || "Academic Term"} \xB7 Overall: ${sum.percentage}%`
        }
      ),
      view === "monthly" && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-w-xs", children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Month" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "month",
            value: selectedMonth,
            onChange: (e) => setSelectedMonth(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
        /* @__PURE__ */ jsx(StatCard, { label: "Attendance %", value: sum.conducted > 0 ? `${sum.percentage}%` : "\u2014" }),
        /* @__PURE__ */ jsx(StatCard, { label: "Conducted", value: sum.conducted }),
        /* @__PURE__ */ jsx(StatCard, { label: "Attended", value: sum.attended, tone: "success" }),
        /* @__PURE__ */ jsx(StatCard, { label: "Late / OD / Leave", value: `${sum.late} / ${sum.onDuty} / ${sum.leave}` })
      ] }),
      filtered.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No records in range", description: "Attendance entries for this window will appear once submitted." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Total Attendance" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filtered.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: r.date }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 text-xs", children: [
            "P",
            r.periodNumber
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: r.subjectName }),
          /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200", children: sum.conducted > 0 ? `${sum.percentage}% (${sum.attended}/${sum.conducted})` : "\u2014" })
        ] }, r.id)) })
      ] }) })
    ] });
  }
  if (view === "schedule" || view === "timetable") {
    const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;
    const days = view === "schedule" ? [activeDay] : settings.workingDays || [1, 2, 3, 4, 5, 6];
    const activePeriods = periods.filter((p) => p.isActive && (p.type === "class" || p.type === "lab")).sort((a, b) => a.periodNumber - b.periodNumber);
    const secSlots = timetables.filter((t) => t.sectionId === sectionId && t.isActive);
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: view === "schedule" ? "Today's Class Schedule" : "Weekly Class Timetable",
          subtitle: `Section timetable (${DAY_NAMES[activeDay]})`
        }
      ),
      secSlots.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "Timetable not configured", description: "Your section timetable has not been published yet." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Day" }),
          activePeriods.map((p) => /* @__PURE__ */ jsxs("th", { className: "p-3 text-center min-w-[120px]", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              "P",
              p.periodNumber
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-[10px] font-normal text-slate-500", children: [
              p.startTime,
              "\u2013",
              p.endTime
            ] })
          ] }, p.periodNumber))
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: days.map((d) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-semibold", children: DAY_NAMES[d] }),
          activePeriods.map((p) => {
            const slot = secSlots.find((s) => s.dayOfWeek === d && s.periodNumber === p.periodNumber);
            return /* @__PURE__ */ jsx("td", { className: "p-2.5 text-center", children: slot ? /* @__PURE__ */ jsxs("div", { className: "rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2", children: [
              /* @__PURE__ */ jsx("p", { className: "font-semibold truncate", children: slot.subjectCode || slot.subjectName }),
              /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500 truncate", children: slot.teacherName || "Faculty" }),
              slot.room && /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-400", children: slot.room })
            ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-300 dark:text-slate-700", children: "\u2014" }) }, p.periodNumber);
          })
        ] }, d)) })
      ] }) })
    ] });
  }
  const sectionAssignments = assignments.filter((a) => !sectionId || a.sectionId === sectionId);
  const teacherIdsInSec = new Set(sectionAssignments.map((a) => a.teacherId));
  const visibleTeachers = teacherIdsInSec.size > 0 ? teacherDirectory.filter((t) => teacherIdsInSec.has(t.id)) : teacherDirectory;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Subject Teachers Directory", subtitle: "Faculty assigned to your class and subjects." }),
    visibleTeachers.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No faculty records available", description: "Faculty directory entries appear after teacher assignments." }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: visibleTeachers.map((t) => {
      const subs = Array.from(
        new Set(
          sectionAssignments.filter((a) => a.teacherId === t.id).map((a) => a.subjectName || a.subjectCode || a.subjectId)
        )
      );
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
              /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-lg bg-[#0F294A] text-white flex items-center justify-center font-semibold", children: /* @__PURE__ */ jsx(GraduationCap, { className: "w-5 h-5" }) }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: t.name }),
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                  t.designation || "Faculty",
                  " \xB7 ",
                  t.employeeId
                ] })
              ] })
            ] }),
            subs.length > 0 && /* @__PURE__ */ jsxs("p", { className: "mt-3 text-xs text-slate-600 dark:text-slate-400", children: [
              "Subjects: ",
              subs.join(", ")
            ] })
          ]
        },
        t.id
      );
    }) })
  ] });
}, "StudentAttendanceViewsPage");
const StudentCalendarPage = /* @__PURE__ */ __name(() => {
  const { studentId } = useCurrentStudent();
  const { records, holidays, settings } = useData();
  const { dateStr } = getISTDateParts();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = dateStr.split("-").map(Number);
    return { year: y, month: m - 1 };
  });
  const [selectedDay, setSelectedDay] = useState(dateStr);
  const myRecords = useMemo(() => records.filter((r) => r.studentId === studentId), [records, studentId]);
  const holidayByDate = useMemo(() => new Map(holidays.map((h) => [h.date, h])), [holidays]);
  const monthTitle = new Date(cursor.year, cursor.month, 1).toLocaleString("en-IN", {
    month: "long",
    year: "numeric"
  });
  const firstDayOffset = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];
  const shiftMonth = /* @__PURE__ */ __name((delta) => {
    const d = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  }, "shiftMonth");
  const selectedRecs = myRecords.filter((r) => r.date === selectedDay).sort((a, b) => a.periodNumber - b.periodNumber);
  const selectedHoliday = holidayByDate.get(selectedDay);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Attendance Calendar",
        subtitle: "Click any day to inspect period-by-period attendance or holiday details.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => shiftMonth(-1),
              className: "p-2 rounded-lg border border-slate-200 dark:border-slate-700",
              "aria-label": "Previous month",
              children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-semibold min-w-[130px] text-center", children: monthTitle }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => shiftMonth(1),
              className: "p-2 rounded-lg border border-slate-200 dark:border-slate-700",
              "aria-label": "Next month",
              children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-2 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4", children: [
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] sm:text-xs font-semibold text-slate-500 mb-2", children: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => /* @__PURE__ */ jsx("div", { className: "py-1", children: d }, d)) }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 sm:gap-1.5", children: cells.map((dayNum, idx) => {
          if (!dayNum) return /* @__PURE__ */ jsx("div", { className: "h-11 sm:h-14" }, `empty-${idx}`);
          const dayStr = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
          const recs = myRecords.filter((r) => r.date === dayStr);
          const holiday = holidayByDate.get(dayStr);
          const dow = new Date(cursor.year, cursor.month, dayNum).getDay() || 7;
          const isNonWorking = !settings.workingDays.includes(dow);
          let bg = "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700";
          if (holiday) {
            bg = "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300";
          } else if (recs.length > 0) {
            const abs = recs.filter((r) => r.status === "A" || r.status === "LV" || r.status === "Sus").length;
            if (abs === 0) {
              bg = "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300";
            } else if (abs === recs.length) {
              bg = "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300";
            } else {
              bg = "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300";
            }
          } else if (isNonWorking) {
            bg = "bg-slate-100/70 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400";
          }
          return /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setSelectedDay(dayStr),
              className: `h-11 sm:h-14 min-w-0 rounded-lg border p-1 sm:p-1.5 flex flex-col justify-between text-left transition-all ${bg} ${selectedDay === dayStr ? "ring-2 ring-[#0F294A]" : ""}`,
              children: [
                /* @__PURE__ */ jsx("span", { className: "text-[11px] sm:text-xs font-semibold tabular-nums", children: dayNum }),
                /* @__PURE__ */ jsx("span", { className: "text-[9px] sm:text-[10px] truncate w-full", children: holiday ? "Hol" : recs.length > 0 ? `${recs.length}P` : isNonWorking ? "Off" : "\u2014" })
              ]
            },
            dayStr
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-2xl attenix-glass-card p-4 sm:p-5 space-y-3 animate-fade-up", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-sm font-semibold", children: [
          /* @__PURE__ */ jsx(CalendarIcon, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("span", { children: selectedDay })
        ] }),
        selectedHoliday ? /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-3 text-xs text-blue-800 dark:text-blue-200", children: [
          /* @__PURE__ */ jsx("p", { className: "font-semibold", children: selectedHoliday.title }),
          /* @__PURE__ */ jsx("p", { className: "mt-1", children: selectedHoliday.description || "Institutional holiday" })
        ] }) : selectedRecs.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "No attendance periods recorded on this date." }) : /* @__PURE__ */ jsx("div", { className: "space-y-2", children: selectedRecs.map((r) => /* @__PURE__ */ jsxs(
          "div",
          {
            className: "flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 p-2.5 text-xs",
            children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsxs("p", { className: "font-medium", children: [
                  "P",
                  r.periodNumber,
                  " \xB7 ",
                  r.subjectName
                ] }),
                r.remarks && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: r.remarks })
              ] }),
              /* @__PURE__ */ jsx(StatusLabel, { status: r.status })
            ]
          },
          r.id
        )) })
      ] })
    ] })
  ] });
}, "StudentCalendarPage");
const StudentCalculatorPage = /* @__PURE__ */ __name(() => {
  const { studentId } = useCurrentStudent();
  const { settings, subjects, records, sessions, holidays } = useData();
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const myRecords = useMemo(() => records.filter((r) => r.studentId === studentId), [records, studentId]);
  const [sourceMode, setSourceMode] = useState("overall");
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || "");
  const [customConducted, setCustomConducted] = useState(40);
  const [customAttended, setCustomAttended] = useState(28);
  const [requiredPercent, setRequiredPercent] = useState(settings.minAttendancePercent || 75);
  const [futureTotal, setFutureTotal] = useState(10);
  const [futureAttended, setFutureAttended] = useState(10);
  const liveSummary = useMemo(() => {
    const filtered = sourceMode === "subject" ? myRecords.filter((r) => r.subjectId === selectedSubjectId) : myRecords;
    return computeAttendanceSummary(filtered, settings, sessionsById, holidaysSet);
  }, [sourceMode, myRecords, selectedSubjectId, settings, sessionsById, holidaysSet]);
  const conducted = sourceMode === "custom" ? customConducted : liveSummary.conducted;
  const attended = sourceMode === "custom" ? customAttended : liveSummary.attended;
  const result = useMemo(
    () => calculateAttendanceTarget({
      conducted,
      attended,
      requiredPercentage: requiredPercent,
      futureTotalClasses: futureTotal,
      futureAttendedClasses: futureAttended,
      provisional: sourceMode !== "custom" && liveSummary.provisional
    }),
    [conducted, attended, requiredPercent, futureTotal, futureAttended, sourceMode, liveSummary.provisional]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Attendance Eligibility Calculator",
        subtitle: "Simulate upcoming classes, calculate safe leave margins, or plan recovery to meet threshold requirements."
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Input Data & Target" }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: [
          ["overall", "My Overall Data"],
          ["subject", "Specific Subject"],
          ["custom", "Custom What-If"]
        ].map(([m, label]) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setSourceMode(m),
            className: `rounded-lg px-3 py-1.5 text-xs font-medium border ${sourceMode === m ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700"}`,
            children: label
          },
          m
        )) }),
        sourceMode === "subject" && /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Subject" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              value: selectedSubjectId,
              onChange: (e) => setSelectedSubjectId(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
              children: subjects.map((s) => /* @__PURE__ */ jsxs("option", { value: s.id, children: [
                s.code,
                " \u2014 ",
                s.name
              ] }, s.id))
            }
          )
        ] }),
        sourceMode === "custom" ? /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Conducted Periods" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 0,
                value: customConducted,
                onChange: (e) => setCustomConducted(Math.max(0, Number(e.target.value) || 0)),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Attended Periods" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 0,
                max: customConducted,
                value: customAttended,
                onChange: (e) => setCustomAttended(Math.min(customConducted, Math.max(0, Number(e.target.value) || 0))),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              }
            )
          ] })
        ] }) : /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs flex justify-between", children: [
          /* @__PURE__ */ jsxs("span", { children: [
            "Live Recorded: ",
            conducted,
            " conducted \xB7 ",
            attended,
            " attended"
          ] }),
          result.provisional && /* @__PURE__ */ jsx("span", { className: "text-amber-600 font-medium", children: "Provisional" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: [
            "Target Attendance Threshold (",
            requiredPercent,
            "%)"
          ] }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "range",
              min: 50,
              max: 100,
              value: requiredPercent,
              onChange: (e) => setRequiredPercent(Number(e.target.value)),
              className: "w-full"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Upcoming Periods" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 0,
                value: futureTotal,
                onChange: (e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setFutureTotal(val);
                  if (futureAttended > val) setFutureAttended(val);
                },
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Plan to Attend" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 0,
                max: futureTotal,
                value: futureAttended,
                onChange: (e) => setFutureAttended(Math.min(futureTotal, Math.max(0, Number(e.target.value) || 0))),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              }
            )
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Calculated Result & Projection" }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-4", children: [
          /* @__PURE__ */ jsx(
            StatCard,
            {
              label: "Current Percentage",
              value: `${result.currentPercentage}%`,
              tone: result.status === "safe" ? "success" : result.status === "shortage" ? "danger" : "warning"
            }
          ),
          /* @__PURE__ */ jsx(
            StatCard,
            {
              label: "Projected Percentage",
              value: `${result.projectedPercentage}%`,
              hint: `After ${futureAttended}/${futureTotal} upcoming`,
              tone: result.projectedPercentage >= requiredPercent ? "success" : "warning"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-4 text-sm space-y-2", children: [
          result.status === "provisional_zero" && /* @__PURE__ */ jsxs("p", { className: "flex items-start gap-2 text-slate-700 dark:text-slate-200", children: [
            /* @__PURE__ */ jsx(Clock, { className: "w-4 h-4 mt-0.5 shrink-0 text-amber-600" }),
            /* @__PURE__ */ jsxs("span", { children: [
              /* @__PURE__ */ jsx("strong", { children: "Provisional (0 conducted periods):" }),
              " No classes have been conducted yet. Attend your initial sessions to establish a baseline."
            ] })
          ] }),
          result.status === "safe" && /* @__PURE__ */ jsxs("p", { className: "text-emerald-700 dark:text-emerald-400 font-medium", children: [
            "Eligible: You meet ",
            requiredPercent,
            "% and can safely miss up to",
            " ",
            /* @__PURE__ */ jsx("strong", { className: "tabular-nums", children: result.canSkip }),
            " consecutive upcoming period(s) without falling below ",
            requiredPercent,
            "%."
          ] }),
          result.status === "shortage" && /* @__PURE__ */ jsxs("p", { className: "text-red-700 dark:text-red-400 font-medium", children: [
            "Recovery Required: You must attend the next",
            " ",
            /* @__PURE__ */ jsx("strong", { className: "tabular-nums", children: result.additionalNeeded }),
            " consecutive period(s) without absence to reach ",
            requiredPercent,
            "%."
          ] }),
          result.status === "unreachable" && /* @__PURE__ */ jsxs("p", { className: "text-amber-700 dark:text-amber-400 font-medium", children: [
            "Target Unreachable: Because ",
            conducted - attended,
            " period(s) were already missed, a 100% cumulative target is mathematically unreachable."
          ] })
        ] })
      ] })
    ] })
  ] });
}, "StudentCalculatorPage");
export {
  StudentAttendanceViewsPage,
  StudentCalculatorPage,
  StudentCalendarPage,
  StudentDashboardPage
};
