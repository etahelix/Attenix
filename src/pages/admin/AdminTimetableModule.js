var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsx, jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";
import { useData } from "../../contexts/DataContext";
import { useToast } from "../../contexts/ToastContext";
import { detectTimetableConflict, getISTDateParts } from "../../lib/attendanceMath";
import { PageHeader } from "../../components/UI";
const DAYS = [
  { id: 1, name: "Monday" },
  { id: 2, name: "Tuesday" },
  { id: 3, name: "Wednesday" },
  { id: 4, name: "Thursday" },
  { id: 5, name: "Friday" },
  { id: 6, name: "Saturday" }
];
const AdminTimetableViewPage = /* @__PURE__ */ __name(({ editorMode = false }) => {
  const {
    settings,
    sections,
    classes,
    subjects,
    teachers,
    periods,
    timetables,
    upsertDoc,
    removeDoc,
    generateDailySessionsForDate
  } = useData();
  const { showToast } = useToast();
  const [selectedSectionId, setSelectedSectionId] = useState(sections[0]?.id || "");
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedPeriod, setSelectedPeriod] = useState(1);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "");
  const [slotType, setSlotType] = useState("regular");
  const [room, setRoom] = useState("Room 302");
  const [draggedCard, setDraggedCard] = useState(null);
  const [syncDate, setSyncDate] = useState(getISTDateParts().dateStr);
  const activeSection = sections.find((s) => s.id === selectedSectionId) || sections[0];
  const activeDays = DAYS.filter((d) => settings.workingDays.includes(d.id));
  const periodNumbers = Array.from({ length: settings.periodsPerDay || 8 }, (_, i) => i + 1);
  const slotMap = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    timetables.filter((t) => t.sectionId === (activeSection?.id || "") && t.isActive).forEach((t) => map.set(`${t.dayOfWeek}_${t.periodNumber}`, t));
    return map;
  }, [timetables, activeSection]);
  const assignSlot = /* @__PURE__ */ __name(async (day, period, subId, tchId, type) => {
    if (!activeSection) {
      showToast("Select a section first", "error");
      return;
    }
    const sub = subjects.find((s) => s.id === subId);
    const tch = teachers.find((t) => t.id === tchId);
    const per = periods.find((p) => p.periodNumber === period);
    const slotId = `tt_${activeSection.id}_d${day}_p${period}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const candidate = {
      id: slotId,
      sectionId: activeSection.id,
      classId: activeSection.classId,
      departmentId: activeSection.departmentId,
      dayOfWeek: day,
      periodNumber: period,
      subjectId: sub?.id || "",
      subjectCode: sub?.code || "",
      subjectName: sub?.name || (type === "free" ? "Free Period" : type.toUpperCase()),
      teacherId: tch?.id || "",
      teacherName: tch?.name || "",
      slotType: type,
      startTime: per?.startTime || "08:45",
      endTime: per?.endTime || "09:35",
      room,
      isActive: true
    };
    const conflict = detectTimetableConflict(
      candidate,
      timetables.filter((t) => t.id !== slotId)
    );
    if (conflict.hasConflict) {
      showToast("Timetable Conflict Prevented", "error", conflict.reason || "");
      return;
    }
    await upsertDoc("timetables", candidate);
    showToast(`Saved Day ${day} Period ${period}`, "success");
  }, "assignSlot");
  const handleManualAssign = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    await assignSlot(selectedDay, selectedPeriod, subjectId, teacherId, slotType);
  }, "handleManualAssign");
  const handleGenerateSessions = /* @__PURE__ */ __name(async () => {
    const count = await generateDailySessionsForDate(syncDate);
    showToast(
      count > 0 ? `Generated ${count} attendance sessions for ${syncDate}` : `No new sessions needed for ${syncDate}`,
      "info"
    );
  }, "handleGenerateSessions");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(
      PageHeader,
      {
        title: editorMode ? "Visual Weekly Timetable Editor" : "Timetable Management",
        subtitle: "Monday\u2013Saturday schedule with automatic teacher conflict prevention (Asia/Kolkata)",
        actions: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              value: syncDate,
              onChange: (e) => setSyncDate(e.target.value),
              className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900"
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: handleGenerateSessions,
              className: "inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]",
              children: [
                /* @__PURE__ */ jsx(CalendarPlus, { className: "w-3.5 h-3.5" }),
                "Generate Daily Sessions"
              ]
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center gap-3", children: /* @__PURE__ */ jsx(
      "select",
      {
        value: activeSection?.id || "",
        onChange: (e) => setSelectedSectionId(e.target.value),
        className: "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm",
        children: sections.map((s) => /* @__PURE__ */ jsxs("option", { value: s.id, children: [
          classes.find((c) => c.id === s.classId)?.name || "",
          " \u2014 ",
          s.name
        ] }, s.id))
      }
    ) }),
    editorMode && /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-12 gap-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-4 min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-semibold", children: "Assign Slot or Drag Palette" }),
        /* @__PURE__ */ jsxs("form", { onSubmit: handleManualAssign, className: "space-y-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsx("select", { value: selectedDay, onChange: (e) => setSelectedDay(Number(e.target.value)), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: activeDays.map((d) => /* @__PURE__ */ jsx("option", { value: d.id, children: d.name }, d.id)) }),
            /* @__PURE__ */ jsx("select", { value: selectedPeriod, onChange: (e) => setSelectedPeriod(Number(e.target.value)), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: periodNumbers.map((p) => /* @__PURE__ */ jsxs("option", { value: p, children: [
              "Period ",
              p
            ] }, p)) })
          ] }),
          /* @__PURE__ */ jsxs("select", { value: subjectId, onChange: (e) => setSubjectId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "Select Subject" }),
            subjects.map((s) => /* @__PURE__ */ jsxs("option", { value: s.id, children: [
              s.code,
              " \u2014 ",
              s.name
            ] }, s.id))
          ] }),
          /* @__PURE__ */ jsxs("select", { value: teacherId, onChange: (e) => setTeacherId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "Select Teacher" }),
            teachers.map((t) => /* @__PURE__ */ jsx("option", { value: t.id, children: t.name }, t.id))
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxs("select", { value: slotType, onChange: (e) => setSlotType(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
              /* @__PURE__ */ jsx("option", { value: "regular", children: "Regular Class" }),
              /* @__PURE__ */ jsx("option", { value: "lab", children: "Laboratory" }),
              /* @__PURE__ */ jsx("option", { value: "extra", children: "Extra Class" }),
              /* @__PURE__ */ jsx("option", { value: "special", children: "Special Timetable" }),
              /* @__PURE__ */ jsx("option", { value: "free", children: "Free Period" }),
              /* @__PURE__ */ jsx("option", { value: "cancelled", children: "Cancelled" })
            ] }),
            /* @__PURE__ */ jsx("input", { type: "text", value: room, onChange: (e) => setRoom(e.target.value), placeholder: "Room", className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "submit", className: "w-full rounded-lg bg-[#0F294A] py-2 text-xs font-medium text-white hover:bg-[#173B69]", children: "Save Timetable Slot" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-slate-100 dark:border-slate-800", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mb-2", children: "Drag a subject + teacher card below onto any period cell:" }),
          /* @__PURE__ */ jsx("div", { className: "space-y-1.5 max-h-40 overflow-y-auto", children: subjects.map((sub) => /* @__PURE__ */ jsxs(
            "div",
            {
              draggable: true,
              onDragStart: () => setDraggedCard({ subjectId: sub.id, teacherId: teacherId || teachers[0]?.id || "" }),
              className: "cursor-grab rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 hover:border-[#0F294A]",
              children: [
                sub.code,
                " \u2014 ",
                sub.name
              ]
            },
            sub.id
          )) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "lg:col-span-8 min-w-0 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsx(
        TimetableGrid,
        {
          activeDays,
          periodNumbers,
          slotMap,
          periods,
          editable: true,
          onDropCell: (day, per) => {
            if (draggedCard) {
              void assignSlot(day, per, draggedCard.subjectId, draggedCard.teacherId, "regular");
              setDraggedCard(null);
            }
          },
          onSelectCell: (day, per, existing) => {
            setSelectedDay(day);
            setSelectedPeriod(per);
            if (existing?.subjectId) setSubjectId(existing.subjectId);
            if (existing?.teacherId) setTeacherId(existing.teacherId);
            if (existing?.slotType) setSlotType(existing.slotType);
          },
          onDeleteCell: (id) => removeDoc("timetables", id)
        }
      ) })
    ] }),
    !editorMode && /* @__PURE__ */ jsx("div", { className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsx(
      TimetableGrid,
      {
        activeDays,
        periodNumbers,
        slotMap,
        periods,
        editable: false
      }
    ) })
  ] });
}, "AdminTimetableViewPage");
const TimetableGrid = /* @__PURE__ */ __name(({ activeDays, periodNumbers, slotMap, periods, editable, onDropCell, onSelectCell, onDeleteCell }) => /* @__PURE__ */ jsxs("table", { className: "w-full text-xs border-collapse", children: [
  /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60", children: [
    /* @__PURE__ */ jsx("th", { className: "py-3 px-3 text-left text-slate-500", children: "Day" }),
    periodNumbers.map((p) => {
      const per = periods.find((x) => x.periodNumber === p);
      return /* @__PURE__ */ jsxs("th", { className: "py-3 px-2 text-left text-slate-500 min-w-[120px]", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          "P",
          p
        ] }),
        per && /* @__PURE__ */ jsxs("div", { className: "text-[10px] font-normal tabular-nums", children: [
          per.startTime,
          "\u2013",
          per.endTime
        ] })
      ] }, p);
    })
  ] }) }),
  /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: activeDays.map((day) => /* @__PURE__ */ jsxs("tr", { children: [
    /* @__PURE__ */ jsx("td", { className: "py-3 px-3 font-semibold whitespace-nowrap", children: day.name }),
    periodNumbers.map((p) => {
      const slot = slotMap.get(`${day.id}_${p}`);
      return /* @__PURE__ */ jsx(
        "td",
        {
          onDragOver: (e) => editable && e.preventDefault(),
          onDrop: () => editable && onDropCell?.(day.id, p),
          onClick: () => editable && onSelectCell?.(day.id, p, slot),
          className: `p-2 align-top border-l border-slate-100 dark:border-slate-800 ${editable ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40" : ""}`,
          children: slot ? /* @__PURE__ */ jsxs("div", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-1", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 dark:text-slate-100 leading-tight", children: slot.subjectCode || slot.slotType.toUpperCase() }),
              editable && onDeleteCell && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: (e) => {
                    e.stopPropagation();
                    onDeleteCell(slot.id);
                  },
                  className: "text-slate-400 hover:text-red-600",
                  "aria-label": "Clear slot",
                  children: /* @__PURE__ */ jsx(Trash2, { className: "w-3 h-3" })
                }
              )
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 dark:text-slate-300 truncate", children: slot.subjectName }),
            /* @__PURE__ */ jsx("p", { className: "text-[10px] text-slate-500 truncate", children: slot.teacherName })
          ] }) : /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400", children: "\u2014" })
        },
        p
      );
    })
  ] }, day.id)) })
] }), "TimetableGrid");
const AdminPeriodConfigPage = /* @__PURE__ */ __name(() => {
  const { periods, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();
  const [periodNumber, setPeriodNumber] = useState(periods.length + 1);
  const [label, setLabel] = useState(`Period ${periods.length + 1}`);
  const [startTime, setStartTime] = useState("08:45");
  const [endTime, setEndTime] = useState("09:35");
  const [type, setType] = useState("class");
  const handleSave = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const id = `p${periodNumber}`;
    await upsertDoc("periods", {
      id,
      periodNumber: Number(periodNumber),
      label: label.trim(),
      startTime,
      endTime,
      type,
      isActive: true
    });
    showToast("Period timing saved", "success");
  }, "handleSave");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Period Configuration", subtitle: "Configure bell timings, lunch breaks, interval breaks, and laboratory slots" }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleSave, className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap gap-3 items-end", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Period #" }),
        /* @__PURE__ */ jsx("input", { type: "number", min: 1, max: 16, value: periodNumber, onChange: (e) => setPeriodNumber(Number(e.target.value)), className: "w-20 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Label" }),
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: label, onChange: (e) => setLabel(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Start" }),
        /* @__PURE__ */ jsx("input", { type: "time", value: startTime, onChange: (e) => setStartTime(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "End" }),
        /* @__PURE__ */ jsx("input", { type: "time", value: endTime, onChange: (e) => setEndTime(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Type" }),
        /* @__PURE__ */ jsxs("select", { value: type, onChange: (e) => setType(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [
          /* @__PURE__ */ jsx("option", { value: "class", children: "Class" }),
          /* @__PURE__ */ jsx("option", { value: "lab", children: "Lab" }),
          /* @__PURE__ */ jsx("option", { value: "break", children: "Interval Break" }),
          /* @__PURE__ */ jsx("option", { value: "lunch", children: "Lunch Break" })
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Save Period" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "#" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Label" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Timing (IST)" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Type" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: [...periods].sort((a, b) => a.periodNumber - b.periodNumber).map((p) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-mono", children: p.periodNumber }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-medium", children: p.label }),
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-4 tabular-nums", children: [
          p.startTime,
          " \u2013 ",
          p.endTime
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 capitalize", children: p.type }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-right", children: /* @__PURE__ */ jsx("button", { type: "button", onClick: () => removeDoc("periods", p.id), className: "text-red-600 hover:underline", children: "Remove" }) })
      ] }, p.id)) })
    ] }) })
  ] });
}, "AdminPeriodConfigPage");
const AdminHolidayPage = /* @__PURE__ */ __name(() => {
  const { holidays, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();
  const [date, setDate] = useState(getISTDateParts().dateStr);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("institutional");
  const [description, setDescription] = useState("");
  const handleAdd = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const id = `hol_${date.replace(/[^0-9]/g, "")}_${Date.now().toString(36)}`;
    await upsertDoc("holidays", { id, date, title: title.trim(), type, description: description.trim() });
    setTitle("");
    setDescription("");
    showToast("Holiday added (automatically excluded from attendance)", "success");
  }, "handleAdd");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Holiday Management", subtitle: "Institutional holidays are excluded from conducted periods and shortage calculations" }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleAdd, className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap gap-3 items-end", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Date" }),
        /* @__PURE__ */ jsx("input", { type: "date", required: true, value: date, onChange: (e) => setDate(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-[180px]", children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Holiday Title" }),
        /* @__PURE__ */ jsx("input", { type: "text", required: true, value: title, onChange: (e) => setTitle(e.target.value), placeholder: "e.g. Founders Day", className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Type" }),
        /* @__PURE__ */ jsxs("select", { value: type, onChange: (e) => setType(e.target.value), className: "rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800", children: [
          /* @__PURE__ */ jsx("option", { value: "institutional", children: "Institutional" }),
          /* @__PURE__ */ jsx("option", { value: "public", children: "Public Holiday" }),
          /* @__PURE__ */ jsx("option", { value: "exam", children: "Examination Break" }),
          /* @__PURE__ */ jsx("option", { value: "vacation", children: "Vacation" })
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Add Holiday" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-xs", children: holidays.map((h) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-semibold", children: h.title }),
        /* @__PURE__ */ jsxs("p", { className: "text-slate-500 font-mono", children: [
          h.date,
          " \xB7 ",
          h.type
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: () => removeDoc("holidays", h.id), className: "text-red-600 hover:underline", children: "Remove" })
    ] }, h.id)) })
  ] });
}, "AdminHolidayPage");
const AdminSubstitutionsPage = /* @__PURE__ */ __name(() => {
  const { substitutions, sections, subjects, teachers, sessions, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();
  const [date, setDate] = useState(getISTDateParts().dateStr);
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [periodNumber, setPeriodNumber] = useState(1);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [originalTeacherId, setOriginalTeacherId] = useState(teachers[0]?.id || "");
  const [substituteTeacherId, setSubstituteTeacherId] = useState(teachers[1]?.id || teachers[0]?.id || "");
  const [reason, setReason] = useState("");
  const handleAssignSub = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    const orig = teachers.find((t) => t.id === originalTeacherId);
    const subTch = teachers.find((t) => t.id === substituteTeacherId);
    const subj = subjects.find((s) => s.id === subjectId);
    const sec = sections.find((s) => s.id === sectionId);
    if (!orig || !subTch || !sec) return;
    const id = `sub_${date}_${sec.id}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    await upsertDoc("substitute_assignments", {
      id,
      date,
      sectionId: sec.id,
      classId: sec.classId,
      periodNumber: Number(periodNumber),
      subjectId: subj?.id || "",
      subjectName: subj?.name || "",
      originalTeacherId: orig.id,
      originalTeacherName: orig.name,
      substituteTeacherId: subTch.id,
      substituteTeacherName: subTch.name,
      status: "assigned",
      reason: reason.trim()
    });
    const sessId = `${date}_${sec.id}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const existingSess = sessions.find((s) => s.id === sessId);
    if (existingSess) {
      await upsertDoc("attendance_sessions", { ...existingSess, substituteTeacherId: subTch.id });
    }
    showToast("Substitute faculty authorized", "success");
  }, "handleAssignSub");
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsx(PageHeader, { title: "Substitute Teacher Management", subtitle: "Authorize a substitute faculty member to mark attendance for an absent teacher's period" }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleAssignSub, className: "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Date" }),
        /* @__PURE__ */ jsx("input", { type: "date", value: date, onChange: (e) => setDate(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Section" }),
        /* @__PURE__ */ jsx("select", { value: sectionId, onChange: (e) => setSectionId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: sections.map((s) => /* @__PURE__ */ jsx("option", { value: s.id, children: s.name }, s.id)) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Period" }),
        /* @__PURE__ */ jsx("select", { value: periodNumber, onChange: (e) => setPeriodNumber(Number(e.target.value)), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: [1, 2, 3, 4, 5, 6, 7, 8].map((p) => /* @__PURE__ */ jsxs("option", { value: p, children: [
          "P",
          p
        ] }, p)) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Original Teacher" }),
        /* @__PURE__ */ jsx("select", { value: originalTeacherId, onChange: (e) => setOriginalTeacherId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: teachers.map((t) => /* @__PURE__ */ jsx("option", { value: t.id, children: t.name }, t.id)) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("label", { className: "block text-xs font-medium mb-1", children: "Substitute Teacher" }),
        /* @__PURE__ */ jsx("select", { value: substituteTeacherId, onChange: (e) => setSubstituteTeacherId(e.target.value), className: "w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800", children: teachers.map((t) => /* @__PURE__ */ jsx("option", { value: t.id, children: t.name }, t.id)) })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white", children: "Assign Substitute" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "border-b border-slate-200 dark:border-slate-800 text-left text-slate-500", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Date / Period" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Original Faculty" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Substitute Faculty" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100 dark:divide-slate-800", children: substitutions.map((s) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-4 font-mono", children: [
          s.date,
          " \xB7 P",
          s.periodNumber
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4", children: s.originalTeacherName }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 font-medium", children: s.substituteTeacherName }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 capitalize", children: s.status }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-right", children: /* @__PURE__ */ jsx("button", { type: "button", onClick: () => removeDoc("substitute_assignments", s.id), className: "text-red-600 hover:underline", children: "Revoke" }) })
      ] }, s.id)) })
    ] }) })
  ] });
}, "AdminSubstitutionsPage");
export {
  AdminHolidayPage,
  AdminPeriodConfigPage,
  AdminSubstitutionsPage,
  AdminTimetableViewPage
};
