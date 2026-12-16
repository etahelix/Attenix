import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Save,
  Search,
  Send,
  Table2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  getISTDateParts,
} from '../../lib/attendanceMath';
import {
  exportToCSV,
  exportToExcel,
  exportToPDF,
  type ExportTablePayload,
} from '../../lib/reportExport';
import {
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META,
} from '../../components/UI';
import { SrecLetterheadBanner } from '../../components/BrandAssets';
import type {
  AttendanceSession,
  AttendanceStatus,
  DraftEntry,
} from '../../types/domain';

const DAY_NAMES = [
  '',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const MARK_STATUSES: Exclude<AttendanceStatus, 'NM'>[] = [
  'P',
  'A',
  'OD',
  'Sus',
];

interface ResolvedTeacherSlot {
  key: string;
  sectionId: string;
  classId: string;
  departmentId: string;
  dayOfWeek: number;
  periodNumber: number;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  startTime: string;
  endTime: string;
  room: string;
  primaryTeacherId: string;
  slotType: string;
}

function getDayOfWeekFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 1;
  return getISTDateParts(new Date(Date.UTC(y, m - 1, d, 6, 0, 0))).dayOfWeek;
}

function buildTeacherSlots(
  teacherId: string,
  timetables: ReturnType<typeof useData>['timetables'],
  assignments: ReturnType<typeof useData>['assignments'],
  periods: ReturnType<typeof useData>['periods'],
  sections: ReturnType<typeof useData>['sections']
): ResolvedTeacherSlot[] {
  if (!teacherId) return [];
  const map = new Map<string, ResolvedTeacherSlot>();
  const perMap = new Map(periods.map((p) => [p.periodNumber, p]));
  const secMap = new Map(sections.map((s) => [s.id, s]));

  assignments
    .filter((a) => a.isActive && a.teacherId === teacherId)
    .forEach((a) => {
      const key = `${a.sectionId}_d${a.dayOfWeek}_p${a.periodNumber}`;
      const tt = timetables.find(
        (t) =>
          t.isActive &&
          t.sectionId === a.sectionId &&
          t.dayOfWeek === a.dayOfWeek &&
          t.periodNumber === a.periodNumber
      );
      const per = perMap.get(a.periodNumber);
      const sec = secMap.get(a.sectionId);
      map.set(key, {
        key,
        sectionId: a.sectionId,
        classId: a.classId || sec?.classId || '',
        departmentId: a.departmentId || sec?.departmentId || 'dept_eee',
        dayOfWeek: a.dayOfWeek,
        periodNumber: a.periodNumber,
        subjectId: a.subjectId,
        subjectCode: a.subjectCode || tt?.subjectCode || '',
        subjectName: a.subjectName || tt?.subjectName || 'Subject',
        startTime: a.startTime || per?.startTime || '',
        endTime: a.endTime || per?.endTime || '',
        room: tt?.room || (a.sectionId === 'sec_eee_2a' ? 'Hall C202' : 'Hall C203'),
        primaryTeacherId: tt?.teacherId || teacherId,
        slotType: tt?.slotType || 'regular',
      });
    });

  timetables
    .filter(
      (t) =>
        t.isActive &&
        t.subjectId &&
        (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
    )
    .forEach((t) => {
      const key = `${t.sectionId}_d${t.dayOfWeek}_p${t.periodNumber}`;
      if (map.has(key)) return;
      const per = perMap.get(t.periodNumber);
      map.set(key, {
        key,
        sectionId: t.sectionId,
        classId: t.classId,
        departmentId: t.departmentId || 'dept_eee',
        dayOfWeek: t.dayOfWeek,
        periodNumber: t.periodNumber,
        subjectId: t.subjectId || '',
        subjectCode: t.subjectCode || '',
        subjectName: t.subjectName || 'Subject',
        startTime: t.startTime || per?.startTime || '',
        endTime: t.endTime || per?.endTime || '',
        room: t.room || '',
        primaryTeacherId: t.teacherId || teacherId,
        slotType: t.slotType,
      });
    });

  return Array.from(map.values()).sort(
    (a, b) =>
      a.dayOfWeek - b.dayOfWeek ||
      a.periodNumber - b.periodNumber ||
      a.sectionId.localeCompare(b.sectionId)
  );
}

export const TeacherAttendanceDirectoryPage: React.FC = () => {
  const {
    teachers,
    departments,
    subjects,
    sections,
    timetables,
    assignments,
    periods,
    sessions,
    settings,
  } = useData();
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const subMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const secMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers
      .map((t) => {
        const slots = buildTeacherSlots(t.id, timetables, assignments, periods, sections);
        const teacherSectionIds = Array.from(new Set(slots.map((s) => s.sectionId)));
        const teacherSubjectCodes = Array.from(
          new Set(
            slots
              .map((s) => s.subjectCode || subMap.get(s.subjectId)?.code || '')
              .filter(Boolean)
          )
        );
        const submittedCount = sessions.filter(
          (s) =>
            (s.teacherId === t.id || s.coTeacherIds?.includes(t.id)) &&
            s.submissionStatus === 'submitted'
        ).length;
        return {
          teacher: t,
          slots,
          teacherSectionIds,
          teacherSubjectCodes,
          submittedCount,
        };
      })
      .filter((row) => {
        if (sectionFilter && !row.teacherSectionIds.includes(sectionFilter)) return false;
        if (q) {
          const matchName = row.teacher.name.toLowerCase().includes(q);
          const matchEmp = row.teacher.employeeId.toLowerCase().includes(q);
          const matchSub = row.teacherSubjectCodes.some((c) => c.toLowerCase().includes(q));
          if (!matchName && !matchEmp && !matchSub) return false;
        }
        return true;
      });
  }, [teachers, timetables, assignments, periods, sections, subMap, sessions, search, sectionFilter]);

  return (
    <div className="space-y-6">
      <SrecLetterheadBanner subtitle="Department of EEE · Faculty Attendance Registers" />
      <PageHeader
        title="Teacher-Wise Attendance Registers"
        subtitle={`${settings.institutionName} · Separate table-format attendance register for each of the ${teachers.length} faculty members`}
        actions={
          <Link
            to="/admin/attendance/overall"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
          >
            <Table2 className="w-4 h-4" />
            Overall Attendance Table
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teacher name, ID, or course code..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Classes (II EEE A &amp; B)</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No faculty registers match"
          description="Clear search or section filters to view all assigned SREC faculty members."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                <th className="py-3 px-4 w-12">S.No</th>
                <th className="py-3 px-4">Faculty ID</th>
                <th className="py-3 px-4">Faculty Name</th>
                <th className="py-3 px-4">Dept / Designation</th>
                <th className="py-3 px-4">Classes</th>
                <th className="py-3 px-4">Assigned Courses</th>
                <th className="py-3 px-4 text-right">Periods / Week</th>
                <th className="py-3 px-4 text-right">Submitted</th>
                <th className="py-3 px-4 text-right">Attendance Register</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ teacher, slots, teacherSectionIds, teacherSubjectCodes, submittedCount }, idx) => (
                <tr key={teacher.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 tabular-nums text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 font-mono">{teacher.employeeId}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    {teacher.name}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                    {deptMap.get(teacher.departmentId)?.code || teacher.departmentId} ·{' '}
                    {teacher.designation || 'Faculty'}
                  </td>
                  <td className="py-3 px-4">
                    {teacherSectionIds.map((sid) => secMap.get(sid)?.name || sid).join(', ') || '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {teacherSubjectCodes.join(', ') || '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium">{slots.length}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{submittedCount}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/admin/attendance/teacher/${teacher.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Open Table
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const TeacherAttendanceTablePage: React.FC<{ portal: 'admin' | 'teacher' }> = ({
  portal,
}) => {
  const { teacherId: paramTeacherId } = useParams<{ teacherId?: string }>();
  const navigate = useNavigate();
  const { effectiveTeacherId, isRealAdmin } = useAuth();
  const {
    settings,
    teachers,
    departments,
    classes,
    sections,
    subjects,
    students,
    periods,
    timetables,
    assignments,
    sessions,
    records,
    drafts,
    holidays,
    saveAttendanceDraft,
    submitAttendanceTransaction,
    recordReportExport,
  } = useData();
  const { showToast } = useToast();

  const resolvedTeacherId = useMemo(() => {
    if (paramTeacherId) return paramTeacherId;
    if (effectiveTeacherId) return effectiveTeacherId;
    if (isRealAdmin && teachers[0]) return teachers[0].id;
    return teachers[0]?.id || '';
  }, [paramTeacherId, effectiveTeacherId, isRealAdmin, teachers]);

  const teacher = useMemo(
    () => teachers.find((t) => t.id === resolvedTeacherId) || null,
    [teachers, resolvedTeacherId]
  );

  const [selectedDate, setSelectedDate] = useState(() => getISTDateParts().dateStr);
  const [selectedSlotKey, setSelectedSlotKey] = useState('');
  const [showAllWeekSlots, setShowAllWeekSlots] = useState(false);
  const [tab, setTab] = useState<'mark' | 'matrix'>('mark');
  const [search, setSearch] = useState('');
  const [entriesMap, setEntriesMap] = useState<Record<string, DraftEntry>>({});
  const [saving, setSaving] = useState(false);

  const allTeacherSlots = useMemo(
    () => buildTeacherSlots(resolvedTeacherId, timetables, assignments, periods, sections),
    [resolvedTeacherId, timetables, assignments, periods, sections]
  );

  const selectedDayOfWeek = useMemo(() => getDayOfWeekFromDateStr(selectedDate), [selectedDate]);

  const daySlots = useMemo(
    () => allTeacherSlots.filter((s) => s.dayOfWeek === selectedDayOfWeek),
    [allTeacherSlots, selectedDayOfWeek]
  );

  // Also deduplicate unique course+section combos for fallback when weekend or manual selection is enabled
  const uniqueCourseSectionSlots = useMemo(() => {
    const seen = new Set<string>();
    const list: ResolvedTeacherSlot[] = [];
    allTeacherSlots.forEach((s) => {
      const uniqueKey = `${s.sectionId}_${s.subjectId}_${s.periodNumber}`;
      if (!seen.has(uniqueKey)) {
        seen.add(uniqueKey);
        list.push(s);
      }
    });
    return list;
  }, [allTeacherSlots]);

  const selectableSlots = useMemo(() => {
    if (!showAllWeekSlots && daySlots.length > 0) return daySlots;
    return showAllWeekSlots ? allTeacherSlots : uniqueCourseSectionSlots;
  }, [showAllWeekSlots, daySlots, allTeacherSlots, uniqueCourseSectionSlots]);

  useEffect(() => {
    if (selectableSlots.length === 0) {
      setSelectedSlotKey('');
      return;
    }
    if (!selectableSlots.some((s) => s.key === selectedSlotKey)) {
      setSelectedSlotKey(selectableSlots[0].key);
    }
  }, [selectableSlots, selectedSlotKey]);

  const activeSlot = useMemo(
    () => selectableSlots.find((s) => s.key === selectedSlotKey) || selectableSlots[0] || null,
    [selectableSlots, selectedSlotKey]
  );

  const activeSession: AttendanceSession | null = useMemo(() => {
    if (!activeSlot || !teacher) return null;
    const baseSessionId = `${selectedDate}_${activeSlot.sectionId}_p${activeSlot.periodNumber}`.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const teacherSpecificSessionId = `${baseSessionId}_${teacher.id}`.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );

    const existingTeacherSpecific = sessions.find((s) => s.id === teacherSpecificSessionId);
    if (existingTeacherSpecific) return existingTeacherSpecific;

    const existingBase = sessions.find((s) => s.id === baseSessionId);
    if (existingBase && existingBase.teacherId === teacher.id) {
      return existingBase;
    }

    const useBase = activeSlot.primaryTeacherId === teacher.id && !existingBase;
    const secStudentsCount = students.filter(
      (st) => st.sectionId === activeSlot.sectionId && st.isActive
    ).length;

    return {
      id: useBase ? baseSessionId : teacherSpecificSessionId,
      date: selectedDate,
      periodNumber: activeSlot.periodNumber,
      subjectId: activeSlot.subjectId,
      subjectCode: activeSlot.subjectCode,
      subjectName: activeSlot.subjectName,
      teacherId: teacher.id,
      teacherName: teacher.name,
      classId: activeSlot.classId,
      sectionId: activeSlot.sectionId,
      departmentId: activeSlot.departmentId,
      submissionStatus: 'pending',
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      onDutyCount: 0,
      leaveCount: 0,
      suspendedCount: 0,
      totalStudents: secStudentsCount,
    };
  }, [activeSlot, teacher, selectedDate, sessions, students]);

  const roster = useMemo(() => {
    if (!activeSlot) return [];
    return students
      .filter((s) => s.sectionId === activeSlot.sectionId && s.isActive)
      .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber));
  }, [activeSlot, students]);

  useEffect(() => {
    if (!activeSession) {
      setEntriesMap({});
      return;
    }
    const existingRecords = records.filter((r) => r.sessionId === activeSession.id);
    const existingDraft = drafts.find((d) => d.sessionId === activeSession.id);
    const nextMap: Record<string, DraftEntry> = {};
    roster.forEach((stu) => {
      const rec = existingRecords.find((r) => r.studentId === stu.id);
      const draftEntry = existingDraft?.entries.find((e) => e.studentId === stu.id);
      if (rec) {
        nextMap[stu.id] = { studentId: stu.id, status: rec.status, remarks: rec.remarks || '' };
      } else if (draftEntry) {
        nextMap[stu.id] = { ...draftEntry };
      } else {
        nextMap[stu.id] = { studentId: stu.id, status: 'P', remarks: '' };
      }
    });
    setEntriesMap(nextMap);
  }, [activeSession?.id, roster.length, records.length, drafts.length]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (s) => s.name.toLowerCase().includes(q) || s.registerNumber.toLowerCase().includes(q)
    );
  }, [roster, search]);

  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  // Subject % per student specifically for the active course & teacher
  const studentSubjectStats = useMemo(() => {
    const map = new Map<string, { attended: number; conducted: number; percentage: number }>();
    if (!activeSlot) return map;
    roster.forEach((stu) => {
      const recs = records.filter(
        (r) =>
          r.studentId === stu.id &&
          r.subjectId === activeSlot.subjectId &&
          (r.teacherId === resolvedTeacherId || r.sectionId === activeSlot.sectionId)
      );
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      map.set(stu.id, {
        attended: sum.attended,
        conducted: sum.conducted,
        percentage: sum.percentage,
      });
    });
    return map;
  }, [roster, activeSlot, records, resolvedTeacherId, settings, sessionsById, holidaysSet]);

  const counts = useMemo(() => {
    const c: Record<AttendanceStatus, number> = { P: 0, A: 0, L: 0, OD: 0, LV: 0, Sus: 0, NM: 0 };
    roster.forEach((stu) => {
      const st = entriesMap[stu.id]?.status || 'P';
      c[st] += 1;
    });
    return c;
  }, [roster, entriesMap]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { studentId, remarks: '' }), status },
    }));
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { studentId, status: 'P' }), remarks },
    }));
  };

  const markAll = (status: 'P' | 'A') => {
    setEntriesMap((prev) => {
      const copy = { ...prev };
      roster.forEach((stu) => {
        copy[stu.id] = { ...(copy[stu.id] || { studentId: stu.id, remarks: '' }), status };
      });
      return copy;
    });
  };

  const handleSaveDraft = async () => {
    if (!activeSession || roster.length === 0) return;
    setSaving(true);
    try {
      const list = roster.map((stu) => entriesMap[stu.id] || { studentId: stu.id, status: 'P', remarks: '' });
      await saveAttendanceDraft(activeSession, list);
      showToast('Draft saved', 'success', `${teacher?.name} · ${activeSession.subjectCode}`);
    } catch (err) {
      showToast('Could not save draft', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToDatabase = async () => {
    if (!activeSession || roster.length === 0) return;
    setSaving(true);
    try {
      const list = roster.map((stu) => {
        const e = entriesMap[stu.id] || { studentId: stu.id, status: 'P', remarks: '' };
        return { ...e, status: e.status === 'NM' ? 'P' : e.status };
      });
      await submitAttendanceTransaction(activeSession, list);
      showToast(
        'Saved attendance to database',
        'success',
        `${activeSession.subjectCode} P${activeSession.periodNumber} (${roster.length} students)`
      );
    } catch (err) {
      showToast('Failed to save to database', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  // Matrix view data for all dates/periods submitted by this teacher for the selected section
  const activeSectionId = activeSlot?.sectionId || allTeacherSlots[0]?.sectionId || '';
  const teacherHistorySessions = useMemo(
    () =>
      sessions
        .filter(
          (s) =>
            (s.teacherId === resolvedTeacherId || s.coTeacherIds?.includes(resolvedTeacherId)) &&
            (!activeSectionId || s.sectionId === activeSectionId) &&
            s.submissionStatus === 'submitted'
        )
        .sort((a, b) => a.date.localeCompare(b.date) || a.periodNumber - b.periodNumber),
    [sessions, resolvedTeacherId, activeSectionId]
  );

  const exportRegister = async (format: 'pdf' | 'excel' | 'csv' | 'print') => {
    if (!activeSession || !teacher) return;
    const secName = sections.find((s) => s.id === activeSession.sectionId)?.name || activeSession.sectionId;
    const payload: ExportTablePayload = {
      title: `${teacher.name} — ${activeSession.subjectCode} ${activeSession.subjectName} (${secName})`,
      institutionName: settings.institutionName,
      dateRange: `${activeSession.date} · Period ${activeSession.periodNumber} (${activeSlot?.startTime || ''}–${activeSlot?.endTime || ''})`,
      columns: ['S.No', 'Roll Number', 'Name of the Student', 'Status', 'Remarks', 'Subject %'],
      rows: filteredRoster.map((stu, idx) => {
        const entry = entriesMap[stu.id];
        const st = entry?.status || 'P';
        const subStat = studentSubjectStats.get(stu.id);
        return [
          idx + 1,
          stu.registerNumber,
          stu.name,
          st,
          entry?.remarks || '',
          subStat && subStat.conducted > 0 ? `${subStat.percentage}% (${subStat.attended}/${subStat.conducted})` : '—',
        ];
      }),
      filenameBase: `teacher-${teacher.employeeId || teacher.id}-${activeSession.date}-p${activeSession.periodNumber}`,
    };
    if (format === 'print') window.print();
    else if (format === 'pdf') exportToPDF(payload);
    else if (format === 'excel') exportToExcel(payload);
    else exportToCSV(payload);

    await recordReportExport({
      reportType: 'teacher_attendance_table',
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length,
    });
    showToast(`Exported ${format.toUpperCase()}`, 'success');
  };

  if (!teacher) {
    return (
      <EmptyState
        title="Teacher profile not found"
        description="Select a faculty member or ensure SREC data has been synced to the database."
        action={
          <Link to={portal === 'admin' ? '/admin/attendance/teachers' : '/teacher/dashboard'} className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
            Go Back
          </Link>
        }
      />
    );
  }

  const deptName = departments.find((d) => d.id === teacher.departmentId)?.name || 'EEE';
  const activeSec = sections.find((s) => s.id === activeSlot?.sectionId);
  const activeCls = classes.find((c) => c.id === activeSlot?.classId);
  const activeSub = subjects.find((s) => s.id === activeSlot?.subjectId);
  const isSavedInDb = activeSession
    ? sessions.some((s) => s.id === activeSession.id && s.submissionStatus === 'submitted')
    : false;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Attendance Register · ${teacher.name}`}
        subtitle={`${teacher.employeeId} · ${teacher.designation || 'Faculty'} · ${deptName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            {portal === 'admin' && (
              <select
                aria-label="Switch Teacher Register"
                value={teacher.id}
                onChange={(e) => navigate(`/admin/attendance/teacher/${e.target.value}`)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.employeeId})
                  </option>
                ))}
              </select>
            )}
            <Link
              to={portal === 'admin' ? '/admin/attendance/overall' : '/teacher/attendance/overall'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Table2 className="w-3.5 h-3.5" />
              Overall Attendance
            </Link>
          </div>
        }
      />

      <SrecLetterheadBanner
        subtitle={
          activeSlot
            ? `${activeCls?.name || ''} ${activeSec?.name || ''} (${activeSlot.room || 'Hall'}) · ${activeSlot.subjectCode} — ${activeSub?.name || activeSlot.subjectName}`
            : 'Department of Electrical & Electronics Engineering · Period Attendance Register'
        }
        rightSlot={
          <div className="flex items-center gap-2 text-xs">
            {isSavedInDb ? (
              <span className="inline-flex items-center gap-1.5 border border-emerald-700 bg-emerald-800 px-2.5 py-1 font-semibold text-white">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved in DB
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 border border-amber-600 bg-amber-600 px-2.5 py-1 font-semibold text-white">
                Pending
              </span>
            )}
          </div>
        }
      />

      {/* Period / Date Selector + Mode Tabs */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Date ({DAY_NAMES[selectedDayOfWeek] || 'Day'})
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Faculty&apos;s Scheduled Period &amp; Class ({daySlots.length} on {DAY_NAMES[selectedDayOfWeek]})
            </label>
            <select
              value={activeSlot?.key || ''}
              onChange={(e) => setSelectedSlotKey(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              {selectableSlots.length === 0 ? (
                <option value="">No periods assigned to {teacher.name}</option>
              ) : (
                selectableSlots.map((slot) => {
                  const sec = sections.find((s) => s.id === slot.sectionId);
                  return (
                    <option key={slot.key} value={slot.key}>
                      {DAY_NAMES[slot.dayOfWeek].slice(0, 3)} · P{slot.periodNumber} ({slot.startTime}–{slot.endTime}) · {slot.subjectCode} {slot.subjectName} — {sec?.name || slot.sectionId}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showAllWeekSlots}
                onChange={(e) => setShowAllWeekSlots(e.target.checked)}
              />
              Show all weekly periods
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('mark')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium border ${
                tab === 'mark'
                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Period Table Register ({roster.length} Students)
            </button>
            <button
              type="button"
              onClick={() => setTab('matrix')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium border ${
                tab === 'matrix'
                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Date-Period History Matrix ({teacherHistorySessions.length} Saved)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportRegister('excel')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() => exportRegister('csv')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => exportRegister('pdf')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={() => exportRegister('print')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>
      </div>

      {!activeSlot ? (
        <EmptyState
          title="No assigned periods found"
          description={`No periods are mapped in the timetable for ${teacher.name}.`}
        />
      ) : tab === 'mark' ? (
        <div className="space-y-4">
          {/* Action & Counter Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markAll('P')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-2 text-xs font-medium text-white"
              >
                <Check className="w-3.5 h-3.5" /> Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAll('A')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 px-3 py-2 text-xs font-medium"
              >
                Mark All Absent
              </button>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter Roll No or Name..."
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums font-semibold">
              <span className="px-2 py-1 border border-slate-300 dark:border-slate-700">
                Total: {roster.length}
              </span>
              <span className="px-2 py-1 bg-emerald-800 text-white">P: {counts.P}</span>
              <span className="px-2 py-1 bg-red-800 text-white">A: {counts.A}</span>
              <span className="px-2 py-1 bg-blue-800 text-white">OD: {counts.OD}</span>
              <span className="px-2 py-1 bg-purple-900 text-white">Sus: {counts.Sus}</span>

              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving || roster.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={handleSaveToDatabase}
                disabled={saving || roster.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Attendance to Database'}
              </button>
            </div>
          </div>

          {/* Excel-Style Compact Thick-Border SREC Attendance Table */}
          <div className="bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse border-2 border-slate-900 dark:border-slate-500">
              <thead>
                <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                  <th className="py-1.5 px-2 w-12 border-2 border-slate-900 dark:border-slate-500 font-bold text-center">
                    S.No
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Roll Number
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Name of the Student
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold text-center">
                    Attendance (P / A / OD / Sus)
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold min-w-[140px]">
                    Remarks
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold text-right">
                    Subject %
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRoster.map((stu, idx) => {
                  const entry = entriesMap[stu.id] || { studentId: stu.id, status: 'P', remarks: '' };
                  const subStat = studentSubjectStats.get(stu.id);
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-0.5 px-2 tabular-nums text-center font-medium border-2 border-slate-800 dark:border-slate-600">
                        {idx + 1}
                      </td>
                      <td className="py-0.5 px-2 font-mono font-semibold border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {stu.registerNumber}
                      </td>
                      <td className="py-0.5 px-2 font-medium text-slate-900 dark:text-slate-100 border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {stu.name}
                      </td>
                      <td className="p-0.5 border-2 border-slate-800 dark:border-slate-600">
                        <div className="grid grid-cols-4 gap-0.5 min-w-[180px]">
                          {MARK_STATUSES.map((code) => {
                            const selected = entry.status === code;
                            const meta = STATUS_META[code];
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() => setStudentStatus(stu.id, code)}
                                title={meta.label}
                                className={`h-7 px-1.5 border text-[11px] font-bold tracking-tight transition-colors rounded-none ${
                                  selected
                                    ? `${meta.bg} ${meta.text} border-slate-950 dark:border-white`
                                    : 'border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                              >
                                {meta.short}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-0.5 border-2 border-slate-800 dark:border-slate-600">
                        <input
                          type="text"
                          value={entry.remarks}
                          onChange={(e) => setStudentRemarks(stu.id, e.target.value)}
                          placeholder="Note..."
                          className="w-full rounded-none border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-800 px-1.5 py-0.5 text-xs focus:outline-none focus:border-slate-900"
                        />
                      </td>
                      <td className="py-0.5 px-2 text-right tabular-nums font-semibold border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {subStat && subStat.conducted > 0 ? (
                          <span
                            className={
                              subStat.percentage < settings.minAttendancePercent
                                ? 'text-red-700 dark:text-red-400'
                                : 'text-emerald-800 dark:text-emerald-400'
                            }
                          >
                            {subStat.percentage}% ({subStat.attended}/{subStat.conducted})
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Date-Period Matrix View for Teacher */
        <div className="bg-white dark:bg-slate-900 overflow-x-auto">
          {teacherHistorySessions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No attendance registers have been submitted yet for {teacher.name} in{' '}
              {activeSec?.name || 'this section'}. Mark a period above and click &ldquo;Save Attendance to Database&rdquo;.
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse border-2 border-slate-900 dark:border-slate-500">
              <thead>
                <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold text-center">
                    S.No
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Roll Number
                  </th>
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Student Name
                  </th>
                  {teacherHistorySessions.map((sess) => (
                    <th
                      key={sess.id}
                      className="py-1 px-1.5 text-center border-2 border-slate-900 dark:border-slate-500 whitespace-nowrap"
                    >
                      <div className="font-mono font-bold">{sess.date.slice(5)}</div>
                      <div className="text-[10px] font-medium">
                        P{sess.periodNumber} · {sess.subjectCode}
                      </div>
                    </th>
                  ))}
                  <th className="py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Attended / Total
                  </th>
                  <th className="py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold">
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {roster.map((stu, idx) => {
                  const stuRecs = teacherHistorySessions
                    .map((sess) =>
                      records.find((r) => r.sessionId === sess.id && r.studentId === stu.id)
                    )
                    .filter((r): r is NonNullable<typeof r> => Boolean(r));
                  const sum = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-0.5 px-2 tabular-nums text-center border-2 border-slate-800 dark:border-slate-600">
                        {idx + 1}
                      </td>
                      <td className="py-0.5 px-2 font-mono font-medium border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {stu.registerNumber}
                      </td>
                      <td className="py-0.5 px-2 font-medium border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {stu.name}
                      </td>
                      {teacherHistorySessions.map((sess) => {
                        const rec = records.find(
                          (r) => r.sessionId === sess.id && r.studentId === stu.id
                        );
                        const code: AttendanceStatus = rec?.status || 'NM';
                        const meta = STATUS_META[code];
                        return (
                          <td
                            key={sess.id}
                            className={`py-0.5 px-1 text-center border-2 border-slate-800 dark:border-slate-600 font-bold text-[11px] ${meta.bg} ${meta.text}`}
                          >
                            {meta.short}
                          </td>
                        );
                      })}
                      <td className="py-0.5 px-2 text-right tabular-nums border-2 border-slate-800 dark:border-slate-600">
                        {sum.attended} / {sum.conducted}
                      </td>
                      <td
                        className={`py-0.5 px-2 text-right tabular-nums font-bold border-2 border-slate-800 dark:border-slate-600 ${
                          sum.conducted > 0 && sum.percentage < settings.minAttendancePercent
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-800 dark:text-emerald-400'
                        }`}
                      >
                        {sum.conducted > 0 ? `${sum.percentage}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export const OverallAttendanceTablePage: React.FC<{ portal: 'admin' | 'teacher' }> = ({
  portal,
}) => {
  const { effectiveTeacherId } = useAuth();
  const {
    settings,
    sections,
    subjects,
    students,
    sessions,
    records,
    holidays,
    timetables,
    assignments,
    recordReportExport,
  } = useData();
  const { showToast } = useToast();

  const visibleSections = useMemo(() => {
    if (portal === 'admin' || !effectiveTeacherId) return sections;
    const mySecIds = new Set<string>();
    assignments
      .filter((a) => a.isActive && a.teacherId === effectiveTeacherId)
      .forEach((a) => mySecIds.add(a.sectionId));
    timetables
      .filter((t) => t.isActive && (t.teacherId === effectiveTeacherId || t.coTeacherIds?.includes(effectiveTeacherId)))
      .forEach((t) => mySecIds.add(t.sectionId));
    const list = sections.filter((s) => mySecIds.has(s.id));
    return list.length > 0 ? list : sections;
  }, [portal, effectiveTeacherId, sections, assignments, timetables]);

  const [sectionId, setSectionId] = useState<string>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [onlyShortage, setOnlyShortage] = useState(false);

  const selectedSectionId = sectionId || visibleSections[0]?.id || 'ALL';
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  // Order subjects appearing in the chosen section(s) timetable
  const courseColumns = useMemo(() => {
    const seen = new Set<string>();
    timetables
      .filter(
        (t) =>
          t.isActive &&
          t.subjectId &&
          (selectedSectionId === 'ALL' || t.sectionId === selectedSectionId)
      )
      .forEach((t) => seen.add(t.subjectId!));

    const cols = subjects.filter((s) => s.isActive && (seen.size === 0 || seen.has(s.id)));
    return cols;
  }, [timetables, subjects, selectedSectionId]);

  const studentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((st) => {
        if (!st.isActive) return false;
        if (selectedSectionId !== 'ALL' && st.sectionId !== selectedSectionId) return false;
        if (q) {
          if (
            !st.name.toLowerCase().includes(q) &&
            !st.registerNumber.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber))
      .map((stu) => {
        const stuRecs = records.filter((r) => {
          if (r.studentId !== stu.id) return false;
          if (dateFrom && r.date < dateFrom) return false;
          if (dateTo && r.date > dateTo) return false;
          return true;
        });

        const overall = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
        const bySubject = courseColumns.map((sub) => {
          const subRecs = stuRecs.filter((r) => r.subjectId === sub.id);
          const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
          return {
            subjectId: sub.id,
            code: sub.code,
            attended: sum.attended,
            conducted: sum.conducted,
            percentage: sum.percentage,
          };
        });

        return {
          student: stu,
          sectionName: sections.find((s) => s.id === stu.sectionId)?.name || stu.sectionId,
          overall,
          bySubject,
        };
      })
      .filter((row) => {
        if (!onlyShortage) return true;
        return row.overall.conducted > 0 && row.overall.percentage < settings.minAttendancePercent;
      });
  }, [
    students,
    selectedSectionId,
    search,
    records,
    dateFrom,
    dateTo,
    settings,
    sessionsById,
    holidaysSet,
    courseColumns,
    sections,
    onlyShortage,
  ]);

  const classStats = useMemo(() => {
    const conductedRows = studentRows.filter((r) => r.overall.conducted > 0);
    const shortage = conductedRows.filter(
      (r) => r.overall.percentage < settings.minAttendancePercent
    ).length;
    const totalConducted = studentRows.reduce((s, r) => s + r.overall.conducted, 0);
    const totalAttended = studentRows.reduce((s, r) => s + r.overall.attended, 0);
    const avgPct =
      totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 1000) / 10 : 0;
    return {
      totalStudents: studentRows.length,
      shortage,
      eligible: conductedRows.length - shortage,
      avgPct,
    };
  }, [studentRows, settings.minAttendancePercent]);

  const handleExport = async (format: 'pdf' | 'excel' | 'csv' | 'print') => {
    const activeSecLabel =
      selectedSectionId === 'ALL'
        ? 'All Sections (II/IV EEE A & B)'
        : sections.find((s) => s.id === selectedSectionId)?.name || selectedSectionId;

    const payload: ExportTablePayload = {
      title: `Overall Attendance Register — ${activeSecLabel}`,
      institutionName: settings.institutionName,
      dateRange: dateFrom || dateTo ? `${dateFrom || 'Start'} to ${dateTo || 'Present'}` : 'Even Semester 2026-2027',
      columns: [
        'S.No',
        'Roll Number',
        'Student Name',
        'Class',
        ...courseColumns.map((c) => c.code),
        'Attended',
        'Conducted',
        'Overall %',
        'Status',
      ],
      rows: studentRows.map((row, idx) => [
        idx + 1,
        row.student.registerNumber,
        row.student.name,
        row.sectionName,
        ...row.bySubject.map((s) =>
          s.conducted > 0 ? `${s.attended}/${s.conducted} (${s.percentage}%)` : '—'
        ),
        row.overall.attended,
        row.overall.conducted,
        `${row.overall.percentage}%`,
        row.overall.conducted === 0
          ? 'Pending'
          : row.overall.percentage >= settings.minAttendancePercent
            ? 'Eligible'
            : 'Shortage',
      ]),
      filenameBase: `overall-attendance-${selectedSectionId.toLowerCase()}`,
    };

    if (format === 'print') window.print();
    else if (format === 'pdf') exportToPDF(payload);
    else if (format === 'excel') exportToExcel(payload);
    else exportToCSV(payload);

    await recordReportExport({
      reportType: 'overall_attendance_table',
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length,
    });
    showToast(`Exported Overall Attendance (${format.toUpperCase()})`, 'success');
  };

  return (
    <div className="space-y-6">
      <SrecLetterheadBanner subtitle="Consolidated Cumulative Attendance Sheet · II/IV EEE" />
      <PageHeader
        title="Overall Attendance Consolidated Table"
        subtitle={`${settings.institutionName} · Department of EEE · Course-wise & cumulative attendance percentage`}
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Link
              to={portal === 'admin' ? '/admin/attendance/teachers' : '/teacher/attendance/register'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Users className="w-3.5 h-3.5" />
              Teacher Registers
            </Link>
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={() => handleExport('print')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Students Listed" value={classStats.totalStudents} />
        <StatCard
          label="Cumulative Class %"
          value={`${classStats.avgPct}%`}
          tone={classStats.avgPct >= settings.minAttendancePercent ? 'success' : 'warning'}
        />
        <StatCard
          label={`Eligible (>= ${settings.minAttendancePercent}%)`}
          value={classStats.eligible}
          tone="success"
        />
        <StatCard
          label={`Shortage (< ${settings.minAttendancePercent}%)`}
          value={classStats.shortage}
          tone={classStats.shortage > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end no-print">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Class / Section</label>
          <select
            value={selectedSectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          >
            {visibleSections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
            <option value="ALL">All Sections (99 Students)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Search Roll No / Name</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. 2503132 or SURYA..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-2 text-xs"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium pb-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyShortage}
            onChange={(e) => setOnlyShortage(e.target.checked)}
          />
          Only below {settings.minAttendancePercent}%
        </label>
      </div>

      {studentRows.length === 0 ? (
        <EmptyState
          title="No student attendance records match"
          description="Adjust your class or shortage filter to display the consolidated student attendance table."
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse border-2 border-slate-900 dark:border-slate-500">
            <thead>
              <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 sticky left-0 bg-slate-200 dark:bg-slate-800 z-10 font-bold text-center">
                  S.No
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                  Roll Number
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 min-w-[160px] font-bold">
                  Name of the Student
                </th>
                {selectedSectionId === 'ALL' && (
                  <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                    Class
                  </th>
                )}
                {courseColumns.map((sub) => (
                  <th
                    key={sub.id}
                    title={sub.name}
                    className="py-1.5 px-2 text-center border-2 border-slate-900 dark:border-slate-500 whitespace-nowrap font-bold"
                  >
                    <div className="font-mono">{sub.code}</div>
                  </th>
                ))}
                <th className="py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 whitespace-nowrap font-bold">
                  Attended / Total
                </th>
                <th className="py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold">
                  Overall %
                </th>
                <th className="py-1.5 px-2 text-right border-2 border-slate-900 dark:border-slate-500 font-bold">
                  Standing
                </th>
              </tr>
            </thead>
            <tbody>
              {studentRows.map((row, idx) => {
                const isShortage =
                  row.overall.conducted > 0 &&
                  row.overall.percentage < settings.minAttendancePercent;
                return (
                  <tr key={row.student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-0.5 px-2 tabular-nums text-center border-2 border-slate-800 dark:border-slate-600 sticky left-0 bg-white dark:bg-slate-900">
                      {idx + 1}
                    </td>
                    <td className="py-0.5 px-2 font-mono font-semibold border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                      {row.student.registerNumber}
                    </td>
                    <td className="py-0.5 px-2 font-medium text-slate-900 dark:text-slate-100 border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                      {row.student.name}
                    </td>
                    {selectedSectionId === 'ALL' && (
                      <td className="py-0.5 px-2 text-slate-600 dark:text-slate-300 border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                        {row.sectionName}
                      </td>
                    )}
                    {row.bySubject.map((sub) => (
                      <td
                        key={sub.subjectId}
                        className="py-0.5 px-2 text-center tabular-nums border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap"
                      >
                        {sub.conducted > 0 ? (
                          <span
                            className={
                              sub.percentage < settings.minAttendancePercent
                                ? 'text-red-700 dark:text-red-400 font-semibold'
                                : 'text-slate-800 dark:text-slate-200'
                            }
                          >
                            {sub.attended}/{sub.conducted} ({sub.percentage}%)
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    ))}
                    <td className="py-0.5 px-2 text-right tabular-nums border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                      {row.overall.attended} / {row.overall.conducted}
                    </td>
                    <td
                      className={`py-0.5 px-2 text-right tabular-nums font-bold border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap ${
                        row.overall.conducted === 0
                          ? 'text-slate-400'
                          : isShortage
                            ? 'bg-red-800 text-white'
                            : 'bg-emerald-800 text-white'
                      }`}
                    >
                      {row.overall.conducted > 0 ? `${row.overall.percentage}%` : '—'}
                    </td>
                    <td className="py-0.5 px-2 text-right border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap font-bold">
                      {row.overall.conducted === 0 ? (
                        <span className="text-slate-400">Pending</span>
                      ) : isShortage ? (
                        <span className="text-red-700 dark:text-red-400">Shortage</span>
                      ) : (
                        <span className="text-emerald-800 dark:text-emerald-400">Eligible</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
