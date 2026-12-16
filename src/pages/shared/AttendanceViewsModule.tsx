import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  getISTDateParts,
} from '../../lib/attendanceMath';
import { exportToCSV, exportToExcel, exportToPDF, type ExportTablePayload } from '../../lib/reportExport';
import {
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META,
  StatusLabel,
} from '../../components/UI';
import type { AttendanceStatus } from '../../types/domain';

type PortalType = 'admin' | 'teacher';

function useScopedAttendanceData(portal: PortalType) {
  const { effectiveTeacherId } = useAuth();
  const data = useData();
  const { dateStr } = getISTDateParts();

  const scopedSessions = useMemo(() => {
    if (portal === 'admin' || !effectiveTeacherId) return data.sessions;
    return data.sessions.filter(
      (s) =>
        s.teacherId === effectiveTeacherId ||
        s.substituteTeacherId === effectiveTeacherId ||
        s.coTeacherIds?.includes(effectiveTeacherId)
    );
  }, [portal, effectiveTeacherId, data.sessions]);

  const scopedRecords = useMemo(() => {
    if (portal === 'admin' || !effectiveTeacherId) return data.records;
    const allowedSessionIds = new Set(scopedSessions.map((s) => s.id));
    return data.records.filter(
      (r) => r.teacherId === effectiveTeacherId || allowedSessionIds.has(r.sessionId)
    );
  }, [portal, effectiveTeacherId, data.records, scopedSessions]);

  const scopedSectionIds = useMemo(() => {
    if (portal === 'admin' || !effectiveTeacherId) {
      return new Set(data.sections.map((s) => s.id));
    }
    const set = new Set<string>();
    data.timetables
      .filter((t) => t.teacherId === effectiveTeacherId || t.coTeacherIds?.includes(effectiveTeacherId))
      .forEach((t) => set.add(t.sectionId));
    data.assignments
      .filter((a) => a.teacherId === effectiveTeacherId)
      .forEach((a) => set.add(a.sectionId));
    scopedSessions.forEach((s) => set.add(s.sectionId));
    return set;
  }, [portal, effectiveTeacherId, data.sections, data.timetables, data.assignments, scopedSessions]);

  const scopedStudents = useMemo(
    () =>
      data.students
        .filter((s) => s.isActive && (portal === 'admin' || scopedSectionIds.has(s.sectionId)))
        .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber)),
    [data.students, portal, scopedSectionIds]
  );

  const sessionsById = useMemo(
    () => new Map(data.sessions.map((s) => [s.id, s])),
    [data.sessions]
  );

  const holidaysSet = useMemo(() => buildHolidayDateSet(data.holidays), [data.holidays]);

  return {
    ...data,
    todayStr: dateStr,
    scopedSessions,
    scopedRecords,
    scopedStudents,
    sessionsById,
    holidaysSet,
  };
}

function useExportActions() {
  const { recordReportExport } = useData();
  const { showToast } = useToast();

  const runExport = async (
    format: 'pdf' | 'excel' | 'csv' | 'print',
    payload: ExportTablePayload,
    reportType: string
  ) => {
    if (format === 'print') {
      window.print();
    } else if (format === 'pdf') {
      exportToPDF(payload);
    } else if (format === 'excel') {
      exportToExcel(payload);
    } else {
      exportToCSV(payload);
    }
    await recordReportExport({
      reportType,
      format,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length,
    });
    showToast(`Exported ${format.toUpperCase()}`, 'success', `${payload.rows.length} rows processed.`);
  };

  return { runExport };
}

export const AttendanceOverviewPage: React.FC = () => {
  const {
    sessions,
    records,
    students,
    holidays,
    settings,
    generateDailySessionsForDate,
    sections,
  } = useData();
  const { dateStr: todayStr } = getISTDateParts();
  const { showToast } = useToast();
  const [generating, setGenerating] = useState(false);

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === todayStr).sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, todayStr]
  );
  const submittedCount = todaySessions.filter((s) => s.submissionStatus === 'submitted').length;
  const pendingCount = todaySessions.filter(
    (s) => s.submissionStatus === 'pending' || s.submissionStatus === 'draft'
  ).length;
  const todayRecords = useMemo(() => records.filter((r) => r.date === todayStr), [records, todayStr]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const summary = useMemo(
    () => computeAttendanceSummary(todayRecords, settings, new Map(sessions.map((s) => [s.id, s])), holidaysSet),
    [todayRecords, settings, sessions, holidaysSet]
  );

  const handleGenerateToday = async () => {
    setGenerating(true);
    try {
      const count = await generateDailySessionsForDate(todayStr);
      showToast(
        count > 0 ? 'Sessions generated' : 'No new sessions created',
        count > 0 ? 'success' : 'info',
        count > 0
          ? `Created ${count} timetable period sessions for ${todayStr}.`
          : 'Check that today is a working day, not a holiday, and timetable slots exist.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const quickViews = [
    { title: 'Teacher Attendance Tables', desc: 'Separate table register per faculty member for their periods.', to: '/admin/attendance/teachers' },
    { title: 'Overall Attendance Table', desc: 'Consolidated 99-student course & cumulative attendance table.', to: '/admin/attendance/overall' },
    { title: 'Day-wise Matrix', desc: 'Period 1 to 8 grid per student with color-coded statuses.', to: '/admin/attendance/daily' },
    { title: 'Period-wise Sessions', desc: 'Inspect period submissions by section and teacher.', to: '/admin/attendance/period' },
    { title: 'Subject-wise Summary', desc: 'Conducted hours and percentages across all courses.', to: '/admin/attendance/subject' },
    { title: 'Monthly Register', desc: 'Calendar month consolidation and CSV/PDF export.', to: '/admin/attendance/monthly' },
    { title: 'Semester Register', desc: 'Full semester compliance across all active students.', to: '/admin/attendance/semester' },
    { title: 'Daily Absentees', desc: 'Students marked Absent, Leave, or Suspended across periods.', to: '/admin/attendance/absentees' },
    { title: 'Shortage Watchlist', desc: `Students below ${settings.minAttendancePercent}% threshold.`, to: '/admin/attendance/shortage' },
    { title: 'Pending Submissions', desc: 'Faculty sessions awaiting attendance submission.', to: '/admin/attendance/pending' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Overview"
        subtitle={`Real-time consolidation for ${todayStr} · Active students: ${students.filter((s) => s.isActive).length}`}
        actions={
          <button
            type="button"
            onClick={handleGenerateToday}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-50 whitespace-nowrap"
          >
            <Calendar className="w-4 h-4" />
            {generating ? 'Generating...' : "Generate Today's Sessions"}
          </button>
        }
      />

      {holidaysSet.has(todayStr) && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-4 text-sm text-blue-800 dark:text-blue-200">
          Today ({todayStr}) is marked as an institutional holiday and excluded from attendance denominator calculations.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today's Overall Attendance"
          value={`${summary.percentage}%`}
          hint={`${summary.attended} / ${summary.conducted} student-periods`}
          tone={summary.percentage >= settings.minAttendancePercent ? 'success' : 'warning'}
        />
        <StatCard
          label="Sessions Submitted Today"
          value={`${submittedCount} / ${todaySessions.length}`}
          hint="Completed faculty registers"
        />
        <StatCard
          label="Pending / Draft Sessions"
          value={pendingCount}
          hint="Awaiting submission"
          tone={pendingCount > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Active Sections"
          value={sections.filter((s) => s.isActive).length}
          hint={`${settings.periodsPerDay} periods/day`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {quickViews.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-[#0F294A] dark:hover:border-blue-500 transition-colors"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const DayWiseAttendancePage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const {
    todayStr,
    settings,
    departments,
    classes,
    sections,
    periods,
    scopedStudents,
    scopedSessions,
    scopedRecords,
    sessionsById,
    holidaysSet,
  } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [deptFilter, setDeptFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [search, setSearch] = useState('');

  const activeSectionId = sectionFilter || sections[0]?.id || '';

  const filteredStudents = useMemo(() => {
    return scopedStudents.filter((s) => {
      if (deptFilter && s.departmentId !== deptFilter) return false;
      if (classFilter && s.classId !== classFilter) return false;
      if (activeSectionId && s.sectionId !== activeSectionId) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!s.name.toLowerCase().includes(q) && !s.registerNumber.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [scopedStudents, deptFilter, classFilter, activeSectionId, search]);

  const activePeriods = useMemo(() => {
    const classPeriods = periods
      .filter((p) => p.isActive && (p.type === 'class' || p.type === 'lab'))
      .sort((a, b) => a.periodNumber - b.periodNumber);
    if (classPeriods.length > 0) return classPeriods;
    return Array.from({ length: settings.periodsPerDay || 8 }, (_, idx) => ({
      id: `p${idx + 1}`,
      periodNumber: idx + 1,
      label: `Period ${idx + 1}`,
      startTime: '',
      endTime: '',
      type: 'class' as const,
      isActive: true,
    }));
  }, [periods, settings.periodsPerDay]);

  const daySessionsByPeriod = useMemo(() => {
    const map = new Map<number, (typeof scopedSessions)[number]>();
    scopedSessions
      .filter((s) => s.date === selectedDate && (!activeSectionId || s.sectionId === activeSectionId))
      .forEach((s) => map.set(s.periodNumber, s));
    return map;
  }, [scopedSessions, selectedDate, activeSectionId]);

  const recordLookup = useMemo(() => {
    const map = new Map<string, (typeof scopedRecords)[number]>();
    scopedRecords
      .filter((r) => r.date === selectedDate)
      .forEach((r) => map.set(`${r.studentId}_p${r.periodNumber}`, r));
    return map;
  }, [scopedRecords, selectedDate]);

  const periodStats = useMemo(() => {
    return activePeriods.map((p) => {
      const sess = daySessionsByPeriod.get(p.periodNumber);
      let present = 0;
      let absent = 0;
      let unmarked = 0;
      filteredStudents.forEach((stu) => {
        const rec = recordLookup.get(`${stu.id}_p${p.periodNumber}`);
        if (!rec || rec.status === 'NM') unmarked += 1;
        else if (rec.status === 'P' || rec.status === 'OD' || rec.status === 'L') present += 1;
        else if (rec.status === 'A' || rec.status === 'LV' || rec.status === 'Sus') absent += 1;
      });
      return { periodNumber: p.periodNumber, sess, present, absent, unmarked };
    });
  }, [activePeriods, daySessionsByPeriod, filteredStudents, recordLookup]);

  const handleExport = (format: 'pdf' | 'excel' | 'csv' | 'print') => {
    const secName = sections.find((s) => s.id === activeSectionId)?.name || 'All Sections';
    const cols = [
      'Register No',
      'Student Name',
      ...activePeriods.map((p) => `P${p.periodNumber}`),
      'Conducted',
      'Attended',
      '%',
    ];
    const rows = filteredStudents.map((stu) => {
      const recs = activePeriods
        .map((p) => recordLookup.get(`${stu.id}_p${p.periodNumber}`))
        .filter((r): r is NonNullable<typeof r> => Boolean(r));
      const summary = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      return [
        stu.registerNumber,
        stu.name,
        ...activePeriods.map((p) => {
          const sess = daySessionsByPeriod.get(p.periodNumber);
          if (sess?.submissionStatus === 'cancelled') return 'CX';
          return recordLookup.get(`${stu.id}_p${p.periodNumber}`)?.status || 'NM';
        }),
        summary.conducted,
        summary.attended,
        `${summary.percentage}%`,
      ];
    });
    void runExport(
      format,
      {
        institutionName: settings.institutionName,
        institutionAddress: settings.address,
        title: `Day-wise Period Attendance Register — ${secName}`,
        dateRange: selectedDate,
        columns: cols,
        rows,
        filenameBase: `day-attendance-${selectedDate}-${secName.replace(/\s+/g, '_')}`,
      },
      'day_wise_attendance'
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Day-wise Attendance Matrix"
        subtitle="Period 1–8 consolidation per student with subject headers and unsubmitted vs absent status."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={() => handleExport('print')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 no-print">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Department</label>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Class</label>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="">All Classes</option>
            {classes
              .filter((c) => !deptFilter || c.departmentId === deptFilter)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
          <select
            value={activeSectionId}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            {sections
              .filter((s) => (!deptFilter || s.departmentId === deptFilter) && (!classFilter || s.classId === classFilter))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Search Student</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or Reg No..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {holidaysSet.has(selectedDate) && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-800 dark:text-blue-200">
          {selectedDate} is a scheduled institutional holiday.
        </div>
      )}

      {filteredStudents.length === 0 ? (
        <EmptyState
          title="No students match this filter"
          description="Select a section with enrolled students or clear the search filter."
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <th className="p-3 font-semibold text-slate-700 dark:text-slate-200 sticky left-0 bg-slate-50 dark:bg-slate-800 min-w-[200px]">
                  Student
                </th>
                {activePeriods.map((p) => {
                  const sess = daySessionsByPeriod.get(p.periodNumber);
                  return (
                    <th key={p.periodNumber} className="p-2.5 text-center font-semibold min-w-[96px]">
                      <div className="text-slate-900 dark:text-slate-100">P{p.periodNumber}</div>
                      <div className="text-[10px] font-normal text-slate-500 truncate max-w-[90px] mx-auto">
                        {sess?.subjectCode || sess?.subjectName || 'Unscheduled'}
                      </div>
                      <div className="text-[10px] font-normal text-slate-400 truncate max-w-[90px] mx-auto">
                        {sess?.teacherName || '—'}
                      </div>
                    </th>
                  );
                })}
                <th className="p-3 text-right font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.map((stu) => {
                const stuRecs = activePeriods
                  .map((p) => recordLookup.get(`${stu.id}_p${p.periodNumber}`))
                  .filter((r): r is NonNullable<typeof r> => Boolean(r));
                const summary = computeAttendanceSummary(stuRecs, settings, sessionsById, holidaysSet);
                return (
                  <tr key={stu.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3 sticky left-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800">
                      <Link
                        to={`/${portal}/${portal === 'admin' ? 'attendance/student' : 'students'}/${stu.id}${
                          portal === 'teacher' ? '/attendance' : ''
                        }`}
                        className="font-medium text-slate-900 dark:text-slate-100 hover:underline block"
                      >
                        {stu.name}
                      </Link>
                      <span className="font-mono text-[11px] text-slate-500">{stu.registerNumber}</span>
                    </td>
                    {activePeriods.map((p) => {
                      const sess = daySessionsByPeriod.get(p.periodNumber);
                      if (sess?.submissionStatus === 'cancelled') {
                        const meta = STATUS_META.CANCELLED;
                        return (
                          <td key={p.periodNumber} className="p-2 text-center">
                            <span className={`inline-block rounded border px-2 py-0.5 font-mono ${meta.bg} ${meta.text} ${meta.border}`}>
                              CX
                            </span>
                          </td>
                        );
                      }
                      const rec = recordLookup.get(`${stu.id}_p${p.periodNumber}`);
                      const code: AttendanceStatus = rec?.status || 'NM';
                      const meta = STATUS_META[code];
                      return (
                        <td key={p.periodNumber} className="p-2 text-center" title={rec?.remarks || meta.label}>
                          <span className={`inline-block rounded border px-2 py-0.5 font-mono font-medium ${meta.bg} ${meta.text} ${meta.border}`}>
                            {meta.short}
                          </span>
                        </td>
                      );
                    })}
                    <td className="p-3 text-right tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {summary.conducted > 0 ? `${summary.percentage}%` : '—'}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {summary.attended}/{summary.conducted}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-medium">
                <td className="p-3 sticky left-0 bg-slate-50 dark:bg-slate-800">Period Totals (P / A / NM)</td>
                {periodStats.map((ps) => (
                  <td key={ps.periodNumber} className="p-2 text-center tabular-nums">
                    <div className="text-emerald-700 dark:text-emerald-400">P: {ps.present}</div>
                    <div className="text-red-600 dark:text-red-400">A: {ps.absent}</div>
                    <div className="text-slate-500">NM: {ps.unmarked}</div>
                  </td>
                ))}
                <td className="p-3 text-right text-slate-500">
                  {filteredStudents.length} students
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};

export const PeriodWiseAttendancePage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const {
    todayStr,
    sections,
    scopedSessions,
    scopedRecords,
  } = useScopedAttendanceData(portal);

  const [dateFilter, setDateFilter] = useState(todayStr);
  const [sectionFilter, setSectionFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredSessions = useMemo(
    () =>
      scopedSessions
        .filter((s) => (!dateFilter || s.date === dateFilter) && (!sectionFilter || s.sectionId === sectionFilter))
        .sort((a, b) => a.date.localeCompare(b.date) || a.periodNumber - b.periodNumber),
    [scopedSessions, dateFilter, sectionFilter]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Period-wise Attendance History"
        subtitle="Inspect individual period registers, submission timestamps, and per-student marks."
      />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Date (clear for all)</label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Show All Dates
          </button>
        )}
      </div>

      {filteredSessions.length === 0 ? (
        <EmptyState
          title="No period sessions found"
          description="Generate daily sessions from Attendance Overview or choose another date."
        />
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((sess) => {
            const sec = sections.find((s) => s.id === sess.sectionId);
            const sessRecs = scopedRecords.filter((r) => r.sessionId === sess.id);
            const isExpanded = expandedId === sess.id;
            return (
              <div
                key={sess.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <span>{sess.date}</span>
                      <span>·</span>
                      <span>Period {sess.periodNumber}</span>
                      <span>·</span>
                      <span>{sess.subjectCode ? `${sess.subjectCode} ` : ''}{sess.subjectName}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {sec?.name || sess.sectionId} · Faculty: {sess.teacherName} · Status:{' '}
                      <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                        {sess.submissionStatus}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">P: {sess.presentCount ?? 0}</span>
                    <span className="text-red-600 dark:text-red-400 font-medium">A: {sess.absentCount ?? 0}</span>
                    <span className="text-amber-600 dark:text-amber-400 font-medium">L: {sess.lateCount ?? 0}</span>
                    <span className="text-blue-600 dark:text-blue-400 font-medium">OD: {sess.onDutyCount ?? 0}</span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : sess.id)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {isExpanded ? 'Hide Roster' : `View Roster (${sessRecs.length})`}
                    </button>
                    {portal === 'teacher' && sess.submissionStatus !== 'cancelled' && (
                      <Link
                        to={`/teacher/attendance/mark/${sess.id}`}
                        className="rounded-lg bg-[#0F294A] px-3 py-1.5 font-medium text-white hover:bg-[#173B69]"
                      >
                        {sess.submissionStatus === 'submitted' ? 'Edit' : 'Mark'}
                      </Link>
                    )}
                  </div>
                </div>
                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 overflow-x-auto">
                    {sessRecs.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500">No student attendance records saved for this session yet.</p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60">
                          <tr>
                            <th className="p-2.5">Register No</th>
                            <th className="p-2.5">Student Name</th>
                            <th className="p-2.5">Status</th>
                            <th className="p-2.5">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {sessRecs.map((r) => (
                            <tr key={r.id}>
                              <td className="p-2.5 font-mono">{r.registerNumber}</td>
                              <td className="p-2.5 font-medium">{r.studentName}</td>
                              <td className="p-2.5"><StatusLabel status={r.status} /></td>
                              <td className="p-2.5 text-slate-500">{r.remarks || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SubjectWiseAttendancePage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const { subjects, settings, scopedRecords, sessionsById, holidaysSet } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();

  const subjectRows = useMemo(() => {
    return subjects.map((sub) => {
      const subRecs = scopedRecords.filter((r) => r.subjectId === sub.id);
      const summary = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      const distinctSessions = new Set(subRecs.map((r) => r.sessionId)).size;
      return { subject: sub, distinctSessions, summary };
    });
  }, [subjects, scopedRecords, settings, sessionsById, holidaysSet]);

  const handleExport = (fmt: 'excel' | 'csv' | 'pdf') => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: 'Subject-wise Attendance Summary',
        dateRange: 'Current Term',
        columns: ['Code', 'Subject Name', 'Type', 'Periods Held', 'Attended Marks', 'Missed Marks', 'Percentage'],
        rows: subjectRows.map((r) => [
          r.subject.code,
          r.subject.name,
          r.subject.type.toUpperCase(),
          r.distinctSessions,
          r.summary.attended,
          r.summary.missed,
          `${r.summary.percentage}%`,
        ]),
        filenameBase: 'subject-wise-attendance',
      },
      'subject_wise_attendance'
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subject-wise Attendance"
        subtitle="Cumulative attendance compliance across individual courses and laboratories."
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export PDF
            </button>
          </div>
        }
      />

      {subjectRows.length === 0 ? (
        <EmptyState title="No subjects found" description="Create subjects in Academic Management first." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Subject Code</th>
                <th className="p-3">Subject Name</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-right">Sessions Recorded</th>
                <th className="p-3 text-right">Attended</th>
                <th className="p-3 text-right">Missed</th>
                <th className="p-3 text-right">Overall %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjectRows.map(({ subject, distinctSessions, summary }) => (
                <tr key={subject.id}>
                  <td className="p-3 font-mono text-xs">{subject.code}</td>
                  <td className="p-3 font-medium">{subject.name}</td>
                  <td className="p-3 text-xs capitalize text-slate-500">{subject.type}</td>
                  <td className="p-3 text-right tabular-nums">{distinctSessions}</td>
                  <td className="p-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                    {summary.attended}
                  </td>
                  <td className="p-3 text-right tabular-nums text-red-600 dark:text-red-400">
                    {summary.missed}
                  </td>
                  <td className="p-3 text-right tabular-nums font-semibold">
                    {summary.conducted > 0 ? `${summary.percentage}%` : 'Provisional (0)'}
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

export const PeriodRangeAttendancePage: React.FC<{ portal: PortalType; mode: 'monthly' | 'semester' }> = ({
  portal,
  mode,
}) => {
  const {
    todayStr,
    settings,
    semesters,
    sections,
    scopedStudents,
    scopedRecords,
    sessionsById,
    holidaysSet,
  } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();

  const [month, setMonth] = useState(todayStr.slice(0, 7));
  const [semesterId, setSemesterId] = useState(semesters[0]?.id || '');
  const [sectionId, setSectionId] = useState('');

  const filteredStudents = useMemo(
    () => scopedStudents.filter((s) => !sectionId || s.sectionId === sectionId),
    [scopedStudents, sectionId]
  );

  const selectedSem = semesters.find((s) => s.id === semesterId);

  const registerRows = useMemo(() => {
    return filteredStudents.map((stu) => {
      const stuRecords = scopedRecords.filter((r) => {
        if (r.studentId !== stu.id) return false;
        if (mode === 'monthly') return r.date.startsWith(month);
        if (selectedSem?.startDate && selectedSem?.endDate) {
          return r.date >= selectedSem.startDate && r.date <= selectedSem.endDate;
        }
        return true;
      });
      const summary = computeAttendanceSummary(stuRecords, settings, sessionsById, holidaysSet);
      return { student: stu, summary };
    });
  }, [filteredStudents, scopedRecords, mode, month, selectedSem, settings, sessionsById, holidaysSet]);

  const rangeLabel =
    mode === 'monthly' ? month : selectedSem ? `${selectedSem.name} (${selectedSem.startDate || ''} to ${selectedSem.endDate || ''})` : 'Current Semester';

  const handleExport = (fmt: 'excel' | 'csv' | 'pdf') => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: mode === 'monthly' ? 'Monthly Attendance Register' : 'Semester Attendance Consolidation',
        dateRange: rangeLabel,
        columns: ['Register No', 'Student Name', 'Conducted', 'Attended', 'Missed', 'Late', 'OD', 'Leave', 'Percentage', 'Status'],
        rows: registerRows.map(({ student, summary }) => [
          student.registerNumber,
          student.name,
          summary.conducted,
          summary.attended,
          summary.missed,
          summary.late,
          summary.onDuty,
          summary.leave,
          `${summary.percentage}%`,
          summary.conducted === 0
            ? 'Provisional'
            : summary.percentage >= settings.minAttendancePercent
              ? 'Eligible'
              : 'Shortage',
        ]),
        filenameBase: `${mode}-register-${rangeLabel.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      },
      `${mode}_attendance`
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'monthly' ? 'Monthly Attendance Register' : 'Semester Attendance Register'}
        subtitle={`Consolidated attendance register (${rangeLabel})`}
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export PDF
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        {mode === 'monthly' ? (
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
            <select
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
            >
              <option value="">All Term Records</option>
              {semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {registerRows.length === 0 ? (
        <EmptyState title="No students to consolidate" description="Enrol students to view registers." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Register No</th>
                <th className="p-3">Student</th>
                <th className="p-3 text-right">Conducted</th>
                <th className="p-3 text-right">Attended</th>
                <th className="p-3 text-right">Missed</th>
                <th className="p-3 text-right">OD / LV / L</th>
                <th className="p-3 text-right">Percentage</th>
                <th className="p-3">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {registerRows.map(({ student, summary }) => {
                const isShortage =
                  summary.conducted > 0 && summary.percentage < settings.minAttendancePercent;
                return (
                  <tr key={student.id}>
                    <td className="p-3 font-mono text-xs">{student.registerNumber}</td>
                    <td className="p-3 font-medium">
                      <Link
                        to={`/${portal}/${portal === 'admin' ? 'attendance/student' : 'students'}/${student.id}${
                          portal === 'teacher' ? '/attendance' : ''
                        }`}
                        className="hover:underline"
                      >
                        {student.name}
                      </Link>
                    </td>
                    <td className="p-3 text-right tabular-nums">{summary.conducted}</td>
                    <td className="p-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                      {summary.attended}
                    </td>
                    <td className="p-3 text-right tabular-nums text-red-600 dark:text-red-400">
                      {summary.missed}
                    </td>
                    <td className="p-3 text-right tabular-nums text-xs text-slate-500">
                      {summary.onDuty} / {summary.leave} / {summary.late}
                    </td>
                    <td className="p-3 text-right tabular-nums font-semibold">
                      {summary.conducted > 0 ? `${summary.percentage}%` : '—'}
                    </td>
                    <td className="p-3 text-xs font-medium">
                      {summary.conducted === 0 ? (
                        <span className="text-slate-500">Provisional</span>
                      ) : isShortage ? (
                        <span className="text-red-600 dark:text-red-400">Shortage (&lt; {settings.minAttendancePercent}%)</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">Eligible</span>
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

export const IndividualStudentAttendancePage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const { id } = useParams<{ id: string }>();
  const {
    students,
    sections,
    subjects,
    settings,
    scopedRecords,
    sessionsById,
    holidaysSet,
  } = useScopedAttendanceData(portal);

  const student = students.find((s) => s.id === id);
  const stuRecords = useMemo(
    () =>
      scopedRecords
        .filter((r) => r.studentId === id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.periodNumber - a.periodNumber),
    [scopedRecords, id]
  );

  const overall = useMemo(
    () => computeAttendanceSummary(stuRecords, settings, sessionsById, holidaysSet),
    [stuRecords, settings, sessionsById, holidaysSet]
  );

  const subjectChartData = useMemo(() => {
    const bySub = new Map<string, typeof stuRecords>();
    stuRecords.forEach((r) => {
      const list = bySub.get(r.subjectId) || [];
      list.push(r);
      bySub.set(r.subjectId, list);
    });
    return Array.from(bySub.entries()).map(([subId, recs]) => {
      const sub = subjects.find((s) => s.id === subId);
      const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
      return {
        subject: sub?.code || sub?.name || recs[0]?.subjectName || subId,
        name: sub?.name || recs[0]?.subjectName || subId,
        percentage: sum.percentage,
        conducted: sum.conducted,
        attended: sum.attended,
      };
    });
  }, [stuRecords, subjects, settings, sessionsById, holidaysSet]);

  if (!student) {
    return (
      <EmptyState
        title="Student record not found"
        description="This student ID could not be located in your current access scope."
        action={
          <Link
            to={`/${portal}/attendance/daily`}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white"
          >
            Back to Attendance
          </Link>
        }
      />
    );
  }

  const section = sections.find((s) => s.id === student.sectionId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${student.name} (${student.registerNumber})`}
        subtitle={`Section: ${section?.name || student.sectionId} · Target: ${settings.minAttendancePercent}%${
          overall.provisional ? ' · Provisional (includes unmarked/0 conducted)' : ''
        }`}
        actions={
          <Link
            to={`/${portal}/attendance/daily`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Overall Attendance"
          value={`${overall.percentage}%`}
          tone={overall.percentage >= settings.minAttendancePercent ? 'success' : 'danger'}
        />
        <StatCard label="Conducted Periods" value={overall.conducted} />
        <StatCard label="Attended Periods" value={overall.attended} tone="success" />
        <StatCard label="Missed Periods" value={overall.missed} tone={overall.missed > 0 ? 'warning' : 'default'} />
      </div>

      {subjectChartData.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold mb-4">Subject-wise Attendance (%)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="percentage" fill="#0F294A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-semibold text-sm">
          Period-by-Period History ({stuRecords.length} entries)
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Period</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Status</th>
              <th className="p-3">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {stuRecords.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-mono">{r.date}</td>
                <td className="p-3">Period {r.periodNumber}</td>
                <td className="p-3 font-medium">{r.subjectCode ? `${r.subjectCode} ` : ''}{r.subjectName}</td>
                <td className="p-3"><StatusLabel status={r.status} /></td>
                <td className="p-3 text-slate-500">{r.remarks || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AbsenteesPage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const { todayStr, sections, settings, scopedRecords } = useScopedAttendanceData(portal);
  const { runExport } = useExportActions();

  const [dateFilter, setDateFilter] = useState(todayStr);
  const [sectionFilter, setSectionFilter] = useState('');

  const absentees = useMemo(
    () =>
      scopedRecords
        .filter(
          (r) =>
            (r.status === 'A' || r.status === 'LV' || r.status === 'Sus') &&
            (!dateFilter || r.date === dateFilter) &&
            (!sectionFilter || r.sectionId === sectionFilter)
        )
        .sort((a, b) => a.periodNumber - b.periodNumber || (a.registerNumber || '').localeCompare(b.registerNumber || '')),
    [scopedRecords, dateFilter, sectionFilter]
  );

  const handleExport = (fmt: 'excel' | 'pdf') => {
    void runExport(
      fmt,
      {
        institutionName: settings.institutionName,
        title: 'Absentee & Leave Report',
        dateRange: dateFilter || 'All Dates',
        columns: ['Date', 'Period', 'Register No', 'Student Name', 'Subject', 'Status', 'Remarks'],
        rows: absentees.map((r) => [
          r.date,
          `P${r.periodNumber}`,
          r.registerNumber || '',
          r.studentName || '',
          r.subjectName || '',
          r.status,
          r.remarks || '',
        ]),
        filenameBase: `absentees-${dateFilter || 'all'}`,
      },
      'absentee_report'
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Absentee Report"
        subtitle="Students marked Absent (A), Leave (LV), or Suspended (Sus) by date and period."
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export PDF
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {absentees.length === 0 ? (
        <EmptyState
          title="No absentees recorded"
          description="No Absent or Leave entries match the selected date and section."
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Period</th>
                <th className="p-3">Register No</th>
                <th className="p-3">Student</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Status</th>
                <th className="p-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {absentees.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-mono text-xs">{r.date}</td>
                  <td className="p-3 text-xs">P{r.periodNumber}</td>
                  <td className="p-3 font-mono text-xs">{r.registerNumber}</td>
                  <td className="p-3 font-medium">{r.studentName}</td>
                  <td className="p-3 text-xs">{r.subjectName}</td>
                  <td className="p-3"><StatusLabel status={r.status} /></td>
                  <td className="p-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const ShortageListPage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const { settings, sections, scopedStudents, scopedRecords, sessionsById, holidaysSet } =
    useScopedAttendanceData(portal);
  const { runExport } = useExportActions();

  const [threshold, setThreshold] = useState(settings.minAttendancePercent || 75);

  const shortageStudents = useMemo(() => {
    return scopedStudents
      .map((stu) => {
        const recs = scopedRecords.filter((r) => r.studentId === stu.id);
        const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
        const calc = calculateAttendanceTarget({
          conducted: sum.conducted,
          attended: sum.attended,
          requiredPercentage: threshold,
          futureTotalClasses: 0,
          futureAttendedClasses: 0,
          provisional: sum.provisional,
        });
        return { student: stu, sum, calc };
      })
      .filter((x) => x.sum.conducted > 0 && x.sum.percentage < threshold)
      .sort((a, b) => a.sum.percentage - b.sum.percentage);
  }, [scopedStudents, scopedRecords, settings, sessionsById, holidaysSet, threshold]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance Shortage Watchlist"
        subtitle={`Students currently below ${threshold}% minimum institutional threshold.`}
        actions={
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">Threshold %:</label>
            <input
              type="number"
              min={1}
              max={100}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value) || 75)}
              className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                void runExport(
                  'pdf',
                  {
                    institutionName: settings.institutionName,
                    title: `Attendance Shortage List (< ${threshold}%)`,
                    dateRange: 'Current Term',
                    columns: ['Register No', 'Name', 'Section', 'Conducted', 'Attended', '%', 'Classes Needed'],
                    rows: shortageStudents.map(({ student, sum, calc }) => [
                      student.registerNumber,
                      student.name,
                      sections.find((s) => s.id === student.sectionId)?.name || student.sectionId,
                      sum.conducted,
                      sum.attended,
                      `${sum.percentage}%`,
                      Number.isFinite(calc.additionalNeeded) ? calc.additionalNeeded : 'Unreachable',
                    ]),
                    filenameBase: `shortage-below-${threshold}`,
                  },
                  'shortage_list'
                )
              }
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium"
            >
              Export PDF
            </button>
          </div>
        }
      />

      {shortageStudents.length === 0 ? (
        <EmptyState
          title="No shortage alerts"
          description={`All students with conducted periods currently meet or exceed ${threshold}%.`}
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Register No</th>
                <th className="p-3">Student</th>
                <th className="p-3">Section</th>
                <th className="p-3 text-right">Conducted</th>
                <th className="p-3 text-right">Attended</th>
                <th className="p-3 text-right">Current %</th>
                <th className="p-3 text-right">Recovery Needed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {shortageStudents.map(({ student, sum, calc }) => (
                <tr key={student.id}>
                  <td className="p-3 font-mono text-xs">{student.registerNumber}</td>
                  <td className="p-3 font-medium">
                    <Link
                      to={`/${portal}/${portal === 'admin' ? 'attendance/student' : 'students'}/${student.id}${
                        portal === 'teacher' ? '/attendance' : ''
                      }`}
                      className="hover:underline"
                    >
                      {student.name}
                    </Link>
                  </td>
                  <td className="p-3 text-xs text-slate-500">
                    {sections.find((s) => s.id === student.sectionId)?.name || student.sectionId}
                  </td>
                  <td className="p-3 text-right tabular-nums">{sum.conducted}</td>
                  <td className="p-3 text-right tabular-nums">{sum.attended}</td>
                  <td className="p-3 text-right tabular-nums font-semibold text-red-600 dark:text-red-400">
                    {sum.percentage}%
                  </td>
                  <td className="p-3 text-right tabular-nums text-xs">
                    {Number.isFinite(calc.additionalNeeded)
                      ? `Next ${calc.additionalNeeded} consecutive classes`
                      : 'Unreachable'}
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

export const PendingSubmissionsPage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const { scopedSessions, sections } = useScopedAttendanceData(portal);

  const pending = useMemo(
    () =>
      scopedSessions
        .filter((s) => s.submissionStatus === 'pending' || s.submissionStatus === 'draft')
        .sort((a, b) => b.date.localeCompare(a.date) || a.periodNumber - b.periodNumber),
    [scopedSessions]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pending Attendance Submissions"
        subtitle="Timetable period sessions awaiting final attendance submission."
      />

      {pending.length === 0 ? (
        <EmptyState
          title="All attendance registers submitted"
          description="There are zero pending or draft attendance sessions right now."
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Period</th>
                <th className="p-3">Section</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Faculty</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pending.map((sess) => (
                <tr key={sess.id}>
                  <td className="p-3 font-mono text-xs">{sess.date}</td>
                  <td className="p-3 text-xs">Period {sess.periodNumber}</td>
                  <td className="p-3 text-xs">{sections.find((s) => s.id === sess.sectionId)?.name || sess.sectionId}</td>
                  <td className="p-3 font-medium">{sess.subjectName}</td>
                  <td className="p-3 text-xs">{sess.teacherName}</td>
                  <td className="p-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium capitalize">
                      {sess.submissionStatus === 'draft' ? <Clock className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      {sess.submissionStatus}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {portal === 'teacher' ? (
                      <Link
                        to={`/teacher/attendance/mark/${sess.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Now
                      </Link>
                    ) : (
                      <Link
                        to="/admin/attendance/period"
                        className="text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
                      >
                        Inspect Session
                      </Link>
                    )}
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
