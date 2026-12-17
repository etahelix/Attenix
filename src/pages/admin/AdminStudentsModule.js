var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload
} from "lucide-react";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import {
  parseImportFile,
  parsePastedText,
  validateImportRows
} from "../../lib/importParser";
import { computeAttendanceSummary, buildHolidayDateSet } from "../../lib/attendanceMath";
import { ConfirmDialog, EmptyState, PageHeader } from "../../components/UI";
import { StudentAvatar } from "../../components/BrandAssets";
const AdminStudentListPage = /* @__PURE__ */ __name(() => {
  const [searchParams] = useSearchParams();
  const { students, departments, classes, sections, removeDoc } = useData();
  const { showToast } = useToast();
  const [queryText, setQueryText] = useState(searchParams.get("q") || "");
  const [deptFilter, setDeptFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const secMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);
  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return students.filter((s) => {
      if (deptFilter && s.departmentId !== deptFilter) return false;
      if (sectionFilter && s.sectionId !== sectionFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.registerNumber.toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q);
    });
  }, [students, queryText, deptFilter, sectionFilter]);
  const handleDelete = /* @__PURE__ */ __name(async () => {
    if (!deleteTarget) return;
    await removeDoc("students", deleteTarget.id);
    showToast("Student removed", "success", deleteTarget.name);
    setDeleteTarget(null);
  }, "handleDelete");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Student Management",
        subtitle: `${students.length} enrolled institutional students`,
        actions: /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/admin/students/import",
              className: "inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: [
                /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
                "Bulk Import"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/admin/students/add",
              className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
                "Add Student"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative flex-1", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "search",
            value: queryText,
            onChange: (e) => setQueryText(e.target.value),
            placeholder: "Search by student name, register number, or email...",
            className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: deptFilter,
          onChange: (e) => setDeptFilter(e.target.value),
          className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm",
          children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "All Departments" }),
            departments.map((d) => /* @__PURE__ */ jsxs("option", { value: d.id, children: [
              d.code,
              " \u2014 ",
              d.name
            ] }, d.id))
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "select",
        {
          value: sectionFilter,
          onChange: (e) => setSectionFilter(e.target.value),
          className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm",
          children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "All Sections" }),
            sections.map((s) => /* @__PURE__ */ jsxs("option", { value: s.id, children: [
              classMap.get(s.classId)?.code || "",
              " \xB7 ",
              s.name
            ] }, s.id))
          ]
        }
      )
    ] }),
    filtered.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No matching students",
        description: "Add a student manually or bulk import your existing student list from Excel, CSV, Word, or PDF.",
        action: /* @__PURE__ */ jsx(
          Link,
          {
            to: "/admin/students/import",
            className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white",
            children: "Import Student List"
          }
        )
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Register No." }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Student Name" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Department" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Class / Section" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Email" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filtered.map((stu) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50 dark:hover:bg-slate-800/40", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-medium", children: stu.registerNumber }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-medium", children: /* @__PURE__ */ jsxs(
          Link,
          {
            to: `/admin/students/${stu.id}`,
            className: "inline-flex items-center gap-2.5 text-[#0F294A] dark:text-blue-400 hover:underline",
            children: [
              /* @__PURE__ */ jsx(
                StudentAvatar,
                {
                  name: stu.name,
                  gender: stu.gender,
                  className: "w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                }
              ),
              /* @__PURE__ */ jsx("span", { children: stu.name })
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: deptMap.get(stu.departmentId)?.code || stu.departmentId }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          classMap.get(stu.classId)?.code || stu.classId,
          " \xB7 ",
          secMap.get(stu.sectionId)?.name || stu.sectionId
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-500", children: stu.email || "\u2014" }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: stu.isActive ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400", children: stu.isActive ? "Active" : "Inactive" }) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-right whitespace-nowrap space-x-2", children: [
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: `/admin/students/${stu.id}/edit`,
              className: "inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#0F294A]",
              children: [
                /* @__PURE__ */ jsx(Edit3, { className: "w-3.5 h-3.5" }),
                "Edit"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setDeleteTarget(stu),
              className: "inline-flex items-center gap-1 text-red-600 hover:text-red-700",
              children: [
                /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
                "Delete"
              ]
            }
          )
        ] })
      ] }, stu.id)) })
    ] }) }),
    /* @__PURE__ */ jsx(
      ConfirmDialog,
      {
        open: !!deleteTarget,
        title: "Remove Student Record",
        description: `Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.registerNumber})?`,
        confirmLabel: "Remove Student",
        destructive: true,
        onConfirm: handleDelete,
        onCancel: () => setDeleteTarget(null)
      }
    )
  ] });
}, "AdminStudentListPage");
const AdminStudentFormPage = /* @__PURE__ */ __name(({ mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { students, departments, classes, sections, semesters, saveStudent } = useData();
  const { showToast } = useToast();
  const existing = useMemo(() => students.find((s) => s.id === id), [students, id]);
  const [registerNumber, setRegisterNumber] = useState(existing?.registerNumber || "");
  const [rollNumber, setRollNumber] = useState(existing?.rollNumber || "");
  const [name, setName] = useState(existing?.name || "");
  const [email, setEmail] = useState(existing?.email || "");
  const [departmentId, setDepartmentId] = useState(existing?.departmentId || departments[0]?.id || "");
  const [classId, setClassId] = useState(existing?.classId || classes[0]?.id || "");
  const [sectionId, setSectionId] = useState(existing?.sectionId || sections[0]?.id || "");
  const [yearNumber, setYearNumber] = useState(existing?.yearNumber || 1);
  const [semesterId, setSemesterId] = useState(existing?.semesterId || semesters[0]?.id || "");
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (!registerNumber.trim() || !name.trim() || !departmentId || !classId || !sectionId) {
      showToast("Missing required fields", "error", "Register number, name, department, class, and section are required.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !cleanEmail.endsWith("@srec.ac.in") && !cleanEmail.endsWith("@gmail.com")) {
      showToast("Invalid student email", "error", "Use an @srec.ac.in or @gmail.com email address for students.");
      return;
    }
    setSaving(true);
    try {
      const cleanId = mode === "edit" && existing ? existing.id : `stu_${registerNumber.trim().replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      await saveStudent({
        id: cleanId,
        registerNumber: registerNumber.trim(),
        rollNumber: rollNumber.trim(),
        name: name.trim(),
        email: cleanEmail,
        departmentId,
        classId,
        sectionId,
        yearNumber: Number(yearNumber),
        semesterId,
        isActive
      });
      showToast(mode === "add" ? "Student created" : "Student updated", "success");
      navigate("/admin/students");
    } catch (err) {
      showToast("Failed to save student", "error", err instanceof Error ? err.message : "");
    } finally {
      setSaving(false);
    }
  }, "handleSubmit");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6 max-w-2xl", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: mode === "add" ? "Add Student" : `Edit Student: ${existing?.name || id}`,
        subtitle: "Create or update institutional student enrollment"
      }
    ),
    /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Register Number *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  disabled: mode === "edit",
                  value: registerNumber,
                  onChange: (e) => setRegisterNumber(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Roll Number" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: rollNumber,
                  onChange: (e) => setRollNumber(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Full Name *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  value: name,
                  onChange: (e) => setName(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Institutional Email" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "email",
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-3 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Department *" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: departmentId,
                  onChange: (e) => setDepartmentId(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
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
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Class *" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: classId,
                  onChange: (e) => setClassId(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
                    classes.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Section *" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: sectionId,
                  onChange: (e) => setSectionId(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
                    sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
                  ]
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Study Year" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: 1,
                  max: 6,
                  value: yearNumber,
                  onChange: (e) => setYearNumber(Number(e.target.value)),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Semester" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: semesterId,
                  onChange: (e) => setSemesterId(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
                    semesters.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
                  ]
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-medium", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "checkbox",
                checked: isActive,
                onChange: (e) => setIsActive(e.target.checked)
              }
            ),
            "Student Account Active"
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-3 pt-2", children: [
            /* @__PURE__ */ jsx(
              Link,
              {
                to: "/admin/students",
                className: "rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium",
                children: "Cancel"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "submit",
                disabled: saving,
                className: "rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white hover:bg-[#173B69]",
                children: saving ? "Saving..." : "Save Student"
              }
            )
          ] })
        ]
      }
    )
  ] });
}, "AdminStudentFormPage");
const AdminStudentProfilePage = /* @__PURE__ */ __name(() => {
  const { id } = useParams();
  const { students, departments, classes, sections, records, sessions, holidays, settings } = useData();
  const student = students.find((s) => s.id === id);
  const summary = useMemo(() => {
    if (!student) return null;
    const stuRecs = records.filter((r) => r.studentId === student.id);
    const sessMap = new Map(sessions.map((s) => [s.id, s]));
    return computeAttendanceSummary(stuRecs, settings, sessMap, buildHolidayDateSet(holidays));
  }, [student, records, sessions, holidays, settings]);
  if (!student) {
    return /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "Student not found",
        description: "The requested student profile does not exist.",
        action: /* @__PURE__ */ jsx(Link, { to: "/admin/students", className: "text-sm text-[#0F294A] underline", children: "Back to Students" })
      }
    );
  }
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 min-w-0", children: [
        /* @__PURE__ */ jsx(
          StudentAvatar,
          {
            name: student.name,
            gender: student.gender,
            className: "w-16 h-16 rounded-2xl object-cover border-2 border-[#0F294A]/20 dark:border-teal-500/30 shadow-sm shrink-0"
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-bold text-slate-900 dark:text-white truncate", children: student.name }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5", children: `Register No: ${student.registerNumber} \xB7 ${departments.find((d) => d.id === student.departmentId)?.name || ""} \xB7 ${classes.find((c) => c.id === student.classId)?.name || ""} \xB7 ${sections.find((s) => s.id === student.sectionId)?.name || ""}` })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
        /* @__PURE__ */ jsx(
          Link,
          {
            to: `/admin/attendance/student/${student.id}`,
            className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium",
            children: "Full Attendance Log"
          }
        ),
        /* @__PURE__ */ jsx(
          Link,
          {
            to: `/admin/students/${student.id}/edit`,
            className: "rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white",
            children: "Edit Profile"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Overall Attendance" }),
        /* @__PURE__ */ jsxs("p", { className: "mt-1 text-2xl font-semibold tabular-nums", children: [
          summary?.percentage ?? 0,
          "%"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Conducted Periods" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-semibold tabular-nums", children: summary?.conducted ?? 0 })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Attended Periods" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-semibold tabular-nums text-emerald-700", children: summary?.attended ?? 0 })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4", children: [
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Missed Periods" }),
        /* @__PURE__ */ jsx("p", { className: "mt-1 text-2xl font-semibold tabular-nums text-red-700", children: summary?.missed ?? 0 })
      ] })
    ] })
  ] });
}, "AdminStudentProfilePage");
const AdminBulkImportPage = /* @__PURE__ */ __name(() => {
  const navigate = useNavigate();
  const {
    students,
    departments,
    classes,
    sections,
    semesters,
    importHistory,
    bulkImportStudents
  } = useData();
  const { showToast } = useToast();
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [mapping, setMapping] = useState({});
  const [targetDeptId, setTargetDeptId] = useState(departments[0]?.id || "");
  const [targetClassId, setTargetClassId] = useState(classes[0]?.id || "");
  const [targetSectionId, setTargetSectionId] = useState(sections[0]?.id || "");
  const [targetSemesterId, setTargetSemesterId] = useState(semesters[0]?.id || "");
  const [autoAssignIds, setAutoAssignIds] = useState(true);
  const [idPrefix, setIdPrefix] = useState("26STU");
  const [verifiedManual, setVerifiedManual] = useState(false);
  const [importing, setImporting] = useState(false);
  const existingRegs = useMemo(
    () => new Set(students.map((s) => s.registerNumber.toUpperCase())),
    [students]
  );
  const validatedRows = useMemo(() => {
    if (!parsed) return [];
    return validateImportRows(parsed.rows, mapping, existingRegs, autoAssignIds, idPrefix);
  }, [parsed, mapping, existingRegs, autoAssignIds, idPrefix]);
  const validRows = useMemo(
    () => validatedRows.filter((r) => r.errors.length === 0 && !r.isDuplicate),
    [validatedRows]
  );
  const handleFileChange = /* @__PURE__ */ __name(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await parseImportFile(file);
      setParsed(res);
      setMapping(res.suggestedMapping);
      setFileName(file.name);
      setVerifiedManual(!res.requiresManualVerification);
      showToast(`Parsed ${res.rows.length} rows from ${file.name}`, "info");
    } catch (err) {
      showToast("File parse error", "error", err instanceof Error ? err.message : "");
    }
  }, "handleFileChange");
  const handleParsePaste = /* @__PURE__ */ __name(() => {
    if (!pasteText.trim()) return;
    const res = parsePastedText(pasteText);
    setParsed(res);
    setMapping(res.suggestedMapping);
    setFileName("Pasted Student List");
    setVerifiedManual(true);
  }, "handleParsePaste");
  const handleConfirmImport = /* @__PURE__ */ __name(async () => {
    if (!parsed || validRows.length === 0) return;
    if (!targetDeptId || !targetClassId || !targetSectionId) {
      showToast("Target cohort required", "error", "Please select target Department, Class, and Section.");
      return;
    }
    if (parsed.requiresManualVerification && !verifiedManual) {
      showToast("Verification required", "warning", "Please verify extracted PDF/Word rows before confirming import.");
      return;
    }
    setImporting(true);
    try {
      const toImport = validRows.map((r) => ({
        registerNumber: r.registerNumber,
        rollNumber: r.rollNumber,
        name: r.name,
        email: r.email,
        departmentId: targetDeptId,
        classId: targetClassId,
        sectionId: targetSectionId,
        yearNumber: Number(r.year) || 1,
        semesterId: targetSemesterId,
        isActive: true
      }));
      const count = await bulkImportStudents(toImport, {
        fileName: fileName || "Manual Import",
        sourceType: parsed.sourceType,
        totalRows: validatedRows.length,
        skippedCount: validatedRows.length - validRows.length,
        targetSectionId
      });
      showToast(`Imported ${count} students into institutional roster`, "success");
      navigate("/admin/students");
    } catch (err) {
      showToast("Import failed", "error", err instanceof Error ? err.message : "");
    } finally {
      setImporting(false);
    }
  }, "handleConfirmImport");
  const canonicalOptions = [
    { value: "ignore", label: "Ignore Column" },
    { value: "serialNumber", label: "Serial Number" },
    { value: "name", label: "Student Name" },
    { value: "registerNumber", label: "Register Number" },
    { value: "rollNumber", label: "Roll Number" },
    { value: "department", label: "Department" },
    { value: "year", label: "Year" },
    { value: "semester", label: "Semester" },
    { value: "section", label: "Section" },
    { value: "email", label: "Email Address" }
  ];
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Bulk Student Name List Import",
        subtitle: "Import existing student rosters from Excel (.xlsx), CSV, Word (.docx), PDF tables, or pasted text",
        actions: /* @__PURE__ */ jsxs(
          "a",
          {
            href: "/sample-student-import-template.csv",
            download: true,
            className: "inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5" }),
              "Download CSV Template"
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-2 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "1. Upload File (Excel, CSV, Word, PDF)" }),
        /* @__PURE__ */ jsxs("label", { className: "flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40", children: [
          /* @__PURE__ */ jsx(Upload, { className: "w-6 h-6 text-[#0F294A] dark:text-blue-400" }),
          /* @__PURE__ */ jsx("span", { className: "mt-2 text-xs font-medium", children: "Click to select .xlsx, .xls, .csv, .docx, or .pdf" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "file",
              accept: ".xlsx,.xls,.csv,.docx,.pdf",
              onChange: handleFileChange,
              className: "hidden"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-slate-100 dark:border-slate-800", children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold mb-1.5", children: "Or Copy & Paste Roster Rows" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 4,
              value: pasteText,
              onChange: (e) => setPasteText(e.target.value),
              placeholder: "Register No, Student Name, Roll No, Email\n24CSE101, Aarav K, 01, aarav@edu",
              className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs font-mono"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: handleParsePaste,
              className: "mt-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50",
              children: "Parse Pasted Text"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "2. Target Class, Section & ID Policy" }),
        /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Department *" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: targetDeptId,
                onChange: (e) => setTargetDeptId(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select department" }),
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
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Class *" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: targetClassId,
                onChange: (e) => setTargetClassId(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select class" }),
                  classes.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Section *" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: targetSectionId,
                onChange: (e) => setTargetSectionId(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select section" }),
                  sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Semester" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: targetSemesterId,
                onChange: (e) => setTargetSemesterId(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select semester" }),
                  semesters.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2", children: [
          /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-xs", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "checkbox",
                checked: autoAssignIds,
                onChange: (e) => setAutoAssignIds(e.target.checked)
              }
            ),
            "Assign unique institutional Register IDs when missing"
          ] }),
          autoAssignIds && /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: idPrefix,
              onChange: (e) => setIdPrefix(e.target.value),
              placeholder: "ID Prefix (e.g. 26CSE)",
              className: "w-40 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800"
            }
          )
        ] })
      ] })
    ] }),
    parsed && /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "3. Column Mapping & Validation Preview" }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
            "Ready to import: ",
            validRows.length,
            " valid \xB7 ",
            validatedRows.length - validRows.length,
            " skipped/invalid"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          parsed.requiresManualVerification && /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "checkbox",
                checked: verifiedManual,
                onChange: (e) => setVerifiedManual(e.target.checked)
              }
            ),
            "I manually verified extracted PDF/Word names"
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              disabled: importing || validRows.length === 0 || parsed.requiresManualVerification && !verifiedManual,
              onClick: handleConfirmImport,
              className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4" }),
                importing ? "Importing..." : `Confirm & Import ${validRows.length} Students`
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2", children: parsed.headers.map((hdr, idx) => /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-700 p-2", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium truncate mb-1", children: hdr }),
        /* @__PURE__ */ jsx(
          "select",
          {
            value: mapping[idx] || "ignore",
            onChange: (e) => setMapping((prev) => ({ ...prev, [idx]: e.target.value })),
            className: "w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-xs",
            children: canonicalOptions.map((opt) => /* @__PURE__ */ jsx("option", { value: opt.value, children: opt.label }, opt.value))
          }
        )
      ] }, idx)) }),
      /* @__PURE__ */ jsx("div", { className: "overflow-x-auto max-h-96", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
          /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "#" }),
          /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Register No." }),
          /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Student Name" }),
          /* @__PURE__ */ jsx("th", { className: "py-2 pr-3", children: "Email" }),
          /* @__PURE__ */ jsx("th", { className: "py-2", children: "Validation" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: validatedRows.slice(0, 100).map((r) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { className: "py-2 pr-3 tabular-nums", children: r.rowIndex }),
          /* @__PURE__ */ jsx("td", { className: "py-2 pr-3 font-mono", children: r.registerNumber || "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "py-2 pr-3 font-medium", children: r.name || "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "py-2 pr-3 text-slate-500", children: r.email || "\u2014" }),
          /* @__PURE__ */ jsx("td", { className: "py-2", children: r.errors.length === 0 ? /* @__PURE__ */ jsx("span", { className: "text-emerald-700 dark:text-emerald-400", children: "Valid" }) : /* @__PURE__ */ jsx("span", { className: "text-red-600", children: r.errors.join(", ") }) })
        ] }, r.rowIndex)) })
      ] }) })
    ] }),
    importHistory.length > 0 && /* @__PURE__ */ jsxs("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold mb-3", children: "Recent Import History" }),
      /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 dark:divide-slate-800 text-xs", children: importHistory.map((h) => /* @__PURE__ */ jsxs("div", { className: "py-2 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-medium", children: h.fileName }),
          /* @__PURE__ */ jsxs("p", { className: "text-slate-500", children: [
            "Source: ",
            h.sourceType.toUpperCase()
          ] })
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "tabular-nums font-medium", children: [
          h.importedCount,
          " imported / ",
          h.totalRows,
          " rows"
        ] })
      ] }, h.id)) })
    ] })
  ] });
}, "AdminBulkImportPage");
export {
  AdminBulkImportPage,
  AdminStudentFormPage,
  AdminStudentListPage,
  AdminStudentProfilePage
};
