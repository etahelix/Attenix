var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  RotateCcw,
  Save,
  Search,
  Send,
  Users
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  detectCurrentPeriod,
  detectNextPeriod,
  filterRosterForAttendanceSlot,
  getISTDateParts,
  isElectronicsProductDesignSubject
} from "../../lib/attendanceMath";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META
} from "../../components/UI";
import { SrecCampusPhoto, SrecLetterheadBanner } from "../../components/BrandAssets";
const DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MARK_STATUSES = ["P", "A", "OD", "Sus"];
function getDayOfWeekFromDateStr(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 1;
  return getISTDateParts(new Date(Date.UTC(y, m - 1, d, 6, 0, 0))).dayOfWeek;
}
__name(getDayOfWeekFromDateStr, "getDayOfWeekFromDateStr");
function shiftDateStr(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 6, 0, 0));
  return getISTDateParts(dt).dateStr;
}
__name(shiftDateStr, "shiftDateStr");
function resolveTeacherSessionsForDate(params) {
  const {
    dateStr,
    teacher,
    teacherId,
    sessions,
    timetables,
    assignments,
    overrides,
    substitutions,
    students,
    holidays,
    workingDays
  } = params;
  const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
  const holiday = holidays.find((h) => h.date === dateStr);
  const activeWorkingDays = workingDays?.length ? workingDays : [1, 2, 3, 4, 5];
  const isNonWorkingDay = !activeWorkingDays.includes(dayOfWeek) && !sessions.some((s) => s.date === dateStr);
  if (!teacherId) {
    return { dayOfWeek, holiday, isNonWorkingDay, daySessions: [] };
  }
  const byKey = /* @__PURE__ */ new Map();
  sessions.filter(
    (s) => s.date === dateStr && (s.teacherId === teacherId || s.coTeacherIds?.includes(teacherId) || s.substituteTeacherId === teacherId)
  ).forEach((s) => {
    byKey.set(`${s.sectionId}_p${s.periodNumber}`, s);
  });
  if (holiday) {
    return {
      dayOfWeek,
      holiday,
      isNonWorkingDay: true,
      daySessions: Array.from(byKey.values()).sort((a, b) => a.periodNumber - b.periodNumber)
    };
  }
  const candidateSlots = [];
  timetables.filter(
    (t) => t.isActive && t.dayOfWeek === dayOfWeek && t.subjectId && t.slotType !== "break" && t.slotType !== "lunch" && t.slotType !== "free" && (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
  ).forEach((t) => {
    candidateSlots.push({
      sectionId: t.sectionId,
      classId: t.classId,
      departmentId: t.departmentId || "dept_eee",
      periodNumber: t.periodNumber,
      subjectId: t.subjectId || "",
      subjectCode: t.subjectCode || "",
      subjectName: t.subjectName || "Subject",
      primaryTeacherId: t.teacherId || teacherId,
      teacherName: t.teacherName || teacher?.name || "Faculty",
      coTeacherIds: t.coTeacherIds || []
    });
  });
  assignments.filter((a) => a.isActive && a.dayOfWeek === dayOfWeek && a.teacherId === teacherId).forEach((a) => {
    if (candidateSlots.some((c) => c.sectionId === a.sectionId && c.periodNumber === a.periodNumber)) {
      return;
    }
    candidateSlots.push({
      sectionId: a.sectionId,
      classId: a.classId,
      departmentId: a.departmentId || "dept_eee",
      periodNumber: a.periodNumber,
      subjectId: a.subjectId,
      subjectCode: a.subjectCode || "",
      subjectName: a.subjectName || "Subject",
      primaryTeacherId: teacherId,
      teacherName: a.teacherName || teacher?.name || "Faculty",
      coTeacherIds: []
    });
  });
  candidateSlots.forEach((slot) => {
    const mapKey = `${slot.sectionId}_p${slot.periodNumber}`;
    if (byKey.has(mapKey)) return;
    const override = overrides.find(
      (o) => o.date === dateStr && o.sectionId === slot.sectionId && o.periodNumber === slot.periodNumber
    );
    const sub = substitutions.find(
      (s) => s.date === dateStr && s.sectionId === slot.sectionId && s.periodNumber === slot.periodNumber && s.status === "assigned"
    );
    const baseId = `${dateStr}_${slot.sectionId}_p${slot.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const secStudentsCount = students.filter((st) => st.sectionId === slot.sectionId && st.isActive).length;
    byKey.set(mapKey, {
      id: baseId,
      date: dateStr,
      periodNumber: slot.periodNumber,
      subjectId: override?.subjectId || slot.subjectId,
      subjectCode: slot.subjectCode,
      subjectName: slot.subjectName,
      teacherId: override?.teacherId || slot.primaryTeacherId,
      teacherName: slot.teacherName,
      coTeacherIds: slot.coTeacherIds,
      substituteTeacherId: sub?.substituteTeacherId || "",
      classId: slot.classId,
      sectionId: slot.sectionId,
      departmentId: slot.departmentId,
      submissionStatus: override?.overrideType === "cancelled" ? "cancelled" : "pending",
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      onDutyCount: 0,
      leaveCount: 0,
      suspendedCount: 0,
      totalStudents: secStudentsCount
    });
  });
  substitutions.filter((s) => s.date === dateStr && s.substituteTeacherId === teacherId && s.status === "assigned").forEach((sub) => {
    const mapKey = `${sub.sectionId}_p${sub.periodNumber}`;
    if (byKey.has(mapKey)) return;
    const tt = timetables.find(
      (t) => t.isActive && t.sectionId === sub.sectionId && t.dayOfWeek === dayOfWeek && t.periodNumber === sub.periodNumber
    );
    if (!tt || !tt.subjectId) return;
    const baseId = `${dateStr}_${sub.sectionId}_p${sub.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const secStudentsCount = students.filter((st) => st.sectionId === sub.sectionId && st.isActive).length;
    byKey.set(mapKey, {
      id: baseId,
      date: dateStr,
      periodNumber: sub.periodNumber,
      subjectId: tt.subjectId,
      subjectCode: tt.subjectCode || "",
      subjectName: tt.subjectName || "Subject",
      teacherId: tt.teacherId || teacherId,
      teacherName: tt.teacherName || teacher?.name || "Faculty",
      coTeacherIds: tt.coTeacherIds || [],
      substituteTeacherId: teacherId,
      classId: tt.classId,
      sectionId: sub.sectionId,
      departmentId: tt.departmentId || "dept_eee",
      submissionStatus: "pending",
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      onDutyCount: 0,
      leaveCount: 0,
      suspendedCount: 0,
      totalStudents: secStudentsCount
    });
  });
  return {
    dayOfWeek,
    holiday,
    isNonWorkingDay,
    daySessions: Array.from(byKey.values()).sort(
      (a, b) => a.periodNumber - b.periodNumber || (a.sectionId || "").localeCompare(b.sectionId || "")
    )
  };
}
__name(resolveTeacherSessionsForDate, "resolveTeacherSessionsForDate");
function useCurrentTeacher() {
  const { effectiveTeacherId, isRealAdmin, profile } = useAuth();
  const { teachers } = useData();
  const teacher = useMemo(() => {
    if (effectiveTeacherId) return teachers.find((t) => t.id === effectiveTeacherId) || null;
    if (isRealAdmin && teachers.length > 0) return teachers[0];
    return null;
  }, [effectiveTeacherId, teachers, isRealAdmin]);
  return {
    teacher,
    teacherId: teacher?.id || effectiveTeacherId || "",
    profile
  };
}
__name(useCurrentTeacher, "useCurrentTeacher");
const TeacherDashboardPage = /* @__PURE__ */ __name(() => {
  const { teacher, teacherId } = useCurrentTeacher();
  const {
    periods,
    sessions,
    timetables,
    sections,
    subjects,
    substitutions,
    overrides,
    students,
    holidays,
    settings,
    notifications,
    announcements,
    assignments
  } = useData();
  const [now, setNow] = useState(() => /* @__PURE__ */ new Date());
  const [manualDate, setManualDate] = useState(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(/* @__PURE__ */ new Date()), 3e4);
    return () => clearInterval(timer);
  }, []);
  const ist = useMemo(() => getISTDateParts(now), [now]);
  const selectedDate = manualDate || ist.dateStr;
  const isTodaySelected = selectedDate === ist.dateStr;
  const currentPeriod = useMemo(() => detectCurrentPeriod(periods, now), [periods, now]);
  const nextPeriod = useMemo(() => detectNextPeriod(periods, now), [periods, now]);
  const { dayOfWeek: selectedDayOfWeek, holiday: selectedHoliday, daySessions: myTodaySessions } = useMemo(
    () => resolveTeacherSessionsForDate({
      dateStr: selectedDate,
      teacher,
      teacherId,
      sessions,
      timetables,
      assignments,
      overrides,
      substitutions,
      students,
      holidays,
      workingDays: settings.workingDays
    }),
    [selectedDate, teacher, teacherId, sessions, timetables, assignments, overrides, substitutions, students, holidays, settings.workingDays]
  );
  const activeSession = useMemo(() => {
    if (currentPeriod) {
      const match = myTodaySessions.find((s) => s.periodNumber === currentPeriod.periodNumber);
      if (match) return match;
    }
    if (nextPeriod) {
      const upcomingMatch = myTodaySessions.find((s) => s.periodNumber === nextPeriod.periodNumber);
      if (upcomingMatch) return upcomingMatch;
    }
    return myTodaySessions.find((s) => s.submissionStatus !== "submitted" && s.submissionStatus !== "cancelled") || myTodaySessions[0] || null;
  }, [currentPeriod, nextPeriod, myTodaySessions]);
  const myDraftOrPending = useMemo(
    () => sessions.filter(
      (s) => (s.teacherId === teacherId || s.coTeacherIds?.includes(teacherId) || s.substituteTeacherId === teacherId) && (s.submissionStatus === "pending" || s.submissionStatus === "draft")
    ),
    [sessions, teacherId]
  );
  const mySubmittedToday = myTodaySessions.filter((s) => s.submissionStatus === "submitted").length;
  const mySubjectsCount = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    timetables.filter((t) => (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId)) && t.subjectId).forEach((t) => set.add(t.subjectId));
    assignments.filter((a) => a.isActive && a.teacherId === teacherId && a.subjectId).forEach((a) => set.add(a.subjectId));
    return set.size;
  }, [timetables, assignments, teacherId]);
  const mySubCount = substitutions.filter(
    (s) => s.substituteTeacherId === teacherId && s.status === "assigned"
  ).length;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, {}),
    /* @__PURE__ */ jsxs("div", { className: "rounded-2xl attenix-glass-card overflow-hidden grid md:grid-cols-12 animate-fade-up", children: [
      /* @__PURE__ */ jsx("div", { className: "md:col-span-4 min-w-0 h-32 md:h-auto", children: /* @__PURE__ */ jsx(SrecCampusPhoto, { className: "w-full h-full object-cover" }) }),
      /* @__PURE__ */ jsxs("div", { className: "md:col-span-8 min-w-0 p-4 sm:p-5 flex flex-col justify-center gap-1.5", children: [
        /* @__PURE__ */ jsx("span", { className: "inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#0F294A] to-teal-600 text-white", children: "Faculty Portal \xB7 SREC EEE" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-[#0F294A] dark:text-cyan-200", children: "Sri Ramakrishna Engineering College \xB7 Faculty Workspace" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 dark:text-slate-300 leading-relaxed", children: "Mark period-wise P / A / OD / Sus attendance registers synced to your staff timetable, track cumulative percentages, and export reports." })
      ] })
    ] }),
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: teacher ? `Faculty Portal \xB7 ${teacher.name}` : "Faculty Portal",
        subtitle: `${ist.displayDateTime} \xB7 ${DAY_NAMES[ist.dayOfWeek] || "Academic Day"}${currentPeriod ? ` \xB7 Live Period ${currentPeriod.periodNumber} (${currentPeriod.startTime}\u2013${currentPeriod.endTime})` : ""}`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/teacher/attendance/register",
              className: "inline-flex items-center gap-2 rounded-full attenix-glass-card px-4 py-2 text-xs font-semibold hover:scale-[1.02] transition-transform whitespace-nowrap",
              children: "Mark Attendance Register"
            }
          ),
          activeSession && /* @__PURE__ */ jsxs(
            Link,
            {
              to: `/teacher/attendance/mark/${activeSession.id}`,
              className: "inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0F294A] via-blue-700 to-teal-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-md hover:shadow-lg hover:scale-[1.02] transition-all whitespace-nowrap",
              children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4" }),
                "Mark Period ",
                activeSession.periodNumber,
                " Attendance"
              ]
            }
          )
        ] })
      }
    ),
    !teacherId && /* @__PURE__ */ jsx("div", { className: "rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200", children: "Your user account is not yet linked to a Faculty profile. Ask your Administrator in User Management to assign your Teacher ID." }),
    /* @__PURE__ */ jsx("div", { className: "rounded-2xl attenix-glass-card p-5 animate-fade-up", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs font-medium text-slate-500 uppercase tracking-wide", children: currentPeriod ? `Active Period ${currentPeriod.periodNumber}` : nextPeriod ? `Upcoming Period ${nextPeriod.periodNumber}` : "Today's Teaching Focus" }),
        activeSession ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs("h2", { className: "mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100", children: [
            activeSession.subjectCode ? `${activeSession.subjectCode} \xB7 ` : "",
            activeSession.subjectName
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "mt-1 text-sm text-slate-600 dark:text-slate-400", children: [
            "Section: ",
            sections.find((s) => s.id === activeSession.sectionId)?.name || activeSession.sectionId,
            " \xB7 Period",
            " ",
            activeSession.periodNumber,
            " \xB7 Status:",
            " ",
            /* @__PURE__ */ jsx("span", { className: "font-medium capitalize", children: activeSession.submissionStatus })
          ] })
        ] }) : /* @__PURE__ */ jsx("p", { className: "mt-1 text-sm text-slate-600 dark:text-slate-400", children: selectedHoliday ? `${selectedDate} (${DAY_NAMES[selectedDayOfWeek]}) is marked as a holiday: ${selectedHoliday.title}.` : `No classes scheduled in your timetable for ${selectedDate} (${DAY_NAMES[selectedDayOfWeek] || "Day"}).` })
      ] }),
      activeSession && /* @__PURE__ */ jsx(
        Link,
        {
          to: `/teacher/attendance/mark/${activeSession.id}`,
          className: "inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white shrink-0",
          children: activeSession.submissionStatus === "submitted" ? "Review / Edit Register" : "Open Attendance Register"
        }
      )
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Today's Periods", value: myTodaySessions.length, hint: `${mySubmittedToday} submitted` }),
      /* @__PURE__ */ jsx(
        StatCard,
        {
          label: "Pending & Drafts",
          value: myDraftOrPending.length,
          tone: myDraftOrPending.length > 0 ? "warning" : "success"
        }
      ),
      /* @__PURE__ */ jsx(StatCard, { label: "Assigned Subjects", value: mySubjectsCount, hint: `${subjects.length} institution courses` }),
      /* @__PURE__ */ jsx(StatCard, { label: "Substitute Duties", value: mySubCount, hint: "Assigned cover classes" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-2 min-w-0 rounded-2xl attenix-glass-card p-4 sm:p-5 animate-fade-up", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 mb-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("h3", { className: "text-sm font-semibold", children: [
              isTodaySelected ? "Today's Teaching Schedule" : "Teaching Schedule",
              " (",
              selectedDate,
              " \xB7 ",
              DAY_NAMES[selectedDayOfWeek],
              ")"
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Auto-synced with calendar date & weekly timetable" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                "aria-label": "Select schedule date",
                value: selectedDate,
                onChange: (e) => setManualDate(e.target.value || null),
                className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs"
              }
            ),
            !isTodaySelected && /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setManualDate(null),
                className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
                children: "Today"
              }
            ),
            /* @__PURE__ */ jsx(Link, { to: "/teacher/schedule", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Full schedule" })
          ] })
        ] }),
        myTodaySessions.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-500 py-6 text-center", children: "No scheduled periods today." }) : /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: myTodaySessions.map((sess) => {
          const pSlot = periods.find((p) => p.periodNumber === sess.periodNumber);
          const sec = sections.find((s) => s.id === sess.sectionId);
          return /* @__PURE__ */ jsxs("div", { className: "py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("p", { className: "text-sm font-medium", children: [
                "Period ",
                sess.periodNumber,
                " \xB7 ",
                sess.subjectCode ? `${sess.subjectCode} ` : "",
                sess.subjectName
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                sec?.name || sess.sectionId,
                pSlot ? ` \xB7 ${pSlot.startTime}\u2013${pSlot.endTime}` : "",
                " \xB7 ",
                /* @__PURE__ */ jsx("span", { className: "capitalize", children: sess.submissionStatus })
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              Link,
              {
                to: `/teacher/attendance/mark/${sess.id}`,
                className: `inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium ${sess.submissionStatus === "submitted" ? "border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800" : "bg-[#0F294A] text-white hover:bg-[#173B69]"}`,
                children: sess.submissionStatus === "submitted" ? "Submitted (Edit)" : "Mark Attendance"
              }
            )
          ] }, sess.id);
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Institutional Notices" }),
          /* @__PURE__ */ jsx(Link, { to: "/teacher/reports", className: "text-xs text-[#0F294A] dark:text-blue-400 hover:underline", children: "Reports" })
        ] }),
        announcements.slice(0, 3).map((a) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold", children: a.title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-1 line-clamp-2", children: a.body })
        ] }, a.id)),
        notifications.slice(0, 3).map((n) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-medium", children: n.title }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: n.message })
        ] }, n.id)),
        announcements.length === 0 && notifications.length === 0 && /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "No recent notifications or announcements." })
      ] })
    ] })
  ] });
}, "TeacherDashboardPage");
const TeacherSchedulePage = /* @__PURE__ */ __name(() => {
  const { teacher, teacherId } = useCurrentTeacher();
  const { sessions, periods, sections, timetables, assignments, overrides, substitutions, students, holidays, settings } = useData();
  const ist = getISTDateParts();
  const [selectedDate, setSelectedDate] = useState(ist.dateStr);
  const { dayOfWeek, holiday, daySessions: todaySessions } = useMemo(
    () => resolveTeacherSessionsForDate({
      dateStr: selectedDate,
      teacher,
      teacherId,
      sessions,
      timetables,
      assignments,
      overrides,
      substitutions,
      students,
      holidays,
      workingDays: settings.workingDays
    }),
    [selectedDate, teacher, teacherId, sessions, timetables, assignments, overrides, substitutions, students, holidays, settings.workingDays]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Teaching Schedule by Date & Day",
        subtitle: `${selectedDate} \xB7 ${DAY_NAMES[dayOfWeek] || "Academic Day"} \u2014 Automatically synced with weekly timetable`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedDate((d) => shiftDateStr(d, -1)),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Prev Day"
            }
          ),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              "aria-label": "Select schedule date",
              value: selectedDate,
              onChange: (e) => setSelectedDate(e.target.value || ist.dateStr),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedDate((d) => shiftDateStr(d, 1)),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Next Day"
            }
          ),
          selectedDate !== ist.dateStr && /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setSelectedDate(ist.dateStr),
              className: "rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]",
              children: "Today"
            }
          )
        ] })
      }
    ),
    todaySessions.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: holiday ? `Holiday: ${holiday.title}` : `No classes scheduled on ${DAY_NAMES[dayOfWeek] || selectedDate}`,
        description: holiday ? `${selectedDate} is marked as an institutional holiday.` : "Pick another weekday date above or check your Weekly Timetable."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: todaySessions.map((sess) => {
      const p = periods.find((x) => x.periodNumber === sess.periodNumber);
      const sec = sections.find((s) => s.id === sess.sectionId);
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4",
          children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
                "Period ",
                sess.periodNumber,
                " ",
                p ? `\xB7 ${p.startTime}\u2013${p.endTime}` : ""
              ] }),
              /* @__PURE__ */ jsxs("h3", { className: "text-base font-semibold mt-1", children: [
                sess.subjectCode ? `${sess.subjectCode} ` : "",
                sess.subjectName
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [
                sec?.name || sess.sectionId,
                " \xB7 Status: ",
                /* @__PURE__ */ jsx("span", { className: "capitalize font-medium", children: sess.submissionStatus })
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              Link,
              {
                to: `/teacher/attendance/mark/${sess.id}`,
                className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] whitespace-nowrap",
                children: sess.submissionStatus === "submitted" ? "Edit" : "Mark Attendance"
              }
            )
          ]
        },
        sess.id
      );
    }) })
  ] });
}, "TeacherSchedulePage");
const TeacherTimetablePage = /* @__PURE__ */ __name(() => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, assignments, periods, sections, settings } = useData();
  const ist = getISTDateParts();
  const currentPeriod = detectCurrentPeriod(periods);
  const days = settings.workingDays?.length ? settings.workingDays : [1, 2, 3, 4, 5, 6];
  const activePeriods = periods.filter((p) => p.isActive && (p.type === "class" || p.type === "lab")).sort((a, b) => a.periodNumber - b.periodNumber);
  const mySlots = useMemo(() => {
    const merged = /* @__PURE__ */ new Map();
    timetables.filter((t) => t.isActive && (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))).forEach((t) => merged.set(`${t.sectionId}_d${t.dayOfWeek}_p${t.periodNumber}`, t));
    assignments.filter((a) => a.isActive && a.teacherId === teacherId).forEach((a) => {
      const key = `${a.sectionId}_d${a.dayOfWeek}_p${a.periodNumber}`;
      if (!merged.has(key)) {
        merged.set(key, {
          id: a.id,
          sectionId: a.sectionId,
          classId: a.classId,
          departmentId: a.departmentId,
          dayOfWeek: a.dayOfWeek,
          periodNumber: a.periodNumber,
          subjectId: a.subjectId,
          subjectCode: a.subjectCode,
          subjectName: a.subjectName,
          teacherId: a.teacherId,
          teacherName: a.teacherName,
          slotType: "regular",
          startTime: a.startTime,
          endTime: a.endTime,
          isActive: true
        });
      }
    });
    return Array.from(merged.values());
  }, [timetables, assignments, teacherId]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Weekly Teaching Timetable",
        subtitle: `Today: ${ist.dateStr} (${DAY_NAMES[ist.dayOfWeek] || "Day"})${currentPeriod ? ` \xB7 Live Period ${currentPeriod.periodNumber}` : ""}`
      }
    ),
    mySlots.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No timetable slots assigned", description: "Your weekly timetable has not been configured yet." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3 font-semibold", children: "Day" }),
        activePeriods.map((p) => {
          const isLiveP = currentPeriod?.periodNumber === p.periodNumber;
          return /* @__PURE__ */ jsxs(
            "th",
            {
              className: `p-3 text-center font-semibold min-w-[130px] ${isLiveP ? "bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300" : ""}`,
              children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  "P",
                  p.periodNumber,
                  isLiveP ? " \xB7 LIVE" : ""
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[10px] font-normal text-slate-500", children: [
                  p.startTime,
                  "\u2013",
                  p.endTime
                ] })
              ]
            },
            p.periodNumber
          );
        })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: days.map((d) => {
        const isTodayRow = d === ist.dayOfWeek;
        return /* @__PURE__ */ jsxs("tr", { className: isTodayRow ? "bg-blue-50/50 dark:bg-blue-950/20" : "", children: [
          /* @__PURE__ */ jsxs("td", { className: "p-3 font-semibold whitespace-nowrap", children: [
            /* @__PURE__ */ jsx("span", { children: DAY_NAMES[d] }),
            isTodayRow && /* @__PURE__ */ jsx("span", { className: "ml-2 inline-flex items-center rounded-full bg-[#0F294A] px-2 py-0.5 text-[10px] font-semibold text-white", children: "Today" })
          ] }),
          activePeriods.map((p) => {
            const cellSlots = mySlots.filter((s) => s.dayOfWeek === d && s.periodNumber === p.periodNumber);
            return /* @__PURE__ */ jsx("td", { className: "p-2 text-center align-top", children: cellSlots.length > 0 ? /* @__PURE__ */ jsx("div", { className: "space-y-1.5", children: cellSlots.map((slot) => {
              const sec = sections.find((x) => x.id === slot.sectionId);
              return /* @__PURE__ */ jsxs(
                "div",
                {
                  className: "rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2",
                  children: [
                    /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900 dark:text-slate-100 truncate", children: slot.subjectCode || slot.subjectName }),
                    /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 truncate", children: sec?.name || slot.sectionId }),
                    slot.room && /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-400", children: slot.room })
                  ]
                },
                slot.id
              );
            }) }) : /* @__PURE__ */ jsx("span", { className: "text-slate-300 dark:text-slate-700", children: "\u2014" }) }, p.periodNumber);
          })
        ] }, d);
      }) })
    ] }) })
  ] });
}, "TeacherTimetablePage");
const TeacherSubjectsPage = /* @__PURE__ */ __name(() => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, assignments, subjects, records, sessions, holidays, settings } = useData();
  const mySubjectIds = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    timetables.filter((t) => (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId)) && t.subjectId).forEach((t) => set.add(t.subjectId));
    assignments.filter((a) => a.isActive && a.teacherId === teacherId && a.subjectId).forEach((a) => set.add(a.subjectId));
    return set;
  }, [timetables, assignments, teacherId]);
  const mySubjects = subjects.filter((s) => mySubjectIds.has(s.id));
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Assigned Subjects", subtitle: "Subjects mapped to your teaching timetable." }),
    mySubjects.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No assigned subjects", description: "Assign subjects in the institutional timetable." }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: mySubjects.map((sub) => {
      const subRecs = records.filter((r) => r.subjectId === sub.id && r.teacherId === teacherId);
      const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5",
          children: [
            /* @__PURE__ */ jsx("p", { className: "font-mono text-xs text-slate-500", children: sub.code }),
            /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold mt-1", children: sub.name }),
            /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 capitalize mt-1", children: [
              sub.type,
              " \xB7 Credits: ",
              sub.credits ?? "\u2014"
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs", children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-500", children: "Average Attendance" }),
              /* @__PURE__ */ jsx("span", { className: "font-semibold tabular-nums", children: sum.conducted > 0 ? `${sum.percentage}%` : "No sessions yet" })
            ] })
          ]
        },
        sub.id
      );
    }) })
  ] });
}, "TeacherSubjectsPage");
const TeacherClassesPage = /* @__PURE__ */ __name(() => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, assignments, sections, classes, students } = useData();
  const [params] = useSearchParams();
  const q = (params.get("q") || "").toLowerCase();
  const mySectionIds = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    timetables.filter((t) => t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId)).forEach((t) => set.add(t.sectionId));
    assignments.filter((a) => a.isActive && a.teacherId === teacherId).forEach((a) => set.add(a.sectionId));
    return set;
  }, [timetables, assignments, teacherId]);
  const mySections = sections.filter(
    (s) => mySectionIds.has(s.id) && (!q || s.name.toLowerCase().includes(q))
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Assigned Classes & Sections", subtitle: "Sections you handle in the current academic term." }),
    mySections.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No assigned classes", description: "No sections are assigned to your timetable yet." }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: mySections.map((sec) => {
      const cls = classes.find((c) => c.id === sec.classId);
      const count = students.filter((st) => st.sectionId === sec.id && st.isActive).length;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4",
          children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: cls?.name || sec.classId }),
              /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold mt-1", children: sec.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1 flex items-center gap-1", children: [
                /* @__PURE__ */ jsx(Users, { className: "w-3.5 h-3.5" }),
                " ",
                count,
                " active students"
              ] })
            ] }),
            /* @__PURE__ */ jsx(
              Link,
              {
                to: `/teacher/classes/${sec.id}/students`,
                className: "inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
                children: "View Student Roster"
              }
            )
          ]
        },
        sec.id
      );
    }) })
  ] });
}, "TeacherClassesPage");
const TeacherClassStudentsPage = /* @__PURE__ */ __name(() => {
  const { id } = useParams();
  const { sections, students, records, sessions, holidays, settings } = useData();
  const [search, setSearch] = useState("");
  const section = sections.find((s) => s.id === id);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const roster = useMemo(
    () => students.filter(
      (st) => st.sectionId === id && st.isActive && (!search || (st.name || "").toLowerCase().includes(search.toLowerCase()) || (st.registerNumber || "").toLowerCase().includes(search.toLowerCase()))
    ).sort((a, b) => (a.registerNumber || "").localeCompare(b.registerNumber || "")),
    [students, id, search]
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: `Class Roster \xB7 ${section?.name || id}`,
        subtitle: `${roster.length} students enrolled`,
        actions: /* @__PURE__ */ jsxs(
          Link,
          {
            to: "/teacher/classes",
            className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium",
            children: [
              /* @__PURE__ */ jsx(ArrowLeft, { className: "w-3.5 h-3.5" }),
              " Back to Classes"
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "relative max-w-sm", children: [
      /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "search",
          value: search,
          onChange: (e) => setSearch(e.target.value),
          placeholder: "Search register no or name...",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
        }
      )
    ] }),
    roster.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No students in this section", description: "Enrol students via Admin Students or Bulk Import." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Register No" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Name" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Conducted" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Attendance %" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Details" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: roster.map((st) => {
        const recs = records.filter((r) => r.studentId === st.id);
        const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: st.registerNumber }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: st.name }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: sum.conducted }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums font-semibold", children: sum.conducted > 0 ? `${sum.percentage}%` : "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right", children: /* @__PURE__ */ jsx(
            Link,
            {
              to: `/teacher/students/${st.id}/attendance`,
              className: "text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: "View History"
            }
          ) })
        ] }, st.id);
      }) })
    ] }) })
  ] });
}, "TeacherClassStudentsPage");
const MarkAttendancePage = /* @__PURE__ */ __name(() => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { isRealAdmin } = useAuth();
  const { teacher, teacherId } = useCurrentTeacher();
  const {
    sessions,
    students,
    sections,
    records,
    drafts,
    periods,
    timetables,
    assignments,
    overrides,
    substitutions,
    holidays,
    settings,
    saveAttendanceDraft,
    submitAttendanceTransaction
  } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();
  const currentP = detectCurrentPeriod(periods);
  const nextP = detectNextPeriod(periods);
  const urlDateMatch = sessionId ? sessionId.match(/^(\d{4}-\d{2}-\d{2})_/) : null;
  const [selectedDate, setSelectedDate] = useState(() => urlDateMatch ? urlDateMatch[1] : dateStr);
  const [showFullWeek, setShowFullWeek] = useState(false);
  useEffect(() => {
    if (urlDateMatch && urlDateMatch[1] !== selectedDate) {
      setSelectedDate(urlDateMatch[1]);
    }
  }, [sessionId]);
  const staffDayResolution = useMemo(
    () => resolveTeacherSessionsForDate({
      dateStr: selectedDate,
      teacher,
      teacherId,
      sessions,
      timetables,
      assignments,
      overrides,
      substitutions,
      students,
      holidays,
      workingDays: settings.workingDays
    }),
    [selectedDate, teacher, teacherId, sessions, timetables, assignments, overrides, substitutions, students, holidays, settings.workingDays]
  );
  const staffWeeklySlots = useMemo(() => {
    if (!teacherId) return [];
    const seen = /* @__PURE__ */ new Set();
    const list = [];
    const addSlot = /* @__PURE__ */ __name((slot) => {
      const key = `${slot.dayOfWeek}_${slot.sectionId}_p${slot.periodNumber}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push(slot);
    }, "addSlot");
    timetables.filter(
      (t) => t.isActive && t.subjectId && t.slotType !== "break" && t.slotType !== "lunch" && t.slotType !== "free" && (isRealAdmin || t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
    ).forEach((t) => {
      addSlot({
        dayOfWeek: t.dayOfWeek,
        periodNumber: t.periodNumber,
        sectionId: t.sectionId,
        classId: t.classId,
        departmentId: t.departmentId || "dept_eee",
        subjectId: t.subjectId,
        subjectCode: t.subjectCode || "",
        subjectName: t.subjectName || "Subject",
        room: t.room || "",
        primaryTeacherId: t.teacherId || teacherId,
        teacherName: t.teacherName || teacher?.name || "Faculty",
        coTeacherIds: t.coTeacherIds || []
      });
    });
    assignments.filter((a) => a.isActive && (isRealAdmin || a.teacherId === teacherId)).forEach((a) => {
      addSlot({
        dayOfWeek: a.dayOfWeek,
        periodNumber: a.periodNumber,
        sectionId: a.sectionId,
        classId: a.classId,
        departmentId: a.departmentId || "dept_eee",
        subjectId: a.subjectId,
        subjectCode: a.subjectCode || "",
        subjectName: a.subjectName || "Subject",
        room: "",
        primaryTeacherId: a.teacherId || teacherId,
        teacherName: a.teacherName || teacher?.name || "Faculty",
        coTeacherIds: []
      });
    });
    return list.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.periodNumber - b.periodNumber || (a.sectionId || "").localeCompare(b.sectionId || ""));
  }, [teacherId, isRealAdmin, timetables, assignments, teacher]);
  const staffDaySessions = staffDayResolution.daySessions;
  const resolvedSession = useMemo(() => {
    if (sessionId) {
      const existing = sessions.find((s) => s.id === sessionId);
      if (existing) return existing;
      const inDay = staffDaySessions.find((s) => s.id === sessionId);
      if (inDay) return inDay;
    }
    if (selectedDate === dateStr) {
      if (currentP) {
        const exact = staffDaySessions.find((s) => s.periodNumber === currentP.periodNumber);
        if (exact) return exact;
      }
      if (nextP) {
        const upcoming = staffDaySessions.find((s) => s.periodNumber === nextP.periodNumber);
        if (upcoming) return upcoming;
      }
    }
    return staffDaySessions.find((s) => s.submissionStatus !== "submitted" && s.submissionStatus !== "cancelled") || staffDaySessions[0] || null;
  }, [sessionId, sessions, staffDaySessions, selectedDate, dateStr, currentP, nextP]);
  const switchToStaffSlot = /* @__PURE__ */ __name((slotOrSession, targetDate = selectedDate) => {
    if (slotOrSession.id && slotOrSession.date) {
      navigate(`/teacher/attendance/mark/${slotOrSession.id}`);
      return;
    }
    const baseId = `${targetDate}_${slotOrSession.sectionId}_p${slotOrSession.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    setSelectedDate(targetDate);
    navigate(`/teacher/attendance/mark/${baseId}`);
  }, "switchToStaffSlot");
  const getNextDateForDayOfWeek = /* @__PURE__ */ __name((targetDow) => {
    const curDow = getDayOfWeekFromDateStr(selectedDate);
    const diff = targetDow - curDow;
    return shiftDateStr(selectedDate, diff);
  }, "getNextDateForDayOfWeek");
  const roster = useMemo(
    () => filterRosterForAttendanceSlot(students, resolvedSession),
    [resolvedSession, students]
  );
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const studentCumulativeStats = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    roster.forEach((stu) => {
      const stuRecs = records.filter((r) => r.studentId === stu.id);
      const sum = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
      map.set(stu.id, sum);
    });
    return map;
  }, [roster, records, settings, sessionsById, holidaysSet]);
  const [entriesMap, setEntriesMap] = useState({});
  const [undoStack, setUndoStack] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const staffTimetableBar = /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("p", { className: "text-xs font-bold uppercase tracking-wider text-[#0F294A] dark:text-teal-400", children: [
          "Staff Timetable Schedule \xB7 ",
          teacher?.name || "Faculty"
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 dark:text-slate-400", children: [
          DAY_NAMES[staffDayResolution.dayOfWeek] || "Academic Day",
          " (",
          selectedDate,
          ") \xB7 ",
          staffDaySessions.length,
          " scheduled period(s) on this day"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: selectedDate,
            onChange: (e) => {
              const nextDate = e.target.value;
              setSelectedDate(nextDate);
              const { daySessions: nextDay } = resolveTeacherSessionsForDate({
                dateStr: nextDate,
                teacher,
                teacherId,
                sessions,
                timetables,
                assignments,
                overrides,
                substitutions,
                students,
                holidays,
                workingDays: settings.workingDays
              });
              if (nextDay[0]) {
                navigate(`/teacher/attendance/mark/${nextDay[0].id}`);
              }
            },
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium"
          }
        ),
        selectedDate !== dateStr && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => {
              setSelectedDate(dateStr);
              const { daySessions: todayList } = resolveTeacherSessionsForDate({
                dateStr,
                teacher,
                teacherId,
                sessions,
                timetables,
                assignments,
                overrides,
                substitutions,
                students,
                holidays,
                workingDays: settings.workingDays
              });
              const pick = (currentP && todayList.find((s) => s.periodNumber === currentP.periodNumber)) || (nextP && todayList.find((s) => s.periodNumber === nextP.periodNumber)) || todayList[0];
              if (pick) navigate(`/teacher/attendance/mark/${pick.id}`);
            },
            className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800",
            children: "Today"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setShowFullWeek((v) => !v),
            className: `rounded-lg px-3 py-1.5 text-xs font-medium border ${showFullWeek ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
            children: showFullWeek ? `This Day Only (${staffDaySessions.length})` : `Full Weekly Timetable (${staffWeeklySlots.length})`
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: (showFullWeek ? staffWeeklySlots : staffDaySessions).map((item) => {
      const targetDate = showFullWeek ? getNextDateForDayOfWeek(item.dayOfWeek) : selectedDate;
      const itemId = item.id || `${targetDate}_${item.sectionId}_p${item.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
      const isSelected = resolvedSession?.id === itemId || (resolvedSession?.date === targetDate && resolvedSession?.sectionId === item.sectionId && resolvedSession?.periodNumber === item.periodNumber);
      const secLabel = isElectronicsProductDesignSubject(item) ? "II EEE A & B (EPD \xB7 36)" : sections.find((s) => s.id === item.sectionId)?.name || item.sectionId;
      const pMeta = periods.find((p) => p.periodNumber === item.periodNumber);
      const isLiveNow = targetDate === dateStr && currentP?.periodNumber === item.periodNumber;
      const isEeeB = (item.sectionId || "").includes("2b") || secLabel.toUpperCase().includes("EEE B");
      return /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => switchToStaffSlot(item, targetDate),
          className: `text-left rounded-xl border px-3 py-2 text-xs transition-all ${isSelected ? "bg-[#0F294A] text-white border-[#0F294A] shadow-md ring-2 ring-teal-400/50" : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-[#0F294A]/50 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 font-bold", children: [
              showFullWeek && /* @__PURE__ */ jsx("span", { className: `text-[10px] px-1.5 py-0.5 rounded ${isSelected ? "bg-white/15 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"}`, children: DAY_NAMES[item.dayOfWeek]?.slice(0, 3) }),
              /* @__PURE__ */ jsxs("span", { children: [
                "P",
                item.periodNumber
              ] }),
              /* @__PURE__ */ jsx("span", { className: `px-1.5 py-0.5 rounded text-[10px] font-bold ${isSelected ? "bg-teal-400 text-[#0F294A]" : isEeeB ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200" : "bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200"}`, children: secLabel }),
              isLiveNow && /* @__PURE__ */ jsx("span", { className: "px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9px] uppercase", children: "Live" }),
              item.submissionStatus === "submitted" && /* @__PURE__ */ jsx("span", { className: "px-1.5 py-0.5 rounded bg-emerald-600/90 text-white text-[9px]", children: "Saved" })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: `mt-0.5 truncate max-w-[230px] text-[11px] ${isSelected ? "text-blue-100" : "text-slate-600 dark:text-slate-300"}`, children: [
              item.subjectCode ? `${item.subjectCode} \xB7 ` : "",
              item.subjectName,
              pMeta ? ` (${pMeta.startTime}\u2013${pMeta.endTime})` : ""
            ] })
          ]
        },
        `${targetDate}_${item.sectionId}_${item.periodNumber}`
      );
    }) })
  ] });
  useEffect(() => {
    if (!resolvedSession) return;
    const existingRecords = records.filter((r) => r.sessionId === resolvedSession.id);
    const existingDraft = drafts.find((d) => d.sessionId === resolvedSession.id);
    const nextMap = {};
    roster.forEach((stu) => {
      const rec = existingRecords.find((r) => r.studentId === stu.id);
      const draftEntry = existingDraft?.entries.find((e) => e.studentId === stu.id);
      if (rec) {
        nextMap[stu.id] = { studentId: stu.id, status: rec.status, remarks: rec.remarks || "" };
      } else if (draftEntry) {
        nextMap[stu.id] = { ...draftEntry };
      } else {
        nextMap[stu.id] = { studentId: stu.id, status: "NM", remarks: "" };
      }
    });
    setEntriesMap(nextMap);
    setUndoStack([]);
  }, [resolvedSession?.id, roster.length, records.length, drafts.length]);
  if (!resolvedSession) {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsx(SrecLetterheadBanner, {}),
      staffTimetableBar,
      /* @__PURE__ */ jsx(
        EmptyState,
        {
          title: `No scheduled period for ${teacher?.name || "faculty"} on ${DAY_NAMES[staffDayResolution.dayOfWeek] || selectedDate}`,
          description: "Click 'Full Weekly Timetable' above or pick a teaching day to mark attendance according to the staff timetable.",
          action: /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowFullWeek(true),
              className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white",
              children: "Show Weekly Staff Timetable"
            }
          )
        }
      )
    ] });
  }
  const authorized = isRealAdmin || resolvedSession.teacherId === teacherId || resolvedSession.coTeacherIds?.includes(teacherId) || resolvedSession.substituteTeacherId === teacherId;
  if (!authorized) {
    return /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "Access Restricted",
        description: "You are not assigned as the subject teacher or substitute for this period session.",
        action: /* @__PURE__ */ jsx(Link, { to: "/teacher/dashboard", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white", children: "Return to Dashboard" })
      }
    );
  }
  const pushUndo = /* @__PURE__ */ __name((current) => {
    setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(current))]);
  }, "pushUndo");
  const setStudentStatus = /* @__PURE__ */ __name((studentId, status) => {
    pushUndo(entriesMap);
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId] || { studentId, remarks: "" }, status }
    }));
  }, "setStudentStatus");
  const markAll = /* @__PURE__ */ __name((status) => {
    pushUndo(entriesMap);
    setEntriesMap((prev) => {
      const copy = { ...prev };
      roster.forEach((stu) => {
        copy[stu.id] = { ...copy[stu.id] || { studentId: stu.id, remarks: "" }, status };
      });
      return copy;
    });
  }, "markAll");
  const handleUndo = /* @__PURE__ */ __name(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setEntriesMap(prev);
  }, "handleUndo");
  const filteredRoster = roster.filter((stu) => {
    const entry = entriesMap[stu.id];
    const st = entry?.status || "NM";
    if (search) {
      const q = search.toLowerCase();
      if (!stu.name.toLowerCase().includes(q) && !stu.registerNumber.toLowerCase().includes(q)) return false;
    }
    if (statusFilter === "absent") return st === "A" || st === "Sus";
    if (statusFilter === "other") return st === "OD";
    if (statusFilter === "unmarked") return st === "NM";
    return true;
  });
  const stats = roster.reduce(
    (acc, stu) => {
      const st = entriesMap[stu.id]?.status || "NM";
      acc[st] += 1;
      return acc;
    },
    { P: 0, A: 0, L: 0, OD: 0, LV: 0, Sus: 0, NM: 0 }
  );
  const handleSaveDraft = /* @__PURE__ */ __name(async () => {
    setSaving(true);
    try {
      const list = roster.map((stu) => entriesMap[stu.id] || { studentId: stu.id, status: "NM", remarks: "" });
      await saveAttendanceDraft(resolvedSession, list);
      showToast("Draft saved", "success", "You can resume marking this period anytime.");
    } finally {
      setSaving(false);
    }
  }, "handleSaveDraft");
  const handleSubmitConfirmed = /* @__PURE__ */ __name(async () => {
    setSaving(true);
    try {
      const list = roster.map((stu) => {
        const entry = entriesMap[stu.id] || { studentId: stu.id, status: "P", remarks: "" };
        return {
          ...entry,
          status: entry.status === "NM" ? "P" : entry.status
        };
      });
      await submitAttendanceTransaction(resolvedSession, list);
      setConfirmOpen(false);
      showToast("Attendance submitted", "success", `Period ${resolvedSession.periodNumber} register locked and consolidated.`);
      navigate("/teacher/attendance/register");
    } finally {
      setSaving(false);
    }
  }, "handleSubmitConfirmed");
  const secName = isElectronicsProductDesignSubject(resolvedSession) ? "II EEE A & B (Electronics Product Design \xB7 36 Students)" : sections.find((s) => s.id === resolvedSession.sectionId)?.name || resolvedSession.sectionId;
  const pSlot = periods.find((p) => p.periodNumber === resolvedSession.periodNumber);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, {}),
    staffTimetableBar,
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: `Mark Attendance \xB7 Period ${resolvedSession.periodNumber}`,
        subtitle: `${resolvedSession.subjectCode ? `${resolvedSession.subjectCode} ` : ""}${resolvedSession.subjectName} \xB7 ${secName} \xB7 ${resolvedSession.date}${pSlot ? ` (${pSlot.startTime}\u2013${pSlot.endTime})` : ""}`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleUndo,
              disabled: undoStack.length === 0,
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium disabled:opacity-40",
              children: [
                /* @__PURE__ */ jsx(RotateCcw, { className: "w-3.5 h-3.5" }),
                " Undo"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleSaveDraft,
              disabled: saving,
              className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium",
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
              onClick: () => setConfirmOpen(true),
              disabled: saving || roster.length === 0,
              className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(Send, { className: "w-3.5 h-3.5" }),
                " Submit Attendance"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => markAll("P"),
              className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 px-3.5 py-2 text-xs font-medium text-white",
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
              className: "inline-flex items-center gap-1.5 rounded-lg bg-red-800 hover:bg-red-900 px-3.5 py-2 text-xs font-medium text-white",
              children: "Mark All Absent"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs tabular-nums font-semibold", children: [
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 border border-slate-300 dark:border-slate-700", children: [
            "Total: ",
            roster.length
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-emerald-800 text-white", children: [
            "P: ",
            stats.P
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-red-800 text-white", children: [
            "A: ",
            stats.A
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-blue-800 text-white", children: [
            "OD: ",
            stats.OD
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-purple-900 text-white", children: [
            "Sus: ",
            stats.Sus
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-1 bg-slate-600 text-white", children: [
            "NM: ",
            stats.NM
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100 dark:border-slate-800", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative flex-1", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "search",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "Search register number or student name...",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5", children: [
          ["all", "All"],
          ["unmarked", `Unmarked (${stats.NM})`],
          ["absent", `A / Sus (${stats.A + stats.Sus})`],
          ["other", `OD (${stats.OD})`]
        ].map(([key, label]) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => setStatusFilter(key),
            className: `rounded-lg px-3 py-1.5 text-xs font-medium border ${statusFilter === key ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
            children: label
          },
          key
        )) })
      ] })
    ] }),
    filteredRoster.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No students match filter", description: "Clear search or status filter to see the class roster." }) : /* @__PURE__ */ jsx("div", { className: "attenix-table-shell", children: /* @__PURE__ */ jsxs("table", { className: "attenix-table text-left", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsxs("th", { className: "w-[8%] sm:w-14 text-center", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "#" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "S.No" })] }),
        /* @__PURE__ */ jsx("th", { className: "hidden sm:table-cell", children: "Roll / Register No" }),
        /* @__PURE__ */ jsx("th", { className: "w-[38%] sm:w-auto", children: "Student" }),
        /* @__PURE__ */ jsxs("th", { className: "w-[36%] sm:w-auto text-center", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "P / A / OD / Sus" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Attendance (P / A / OD / Sus)" })] }),
        /* @__PURE__ */ jsxs("th", { className: "w-[18%] sm:w-auto sm:min-w-[165px] text-right", children: [/* @__PURE__ */ jsx("span", { className: "sm:hidden", children: "Total" }), /* @__PURE__ */ jsx("span", { className: "hidden sm:inline", children: "Total Attendance" })] })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: filteredRoster.map((stu, idx) => {
        const entry = entriesMap[stu.id] || { studentId: stu.id, status: "NM", remarks: "" };
        const cum = studentCumulativeStats.get(stu.id);
        const isLow = cum && cum.conducted > 0 && cum.percentage < settings.minAttendancePercent;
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
          /* @__PURE__ */ jsxs("td", { className: "font-semibold text-slate-900 dark:text-white whitespace-normal sm:whitespace-nowrap leading-tight", children: [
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
                children: code
              },
              code
            );
          }) }) }),
          /* @__PURE__ */ jsx("td", { className: "text-right whitespace-nowrap", children: cum && cum.conducted > 0 ? /* @__PURE__ */ jsxs("div", { className: "inline-flex flex-col items-end gap-0.5 sm:gap-1", children: [
            /* @__PURE__ */ jsxs("div", { className: "inline-flex flex-col sm:flex-row items-end sm:items-center gap-0.5 sm:gap-1.5 tabular-nums", children: [
              /* @__PURE__ */ jsxs(
                "span",
                {
                  className: `px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold leading-tight ${isLow ? "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"}`,
                  children: [
                    cum.percentage,
                    "%"
                  ]
                }
              ),
              /* @__PURE__ */ jsxs("span", { className: "text-[9.5px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none", children: [
                cum.attended,
                "/",
                cum.conducted
              ] })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "hidden sm:block w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden", children: /* @__PURE__ */ jsx(
              "div",
              {
                className: `h-full rounded-full transition-all ${isLow ? "bg-red-600" : "bg-emerald-600"}`,
                style: { width: `${Math.min(100, Math.max(0, cum.percentage))}%` }
              }
            ) })
          ] }) : /* @__PURE__ */ jsx("span", { className: "inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[11px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400", children: "0/0" }) })
        ] }, stu.id);
      }) })
    ] }) }),
    /* @__PURE__ */ jsx(
      ConfirmDialog,
      {
        open: confirmOpen,
        title: `Submit Period ${resolvedSession.periodNumber} Attendance?`,
        description: `Summary: Present ${stats.P}${stats.NM > 0 ? ` (+ ${stats.NM} unmarked will default to Present)` : ""}, Absent ${stats.A}, On Duty ${stats.OD}, Suspended ${stats.Sus}. This will consolidate immediately into student and daily registers.`,
        confirmLabel: saving ? "Submitting..." : "Confirm & Submit",
        onConfirm: handleSubmitConfirmed,
        onCancel: () => setConfirmOpen(false)
      }
    )
  ] });
}, "MarkAttendancePage");
const TeacherSessionBucketsPage = /* @__PURE__ */ __name(({ mode }) => {
  const { isRealAdmin } = useAuth();
  const { teacherId } = useCurrentTeacher();
  const { sessions, sections } = useData();
  const { dateStr } = getISTDateParts();
  const filtered = useMemo(() => {
    const mine = sessions.filter(
      (s) => isRealAdmin || s.teacherId === teacherId || s.coTeacherIds?.includes(teacherId) || s.substituteTeacherId === teacherId
    );
    if (mode === "upcoming") {
      return mine.filter((s) => s.date >= dateStr && s.submissionStatus === "pending");
    }
    if (mode === "drafts") {
      return mine.filter((s) => s.submissionStatus === "draft");
    }
    return mine.filter((s) => s.submissionStatus === "submitted");
  }, [sessions, isRealAdmin, teacherId, mode, dateStr]);
  const title = mode === "upcoming" ? "Upcoming Periods" : mode === "drafts" ? "Attendance Drafts" : "Submitted Attendance";
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(PageHeader, { title, subtitle: `${filtered.length} session(s) in this queue` }),
    filtered.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: `No ${mode} sessions`,
        description: "Check Today's Schedule or Attendance History for other periods."
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Counts" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filtered.map((s) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: s.date }),
        /* @__PURE__ */ jsxs("td", { className: "p-3 text-xs", children: [
          "Period ",
          s.periodNumber
        ] }),
        /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: s.subjectName }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sections.find((sec) => sec.id === s.sectionId)?.name || s.sectionId }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right text-xs tabular-nums", children: s.submissionStatus === "submitted" ? `P: ${s.presentCount ?? 0} \xB7 A: ${s.absentCount ?? 0}` : s.submissionStatus }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-right", children: /* @__PURE__ */ jsx(
          Link,
          {
            to: `/teacher/attendance/mark/${s.id}`,
            className: "rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]",
            children: mode === "submitted" ? "View / Edit" : "Open Register"
          }
        ) })
      ] }, s.id)) })
    ] }) })
  ] });
}, "TeacherSessionBucketsPage");
const TeacherSubstitutionsPage = /* @__PURE__ */ __name(() => {
  const { isRealAdmin } = useAuth();
  const { teacherId } = useCurrentTeacher();
  const { substitutions, sections, sessions } = useData();
  const mine = substitutions.filter(
    (s) => isRealAdmin || s.substituteTeacherId === teacherId || s.originalTeacherId === teacherId
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Substitute Class Assignments",
        subtitle: "Assigned cover classes where you are authorized to submit attendance."
      }
    ),
    mine.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No substitute assignments", description: "No substitute duties are assigned to your profile." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Period" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Subject" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Original Faculty" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Substitute" }),
        /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: mine.map((sub) => {
        const matchingSession = sessions.find(
          (sess) => sess.date === sub.date && sess.sectionId === sub.sectionId && sess.periodNumber === sub.periodNumber
        );
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs", children: sub.date }),
          /* @__PURE__ */ jsxs("td", { className: "p-3 text-xs", children: [
            "P",
            sub.periodNumber
          ] }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sections.find((s) => s.id === sub.sectionId)?.name || sub.sectionId }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: sub.subjectName || sub.subjectId }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sub.originalTeacherName || sub.originalTeacherId }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: sub.substituteTeacherName || sub.substituteTeacherId }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right", children: matchingSession ? /* @__PURE__ */ jsx(
            Link,
            {
              to: `/teacher/attendance/mark/${matchingSession.id}`,
              className: "rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white",
              children: "Mark Attendance"
            }
          ) : /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-400", children: "Session pending" }) })
        ] }, sub.id);
      }) })
    ] }) })
  ] });
}, "TeacherSubstitutionsPage");
export {
  MarkAttendancePage,
  TeacherClassStudentsPage,
  TeacherClassesPage,
  TeacherDashboardPage,
  TeacherSchedulePage,
  TeacherSessionBucketsPage,
  TeacherSubjectsPage,
  TeacherSubstitutionsPage,
  TeacherTimetablePage
};
