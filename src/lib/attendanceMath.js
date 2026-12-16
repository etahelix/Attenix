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
export {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  computeLectureHoursSummary,
  detectCurrentPeriod,
  detectNextPeriod,
  detectTimetableConflict,
  getISTDateParts,
  getPeriodDurationMinutes,
  timeToMinutes
};
