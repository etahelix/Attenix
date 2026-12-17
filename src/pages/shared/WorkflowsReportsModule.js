var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Megaphone,
  Printer,
  Search,
  ShieldCheck,
  UserPlus,
  X
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useData } from "../../contexts/DataContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  getISTDateParts
} from "../../lib/attendanceMath";
import { exportToCSV, exportToExcel, exportToPDF } from "../../lib/reportExport";
import { hashSecretSha256, provisionEmailPasswordAccount } from "../../lib/supabase";
import { SrecLetterheadBanner, StudentAvatar } from "../../components/BrandAssets";
import { EmptyState, PageHeader, StatCard, StatusLabel } from "../../components/UI";
import academicPortrait from "../../assets/images/academic_portrait_1797396224156.jpg";
const REPORT_TYPES = [
  { id: "daily_section", label: "Daily section-wise attendance" },
  { id: "period_wise", label: "Period-wise attendance" },
  { id: "subject_wise", label: "Subject-wise attendance" },
  { id: "student_individual", label: "Student-wise individual report" },
  { id: "monthly_register", label: "Monthly register" },
  { id: "semester_register", label: "Semester register" },
  { id: "shortage_list", label: "Attendance shortage list" },
  { id: "defaulter_list", label: "Defaulter list (< 65%)" },
  { id: "daily_absentee", label: "Daily absentee report" },
  { id: "teacher_compliance", label: "Teacher submission compliance report" },
  { id: "substitute_report", label: "Substitute class report" },
  { id: "department_comparison", label: "Department-wise comparison" },
  { id: "class_comparison", label: "Class-wise comparison" },
  { id: "leave_od_summary", label: "Leave & On-Duty summary" },
  { id: "pending_attendance", label: "Pending attendance report" }
];
const LeavePortalPage = /* @__PURE__ */ __name(({
  portal,
  mode = portal === "student" ? "history" : "review"
}) => {
  const { authUser, profile, effectiveStudentId, effectiveSectionId } = useAuth();
  const { students, sections, leaveRequests, submitLeave, reviewLeave, cancelLeave } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();
  const actorUid = authUser?.id || profile?.uid || "";
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === "student" ? students[0] : void 0);
  const [leaveType, setLeaveType] = useState("medical");
  const [startDate, setStartDate] = useState(dateStr);
  const [endDate, setEndDate] = useState(dateStr);
  const [reason, setReason] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [reviewNotes, setReviewNotes] = useState({});
  const handleApply = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (!actorUid || !student) {
      showToast("Student profile required", "warning", "Link your account to a student record before applying.");
      return;
    }
    await submitLeave({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sectionId: student.sectionId || effectiveSectionId || "",
      classId: student.classId,
      leaveType,
      startDate,
      endDate,
      reason,
      attachmentName
    });
    setReason("");
    setAttachmentName("");
    showToast("Leave request submitted", "success");
  }, "handleApply");
  if (portal === "student" && mode === "apply") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-2xl", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: "Apply for Leave",
          subtitle: "Submit planned or medical leave for faculty and admin approval.",
          actions: /* @__PURE__ */ jsx(Link, { to: "/student/leave/history", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "Leave History" })
        }
      ),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleApply, className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Leave Type" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: leaveType,
                onChange: (e) => setLeaveType(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "medical", children: "Medical" }),
                  /* @__PURE__ */ jsx("option", { value: "personal", children: "Personal" }),
                  /* @__PURE__ */ jsx("option", { value: "family", children: "Family" }),
                  /* @__PURE__ */ jsx("option", { value: "academic", children: "Academic" }),
                  /* @__PURE__ */ jsx("option", { value: "other", children: "Other" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Start Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                required: true,
                value: startDate,
                onChange: (e) => setStartDate(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "End Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                required: true,
                value: endDate,
                onChange: (e) => setEndDate(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Reason" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: reason,
              onChange: (e) => setReason(e.target.value),
              placeholder: "Explain leave dates and supporting context...",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Supporting Document Name (optional)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: attachmentName,
              onChange: (e) => setAttachmentName(e.target.value),
              placeholder: "e.g., medical_certificate.pdf",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "submit",
            className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69]",
            children: "Submit Leave Request"
          }
        )
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: portal === "student" ? "Leave History" : "Leave Requests Management",
        subtitle: portal === "student" ? "Track pending and reviewed leave applications." : "Approve or reject student leave requests.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          portal === "student" && /* @__PURE__ */ jsx(Link, { to: "/student/leave/apply", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Apply for Leave" }),
          portal === "admin" && /* @__PURE__ */ jsx(Link, { to: "/admin/on-duty", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "On-Duty Requests" })
        ] })
      }
    ),
    leaveRequests.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No leave requests", description: "Submitted leave applications will appear here." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: leaveRequests.map((lv) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold", children: [
          lv.studentName || lv.studentId,
          " ",
          lv.registerNumber ? `(${lv.registerNumber})` : "",
          " \xB7 ",
          /* @__PURE__ */ jsx("span", { className: "capitalize", children: lv.leaveType })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
          lv.startDate,
          " to ",
          lv.endDate,
          " \xB7 ",
          sections.find((s) => s.id === lv.sectionId)?.name || lv.sectionId,
          " \xB7 Status:",
          " ",
          /* @__PURE__ */ jsx("strong", { className: "capitalize", children: lv.status })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 dark:text-slate-300 mt-1", children: lv.reason }),
        lv.reviewNotes && /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [
          "Review note: ",
          lv.reviewNotes
        ] })
      ] }),
      portal === "student" && lv.status === "pending" && /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => void cancelLeave(lv.id),
          className: "rounded-lg border border-red-200 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600",
          children: "Cancel Request"
        }
      ),
      (portal === "admin" || portal === "teacher") && lv.status === "pending" && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            placeholder: "Decision note...",
            value: reviewNotes[lv.id] || "",
            onChange: (e) => setReviewNotes((p) => ({ ...p, [lv.id]: e.target.value })),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => void reviewLeave(lv, "approved", reviewNotes[lv.id] || "Approved"),
            className: "inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white",
            children: [
              /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5" }),
              " Approve"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: () => void reviewLeave(lv, "rejected", reviewNotes[lv.id] || "Rejected"),
            className: "inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white",
            children: [
              /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" }),
              " Reject"
            ]
          }
        )
      ] })
    ] }, lv.id)) })
  ] });
}, "LeavePortalPage");
const OnDutyPortalPage = /* @__PURE__ */ __name(({
  portal,
  mode = portal === "student" ? "history" : "review"
}) => {
  const { authUser, profile, effectiveStudentId, effectiveSectionId } = useAuth();
  const { students, sections, onDutyRequests, submitOnDuty, reviewOnDuty, cancelOnDuty } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();
  const actorUid = authUser?.id || profile?.uid || "";
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === "student" ? students[0] : void 0);
  const [category, setCategory] = useState("college_event");
  const [eventTitle, setEventTitle] = useState("");
  const [date, setDate] = useState(dateStr);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState({});
  const handleApply = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (!actorUid || !student) {
      showToast("Student profile required", "warning");
      return;
    }
    await submitOnDuty({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sectionId: student.sectionId || effectiveSectionId || "",
      classId: student.classId,
      category,
      eventTitle,
      date,
      reason
    });
    setEventTitle("");
    setReason("");
    showToast("On-Duty request submitted", "success");
  }, "handleApply");
  if (portal === "student" && mode === "apply") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-2xl", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: "Apply for On-Duty (OD)",
          subtitle: "Submit institutional event, sports, workshop, or competition participation for OD credit.",
          actions: /* @__PURE__ */ jsx(Link, { to: "/student/on-duty/history", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "On-Duty History" })
        }
      ),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleApply, className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Category" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: category,
                onChange: (e) => setCategory(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "college_event", children: "College Event" }),
                  /* @__PURE__ */ jsx("option", { value: "sports", children: "Sports" }),
                  /* @__PURE__ */ jsx("option", { value: "technical_competition", children: "Technical Competition" }),
                  /* @__PURE__ */ jsx("option", { value: "workshop", children: "Workshop" }),
                  /* @__PURE__ */ jsx("option", { value: "seminar", children: "Seminar" }),
                  /* @__PURE__ */ jsx("option", { value: "industrial_visit", children: "Industrial Visit" }),
                  /* @__PURE__ */ jsx("option", { value: "other", children: "Other" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Event Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                required: true,
                value: date,
                onChange: (e) => setDate(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Event Title" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: eventTitle,
              onChange: (e) => setEventTitle(e.target.value),
              placeholder: "e.g., Inter-College Robotics Symposium",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Details / Coordinator" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: reason,
              onChange: (e) => setReason(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white", children: "Submit On-Duty Request" })
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: portal === "student" ? "On-Duty History" : "On-Duty Requests Management",
        subtitle: "Review institutional event and academic representation requests.",
        actions: portal === "student" && /* @__PURE__ */ jsx(Link, { to: "/student/on-duty/apply", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Apply On-Duty" })
      }
    ),
    onDutyRequests.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No on-duty requests", description: "Submitted OD requests appear here." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: onDutyRequests.map((od) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold", children: [
          od.eventTitle,
          " \xB7 ",
          od.studentName || od.studentId
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
          "Date: ",
          od.date,
          " \xB7 ",
          sections.find((s) => s.id === od.sectionId)?.name || od.sectionId,
          " \xB7 Status:",
          " ",
          /* @__PURE__ */ jsx("strong", { className: "capitalize", children: od.status })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 dark:text-slate-300 mt-1", children: od.reason })
      ] }),
      portal === "student" && od.status === "pending" && /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => void cancelOnDuty(od.id),
          className: "rounded-lg border border-red-200 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600",
          children: "Cancel"
        }
      ),
      (portal === "admin" || portal === "teacher") && od.status === "pending" && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            placeholder: "Notes...",
            value: notes[od.id] || "",
            onChange: (e) => setNotes((p) => ({ ...p, [od.id]: e.target.value })),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void reviewOnDuty(od, "approved", notes[od.id] || "Approved"),
            className: "rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white",
            children: "Approve"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void reviewOnDuty(od, "rejected", notes[od.id] || "Rejected"),
            className: "rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white",
            children: "Reject"
          }
        )
      ] })
    ] }, od.id)) })
  ] });
}, "OnDutyPortalPage");
const CorrectionsPortalPage = /* @__PURE__ */ __name(({
  portal,
  mode = "list"
}) => {
  const { authUser, profile, effectiveStudentId } = useAuth();
  const { students, records, corrections, submitCorrection, reviewCorrection } = useData();
  const { showToast } = useToast();
  const actorUid = authUser?.id || profile?.uid || "";
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === "student" ? students[0] : void 0);
  const myRecords = records.filter((r) => r.studentId === student?.id);
  const [selectedRecordId, setSelectedRecordId] = useState(myRecords[0]?.id || "");
  const [requestedStatus, setRequestedStatus] = useState("P");
  const [reason, setReason] = useState("");
  const [decisionReason, setDecisionReason] = useState({});
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const rec = myRecords.find((r) => r.id === selectedRecordId);
    if (!actorUid || !student || !rec) {
      showToast("Select an attendance record first", "warning");
      return;
    }
    await submitCorrection({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sessionId: rec.sessionId,
      recordId: rec.id,
      date: rec.date,
      periodNumber: rec.periodNumber,
      subjectId: rec.subjectId,
      subjectName: rec.subjectName,
      teacherId: rec.teacherId,
      sectionId: rec.sectionId,
      currentStatus: rec.status,
      requestedStatus,
      reason
    });
    setReason("");
    showToast("Correction request submitted", "success");
  }, "handleSubmit");
  if (portal === "student" && mode === "new") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-2xl", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: "Request Attendance Correction",
          subtitle: "Flag an incorrect period mark for faculty/admin verification.",
          actions: /* @__PURE__ */ jsx(Link, { to: "/student/corrections", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "My Requests" })
        }
      ),
      myRecords.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No period records to dispute", description: "Once teachers mark attendance for your section, you can request corrections here." }) : /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Attendance Entry" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              value: selectedRecordId,
              onChange: (e) => setSelectedRecordId(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
              children: myRecords.map((r) => /* @__PURE__ */ jsxs("option", { value: r.id, children: [
                r.date,
                " \xB7 Period ",
                r.periodNumber,
                " \xB7 ",
                r.subjectName,
                " (Currently ",
                r.status,
                ")"
              ] }, r.id))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Requested Corrected Status" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: requestedStatus,
              onChange: (e) => setRequestedStatus(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
              children: [
                /* @__PURE__ */ jsx("option", { value: "P", children: "Present (P)" }),
                /* @__PURE__ */ jsx("option", { value: "L", children: "Late (L)" }),
                /* @__PURE__ */ jsx("option", { value: "OD", children: "On Duty (OD)" }),
                /* @__PURE__ */ jsx("option", { value: "LV", children: "Leave (LV)" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Justification" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: reason,
              onChange: (e) => setReason(e.target.value),
              placeholder: "Provide reason for correction...",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white", children: "Submit Correction" })
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Attendance Correction Requests",
        subtitle: "Audit-trailed attendance change workflow preserving original marked values.",
        actions: portal === "student" && /* @__PURE__ */ jsx(Link, { to: "/student/corrections/new", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "New Correction Request" })
      }
    ),
    corrections.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No correction requests", description: "Correction submissions appear here." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: corrections.map((c) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("p", { className: "text-sm font-semibold", children: [
          c.studentName || c.studentId,
          " \xB7 ",
          c.date,
          " Period ",
          c.periodNumber,
          " (",
          c.subjectName || "Period",
          ")"
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 mt-1 text-xs", children: [
          /* @__PURE__ */ jsx(StatusLabel, { status: c.currentStatus }),
          /* @__PURE__ */ jsx("span", { children: "\u2192" }),
          /* @__PURE__ */ jsx(StatusLabel, { status: c.requestedStatus }),
          /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
            "\xB7 Status: ",
            /* @__PURE__ */ jsx("strong", { className: "capitalize", children: c.status })
          ] })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 dark:text-slate-300 mt-1", children: c.reason }),
        c.reviewReason && /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
          "Review: ",
          c.reviewReason
        ] })
      ] }),
      (portal === "admin" || portal === "teacher") && c.status === "pending" && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            placeholder: "Reason...",
            value: decisionReason[c.id] || "",
            onChange: (e) => setDecisionReason((p) => ({ ...p, [c.id]: e.target.value })),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void reviewCorrection(c, "approved", decisionReason[c.id] || "Verified"),
            className: "rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white",
            children: "Approve & Update"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void reviewCorrection(c, "rejected", decisionReason[c.id] || "Insufficient proof"),
            className: "rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white",
            children: "Reject"
          }
        )
      ] })
    ] }, c.id)) })
  ] });
}, "CorrectionsPortalPage");
const ReportsPortalPage = /* @__PURE__ */ __name(({
  portal,
  mode = "generate"
}) => {
  const { effectiveStudentId, effectiveTeacherId } = useAuth();
  const {
    settings,
    departments,
    classes,
    sections,
    subjects,
    students,
    teachers,
    sessions,
    records,
    holidays,
    substitutions,
    leaveRequests,
    onDutyRequests,
    reportExports,
    recordReportExport
  } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();
  const [reportType, setReportType] = useState(REPORT_TYPES[0].id);
  const [dateFrom, setDateFrom] = useState(dateStr);
  const [sectionFilter, setSectionFilter] = useState("");
  const [rollQuery, setRollQuery] = useState("");
  const [selectedRollStudentId, setSelectedRollStudentId] = useState("");
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const sortedActiveStudents = useMemo(
    () => [...students].filter((s) => s.isActive).sort((a, b) => (a.registerNumber || "").localeCompare(b.registerNumber || "")),
    [students]
  );
  const matchedRollStudent = useMemo(() => {
    const q = rollQuery.trim().toLowerCase();
    if (q) {
      return sortedActiveStudents.find((s) => s.registerNumber.toLowerCase() === q) || sortedActiveStudents.find(
        (s) => s.registerNumber.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
      );
    }
    if (selectedRollStudentId) {
      return sortedActiveStudents.find((s) => s.id === selectedRollStudentId);
    }
    return void 0;
  }, [rollQuery, selectedRollStudentId, sortedActiveStudents]);
  const matchedStudentData = useMemo(() => {
    if (!matchedRollStudent) return null;
    const studentRecs = [...records].filter((r) => r.studentId === matchedRollStudent.id).sort((a, b) => {
      if (a.date !== b.date) return (b.date || "").localeCompare(a.date || "");
      return a.periodNumber - b.periodNumber;
    });
    const summary = computeAttendanceSummary(studentRecs, settings, sessionsById, holidaysSet);
    const subjectBreakdown = subjects.map((sub) => {
      const subRecs = studentRecs.filter((r) => r.subjectId === sub.id);
      const subSum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      return {
        subject: sub,
        ...subSum
      };
    });
    const sectionName = sections.find((s) => s.id === matchedRollStudent.sectionId)?.name || matchedRollStudent.sectionId;
    const exportPayload = {
      institutionName: settings.institutionName,
      institutionAddress: settings.address,
      title: `Individual Student Attendance Report \u2014 ${matchedRollStudent.registerNumber} (${matchedRollStudent.name})`,
      subtitle: `Section: ${sectionName} \xB7 Generated on ${dateStr}`,
      dateRange: `Overall Conducted: ${summary.conducted} \xB7 Attended: ${summary.attended} (${summary.percentage}%)`,
      columns: studentRecs.length > 0 ? ["Date", "Period", "Subject Code", "Subject Name", "Status", "Total Attendance"] : ["Course Code", "Subject Name", "Conducted", "Attended", "Missed", "Percentage"],
      rows: studentRecs.length > 0 ? studentRecs.map((r) => [
        r.date,
        `P${r.periodNumber}`,
        r.subjectCode || "",
        r.subjectName || "",
        r.status,
        summary.conducted > 0 ? `${summary.percentage}% (${summary.attended}/${summary.conducted})` : "\u2014"
      ]) : subjectBreakdown.map((item) => [
        item.subject.code,
        item.subject.name,
        item.conducted,
        item.attended,
        item.missed,
        `${item.percentage}%`
      ]),
      summaryLines: [
        `Roll Number: ${matchedRollStudent.registerNumber}`,
        `Student Name: ${matchedRollStudent.name} \xB7 Section: ${sectionName}`,
        `Conducted: ${summary.conducted} | Attended (P/OD): ${summary.attended} | Absent/Missed: ${summary.missed} | Percentage: ${summary.percentage}%`,
        `Minimum Policy Threshold: ${settings.minAttendancePercent}%`
      ],
      filenameBase: `student-${matchedRollStudent.registerNumber}-attendance-${dateStr}`
    };
    return {
      student: matchedRollStudent,
      sectionName,
      summary,
      studentRecs,
      subjectBreakdown,
      exportPayload
    };
  }, [matchedRollStudent, records, settings, sessionsById, holidaysSet, subjects, sections, dateStr]);
  const scopedStudents = useMemo(() => {
    if (portal === "student") {
      return students.filter((s) => s.id === (effectiveStudentId || students[0]?.id));
    }
    return students.filter((s) => s.isActive && (!sectionFilter || s.sectionId === sectionFilter));
  }, [portal, students, effectiveStudentId, sectionFilter]);
  const scopedRecords = useMemo(() => {
    if (portal === "student") {
      const targetId = effectiveStudentId || students[0]?.id;
      return records.filter((r) => r.studentId === targetId);
    }
    if (portal === "teacher" && effectiveTeacherId) {
      return records.filter((r) => r.teacherId === effectiveTeacherId);
    }
    return records;
  }, [portal, records, effectiveStudentId, effectiveTeacherId, students]);
  const previewPayload = useMemo(() => {
    const label = REPORT_TYPES.find((r) => r.id === reportType)?.label || "Attendance Report";
    let columns = [];
    let rows = [];
    if (reportType === "period_wise" || reportType === "pending_attendance") {
      const list = sessions.filter(
        (s) => (reportType !== "pending_attendance" || s.submissionStatus === "pending" || s.submissionStatus === "draft") && (!sectionFilter || s.sectionId === sectionFilter)
      );
      columns = ["Date", "Period", "Section", "Subject", "Teacher", "Status", "P", "A"];
      rows = list.map((s) => [
        s.date,
        `P${s.periodNumber}`,
        sections.find((x) => x.id === s.sectionId)?.name || s.sectionId,
        s.subjectName || s.subjectCode || "",
        s.teacherName || "",
        s.submissionStatus,
        s.presentCount ?? 0,
        s.absentCount ?? 0
      ]);
    } else if (reportType === "subject_wise") {
      columns = ["Code", "Subject", "Conducted Marks", "Attended", "Missed", "Percentage"];
      rows = subjects.map((sub) => {
        const sum = computeAttendanceSummary(scopedRecords.filter((r) => r.subjectId === sub.id), settings, sessionsById, holidaysSet);
        return [sub.code, sub.name, sum.conducted, sum.attended, sum.missed, `${sum.percentage}%`];
      });
    } else if (reportType === "daily_absentee") {
      const abs = scopedRecords.filter((r) => (r.status === "A" || r.status === "LV" || r.status === "Sus") && (!dateFrom || r.date === dateFrom));
      columns = ["Date", "Period", "Register No", "Student", "Subject", "Status", "Total Attendance"];
      rows = abs.map((r) => {
        const sRecs = records.filter((x) => x.studentId === r.studentId);
        const sSum = computeAttendanceSummary(sRecs, settings, sessionsById, holidaysSet);
        return [
          r.date,
          `P${r.periodNumber}`,
          r.registerNumber || "",
          r.studentName || "",
          r.subjectName || "",
          r.status,
          sSum.conducted > 0 ? `${sSum.percentage}% (${sSum.attended}/${sSum.conducted})` : "\u2014"
        ];
      });
    } else if (reportType === "teacher_compliance") {
      columns = ["Employee ID", "Teacher", "Assigned Sessions", "Submitted", "Pending/Draft", "Compliance %"];
      rows = teachers.map((t) => {
        const mine = sessions.filter((s) => s.teacherId === t.id);
        const sub = mine.filter((s) => s.submissionStatus === "submitted").length;
        const pct = mine.length > 0 ? Math.round(sub / mine.length * 100) : 100;
        return [t.employeeId, t.name, mine.length, sub, mine.length - sub, `${pct}%`];
      });
    } else if (reportType === "substitute_report") {
      columns = ["Date", "Period", "Section", "Original Faculty", "Substitute", "Status"];
      rows = substitutions.map((s) => [
        s.date,
        `P${s.periodNumber}`,
        sections.find((x) => x.id === s.sectionId)?.name || s.sectionId,
        s.originalTeacherName || s.originalTeacherId,
        s.substituteTeacherName || s.substituteTeacherId,
        s.status
      ]);
    } else if (reportType === "department_comparison") {
      columns = ["Code", "Department", "Students", "Conducted", "Attended", "Overall %"];
      rows = departments.map((d) => {
        const dRecs = scopedRecords.filter((r) => r.departmentId === d.id);
        const sum = computeAttendanceSummary(dRecs, settings, sessionsById, holidaysSet);
        return [d.code, d.name, students.filter((st) => st.departmentId === d.id).length, sum.conducted, sum.attended, `${sum.percentage}%`];
      });
    } else if (reportType === "class_comparison") {
      columns = ["Code", "Class", "Students", "Conducted", "Attended", "Overall %"];
      rows = classes.map((c) => {
        const cRecs = scopedRecords.filter((r) => r.classId === c.id);
        const sum = computeAttendanceSummary(cRecs, settings, sessionsById, holidaysSet);
        return [c.code, c.name, students.filter((st) => st.classId === c.id).length, sum.conducted, sum.attended, `${sum.percentage}%`];
      });
    } else if (reportType === "leave_od_summary") {
      columns = ["Type", "Student", "Date / Range", "Details", "Status"];
      rows = [
        ...leaveRequests.map((l) => ["Leave", l.studentName || l.studentId, `${l.startDate} to ${l.endDate}`, l.reason, l.status]),
        ...onDutyRequests.map((o) => ["On Duty", o.studentName || o.studentId, o.date, o.eventTitle, o.status])
      ];
    } else {
      const limitThreshold = reportType === "defaulter_list" ? 65 : settings.minAttendancePercent;
      columns = ["Register No", "Name", "Section", "Conducted", "Attended", "Missed", "Percentage", "Classes Needed"];
      rows = scopedStudents.map((st) => {
        const sum = computeAttendanceSummary(scopedRecords.filter((r) => r.studentId === st.id), settings, sessionsById, holidaysSet);
        const calc = calculateAttendanceTarget({
          conducted: sum.conducted,
          attended: sum.attended,
          requiredPercentage: limitThreshold,
          futureTotalClasses: 0,
          futureAttendedClasses: 0,
          provisional: sum.provisional
        });
        return { st, sum, calc };
      }).filter(
        (x) => reportType === "shortage_list" || reportType === "defaulter_list" ? x.sum.conducted > 0 && x.sum.percentage < limitThreshold : true
      ).map(({ st, sum, calc }) => [
        st.registerNumber,
        st.name,
        sections.find((sec) => sec.id === st.sectionId)?.name || st.sectionId,
        sum.conducted,
        sum.attended,
        sum.missed,
        `${sum.percentage}%`,
        calc.status === "shortage" ? calc.additionalNeeded : 0
      ]);
    }
    return {
      institutionName: settings.institutionName,
      institutionAddress: settings.address,
      title: label,
      subtitle: `Generated on ${dateStr}`,
      dateRange: dateFrom || "Current Academic Term",
      columns,
      rows,
      summaryLines: [`Total rows: ${rows.length}`, `Minimum Required Attendance: ${settings.minAttendancePercent}%`],
      filenameBase: `smartattend-${reportType}-${dateStr}`
    };
  }, [
    reportType,
    dateFrom,
    dateStr,
    sectionFilter,
    sessions,
    sections,
    subjects,
    scopedRecords,
    settings,
    sessionsById,
    holidaysSet,
    teachers,
    substitutions,
    departments,
    students,
    classes,
    leaveRequests,
    onDutyRequests,
    scopedStudents
  ]);
  const handleExport = /* @__PURE__ */ __name(async (fmt) => {
    if (fmt === "print") window.print();
    else if (fmt === "pdf") exportToPDF(previewPayload);
    else if (fmt === "excel") exportToExcel(previewPayload);
    else exportToCSV(previewPayload);
    await recordReportExport({
      reportType,
      format: fmt,
      title: previewPayload.title,
      dateRange: previewPayload.dateRange,
      rowCount: previewPayload.rows.length
    });
    showToast(`Report exported (${fmt.toUpperCase()})`, "success");
  }, "handleExport");
  const handleStudentExport = /* @__PURE__ */ __name(async (fmt) => {
    if (!matchedStudentData) return;
    const payload = matchedStudentData.exportPayload;
    if (fmt === "print") window.print();
    else if (fmt === "pdf") exportToPDF(payload);
    else if (fmt === "excel") exportToExcel(payload);
    else exportToCSV(payload);
    await recordReportExport({
      reportType: "student_individual",
      format: fmt,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length
    });
    showToast(`Downloaded attendance for ${matchedStudentData.student.registerNumber} (${fmt.toUpperCase()})`, "success");
  }, "handleStudentExport");
  if (mode === "history") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
      /* @__PURE__ */ jsx(
        PageHeader,
        {
          title: "Export History",
          subtitle: "Audit log of generated PDF, Excel, CSV, and print attendance reports.",
          actions: /* @__PURE__ */ jsx(Link, { to: "/admin/reports/generate", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Generate Report" })
        }
      ),
      reportExports.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No exports yet", description: "Export any report to PDF, Excel, or CSV to log it here." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Title" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Format" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Date Range" }),
          /* @__PURE__ */ jsx("th", { className: "p-3", children: "Generated By" }),
          /* @__PURE__ */ jsx("th", { className: "p-3 text-right", children: "Rows" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: reportExports.map((ex) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "p-3 font-medium", children: ex.title }),
          /* @__PURE__ */ jsx("td", { className: "p-3 font-mono text-xs uppercase", children: ex.format }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: ex.dateRange || "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-xs", children: ex.generatedByName || ex.generatedByUid }),
          /* @__PURE__ */ jsx("td", { className: "p-3 text-right tabular-nums", children: ex.rowCount ?? 0 })
        ] }, ex.id)) })
      ] }) })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(SrecLetterheadBanner, { subtitle: "Sri Ramakrishna Engineering College \xB7 Department of EEE \xB7 Official Reports & Roll Number Export" }),
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: mode === "dashboard" ? "Reports Dashboard & Generator" : "Attendance Report Generator",
        subtitle: "Download individual student reports by roll number or export institution-wide PDF, Excel, CSV, and print tables.",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2 no-print", children: [
          portal !== "student" && /* @__PURE__ */ jsx(
            Link,
            {
              to: portal === "admin" ? "/admin/attendance/overall" : "/teacher/attendance/overall",
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Overall Attendance Table"
            }
          ),
          portal === "admin" && /* @__PURE__ */ jsx(Link, { to: "/admin/reports/history", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium", children: "Export History" }),
          /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => void handleExport("excel"), className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium", children: [
            /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
            " Excel"
          ] }),
          /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => void handleExport("csv"), className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium", children: [
            /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
            " CSV"
          ] }),
          /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => void handleExport("pdf"), className: "inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white", children: [
            /* @__PURE__ */ jsx(FileText, { className: "w-3.5 h-3.5" }),
            " PDF"
          ] }),
          /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => void handleExport("print"), className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium", children: [
            /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
            " Print"
          ] })
        ] })
      }
    ),
    portal !== "student" && /* @__PURE__ */ jsxs("div", { className: "rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-[#0F294A] dark:text-slate-100", children: "Download Student Attendance by Roll Number" }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
            "Enter any student roll number (e.g. ",
            /* @__PURE__ */ jsx("span", { className: "font-mono", children: "71812503001" }),
            " or ",
            /* @__PURE__ */ jsx("span", { className: "font-mono", children: "2503132" }),
            ") or pick from the directory to download their attendance sheet."
          ] })
        ] }),
        matchedStudentData && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2 no-print", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void handleStudentExport("pdf"),
              className: "inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                /* @__PURE__ */ jsx(FileText, { className: "w-3.5 h-3.5" }),
                " Download Student PDF"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void handleStudentExport("excel"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium",
              children: [
                /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
                " Student Excel"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void handleStudentExport("csv"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium",
              children: [
                /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
                " Student CSV"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => void handleStudentExport("print"),
              className: "inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium",
              children: [
                /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
                " Print"
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3 no-print", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Search Roll Number or Student Name" }),
          /* @__PURE__ */ jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: rollQuery,
                onChange: (e) => setRollQuery(e.target.value),
                placeholder: "Enter Roll No (e.g. 2503132 or 71812503001)...",
                className: "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Or Select Student Directly" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: matchedRollStudent?.id || selectedRollStudentId,
              onChange: (e) => {
                setSelectedRollStudentId(e.target.value);
                setRollQuery("");
              },
              className: "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "Select student by Roll No..." }),
                sortedActiveStudents.map((st) => /* @__PURE__ */ jsxs("option", { value: st.id, children: [
                  st.registerNumber,
                  " \u2014 ",
                  st.name
                ] }, st.id))
              ]
            }
          )
        ] })
      ] }),
      matchedStudentData ? /* @__PURE__ */ jsxs("div", { className: "space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-5 gap-2", children: [
          /* @__PURE__ */ jsxs("div", { className: "border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase font-bold text-slate-500 block", children: "Roll Number" }),
            /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-bold", children: matchedStudentData.student.registerNumber })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 sm:col-span-2", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase font-bold text-slate-500 block", children: "Student Name & Class" }),
            /* @__PURE__ */ jsxs("span", { className: "text-xs font-bold", children: [
              matchedStudentData.student.name,
              " \xB7 ",
              matchedStudentData.sectionName
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase font-bold text-slate-500 block", children: "Attended / Conducted" }),
            /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs font-bold tabular-nums", children: [
              matchedStudentData.summary.attended,
              " / ",
              matchedStudentData.summary.conducted
            ] })
          ] }),
          /* @__PURE__ */ jsxs(
            "div",
            {
              className: `border-2 border-slate-900 dark:border-slate-700 p-2.5 text-white ${matchedStudentData.summary.conducted === 0 ? "bg-slate-700" : matchedStudentData.summary.percentage >= settings.minAttendancePercent ? "bg-emerald-800" : "bg-red-800"}`,
              children: [
                /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase font-bold text-white/80 block", children: "Overall %" }),
                /* @__PURE__ */ jsxs("span", { className: "font-mono text-sm font-bold tabular-nums", children: [
                  matchedStudentData.summary.percentage,
                  "%"
                ] })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full border-collapse border-2 border-slate-900 dark:border-slate-600 text-xs", children: [
          /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-[#0F294A] text-white", children: [
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-left", children: "Course Code" }),
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-left", children: "Subject Name" }),
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-right", children: "Conducted" }),
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-right", children: "Attended" }),
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-right", children: "Missed" }),
            /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2.5 py-1 text-right", children: "%" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { children: matchedStudentData.subjectBreakdown.map((item) => /* @__PURE__ */ jsxs("tr", { className: "bg-white dark:bg-slate-900", children: [
            /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 font-mono font-bold", children: item.subject.code }),
            /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1", children: item.subject.name }),
            /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums", children: item.conducted }),
            /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums", children: item.attended }),
            /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums", children: item.missed }),
            /* @__PURE__ */ jsxs("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right font-bold tabular-nums", children: [
              item.percentage,
              "%"
            ] })
          ] }, item.subject.id)) })
        ] }) }),
        matchedStudentData.studentRecs.length > 0 && /* @__PURE__ */ jsxs("div", { className: "overflow-x-auto", children: [
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400 mb-1", children: [
            "Period-Wise Attendance History (",
            matchedStudentData.studentRecs.length,
            " entries)"
          ] }),
          /* @__PURE__ */ jsxs("table", { className: "w-full border-collapse border-2 border-slate-900 dark:border-slate-600 text-xs", children: [
            /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-800 text-white", children: [
              /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2 py-1 text-left", children: "Date" }),
              /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2 py-1 text-center", children: "Period" }),
              /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2 py-1 text-left", children: "Subject" }),
              /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2 py-1 text-center", children: "Status" }),
              /* @__PURE__ */ jsx("th", { className: "border-2 border-slate-900 px-2 py-1 text-right", children: "Total Attendance" })
            ] }) }),
            /* @__PURE__ */ jsx("tbody", { children: matchedStudentData.studentRecs.slice(0, 25).map((r) => /* @__PURE__ */ jsxs("tr", { children: [
              /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2 py-1 font-mono", children: r.date }),
              /* @__PURE__ */ jsxs("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-center font-mono", children: [
                "P",
                r.periodNumber
              ] }),
              /* @__PURE__ */ jsxs("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2 py-1", children: [
                r.subjectCode,
                " \xB7 ",
                r.subjectName
              ] }),
              /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-center", children: /* @__PURE__ */ jsx(StatusLabel, { status: r.status }) }),
              /* @__PURE__ */ jsx("td", { className: "border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-right tabular-nums font-semibold", children: matchedStudentData.summary.conducted > 0 ? `${matchedStudentData.summary.percentage}% (${matchedStudentData.summary.attended}/${matchedStudentData.summary.conducted})` : "\u2014" })
            ] }, r.id)) })
          ] })
        ] })
      ] }) : rollQuery.trim() ? /* @__PURE__ */ jsxs("p", { className: "text-xs text-red-600 dark:text-red-400", children: [
        "No student matched roll number or name \u201C",
        rollQuery,
        "\u201D."
      ] }) : null
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 no-print", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Report Type" }),
        /* @__PURE__ */ jsx(
          "select",
          {
            value: reportType,
            onChange: (e) => setReportType(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
            children: REPORT_TYPES.map((rt) => /* @__PURE__ */ jsx("option", { value: rt.id, children: rt.label }, rt.id))
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Reference Date" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "date",
            value: dateFrom,
            onChange: (e) => setDateFrom(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          }
        )
      ] }),
      portal !== "student" && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Section Scope" }),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: sectionFilter,
            onChange: (e) => setSectionFilter(e.target.value),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "All Sections" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold", children: previewPayload.title }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
            settings.institutionName,
            " \xB7 ",
            previewPayload.dateRange
          ] })
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 tabular-nums", children: [
          previewPayload.rows.length,
          " rows"
        ] })
      ] }),
      previewPayload.rows.length === 0 ? /* @__PURE__ */ jsx("p", { className: "p-8 text-center text-sm text-slate-500", children: "No data rows match the selected report parameters." }) : /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsx("tr", { children: previewPayload.columns.map((c) => /* @__PURE__ */ jsx("th", { className: "p-3 font-semibold", children: c }, c)) }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: previewPayload.rows.map((row, rIdx) => /* @__PURE__ */ jsx("tr", { children: row.map((cell, cIdx) => /* @__PURE__ */ jsx("td", { className: "p-3 tabular-nums", children: cell }, cIdx)) }, rIdx)) })
      ] })
    ] })
  ] });
}, "ReportsPortalPage");
const NotificationsPortalPage = /* @__PURE__ */ __name(({ portal }) => {
  const { notifications, markNotificationRead } = useData();
  const unread = notifications.filter((n) => !n.isRead);
  const markAll = /* @__PURE__ */ __name(async () => {
    await Promise.all(unread.map((n) => markNotificationRead(n.id)));
  }, "markAll");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Notifications",
        subtitle: `${unread.length} unread alert(s) \xB7 Real-time updates`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx(Link, { to: `/${portal}/announcements`, className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "Announcements" }),
          unread.length > 0 && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void markAll(), className: "rounded-lg bg-[#0F294A] px-3 py-2 text-xs font-medium text-white", children: "Mark All Read" })
        ] })
      }
    ),
    notifications.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No notifications", description: "Attendance reminders, shortage warnings, and request updates appear here." }) : /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: notifications.map((n) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: `rounded-lg border p-4 flex items-start justify-between gap-4 ${n.isRead ? "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" : "border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30"}`,
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx(Bell, { className: "w-4 h-4 mt-0.5 text-[#0F294A] dark:text-blue-400 shrink-0" }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold", children: n.title }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 dark:text-slate-300 mt-0.5", children: n.message })
            ] })
          ] }),
          !n.isRead && /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => void markNotificationRead(n.id),
              className: "text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline whitespace-nowrap",
              children: "Mark Read"
            }
          )
        ]
      },
      n.id
    )) })
  ] });
}, "NotificationsPortalPage");
const AnnouncementsPortalPage = /* @__PURE__ */ __name(({ portal }) => {
  const { announcements, publishAnnouncement } = useData();
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetRole, setTargetRole] = useState("all");
  const [priority, setPriority] = useState("normal");
  const handlePublish = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    await publishAnnouncement({ title, body, targetRole, priority });
    setTitle("");
    setBody("");
    showToast("Announcement published", "success");
  }, "handlePublish");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Institutional Announcements", subtitle: "Official circulars, timetable updates, and attendance notices." }),
    (portal === "admin" || portal === "teacher") && /* @__PURE__ */ jsxs("form", { onSubmit: handlePublish, className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3", children: [
      /* @__PURE__ */ jsxs("h3", { className: "text-sm font-semibold flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(Megaphone, { className: "w-4 h-4" }),
        " Publish Announcement"
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            required: true,
            placeholder: "Announcement title",
            value: title,
            onChange: (e) => setTitle(e.target.value),
            className: "md:col-span-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          }
        ),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: targetRole,
            onChange: (e) => setTargetRole(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Users" }),
              /* @__PURE__ */ jsx("option", { value: "teacher", children: "Teachers Only" }),
              /* @__PURE__ */ jsx("option", { value: "student", children: "Students Only" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: priority,
            onChange: (e) => setPriority(e.target.value),
            className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
            children: [
              /* @__PURE__ */ jsx("option", { value: "normal", children: "Normal Priority" }),
              /* @__PURE__ */ jsx("option", { value: "important", children: "Important" }),
              /* @__PURE__ */ jsx("option", { value: "urgent", children: "Urgent" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
        "textarea",
        {
          required: true,
          rows: 2,
          placeholder: "Write announcement message...",
          value: body,
          onChange: (e) => setBody(e.target.value),
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
        }
      ),
      /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Publish Notice" })
    ] }),
    announcements.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No announcements", description: "Published institutional circulars appear here." }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: announcements.map((a) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold", children: a.title }),
        /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 capitalize", children: [
          "Audience: ",
          a.targetRole,
          " \xB7 ",
          a.priority
        ] })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-600 dark:text-slate-300 mt-1.5", children: a.body }),
      /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-400 mt-2", children: [
        "Published by ",
        a.publishedByName || "Administration"
      ] })
    ] }, a.id)) })
  ] });
}, "AnnouncementsPortalPage");
const AdminUsersPage = /* @__PURE__ */ __name(() => {
  const { users, teachers, students, sections, upsertDoc } = useData();
  const { showToast } = useToast();
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [teacherUsernameOrEmail, setTeacherUsernameOrEmail] = useState("");
  const [teacherDisplayName, setTeacherDisplayName] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [creatingTeacher, setCreatingTeacher] = useState(false);
  const updateUser = /* @__PURE__ */ __name(async (uid, patch) => {
    const existing = users.find((u) => u.uid === uid);
    if (!existing) return;
    await upsertDoc("users", { ...existing, id: uid, ...patch });
    showToast("User updated", "success");
  }, "updateUser");
  const handleSelectTeacherProfile = /* @__PURE__ */ __name((tid) => {
    setSelectedTeacherId(tid);
    const t = teachers.find((x) => x.id === tid);
    if (t) {
      setTeacherUsernameOrEmail(t.email);
      setTeacherDisplayName(t.name);
    }
  }, "handleSelectTeacherProfile");
  const handleCreateTeacherAccount = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const rawIdentifier = teacherUsernameOrEmail.trim();
    if (!rawIdentifier || teacherPassword.length < 8) {
      showToast("Invalid credentials", "warning", "Provide a username/email and password of at least 8 characters.");
      return;
    }
    const matchedTeacher = teachers.find((t) => t.id === selectedTeacherId) || teachers.find(
      (t) => t.email.toLowerCase() === rawIdentifier.toLowerCase() || t.name.toLowerCase().includes(rawIdentifier.toLowerCase())
    );
    const resolvedEmail = rawIdentifier.includes("@") ? rawIdentifier.toLowerCase() : `${rawIdentifier.toLowerCase().replace(/[^a-z0-9._-]/g, "")}@srec.ac.in`;
    const resolvedName = teacherDisplayName.trim() || matchedTeacher?.name || rawIdentifier;
    setCreatingTeacher(true);
    try {
      const { uid, needsEmailConfirm } = await provisionEmailPasswordAccount(
        resolvedEmail,
        teacherPassword,
        {
          role: "teacher",
          teacher_id: matchedTeacher?.id || "",
          full_name: resolvedName
        }
      );
      await upsertDoc("users", {
        id: uid,
        uid,
        email: resolvedEmail,
        displayName: resolvedName,
        role: "teacher",
        teacherId: matchedTeacher?.id || "",
        employeeId: matchedTeacher?.employeeId || "",
        departmentId: matchedTeacher?.departmentId || "dept_eee",
        sectionId: matchedTeacher?.assignedSectionIds?.[0] || "",
        assignedSectionIds: matchedTeacher?.assignedSectionIds || [],
        isActive: true,
        theme: "light",
        language: "en-IN",
        notificationsEnabled: true
      });
      if (matchedTeacher && matchedTeacher.email.toLowerCase() !== resolvedEmail) {
        await upsertDoc("teachers", {
          ...matchedTeacher,
          email: resolvedEmail
        });
      }
      setTeacherPassword("");
      showToast(
        "Teacher login account created",
        needsEmailConfirm ? "warning" : "success",
        needsEmailConfirm ? `Account created for ${resolvedEmail}. Disable "Confirm email" in Supabase Auth \u2192 Providers \u2192 Email so the teacher can sign in immediately.` : `Teacher can now sign in at /login/teacher using "${resolvedEmail}" or their name.`
      );
    } catch (err) {
      showToast(
        "Unable to create teacher account",
        "error",
        err instanceof Error ? err.message : "Check Supabase Email provider settings."
      );
    } finally {
      setCreatingTeacher(false);
    }
  }, "handleCreateTeacherAccount");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "User Account Management",
        subtitle: "Create faculty login credentials, manage roles, and link accounts to Teacher or Student records.",
        actions: /* @__PURE__ */ jsx(Link, { to: "/admin/permissions", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium", children: "Roles & Permissions" })
      }
    ),
    /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleCreateTeacherAccount,
        className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(UserPlus, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Create Teacher Login Account (Username / Email & Password)" })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
            "Only administrators provision faculty logins. Students sign in directly via Google using their ",
            /* @__PURE__ */ jsx("span", { className: "font-mono", children: "@srec.ac.in" }),
            " email address."
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Faculty Profile" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: selectedTeacherId,
                  onChange: (e) => handleSelectTeacherProfile(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Select Faculty (optional)..." }),
                    teachers.map((t) => /* @__PURE__ */ jsxs("option", { value: t.id, children: [
                      t.name,
                      " (",
                      t.employeeId,
                      ")"
                    ] }, t.id))
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Username or Faculty Email" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  value: teacherUsernameOrEmail,
                  onChange: (e) => setTeacherUsernameOrEmail(e.target.value),
                  placeholder: "e.g. Balamurugan or balamurugan.k@srec.ac.in",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Display Name" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: teacherDisplayName,
                  onChange: (e) => setTeacherDisplayName(e.target.value),
                  placeholder: "e.g. Dr. K. Balamurugan",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Initial Password (min 8 chars)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "password",
                  required: true,
                  minLength: 8,
                  value: teacherPassword,
                  onChange: (e) => setTeacherPassword(e.target.value),
                  placeholder: "Enter password...",
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "submit",
              disabled: creatingTeacher,
              className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-60",
              children: [
                /* @__PURE__ */ jsx(UserPlus, { className: "w-3.5 h-3.5" }),
                creatingTeacher ? "Creating Account..." : "Create Teacher Login Account"
              ]
            }
          )
        ]
      }
    ),
    users.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No user accounts found", description: "Users appear automatically upon Google or Email sign-in or once provisioned above." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "User" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Role" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Linked Profile" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Status" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: users.map((u) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsxs("td", { className: "p-3", children: [
          /* @__PURE__ */ jsx("p", { className: "font-medium text-sm", children: u.displayName }),
          /* @__PURE__ */ jsx("p", { className: "text-slate-500", children: u.email })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: u.role,
            onChange: (e) => void updateUser(u.uid, { role: e.target.value }),
            className: "rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1",
            children: [
              /* @__PURE__ */ jsx("option", { value: "admin", children: "Admin" }),
              /* @__PURE__ */ jsx("option", { value: "teacher", children: "Teacher" }),
              /* @__PURE__ */ jsx("option", { value: "student", children: "Student" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "p-3", children: u.role === "teacher" ? /* @__PURE__ */ jsxs(
          "select",
          {
            value: u.teacherId || "",
            onChange: (e) => void updateUser(u.uid, { teacherId: e.target.value }),
            className: "rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select Teacher" }),
              teachers.map((t) => /* @__PURE__ */ jsxs("option", { value: t.id, children: [
                t.employeeId,
                " \u2014 ",
                t.name
              ] }, t.id))
            ]
          }
        ) : u.role === "student" ? /* @__PURE__ */ jsxs(
          "select",
          {
            value: u.studentId || "",
            onChange: (e) => {
              const st = students.find((x) => x.id === e.target.value);
              void updateUser(u.uid, {
                studentId: e.target.value,
                sectionId: st?.sectionId || u.sectionId || ""
              });
            },
            className: "rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select Student" }),
              students.map((st) => /* @__PURE__ */ jsxs("option", { value: st.id, children: [
                st.registerNumber,
                " \u2014 ",
                st.name
              ] }, st.id))
            ]
          }
        ) : /* @__PURE__ */ jsx("span", { className: "text-slate-500", children: "Full Admin Access" }) }),
        /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: u.sectionId || "",
            onChange: (e) => void updateUser(u.uid, { sectionId: e.target.value }),
            className: "rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1",
            children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "\u2014" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "p-3", children: /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => void updateUser(u.uid, { isActive: !u.isActive }),
            className: `rounded border px-2.5 py-1 font-medium ${u.isActive ? "border-emerald-200 text-emerald-700 dark:text-emerald-400" : "border-red-200 text-red-600"}`,
            children: u.isActive ? "Active" : "Suspended"
          }
        ) })
      ] }, u.uid)) })
    ] }) })
  ] });
}, "AdminUsersPage");
const AdminPermissionsPage = /* @__PURE__ */ __name(() => {
  const { roles, upsertDoc } = useData();
  const { showToast } = useToast();
  const defaultRoles = [
    {
      id: "admin",
      name: "Institution Administrator",
      description: "Full access to academic setup, timetable, student import, overrides, audits, and backups.",
      permissions: ["manage_users", "manage_academics", "manage_timetable", "review_requests", "export_reports", "system_settings"]
    },
    {
      id: "teacher",
      name: "Subject Teacher",
      description: "Marks period attendance for assigned classes/substitutions, saves drafts, reviews section leave/corrections.",
      permissions: ["mark_attendance", "save_draft", "view_assigned_students", "review_corrections", "export_section_reports"]
    },
    {
      id: "student",
      name: "Student",
      description: "Views own period/day/subject attendance, uses eligibility calculator, applies for leave/OD/corrections.",
      permissions: ["view_own_attendance", "use_calculator", "apply_leave_od", "request_correction"]
    }
  ];
  const list = roles.length > 0 ? roles : defaultRoles;
  const seedRoles = /* @__PURE__ */ __name(async () => {
    for (const r of defaultRoles) {
      await upsertDoc("roles", r);
    }
    showToast("Role permission definitions saved", "success");
  }, "seedRoles");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Roles & Permissions Matrix",
        subtitle: "Role-based access controls enforced across routes and Supabase PostgreSQL Row Level Security (RLS) policies.",
        actions: /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void seedRoles(), className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Sync Default Role Matrix" })
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4", children: list.map((r) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(ShieldCheck, { className: "w-4 h-4 text-[#0F294A] dark:text-blue-400" }),
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: r.name })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: r.description }),
      /* @__PURE__ */ jsx("ul", { className: "space-y-1 text-xs text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3", children: r.permissions.map((perm) => /* @__PURE__ */ jsxs("li", { className: "font-mono text-[11px]", children: [
        "\u2022 ",
        perm
      ] }, perm)) })
    ] }, r.id)) })
  ] });
}, "AdminPermissionsPage");
const AdminAuditLogsPage = /* @__PURE__ */ __name(() => {
  const { auditLogs } = useData();
  const [q, setQ] = useState("");
  const filtered = auditLogs.filter(
    (l) => !q || l.action.toLowerCase().includes(q.toLowerCase()) || (l.actorEmail || "").toLowerCase().includes(q.toLowerCase()) || (l.details || "").toLowerCase().includes(q.toLowerCase())
  );
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "System Audit Logs", subtitle: "Immutable chronological log of attendance submissions, imports, overrides, and approvals." }),
    /* @__PURE__ */ jsx(
      "input",
      {
        type: "search",
        value: q,
        onChange: (e) => setQ(e.target.value),
        placeholder: "Filter logs by action, actor email, or details...",
        className: "w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
      }
    ),
    filtered.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { title: "No audit logs found", description: "Institutional actions will be recorded automatically." }) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 dark:bg-slate-800/60", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Action" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Actor" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Role" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Entity" }),
        /* @__PURE__ */ jsx("th", { className: "p-3", children: "Details" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filtered.map((l) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono font-medium", children: l.action }),
        /* @__PURE__ */ jsx("td", { className: "p-3", children: l.actorEmail || l.actorUid }),
        /* @__PURE__ */ jsx("td", { className: "p-3 capitalize", children: l.actorRole || "\u2014" }),
        /* @__PURE__ */ jsx("td", { className: "p-3 font-mono", children: l.entityType }),
        /* @__PURE__ */ jsx("td", { className: "p-3 text-slate-500", children: l.details || l.entityId || "\u2014" })
      ] }, l.id)) })
    ] }) })
  ] });
}, "AdminAuditLogsPage");
const AdminBackupsPage = /* @__PURE__ */ __name(() => {
  const {
    backups,
    createBackupSnapshot,
    settings,
    departments,
    classes,
    sections,
    subjects,
    students,
    teachers,
    timetables,
    sessions,
    records
  } = useData();
  const { showToast } = useToast();
  const [label, setLabel] = useState(`Snapshot ${getISTDateParts().dateStr}`);
  const handleCreate = /* @__PURE__ */ __name(async () => {
    await createBackupSnapshot(label);
    showToast("Backup snapshot recorded", "success");
  }, "handleCreate");
  const handleDownloadJson = /* @__PURE__ */ __name(() => {
    const payload = {
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      settings,
      departments,
      classes,
      sections,
      subjects,
      students,
      teachers,
      timetables,
      sessions,
      records
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smartattend-backup-${getISTDateParts().dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("JSON backup downloaded", "success");
  }, "handleDownloadJson");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Backup & Recovery",
        subtitle: "Create audit-logged recovery checkpoints and export complete JSON institutional datasets.",
        actions: /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            onClick: handleDownloadJson,
            className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
              " Download Full JSON Archive"
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Students", value: students.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Teachers", value: teachers.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Attendance Sessions", value: sessions.length }),
      /* @__PURE__ */ jsx(StatCard, { label: "Attendance Records", value: records.length })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row gap-3", children: [
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "text",
          value: label,
          onChange: (e) => setLabel(e.target.value),
          placeholder: "Backup snapshot label...",
          className: "flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
        }
      ),
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => void handleCreate(),
          className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white",
          children: [
            /* @__PURE__ */ jsx(Database, { className: "w-4 h-4" }),
            " Record Snapshot"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "space-y-2.5", children: backups.map((b) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold", children: b.label }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: b.summary })
      ] }),
      /* @__PURE__ */ jsx("span", { className: "font-mono text-xs text-slate-400", children: b.id })
    ] }, b.id)) })
  ] });
}, "AdminBackupsPage");
const AdminSettingsPage = /* @__PURE__ */ __name(() => {
  const { settings, saveSettings } = useData();
  const { showToast } = useToast();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const handleSave = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      showToast("Institution settings saved", "success");
    } finally {
      setSaving(false);
    }
  }, "handleSave");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6 max-w-3xl", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Institution Settings & Attendance Policy",
        subtitle: "Configure attendance calculation weights, working days, timezone, and maintenance mode."
      }
    ),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleSave, className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Institution Name" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: form.institutionName,
              onChange: (e) => setForm({ ...form, institutionName: e.target.value }),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Timezone" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: form.timezone,
              onChange: (e) => setForm({ ...form, timezone: e.target.value }),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Institution Address" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: form.address || "",
            onChange: (e) => setForm({ ...form, address: e.target.value }),
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Minimum Attendance %" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1,
              max: 100,
              value: form.minAttendancePercent,
              onChange: (e) => setForm({ ...form, minAttendancePercent: Number(e.target.value) || 75 }),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Periods Per Day" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              min: 1,
              max: 12,
              value: form.periodsPerDay,
              onChange: (e) => setForm({ ...form, periodsPerDay: Number(e.target.value) || 8 }),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Late Attendance Weight" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              step: "0.25",
              min: 0,
              max: 1,
              value: form.lateWeight ?? 1,
              onChange: (e) => setForm({ ...form, lateWeight: Number(e.target.value) }),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm", children: [
        /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: form.lateCountsAsPresent ?? true,
              onChange: (e) => setForm({ ...form, lateCountsAsPresent: e.target.checked })
            }
          ),
          /* @__PURE__ */ jsx("span", { children: "Count Late (L) as attended using weight above" })
        ] }),
        /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: form.onDutyCountsAsPresent ?? true,
              onChange: (e) => setForm({ ...form, onDutyCountsAsPresent: e.target.checked })
            }
          ),
          /* @__PURE__ */ jsx("span", { children: "Count On-Duty (OD) as attended" })
        ] }),
        /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: form.leaveCountsAsPresent ?? false,
              onChange: (e) => setForm({ ...form, leaveCountsAsPresent: e.target.checked })
            }
          ),
          /* @__PURE__ */ jsx("span", { children: "Count Approved Leave (LV) as attended" })
        ] }),
        /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: form.maintenanceMode ?? false,
              onChange: (e) => setForm({ ...form, maintenanceMode: e.target.checked })
            }
          ),
          /* @__PURE__ */ jsx("span", { children: "Enable Maintenance Mode (redirects non-admin users to /maintenance)" })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center justify-between gap-3 pt-3", children: /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          disabled: saving,
          className: "rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white hover:bg-[#173B69]",
          children: saving ? "Saving..." : "Save Institutional Policy"
        }
      ) })
    ] })
  ] });
}, "AdminSettingsPage");
const ProfileSettingsHelpPage = /* @__PURE__ */ __name(({ portal, section }) => {
  const { profile, authUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { settings, saveSettings, upsertDoc } = useData();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [language, setLanguage] = useState(profile?.language || "en-IN");
  const [newMasterKey, setNewMasterKey] = useState("");
  const [savingMasterKey, setSavingMasterKey] = useState(false);
  if (section === "help") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-3xl", children: [
      /* @__PURE__ */ jsx(PageHeader, { title: "Portal Help & Documentation", subtitle: "Quick operational guides for A T T E N I X workflows." }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-sm text-slate-600 dark:text-slate-300", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "font-semibold text-slate-900 dark:text-slate-100", children: "Independent Subject Teacher Marking" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1", children: "Every scheduled period generates a session tied to its assigned subject teacher or approved substitute. Submitting locks counts atomically and updates daily, subject, monthly, and semester views immediately." })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "font-semibold text-slate-900 dark:text-slate-100", children: "Attendance Status Codes" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1", children: "P (Present), A (Absent), OD (On Duty), Sus (Suspended), and NM (Not Marked / Pending submission)." })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "font-semibold text-slate-900 dark:text-slate-100", children: "Support Contact" }),
          /* @__PURE__ */ jsx("p", { className: "mt-1", children: "For account linking or timetable overrides, contact your department administrator or visit the public Help Center." })
        ] })
      ] })
    ] });
  }
  if (section === "settings") {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-xl", children: [
      /* @__PURE__ */ jsx(PageHeader, { title: "Account Preferences", subtitle: "Customize appearance and notification settings." }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-2", children: "Interface Theme" }),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setTheme("light"),
                className: `rounded-lg px-4 py-2 text-xs font-medium border ${theme === "light" ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700"}`,
                children: "Light Mode"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setTheme("dark"),
                className: `rounded-lg px-4 py-2 text-xs font-medium border ${theme === "dark" ? "bg-[#0F294A] text-white border-[#0F294A]" : "border-slate-200 dark:border-slate-700"}`,
                children: "Dark Mode"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Locale" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: language,
              onChange: (e) => setLanguage(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm",
              children: [
                /* @__PURE__ */ jsx("option", { value: "en-IN", children: "English (India \xB7 IST)" }),
                /* @__PURE__ */ jsx("option", { value: "en-US", children: "English (International)" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: async () => {
              if (profile) {
                await upsertDoc("users", { ...profile, id: profile.uid, theme, language });
                showToast("Preferences saved", "success");
              }
            },
            className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white",
            children: "Save Preferences"
          }
        )
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-5 max-w-2xl", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "My Profile", subtitle: `Portal Role: ${portal.toUpperCase()}` }),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row gap-6 items-start", children: [
      portal === "student" ? /* @__PURE__ */ jsx(
        StudentAvatar,
        {
          name: displayName || profile?.displayName || "",
          gender: profile?.gender || "",
          className: "w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 shadow-sm"
        }
      ) : /* @__PURE__ */ jsx(
        "img",
        {
          src: academicPortrait,
          alt: "Academic profile avatar",
          className: "w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0",
          referrerPolicy: "no-referrer"
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 space-y-3 w-full", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium text-slate-500 mb-1", children: "Display Name" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: displayName,
              onChange: (e) => setDisplayName(e.target.value),
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-500 block", children: "Email" }),
            /* @__PURE__ */ jsx("span", { className: "font-medium", children: authUser?.email || profile?.email })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-100 dark:border-slate-800 p-3", children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-500 block", children: "Linked ID" }),
            /* @__PURE__ */ jsx("span", { className: "font-mono font-medium", children: profile?.teacherId || profile?.studentId || profile?.uid.slice(0, 12) })
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: async () => {
              if (profile) {
                await upsertDoc("users", { ...profile, id: profile.uid, displayName });
                showToast("Profile updated", "success");
              }
            },
            className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white",
            children: "Update Profile"
          }
        )
      ] })
    ] }),
    portal === "admin" && /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-semibold", children: "Common Administrator Password" }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-600 dark:text-slate-400", children: [
          "Attach or rotate the administrator password for your account (",
          authUser?.email || profile?.email,
          ") so authorized coordinators can sign in at ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "/login/admin" }),
          " using username ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "admin" }),
          "."
        ] }),
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/change-password",
            className: "inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
            children: "Set / Update Common Administrator Password"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3", children: [
        /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold", children: "Administrator Master Key" }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-600 dark:text-slate-400", children: [
          "Require an institutional Master Key alongside email/username & password at ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "/login/admin" }),
          ". Stored securely as a SHA-256 hash in Supabase. Status:",
          " ",
          /* @__PURE__ */ jsx("strong", { children: settings.adminMasterKeyHash ? "Configured" : "Not set yet" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "password",
              value: newMasterKey,
              onChange: (e) => setNewMasterKey(e.target.value),
              placeholder: "Enter new Master Key (min 6 characters)...",
              className: "flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled: savingMasterKey,
              onClick: async () => {
                if (newMasterKey.trim().length < 6) {
                  showToast("Master Key too short", "warning", "Use at least 6 characters.");
                  return;
                }
                setSavingMasterKey(true);
                try {
                  const hash = await hashSecretSha256(newMasterKey);
                  await saveSettings({ ...settings, adminMasterKeyHash: hash });
                  setNewMasterKey("");
                  showToast("Administrator Master Key updated", "success");
                } finally {
                  setSavingMasterKey(false);
                }
              },
              className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-60",
              children: savingMasterKey ? "Saving..." : "Save Master Key"
            }
          )
        ] })
      ] })
    ] })
  ] });
}, "ProfileSettingsHelpPage");
export {
  AdminAuditLogsPage,
  AdminBackupsPage,
  AdminPermissionsPage,
  AdminSettingsPage,
  AdminUsersPage,
  AnnouncementsPortalPage,
  CorrectionsPortalPage,
  LeavePortalPage,
  NotificationsPortalPage,
  OnDutyPortalPage,
  ProfileSettingsHelpPage,
  ReportsPortalPage
};
