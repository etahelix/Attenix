var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
function getISTDateParts(date = /* @__PURE__ */ new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short"
  });
  const parts = fmt.formatToParts(date);
  const get = /* @__PURE__ */ __name((t) => parts.find((p) => p.type === t)?.value || "", "get");
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hourNum = Number(get("hour")) % 24;
  const minNum = Number(get("minute"));
  const weekdayMap = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7
  };
  const weekdayShort = get("weekday");
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hourNum).padStart(2, "0")}:${String(minNum).padStart(2, "0")}`,
    dayOfWeek: weekdayMap[weekdayShort] ?? 1,
    minutesOfDay: hourNum * 60 + minNum,
    displayDateTime: `${year}-${month}-${day} ${String(hourNum).padStart(2, "0")}:${String(minNum).padStart(2, "0")} IST`
  };
}
__name(getISTDateParts, "getISTDateParts");
function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}
__name(timeToMinutes, "timeToMinutes");
function detectCurrentPeriod(periods, date = /* @__PURE__ */ new Date()) {
  const { minutesOfDay } = getISTDateParts(date);
  const active = periods.filter((p) => p.isActive && (p.type === "class" || p.type === "lab")).sort((a, b) => a.periodNumber - b.periodNumber);
  for (const p of active) {
    const start = timeToMinutes(p.startTime);
    const end = timeToMinutes(p.endTime);
    if (start >= 0 && end > start && minutesOfDay >= start && minutesOfDay <= end) {
      return p;
    }
  }
  return null;
}
__name(detectCurrentPeriod, "detectCurrentPeriod");
function detectNextPeriod(periods, date = /* @__PURE__ */ new Date()) {
  const { minutesOfDay } = getISTDateParts(date);
  const active = periods.filter((p) => p.isActive && (p.type === "class" || p.type === "lab")).sort((a, b) => a.periodNumber - b.periodNumber);
  for (const p of active) {
    const start = timeToMinutes(p.startTime);
    if (start > minutesOfDay) return p;
  }
  return null;
}
__name(detectNextPeriod, "detectNextPeriod");
function computeAttendanceSummary(records, settings, sessionsById, holidaysSet) {
  const lateCountsAsPresent = settings?.lateCountsAsPresent ?? true;
  const lateWeight = settings?.lateWeight ?? 1;
  const leaveCountsAsPresent = settings?.leaveCountsAsPresent ?? false;
  const onDutyCountsAsPresent = settings?.onDutyCountsAsPresent ?? true;
  let conducted = 0;
  let attended = 0;
  let missed = 0;
  let late = 0;
  let onDuty = 0;
  let leave = 0;
  let suspended = 0;
  let notMarked = 0;
  for (const rec of records) {
    if (holidaysSet?.has(rec.date)) continue;
    const sess = sessionsById?.get(rec.sessionId);
    if (sess && sess.submissionStatus === "cancelled") continue;
    if (rec.status === "NM") {
      notMarked += 1;
      continue;
    }
    conducted += 1;
    if (rec.status === "P") {
      attended += 1;
    } else if (rec.status === "A") {
      missed += 1;
    } else if (rec.status === "L") {
      late += 1;
      if (lateCountsAsPresent) {
        attended += lateWeight;
      } else {
        missed += 1;
      }
    } else if (rec.status === "OD") {
      onDuty += 1;
      if (onDutyCountsAsPresent) {
        attended += 1;
      } else {
        missed += 1;
      }
    } else if (rec.status === "LV") {
      leave += 1;
      if (leaveCountsAsPresent) {
        attended += 1;
      } else {
        missed += 1;
      }
    } else if (rec.status === "Sus") {
      suspended += 1;
      missed += 1;
    }
  }
  const percentage = conducted > 0 ? Math.round(attended / conducted * 1e3) / 10 : 0;
  return {
    conducted,
    attended: Math.round(attended * 100) / 100,
    missed,
    late,
    onDuty,
    leave,
    suspended,
    notMarked,
    percentage,
    provisional: notMarked > 0 || conducted === 0
  };
}
__name(computeAttendanceSummary, "computeAttendanceSummary");
function calculateAttendanceTarget(params) {
  const { conducted, attended, requiredPercentage, futureTotalClasses, futureAttendedClasses, provisional = false } = params;
  const currentPercentage = conducted > 0 ? Math.round(attended / conducted * 1e3) / 10 : 0;
  const projTotal = conducted + Math.max(0, futureTotalClasses);
  const projAttended = attended + Math.min(Math.max(0, futureAttendedClasses), Math.max(0, futureTotalClasses));
  const projectedPercentage = projTotal > 0 ? Math.round(projAttended / projTotal * 1e3) / 10 : 0;
  if (conducted === 0) {
    return {
      currentPercentage: 0,
      conducted,
      attended,
      requiredPercentage,
      status: "provisional_zero",
      additionalNeeded: 0,
      canSkip: 0,
      projectedPercentage,
      provisional: true
    };
  }
  if (requiredPercentage >= 100 && attended < conducted) {
    return {
      currentPercentage,
      conducted,
      attended,
      requiredPercentage,
      status: "unreachable",
      additionalNeeded: Infinity,
      canSkip: 0,
      projectedPercentage,
      provisional
    };
  }
  if (currentPercentage >= requiredPercentage) {
    const canSkip = requiredPercentage > 0 ? Math.max(0, Math.floor((100 * attended - requiredPercentage * conducted) / requiredPercentage)) : 999;
    return {
      currentPercentage,
      conducted,
      attended,
      requiredPercentage,
      status: "safe",
      additionalNeeded: 0,
      canSkip,
      projectedPercentage,
      provisional
    };
  }
  const numerator = requiredPercentage * conducted - 100 * attended;
  const denom = 100 - requiredPercentage;
  if (denom <= 0) {
    return {
      currentPercentage,
      conducted,
      attended,
      requiredPercentage,
      status: "unreachable",
      additionalNeeded: Infinity,
      canSkip: 0,
      projectedPercentage,
      provisional
    };
  }
  const additionalNeeded = Math.max(1, Math.ceil(numerator / denom));
  return {
    currentPercentage,
    conducted,
    attended,
    requiredPercentage,
    status: "shortage",
    additionalNeeded,
    canSkip: 0,
    projectedPercentage,
    provisional
  };
}
__name(calculateAttendanceTarget, "calculateAttendanceTarget");
function detectTimetableConflict(candidate, existingSlots) {
  if (candidate.slotType === "break" || candidate.slotType === "lunch" || candidate.slotType === "free") {
    return { hasConflict: false, reason: null };
  }
  for (const slot of existingSlots) {
    if (slot.id === candidate.id || !slot.isActive) continue;
    if (slot.dayOfWeek !== candidate.dayOfWeek || slot.periodNumber !== candidate.periodNumber) continue;
    if (slot.sectionId === candidate.sectionId && slot.slotType !== "cancelled") {
      return {
        hasConflict: true,
        reason: `Section already has ${slot.subjectName || "a class"} scheduled for Period ${candidate.periodNumber}.`
      };
    }
    if (candidate.teacherId && slot.teacherId === candidate.teacherId && slot.slotType !== "cancelled" && slot.slotType !== "free") {
      return {
        hasConflict: true,
        reason: `Teacher ${slot.teacherName || candidate.teacherId} is already assigned to another section in Period ${candidate.periodNumber}.`
      };
    }
  }
  return { hasConflict: false, reason: null };
}
__name(detectTimetableConflict, "detectTimetableConflict");
function getPeriodDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 50;
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start >= 0 && end > start) return end - start;
  return 50;
}
__name(getPeriodDurationMinutes, "getPeriodDurationMinutes");
function computeLectureHoursSummary({
  records,
  periods = [],
  timetables = [],
  settings,
  sessionsById,
  holidaysSet,
  fromDate
}) {
  const lateCountsAsPresent = settings?.lateCountsAsPresent ?? true;
  const lateWeight = settings?.lateWeight ?? 1;
  const leaveCountsAsPresent = settings?.leaveCountsAsPresent ?? false;
  const onDutyCountsAsPresent = settings?.onDutyCountsAsPresent ?? true;
  const effectiveFrom = fromDate ?? settings?.effectiveFromDate ?? "";

  const periodMap = new Map(periods.map((p) => [p.periodNumber, p]));
  let conductedMinutes = 0;
  let attendedMinutes = 0;
  let missedMinutes = 0;
  let conductedPeriods = 0;

  for (const rec of records) {
    if (effectiveFrom && rec.date && rec.date < effectiveFrom) continue;
    if (holidaysSet?.has(rec.date)) continue;
    const sess = sessionsById?.get(rec.sessionId);
    if (sess && sess.submissionStatus === "cancelled") continue;
    if (rec.status === "NM") continue;

    const ttSlot = timetables.find(
      (t) =>
        t.isActive &&
        t.sectionId === rec.sectionId &&
        t.periodNumber === rec.periodNumber &&
        (!t.subjectId || t.subjectId === rec.subjectId)
    );
    const pSlot = periodMap.get(rec.periodNumber);
    const mins = sess?.durationMinutes > 0
      ? sess.durationMinutes
      : getPeriodDurationMinutes(ttSlot?.startTime || pSlot?.startTime, ttSlot?.endTime || pSlot?.endTime);

    conductedPeriods += 1;
    conductedMinutes += mins;

    if (rec.status === "P") {
      attendedMinutes += mins;
    } else if (rec.status === "L") {
      if (lateCountsAsPresent) attendedMinutes += mins * lateWeight;
      else missedMinutes += mins;
    } else if (rec.status === "OD") {
      if (onDutyCountsAsPresent) attendedMinutes += mins;
      else missedMinutes += mins;
    } else if (rec.status === "LV") {
      if (leaveCountsAsPresent) attendedMinutes += mins;
      else missedMinutes += mins;
    } else if (rec.status === "Sus" || rec.status === "A") {
      missedMinutes += mins;
    }
  }

  const conductedHours = Math.round((conductedMinutes / 60) * 100) / 100;
  const attendedHours = Math.round((attendedMinutes / 60) * 100) / 100;
  const missedHours = Math.round((missedMinutes / 60) * 100) / 100;
  const hoursPercentage = conductedMinutes > 0 ? Math.round((attendedMinutes / conductedMinutes) * 1000) / 10 : 0;

  return {
    conductedPeriods,
    conductedMinutes,
    attendedMinutes: Math.round(attendedMinutes * 100) / 100,
    missedMinutes,
    conductedHours,
    attendedHours,
    missedHours,
    hoursPercentage,
    effectiveFromDate: effectiveFrom || "All Dates"
  };
}
__name(computeLectureHoursSummary, "computeLectureHoursSummary");
function buildHolidayDateSet(holidays) {
  return new Set(holidays.map((h) => h.date));
}
__name(buildHolidayDateSet, "buildHolidayDateSet");
const ELECTRONICS_PRODUCT_DESIGN_STUDENTS = [
  { registerNumber: "71812503001", rollNumber: "01", name: "ADHEESH V", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503007", rollNumber: "07", name: "ARUNKUMAR M", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503010", rollNumber: "10", name: "ASWIN RAAGHAV R", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503011", rollNumber: "11", name: "BARATH M", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503019", rollNumber: "19", name: "GOWRI PRIYA VADANA A", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503021", rollNumber: "21", name: "HARISARRRAN M", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503025", rollNumber: "25", name: "JANANI A P", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503028", rollNumber: "28", name: "KARTHIK P", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503029", rollNumber: "29", name: "KAVINVENKAT J", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503030", rollNumber: "30", name: "KAVIPRIYA K", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503031", rollNumber: "31", name: "KISHORE KUMAR J", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503033", rollNumber: "33", name: "LOKESH KUMAR K", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503034", rollNumber: "34", name: "MANIBHARATHI M", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503035", rollNumber: "35", name: "MANOJ M", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503040", rollNumber: "40", name: "MOHAMMED AATHIF F", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503043", rollNumber: "43", name: "NAGASANMUGAM K", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503044", rollNumber: "44", name: "NAKULAN D", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503046", rollNumber: "46", name: "NAREN KRISHNA S", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503048", rollNumber: "48", name: "NEHA KARTHIKAYANI R S", sectionId: "sec_eee_2a" },
  { registerNumber: "71812503101", rollNumber: "01", name: "NIDARSHANA R G", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503102", rollNumber: "02", name: "NIKHIL BALAJI R", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503103", rollNumber: "03", name: "NIRMAL N", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503104", rollNumber: "04", name: "NITHIN ANNAMALAI R", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503105", rollNumber: "05", name: "NITHIS SELVA S", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503106", rollNumber: "06", name: "PAVITHRA K", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503110", rollNumber: "10", name: "PRITHIKA D R", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503115", rollNumber: "15", name: "ROSAN ANAND", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503119", rollNumber: "19", name: "SANDHEYA G H", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503122", rollNumber: "22", name: "SANJITH S", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503123", rollNumber: "23", name: "SANTHOSH R", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503124", rollNumber: "24", name: "SASHMITHASREE S", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503131", rollNumber: "30", name: "SUBASRI M", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503132", rollNumber: "31", name: "SURYA NARAYANAN K S", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503134", rollNumber: "33", name: "TANISHA N", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503138", rollNumber: "37", name: "VAIBHAVI M", sectionId: "sec_eee_2b" },
  { registerNumber: "71812503142", rollNumber: "41", name: "VIJAYARAHAVH M R", sectionId: "sec_eee_2b" }
];
const EPD_REG_TAILS = new Set(ELECTRONICS_PRODUCT_DESIGN_STUDENTS.map((s) => s.registerNumber.slice(-7)));
const EPD_REG_ORDER = new Map(ELECTRONICS_PRODUCT_DESIGN_STUDENTS.map((s, idx) => [s.registerNumber.slice(-7), idx]));
function normalizeSrecRegisterNumber(regNo) {
  const digits = String(regNo || "").replace(/\D/g, "");
  if (digits.length === 7 && digits.startsWith("2503")) return `7181${digits}`;
  return String(regNo || "").trim();
}
__name(normalizeSrecRegisterNumber, "normalizeSrecRegisterNumber");
function isElectronicsProductDesignSubject(subjectOrSlot) {
  if (!subjectOrSlot) return false;
  const subId = String(subjectOrSlot.subjectId || subjectOrSlot.id || "").toLowerCase();
  const subCode = String(subjectOrSlot.subjectCode || subjectOrSlot.code || "").toLowerCase().trim();
  const subName = String(subjectOrSlot.subjectName || subjectOrSlot.name || "").toLowerCase();
  return (
    subId === "sub_25ee2339"
    || subId === "sub_25ee2328_2339"
    || subCode === "25ee2339"
    || subName.includes("electronics product design")
  );
}
__name(isElectronicsProductDesignSubject, "isElectronicsProductDesignSubject");
function isStudentEnrolledInSubject(student, subjectOrSlot) {
  if (!isElectronicsProductDesignSubject(subjectOrSlot)) return true;
  const digits = String(student?.registerNumber || student?.id || "").replace(/\D/g, "");
  return digits.length >= 7 && EPD_REG_TAILS.has(digits.slice(-7));
}
__name(isStudentEnrolledInSubject, "isStudentEnrolledInSubject");
function filterRosterForAttendanceSlot(students, sessionOrSlot) {
  if (!sessionOrSlot) return [];
  const activeStudents = (students || []).filter((s) => s && s.isActive !== false);
  if (isElectronicsProductDesignSubject(sessionOrSlot)) {
    const byTail = /* @__PURE__ */ new Map();
    activeStudents.forEach((s) => {
      const digits = String(s.registerNumber || s.id || "").replace(/\D/g, "");
      if (digits.length >= 7) {
        const tail = digits.slice(-7);
        if (EPD_REG_TAILS.has(tail) && !byTail.has(tail)) {
          byTail.set(tail, {
            ...s,
            registerNumber: normalizeSrecRegisterNumber(s.registerNumber || tail)
          });
        }
      }
    });
    return ELECTRONICS_PRODUCT_DESIGN_STUDENTS.map((item) => {
      const tail = item.registerNumber.slice(-7);
      const found = byTail.get(tail);
      if (found) return found;
      return {
        id: `stu_${tail}`,
        registerNumber: item.registerNumber,
        rollNumber: item.rollNumber,
        name: item.name,
        email: `${tail}@srec.ac.in`,
        departmentId: "dept_eee",
        classId: item.sectionId === "sec_eee_2a" ? "cls_eee_2a" : "cls_eee_2b",
        sectionId: item.sectionId,
        yearNumber: 2,
        semesterId: "sem_4",
        isActive: true
      };
    }).sort((a, b) => {
      const ia = EPD_REG_ORDER.get(String(a.registerNumber).replace(/\D/g, "").slice(-7)) ?? 999;
      const ib = EPD_REG_ORDER.get(String(b.registerNumber).replace(/\D/g, "").slice(-7)) ?? 999;
      return ia - ib;
    });
  }
  return activeStudents
    .filter((s) => s.sectionId === sessionOrSlot.sectionId)
    .sort((a, b) => (a.registerNumber || "").localeCompare(b.registerNumber || ""));
}
__name(filterRosterForAttendanceSlot, "filterRosterForAttendanceSlot");
export {
  ELECTRONICS_PRODUCT_DESIGN_STUDENTS,
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  computeLectureHoursSummary,
  detectCurrentPeriod,
  detectNextPeriod,
  detectTimetableConflict,
  filterRosterForAttendanceSlot,
  getISTDateParts,
  getPeriodDurationMinutes,
  isElectronicsProductDesignSubject,
  isStudentEnrolledInSubject,
  normalizeSrecRegisterNumber,
  timeToMinutes
};
