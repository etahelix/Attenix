var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import { ConfirmDialog, EmptyState, PageHeader } from "../../components/UI";
const AdminTeacherListPage = /* @__PURE__ */ __name(() => {
  const { teachers, departments, subjects, removeDoc, saveTeacher } = useData();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const subMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter(
      (t) => !q || t.name.toLowerCase().includes(q) || t.employeeId.toLowerCase().includes(q) || t.email.toLowerCase().includes(q)
    );
  }, [teachers, search]);
  const toggleActive = /* @__PURE__ */ __name(async (t) => {
    await saveTeacher({ ...t, isActive: !t.isActive });
    showToast(t.isActive ? "Teacher deactivated" : "Teacher activated", "info", t.name);
  }, "toggleActive");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Teacher Management",
        subtitle: `${teachers.length} faculty accounts configured`,
        actions: /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/admin/assignments",
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium",
              children: "Subject Assignments"
            }
          ),
          /* @__PURE__ */ jsxs(
            Link,
            {
              to: "/admin/teachers/add",
              className: "inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
                "Add Teacher"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "relative max-w-md", children: [
      /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          type: "search",
          value: search,
          onChange: (e) => setSearch(e.target.value),
          placeholder: "Search employee ID, name, email...",
          className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
        }
      )
    ] }),
    filtered.length === 0 ? /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "No faculty members found",
        description: "Create individual subject teacher accounts and assign their classes and periods.",
        action: /* @__PURE__ */ jsx(Link, { to: "/admin/teachers/add", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Add Teacher" })
      }
    ) : /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Employee ID" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Name" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Department" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Assigned Subjects" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Email" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: filtered.map((t) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-medium", children: t.employeeId }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-medium", children: /* @__PURE__ */ jsx(Link, { to: `/admin/teachers/${t.id}`, className: "text-[#0F294A] dark:text-blue-400 hover:underline", children: t.name }) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: deptMap.get(t.departmentId)?.code || t.departmentId }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600 dark:text-slate-300", children: (t.assignedSubjectIds || []).map((sid) => subMap.get(sid)?.code || sid).join(", ") || "\u2014" }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-500", children: t.email }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => toggleActive(t),
            className: `text-xs font-medium underline ${t.isActive ? "text-emerald-700" : "text-slate-400"}`,
            children: t.isActive ? "Active" : "Inactive"
          }
        ) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-right whitespace-nowrap space-x-3", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: `/admin/attendance/teacher/${t.id}`,
              className: "inline-flex items-center gap-1 font-medium text-[#0F294A] dark:text-blue-400 hover:underline",
              children: "Attendance Table"
            }
          ),
          /* @__PURE__ */ jsxs(Link, { to: `/admin/teachers/${t.id}/edit`, className: "inline-flex items-center gap-1 hover:underline", children: [
            /* @__PURE__ */ jsx(Edit3, { className: "w-3.5 h-3.5" }),
            "Edit"
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => setDeleteTarget(t),
              className: "inline-flex items-center gap-1 text-red-600",
              children: [
                /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
                "Delete"
              ]
            }
          )
        ] })
      ] }, t.id)) })
    ] }) }),
    /* @__PURE__ */ jsx(
      ConfirmDialog,
      {
        open: !!deleteTarget,
        title: "Delete Teacher Account",
        description: `Remove ${deleteTarget?.name} (${deleteTarget?.employeeId})?`,
        confirmLabel: "Delete",
        destructive: true,
        onConfirm: async () => {
          if (deleteTarget) {
            await removeDoc("teachers", deleteTarget.id);
            await removeDoc("teacher_directory", deleteTarget.id);
            showToast("Teacher removed", "success");
            setDeleteTarget(null);
          }
        },
        onCancel: () => setDeleteTarget(null)
      }
    )
  ] });
}, "AdminTeacherListPage");
const AdminTeacherFormPage = /* @__PURE__ */ __name(({ mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { teachers, departments, sections, subjects, saveTeacher } = useData();
  const { showToast } = useToast();
  const existing = useMemo(() => teachers.find((t) => t.id === id), [teachers, id]);
  const [employeeId, setEmployeeId] = useState(existing?.employeeId || "");
  const [name, setName] = useState(existing?.name || "");
  const [email, setEmail] = useState(existing?.email || "");
  const [departmentId, setDepartmentId] = useState(existing?.departmentId || departments[0]?.id || "");
  const [designation, setDesignation] = useState(existing?.designation || "Assistant Professor");
  const [assignedSectionIds, setAssignedSectionIds] = useState(existing?.assignedSectionIds || []);
  const [assignedSubjectIds, setAssignedSubjectIds] = useState(existing?.assignedSubjectIds || []);
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const toggleArr = /* @__PURE__ */ __name((arr, val, setter) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  }, "toggleArr");
  const handleSubmit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (!employeeId.trim() || !name.trim() || !email.trim() || !departmentId) {
      showToast("Missing required fields", "error");
      return;
    }
    const cleanId = mode === "edit" && existing ? existing.id : `tch_${employeeId.trim().replace(/[^a-zA-Z0-9_-]/g, "_")}`;
    await saveTeacher({
      id: cleanId,
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: email.trim(),
      departmentId,
      designation: designation.trim(),
      assignedSectionIds,
      assignedSubjectIds,
      isActive
    });
    showToast(mode === "add" ? "Teacher account created" : "Teacher updated", "success");
    navigate("/admin/teachers");
  }, "handleSubmit");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6 max-w-2xl", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: mode === "add" ? "Add Subject Teacher" : `Edit Teacher: ${existing?.name || id}`,
        subtitle: "Faculty accounts authenticate independently to mark their assigned periods"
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
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Employee ID *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  disabled: mode === "edit",
                  value: employeeId,
                  onChange: (e) => setEmployeeId(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Faculty Name *" }),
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
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Registered Email *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "email",
                  required: true,
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
                }
              )
            ] }),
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
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Designation" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: designation,
                onChange: (e) => setDesignation(e.target.value),
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-medium mb-1.5", children: "Authorized Sections" }),
            /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: sections.map((s) => /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "checkbox",
                  checked: assignedSectionIds.includes(s.id),
                  onChange: () => toggleArr(assignedSectionIds, s.id, setAssignedSectionIds)
                }
              ),
              s.name
            ] }, s.id)) })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("p", { className: "text-xs font-medium mb-1.5", children: "Assigned Subjects" }),
            /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: subjects.map((sub) => /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "checkbox",
                  checked: assignedSubjectIds.includes(sub.id),
                  onChange: () => toggleArr(assignedSubjectIds, sub.id, setAssignedSubjectIds)
                }
              ),
              sub.code,
              " \u2014 ",
              sub.name
            ] }, sub.id)) })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "inline-flex items-center gap-2 text-xs font-medium", children: [
            /* @__PURE__ */ jsx("input", { type: "checkbox", checked: isActive, onChange: (e) => setIsActive(e.target.checked) }),
            "Account Active"
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex justify-end gap-3 pt-2", children: [
            /* @__PURE__ */ jsx(Link, { to: "/admin/teachers", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm", children: "Cancel" }),
            /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white", children: "Save Teacher" })
          ] })
        ]
      }
    )
  ] });
}, "AdminTeacherFormPage");
const AdminTeacherProfilePage = /* @__PURE__ */ __name(() => {
  const { id } = useParams();
  const { teachers, assignments, departments, subjects, sections } = useData();
  const teacher = teachers.find((t) => t.id === id);
  if (!teacher) {
    return /* @__PURE__ */ jsx(
      EmptyState,
      {
        title: "Teacher not found",
        description: "The requested faculty record does not exist.",
        action: /* @__PURE__ */ jsx(Link, { to: "/admin/teachers", className: "text-sm text-[#0F294A] underline", children: "Back to Teachers" })
      }
    );
  }
  const myAssigns = assignments.filter((a) => a.teacherId === teacher.id);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: teacher.name,
        subtitle: `Employee ID: ${teacher.employeeId} \xB7 ${departments.find((d) => d.id === teacher.departmentId)?.name || ""} \xB7 ${teacher.designation || "Faculty"}`,
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: `/admin/attendance/teacher/${teacher.id}`,
              className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800",
              children: "Open Attendance Table"
            }
          ),
          /* @__PURE__ */ jsx(Link, { to: `/admin/teachers/${teacher.id}/edit`, className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Edit Faculty" })
        ] })
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5", children: [
      /* @__PURE__ */ jsxs("h2", { className: "text-sm font-semibold mb-3", children: [
        "Period & Subject Assignments (",
        myAssigns.length,
        ")"
      ] }),
      /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 dark:divide-slate-800 text-xs", children: myAssigns.length === 0 ? /* @__PURE__ */ jsx("p", { className: "py-4 text-slate-500", children: "No timetable period assignments yet." }) : myAssigns.map((a) => /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("span", { children: [
          "Day ",
          a.dayOfWeek,
          " \xB7 Period ",
          a.periodNumber,
          " (",
          a.startTime,
          "\u2013",
          a.endTime,
          ")"
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "font-medium", children: [
          subjects.find((s) => s.id === a.subjectId)?.name || a.subjectName,
          " \xB7",
          " ",
          sections.find((s) => s.id === a.sectionId)?.name || a.sectionId
        ] })
      ] }, a.id)) })
    ] })
  ] });
}, "AdminTeacherProfilePage");
const AdminTeacherAssignmentsPage = /* @__PURE__ */ __name(() => {
  const {
    teachers,
    subjects,
    classes,
    sections,
    semesters,
    periods,
    assignments,
    upsertDoc,
    removeDoc,
    saveTeacher
  } = useData();
  const { showToast } = useToast();
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [semesterId, setSemesterId] = useState(semesters[0]?.id || "");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [periodNumber, setPeriodNumber] = useState(1);
  const handleAssign = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const tch = teachers.find((t) => t.id === teacherId);
    const sub = subjects.find((s) => s.id === subjectId);
    const per = periods.find((p) => p.periodNumber === periodNumber);
    if (!tch || !sub || !classId || !sectionId) {
      showToast("Select teacher, subject, class, and section", "error");
      return;
    }
    const conflict = assignments.find(
      (a) => a.isActive && a.dayOfWeek === dayOfWeek && a.periodNumber === periodNumber && (a.teacherId === teacherId || a.sectionId === sectionId)
    );
    if (conflict) {
      showToast(
        "Assignment conflict detected",
        "error",
        `Day ${dayOfWeek} Period ${periodNumber} already assigned (${conflict.teacherName} / ${conflict.subjectName}).`
      );
      return;
    }
    const id = `asg_${sectionId}_d${dayOfWeek}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    await upsertDoc("teacher_assignments", {
      id,
      teacherId: tch.id,
      teacherName: tch.name,
      subjectId: sub.id,
      subjectCode: sub.code,
      subjectName: sub.name,
      departmentId: sub.departmentId,
      classId,
      sectionId,
      semesterId,
      dayOfWeek,
      periodNumber,
      startTime: per?.startTime || "08:45",
      endTime: per?.endTime || "09:35",
      isActive: true
    });
    await upsertDoc("timetables", {
      id: `tt_${sectionId}_d${dayOfWeek}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_"),
      sectionId,
      classId,
      departmentId: sub.departmentId,
      dayOfWeek,
      periodNumber,
      subjectId: sub.id,
      subjectCode: sub.code,
      subjectName: sub.name,
      teacherId: tch.id,
      teacherName: tch.name,
      slotType: sub.type === "lab" ? "lab" : "regular",
      startTime: per?.startTime || "08:45",
      endTime: per?.endTime || "09:35",
      isActive: true
    });
    const nextSections = Array.from(/* @__PURE__ */ new Set([...tch.assignedSectionIds || [], sectionId]));
    const nextSubjects = Array.from(/* @__PURE__ */ new Set([...tch.assignedSubjectIds || [], sub.id]));
    await saveTeacher({
      ...tch,
      assignedSectionIds: nextSections,
      assignedSubjectIds: nextSubjects
    });
    showToast("Subject & period assigned to faculty", "success");
  }, "handleAssign");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: "Teacher Subject Assignments",
        subtitle: "Assign faculty members to subjects, classes, sections, days, and periods"
      }
    ),
    /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleAssign,
        className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end",
        children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Teacher" }),
            /* @__PURE__ */ jsxs("select", { value: teacherId, onChange: (e) => setTeacherId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              teachers.map((t) => /* @__PURE__ */ jsx("option", { value: t.id, children: t.name }, t.id))
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Subject" }),
            /* @__PURE__ */ jsxs("select", { value: subjectId, onChange: (e) => setSubjectId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              subjects.map((s) => /* @__PURE__ */ jsxs("option", { value: s.id, children: [
                s.code,
                " \u2014 ",
                s.name
              ] }, s.id))
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Class" }),
            /* @__PURE__ */ jsxs("select", { value: classId, onChange: (e) => setClassId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              classes.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Section" }),
            /* @__PURE__ */ jsxs("select", { value: sectionId, onChange: (e) => setSectionId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id))
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Day" }),
              /* @__PURE__ */ jsx("select", { value: dayOfWeek, onChange: (e) => setDayOfWeek(Number(e.target.value)), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs bg-white dark:bg-slate-800", children: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => /* @__PURE__ */ jsx("option", { value: i + 1, children: d }, d)) })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Period" }),
              /* @__PURE__ */ jsx("select", { value: periodNumber, onChange: (e) => setPeriodNumber(Number(e.target.value)), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs bg-white dark:bg-slate-800", children: [1, 2, 3, 4, 5, 6, 7, 8].map((p) => /* @__PURE__ */ jsxs("option", { value: p, children: [
                "P",
                p
              ] }, p)) })
            ] })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]", children: "Assign Period" })
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Day / Period" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Faculty" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Subject" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Section" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: assignments.map((a) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-4 font-mono", children: [
          "D",
          a.dayOfWeek,
          " \xB7 P",
          a.periodNumber
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-medium", children: a.teacherName }),
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-4", children: [
          a.subjectCode,
          " \u2014 ",
          a.subjectName
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4", children: sections.find((s) => s.id === a.sectionId)?.name || a.sectionId }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-right", children: /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            onClick: () => removeDoc("teacher_assignments", a.id),
            className: "text-red-600 hover:underline",
            children: "Remove"
          }
        ) })
      ] }, a.id)) })
    ] }) })
  ] });
}, "AdminTeacherAssignmentsPage");
const AdminAcademicsCrudPage = /* @__PURE__ */ __name(({ entity }) => {
  const {
    departments,
    classes,
    sections,
    subjects,
    academicYears,
    semesters,
    upsertDoc,
    removeDoc
  } = useData();
  const { showToast } = useToast();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [extra, setExtra] = useState("");
  const [deptId, setDeptId] = useState(departments[0]?.id || "");
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [yearId, setYearId] = useState(academicYears[0]?.id || "");
  const [numVal, setNumVal] = useState(1);
  const titles = {
    departments: "Department Management",
    classes: "Class Management",
    sections: "Section Management",
    subjects: "Subject Management",
    academic_years: "Academic Year Management",
    semesters: "Semester Management"
  };
  const handleCreate = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const id = `${entity.slice(0, 3)}_${Date.now().toString(36)}`;
    if (entity === "departments") {
      await upsertDoc("departments", { id, code: code.trim(), name: name.trim(), headName: extra.trim(), isActive: true });
    } else if (entity === "classes") {
      await upsertDoc("classes", { id, code: code.trim(), name: name.trim(), departmentId: deptId, yearNumber: Number(numVal), isActive: true });
    } else if (entity === "sections") {
      await upsertDoc("sections", { id, name: name.trim(), classId, departmentId: deptId, capacity: Number(numVal) || 60, isActive: true });
    } else if (entity === "subjects") {
      await upsertDoc("subjects", { id, code: code.trim(), name: name.trim(), departmentId: deptId, classId, type: extra || "theory", isActive: true });
    } else if (entity === "academic_years") {
      await upsertDoc("academic_years", { id, name: name.trim(), startDate: code.trim() || "2026-07-01", endDate: extra.trim() || "2027-05-31", isCurrent: true });
    } else if (entity === "semesters") {
      await upsertDoc("semesters", { id, academicYearId: yearId, name: name.trim(), number: Number(numVal), isCurrent: true });
    }
    setCode("");
    setName("");
    setExtra("");
    showToast("Record saved", "success");
  }, "handleCreate");
  const rows = entity === "departments" ? departments : entity === "classes" ? classes : entity === "sections" ? sections : entity === "subjects" ? subjects : entity === "academic_years" ? academicYears : semesters;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: titles[entity], subtitle: "Manage institutional academic hierarchy" }),
    /* @__PURE__ */ jsxs(
      "form",
      {
        onSubmit: handleCreate,
        className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-end gap-3",
        children: [
          (entity === "departments" || entity === "classes" || entity === "subjects" || entity === "academic_years") && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: entity === "academic_years" ? "Start Date" : "Code" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: code,
                onChange: (e) => setCode(e.target.value),
                placeholder: entity === "academic_years" ? "2026-07-01" : "CSE",
                className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-[180px]", children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Name *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: name,
                onChange: (e) => setName(e.target.value),
                placeholder: "Enter name...",
                className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              }
            )
          ] }),
          (entity === "classes" || entity === "sections" || entity === "subjects") && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Department" }),
            /* @__PURE__ */ jsxs("select", { value: deptId, onChange: (e) => setDeptId(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              departments.map((d) => /* @__PURE__ */ jsx("option", { value: d.id, children: d.code }, d.id))
            ] })
          ] }),
          (entity === "sections" || entity === "subjects") && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Class" }),
            /* @__PURE__ */ jsxs("select", { value: classId, onChange: (e) => setClassId(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              classes.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
            ] })
          ] }),
          entity === "semesters" && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Academic Year" }),
            /* @__PURE__ */ jsxs("select", { value: yearId, onChange: (e) => setYearId(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
              academicYears.map((y) => /* @__PURE__ */ jsx("option", { value: y.id, children: y.name }, y.id))
            ] })
          ] }),
          (entity === "classes" || entity === "sections" || entity === "semesters") && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: entity === "sections" ? "Capacity" : entity === "classes" ? "Year" : "Sem #" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: 1,
                value: numVal,
                onChange: (e) => setNumVal(Number(e.target.value)),
                className: "w-24 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              }
            )
          ] }),
          (entity === "departments" || entity === "subjects" || entity === "academic_years") && /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: entity === "departments" ? "HOD Name" : entity === "academic_years" ? "End Date" : "Type (theory/lab)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: extra,
                onChange: (e) => setExtra(e.target.value),
                placeholder: entity === "subjects" ? "theory" : "",
                className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Add Record" })
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "ID" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Name" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Details" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: rows.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-mono", children: r.id }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-medium", children: r.name || r.id }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-slate-500", children: "code" in r ? r.code : "startDate" in r ? `${r.startDate} \u2013 ${r.endDate}` : "" }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-right", children: /* @__PURE__ */ jsx("button", { type: "button", onClick: () => removeDoc(entity, r.id), className: "text-red-600 hover:underline", children: "Delete" }) })
      ] }, r.id)) })
    ] }) })
  ] });
}, "AdminAcademicsCrudPage");
export {
  AdminAcademicsCrudPage,
  AdminTeacherAssignmentsPage,
  AdminTeacherFormPage,
  AdminTeacherListPage,
  AdminTeacherProfilePage
};
