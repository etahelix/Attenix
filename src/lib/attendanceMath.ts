import type {
  AttendanceRecord,
  AttendanceSession,
  Holiday,
  InstitutionSettings,
  PeriodSlot,
  TimetableSlot,
} from '../types/domain';

export interface AttendanceSummary {
  conducted: number;
  attended: number;
  missed: number;
  late: number;
  onDuty: number;
  leave: number;
  suspended: number;
  notMarked: number;
  percentage: number;
  provisional: boolean;
}

export interface CalculatorResult {
  currentPercentage: number;
  conducted: number;
  attended: number;
  requiredPercentage: number;
  status: 'safe' | 'shortage' | 'provisional_zero' | 'unreachable';
  additionalNeeded: number;
  canSkip: number;
  projectedPercentage: number;
  provisional: boolean;
}

export function getISTDateParts(date: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  dayOfWeek: number;
  minutesOfDay: number;
  displayDateTime: string;
} {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const parts = fmt.formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hourNum = Number(get('hour')) % 24;
  const minNum = Number(get('minute'));
  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };
  const weekdayShort = get('weekday');
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hourNum).padStart(2, '0')}:${String(minNum).padStart(2, '0')}`,
    dayOfWeek: weekdayMap[weekdayShort] ?? 1,
    minutesOfDay: hourNum * 60 + minNum,
    displayDateTime: `${year}-${month}-${day} ${String(hourNum).padStart(2, '0')}:${String(minNum).padStart(2, '0')} IST`,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function detectCurrentPeriod(
  periods: PeriodSlot[],
  date: Date = new Date()
): PeriodSlot | null {
  const { minutesOfDay } = getISTDateParts(date);
  const active = periods
    .filter((p) => p.isActive && (p.type === 'class' || p.type === 'lab'))
    .sort((a, b) => a.periodNumber - b.periodNumber);

  for (const p of active) {
    const start = timeToMinutes(p.startTime);
    const end = timeToMinutes(p.endTime);
    if (start >= 0 && end > start && minutesOfDay >= start && minutesOfDay <= end) {
      return p;
    }
  }
  return null;
}

export function detectNextPeriod(
  periods: PeriodSlot[],
  date: Date = new Date()
): PeriodSlot | null {
  const { minutesOfDay } = getISTDateParts(date);
  const active = periods
    .filter((p) => p.isActive && (p.type === 'class' || p.type === 'lab'))
    .sort((a, b) => a.periodNumber - b.periodNumber);

  for (const p of active) {
    const start = timeToMinutes(p.startTime);
    if (start > minutesOfDay) return p;
  }
  return null;
}

export function computeAttendanceSummary(
  records: AttendanceRecord[],
  settings?: Partial<InstitutionSettings>,
  sessionsById?: Map<string, AttendanceSession>,
  holidaysSet?: Set<string>
): AttendanceSummary {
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
    if (sess && sess.submissionStatus === 'cancelled') continue;

    if (rec.status === 'NM') {
      notMarked += 1;
      continue;
    }

    conducted += 1;
    if (rec.status === 'P') {
      attended += 1;
    } else if (rec.status === 'A') {
      missed += 1;
    } else if (rec.status === 'L') {
      late += 1;
      if (lateCountsAsPresent) {
        attended += lateWeight;
      } else {
        missed += 1;
      }
    } else if (rec.status === 'OD') {
      onDuty += 1;
      if (onDutyCountsAsPresent) {
        attended += 1;
      } else {
        missed += 1;
      }
    } else if (rec.status === 'LV') {
      leave += 1;
      if (leaveCountsAsPresent) {
        attended += 1;
      } else {
        missed += 1;
      }
    } else if (rec.status === 'Sus') {
      suspended += 1;
      missed += 1;
    }
  }

  const percentage = conducted > 0 ? Math.round((attended / conducted) * 1000) / 10 : 0;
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
    provisional: notMarked > 0 || conducted === 0,
  };
}

export function calculateAttendanceTarget(params: {
  conducted: number;
  attended: number;
  requiredPercentage: number;
  futureTotalClasses: number;
  futureAttendedClasses: number;
  provisional?: boolean;
}): CalculatorResult {
  const { conducted, attended, requiredPercentage, futureTotalClasses, futureAttendedClasses, provisional = false } = params;
  const currentPercentage = conducted > 0 ? Math.round((attended / conducted) * 1000) / 10 : 0;
  const projTotal = conducted + Math.max(0, futureTotalClasses);
  const projAttended = attended + Math.min(Math.max(0, futureAttendedClasses), Math.max(0, futureTotalClasses));
  const projectedPercentage = projTotal > 0 ? Math.round((projAttended / projTotal) * 1000) / 10 : 0;

  if (conducted === 0) {
    return {
      currentPercentage: 0,
      conducted,
      attended,
      requiredPercentage,
      status: 'provisional_zero',
      additionalNeeded: 0,
      canSkip: 0,
      projectedPercentage,
      provisional: true,
    };
  }

  if (requiredPercentage >= 100 && attended < conducted) {
    return {
      currentPercentage,
      conducted,
      attended,
      requiredPercentage,
      status: 'unreachable',
      additionalNeeded: Infinity,
      canSkip: 0,
      projectedPercentage,
      provisional,
    };
  }

  if (currentPercentage >= requiredPercentage) {
    const canSkip =
      requiredPercentage > 0
        ? Math.max(0, Math.floor((100 * attended - requiredPercentage * conducted) / requiredPercentage))
        : 999;
    return {
      currentPercentage,
      conducted,
      attended,
      requiredPercentage,
      status: 'safe',
      additionalNeeded: 0,
      canSkip,
      projectedPercentage,
      provisional,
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
      status: 'unreachable',
      additionalNeeded: Infinity,
      canSkip: 0,
      projectedPercentage,
      provisional,
    };
  }

  const additionalNeeded = Math.max(1, Math.ceil(numerator / denom));
  return {
    currentPercentage,
    conducted,
    attended,
    requiredPercentage,
    status: 'shortage',
    additionalNeeded,
    canSkip: 0,
    projectedPercentage,
    provisional,
  };
}

export function detectTimetableConflict(
  candidate: Pick<TimetableSlot, 'id' | 'teacherId' | 'sectionId' | 'dayOfWeek' | 'periodNumber' | 'slotType'>,
  existingSlots: TimetableSlot[]
): { hasConflict: boolean; reason: string | null } {
  if (candidate.slotType === 'break' || candidate.slotType === 'lunch' || candidate.slotType === 'free') {
    return { hasConflict: false, reason: null };
  }

  for (const slot of existingSlots) {
    if (slot.id === candidate.id || !slot.isActive) continue;
    if (slot.dayOfWeek !== candidate.dayOfWeek || slot.periodNumber !== candidate.periodNumber) continue;

    if (slot.sectionId === candidate.sectionId && slot.slotType !== 'cancelled') {
      return {
        hasConflict: true,
        reason: `Section already has ${slot.subjectName || 'a class'} scheduled for Period ${candidate.periodNumber}.`,
      };
    }

    if (
      candidate.teacherId &&
      slot.teacherId === candidate.teacherId &&
      slot.slotType !== 'cancelled' &&
      slot.slotType !== 'free'
    ) {
      return {
        hasConflict: true,
        reason: `Teacher ${slot.teacherName || candidate.teacherId} is already assigned to another section in Period ${candidate.periodNumber}.`,
      };
    }
  }
  return { hasConflict: false, reason: null };
}

export function buildHolidayDateSet(holidays: Holiday[]): Set<string> {
  return new Set(holidays.map((h) => h.date));
}
