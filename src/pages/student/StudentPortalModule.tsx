import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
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
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  getISTDateParts,
} from '../../lib/attendanceMath';
import { EmptyState, PageHeader, StatCard, STATUS_META, StatusLabel } from '../../components/UI';

const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function useCurrentStudent() {
  const { effectiveStudentId, effectiveSectionId, isRealAdmin } = useAuth();
  const { students } = useData();

  const student = useMemo(() => {
    if (effectiveStudentId) return students.find((s) => s.id === effectiveStudentId) || null;
    if (isRealAdmin && students.length > 0) return students[0];
    return null;
  }, [effectiveStudentId, students, isRealAdmin]);

  return {
    student,
    studentId: student?.id || effectiveStudentId || '',
    sectionId: student?.sectionId || effectiveSectionId || '',
  };
}

export const StudentDashboardPage: React.FC = () => {
  const { student, studentId, sectionId } = useCurrentStudent();
  const {
    settings,
    classes,
    sections,
    semesters,
    subjects,
    sessions,
    records,
    holidays,
    timetables,
    notifications,
    announcements,
  } = useData();

  const { dateStr, dayOfWeek } = getISTDateParts();
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  const myRecords = useMemo(
    () => records.filter((r) => r.studentId === studentId),
    [records, studentId]
  );
  const overall = useMemo(
    () => computeAttendanceSummary(myRecords, settings, sessionsById, holidaysSet),
    [myRecords, settings, sessionsById, holidaysSet]
  );

  const todaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === dateStr && (!sectionId || s.sectionId === sectionId))
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, dateStr, sectionId]
  );

  const subjectCards = useMemo(() => {
    const activeSubjects = subjects.filter((s) => !student?.classId || s.classId === student.classId);
    const list = activeSubjects.length > 0 ? activeSubjects : subjects;
    return list.map((sub) => {
      const subRecs = myRecords.filter((r) => r.subjectId === sub.id);
      const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      return { subject: sub, sum };
    });
  }, [subjects, student?.classId, myRecords, settings, sessionsById, holidaysSet]);

  const cls = classes.find((c) => c.id === student?.classId);
  const sec = sections.find((s) => s.id === sectionId);
  const sem = semesters.find((s) => s.id === student?.semesterId);
  const isShortage = overall.conducted > 0 && overall.percentage < settings.minAttendancePercent;
  const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;
  const todaySlots = timetables
    .filter((t) => t.sectionId === sectionId && t.dayOfWeek === activeDay && t.isActive)
    .sort((a, b) => a.periodNumber - b.periodNumber);

  return (
    <div className="space-y-6">
      <PageHeader
        title={student ? `${student.name} · ${student.registerNumber}` : 'Student Portal'}
        subtitle={`${cls?.name || ''} ${sec ? `· ${sec.name}` : ''} ${sem ? `· ${sem.name}` : ''} · Required threshold: ${settings.minAttendancePercent}%${
          overall.provisional ? ' · Provisional counts active' : ''
        }`}
        actions={
          <Link
            to="/student/calculator"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69] whitespace-nowrap"
          >
            <Calculator className="w-4 h-4" />
            Attendance Calculator
          </Link>
        }
      />

      {!studentId && (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200">
          Your account is not linked to a Student Register Number yet. Ask your institution administrator to link your account in User Management.
        </div>
      )}

      {isShortage && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Attendance Shortage Warning</p>
              <p className="text-xs mt-0.5">
                Your overall attendance is {overall.percentage}%, below the required {settings.minAttendancePercent}%.
              </p>
            </div>
          </div>
          <Link
            to="/student/calculator"
            className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap self-start"
          >
            Calculate Recovery Plan
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Overall Attendance"
          value={overall.conducted > 0 ? `${overall.percentage}%` : 'Provisional'}
          hint={overall.provisional ? 'Includes unmarked/0 periods' : 'Verified consolidated'}
          tone={isShortage ? 'danger' : 'success'}
        />
        <StatCard label="Periods Conducted" value={overall.conducted} hint="Excluding holidays/cancelled" />
        <StatCard label="Periods Attended" value={overall.attended} tone="success" />
        <StatCard label="Periods Missed" value={overall.missed} tone={overall.missed > 0 ? 'warning' : 'default'} />
      </div>

      {/* Today's Period Strip */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Today&apos;s Period Attendance ({dateStr})</h3>
          <Link to="/student/attendance/today" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
            Detailed view
          </Link>
        </div>
        {todaySessions.length === 0 && todaySlots.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No timetable classes found for today.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {(todaySessions.length > 0 ? todaySessions : todaySlots).map((item) => {
              const pNum = item.periodNumber;
              const rec = myRecords.find((r) => r.date === dateStr && r.periodNumber === pNum);
              const sess = todaySessions.find((s) => s.periodNumber === pNum);
              const status = sess?.submissionStatus === 'cancelled' ? 'CANCELLED' : rec?.status || 'NM';
              const meta = STATUS_META[status];
              return (
                <div
                  key={pNum}
                  className={`rounded-lg border p-2.5 ${meta.bg} ${meta.border}`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>P{pNum}</span>
                    <span className={`font-mono ${meta.text}`}>{meta.short}</span>
                  </div>
                  <p className="text-[11px] font-medium mt-1 truncate text-slate-800 dark:text-slate-100">
                    {item.subjectCode || item.subjectName || 'Class'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">{meta.label}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Subject-wise Breakdown</h3>
            <Link to="/student/attendance/subject" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              All subjects
            </Link>
          </div>
          {subjectCards.length === 0 ? (
            <p className="text-xs text-slate-500">No subjects available.</p>
          ) : (
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectCards.map((c) => ({
                    code: c.subject.code,
                    percentage: c.sum.percentage,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="#0F294A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Recent Notices</h3>
            <Link to="/student/notifications" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              View all
            </Link>
          </div>
          {announcements.slice(0, 3).map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <p className="text-xs font-semibold">{a.title}</p>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{a.body}</p>
            </div>
          ))}
          {notifications.slice(0, 3).map((n) => (
            <div key={n.id} className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <p className="text-xs font-medium">{n.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
            </div>
          ))}
          {announcements.length === 0 && notifications.length === 0 && (
            <p className="text-xs text-slate-500">No new notifications.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export const StudentAttendanceViewsPage: React.FC<{
  view:
    | 'today'
    | 'period'
    | 'daily'
    | 'subject'
    | 'subjectDetail'
    | 'monthly'
    | 'semester'
    | 'history'
    | 'shortage'
    | 'schedule'
    | 'timetable'
    | 'subjects'
    | 'teachers';
}> = ({ view }) => {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const q = (searchParams.get('q') || '').toLowerCase();

  const { student, studentId, sectionId } = useCurrentStudent();
  const {
    settings,
    subjects,
    periods,
    timetables,
    sessions,
    records,
    holidays,
    teacherDirectory,
    assignments,
    semesters,
  } = useData();

  const { dateStr, dayOfWeek } = getISTDateParts();
  const [selectedMonth, setSelectedMonth] = useState(dateStr.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(dateStr);

  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const myRecords = useMemo(
    () =>
      records
        .filter((r) => r.studentId === studentId)
        .sort((a, b) => b.date.localeCompare(a.date) || b.periodNumber - a.periodNumber),
    [records, studentId]
  );

  if (view === 'today' || view === 'period') {
    const targetDate = view === 'today' ? dateStr : selectedDate;
    const dayRecs = myRecords
      .filter((r) => r.date === targetDate)
      .sort((a, b) => a.periodNumber - b.periodNumber);
    return (
      <div className="space-y-5">
        <PageHeader
          title={view === 'today' ? "Today's Attendance" : 'Period-wise Attendance'}
          subtitle={`Date: ${targetDate} · Student: ${student?.name || '—'}`}
        />
        {view === 'period' && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-w-xs">
            <label className="block text-xs font-medium text-slate-500 mb-1">Select Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {dayRecs.length === 0 ? (
          <EmptyState
            title="No submitted periods for this date"
            description="Once subject teachers submit their registers, your period statuses appear here immediately."
          />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Period</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayRecs.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-medium">Period {r.periodNumber}</td>
                    <td className="p-3">{r.subjectCode ? `${r.subjectCode} ` : ''}{r.subjectName}</td>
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
  }

  if (view === 'daily') {
    const byDate = new Map<string, typeof myRecords>();
    myRecords.forEach((r) => {
      const list = byDate.get(r.date) || [];
      list.push(r);
      byDate.set(r.date, list);
    });
    const dates = Array.from(byDate.keys()).sort((a, b) => b.localeCompare(a));

    return (
      <div className="space-y-5">
        <PageHeader title="Day-wise Consolidated Attendance" subtitle="Daily period summary across the term." />
        {dates.length === 0 ? (
          <EmptyState title="No daily records yet" description="Your daily consolidated register will appear after attendance is submitted." />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Periods</th>
                  <th className="p-3 text-right">Attended / Conducted</th>
                  <th className="p-3 text-right">Day %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dates.map((dt) => {
                  const recs = byDate.get(dt) || [];
                  const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
                  return (
                    <tr key={dt}>
                      <td className="p-3 font-mono text-xs">{dt}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1.5">
                          {recs
                            .slice()
                            .sort((a, b) => a.periodNumber - b.periodNumber)
                            .map((r) => (
                              <span
                                key={r.id}
                                className={`rounded border px-1.5 py-0.5 text-[11px] font-mono ${STATUS_META[r.status].bg} ${STATUS_META[r.status].text} ${STATUS_META[r.status].border}`}
                                title={`${r.subjectName}: ${STATUS_META[r.status].label}`}
                              >
                                P{r.periodNumber}:{r.status}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="p-3 text-right tabular-nums text-xs">
                        {sum.attended} / {sum.conducted}
                      </td>
                      <td className="p-3 text-right tabular-nums font-semibold">{sum.percentage}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (view === 'subject' || view === 'subjects' || view === 'shortage') {
    const classSubjects = subjects.filter(
      (s) =>
        (!student?.classId || s.classId === student.classId) &&
        (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
    );
    const list = classSubjects.length > 0 ? classSubjects : subjects;
    const rows = list
      .map((sub) => {
        const subRecs = myRecords.filter((r) => r.subjectId === sub.id);
        const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
        const req = sub.minAttendancePercent || settings.minAttendancePercent;
        const calc = calculateAttendanceTarget({
          conducted: sum.conducted,
          attended: sum.attended,
          requiredPercentage: req,
          futureTotalClasses: 0,
          futureAttendedClasses: 0,
          provisional: sum.provisional,
        });
        return { sub, sum, req, calc };
      })
      .filter((x) => (view === 'shortage' ? x.sum.conducted > 0 && x.sum.percentage < x.req : true));

    const title =
      view === 'shortage'
        ? 'Shortage Alerts'
        : view === 'subjects'
          ? 'My Enrolled Subjects'
          : 'Subject-wise Attendance';

    return (
      <div className="space-y-5">
        <PageHeader title={title} subtitle={`Minimum attendance threshold: ${settings.minAttendancePercent}%`} />
        {rows.length === 0 ? (
          <EmptyState
            title={view === 'shortage' ? 'No subject shortages' : 'No subjects found'}
            description={
              view === 'shortage'
                ? 'All subjects with conducted classes meet your required attendance percentage.'
                : 'Subjects will appear once configured for your class.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rows.map(({ sub, sum, req, calc }) => {
              const short = sum.conducted > 0 && sum.percentage < req;
              return (
                <Link
                  key={sub.id}
                  to={`/student/subjects/${sub.id}`}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-[#0F294A] transition-colors block"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-500">{sub.code}</span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        sum.conducted === 0
                          ? 'text-slate-500'
                          : short
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {sum.conducted > 0 ? `${sum.percentage}%` : 'Provisional'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold mt-1">{sub.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Attended {sum.attended} / {sum.conducted} periods
                  </p>
                  <div className="mt-3 h-2 w-full rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${short ? 'bg-red-600' : 'bg-emerald-600'}`}
                      style={{ width: `${Math.min(100, sum.percentage)}%` }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    {calc.status === 'safe'
                      ? `Safe · Can miss up to ${calc.canSkip} classes`
                      : calc.status === 'shortage'
                        ? `Attend next ${calc.additionalNeeded} classes to reach ${req}%`
                        : '0 periods conducted yet'}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (view === 'subjectDetail') {
    const sub = subjects.find((s) => s.id === id);
    const subRecs = myRecords.filter((r) => r.subjectId === id);
    const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
    const req = sub?.minAttendancePercent || settings.minAttendancePercent;
    const calc = calculateAttendanceTarget({
      conducted: sum.conducted,
      attended: sum.attended,
      requiredPercentage: req,
      futureTotalClasses: 0,
      futureAttendedClasses: 0,
      provisional: sum.provisional,
    });

    return (
      <div className="space-y-5">
        <PageHeader
          title={sub ? `${sub.code} · ${sub.name}` : 'Subject Attendance Details'}
          subtitle={`Required: ${req}% · ${
            calc.status === 'shortage'
              ? `Attend next ${calc.additionalNeeded} classes`
              : calc.status === 'safe'
                ? `Safe margin: ${calc.canSkip} classes`
                : 'Provisional (0 conducted)'
          }`}
          actions={
            <Link
              to="/student/attendance/subject"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Subjects
            </Link>
          }
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Attendance %" value={sum.conducted > 0 ? `${sum.percentage}%` : '—'} />
          <StatCard label="Conducted" value={sum.conducted} />
          <StatCard label="Attended" value={sum.attended} tone="success" />
          <StatCard label="Missed" value={sum.missed} tone={sum.missed > 0 ? 'warning' : 'default'} />
        </div>
        {subRecs.length === 0 ? (
          <EmptyState title="No classes recorded yet" description="Period logs for this subject will appear after submission." />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Period</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subRecs.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono text-xs">{r.date}</td>
                    <td className="p-3">Period {r.periodNumber}</td>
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
  }

  if (view === 'monthly' || view === 'semester' || view === 'history') {
    const filtered = myRecords.filter((r) =>
      view === 'monthly' ? r.date.startsWith(selectedMonth) : true
    );
    const sum = computeAttendanceSummary(filtered, settings, sessionsById, holidaysSet);
    const title =
      view === 'monthly'
        ? 'Monthly Attendance Summary'
        : view === 'semester'
          ? 'Semester Attendance Summary'
          : 'Complete Attendance History';

    return (
      <div className="space-y-5">
        <PageHeader
          title={title}
          subtitle={`${semesters.find((s) => s.isCurrent)?.name || 'Academic Term'} · Overall: ${sum.percentage}%`}
        />
        {view === 'monthly' && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-w-xs">
            <label className="block text-xs font-medium text-slate-500 mb-1">Month</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Attendance %" value={sum.conducted > 0 ? `${sum.percentage}%` : '—'} />
          <StatCard label="Conducted" value={sum.conducted} />
          <StatCard label="Attended" value={sum.attended} tone="success" />
          <StatCard label="Late / OD / Leave" value={`${sum.late} / ${sum.onDuty} / ${sum.leave}`} />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No records in range" description="Attendance entries for this window will appear once submitted." />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Period</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono text-xs">{r.date}</td>
                    <td className="p-3 text-xs">P{r.periodNumber}</td>
                    <td className="p-3 font-medium">{r.subjectName}</td>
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
  }

  if (view === 'schedule' || view === 'timetable') {
    const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;
    const days = view === 'schedule' ? [activeDay] : settings.workingDays || [1, 2, 3, 4, 5, 6];
    const activePeriods = periods
      .filter((p) => p.isActive && (p.type === 'class' || p.type === 'lab'))
      .sort((a, b) => a.periodNumber - b.periodNumber);
    const secSlots = timetables.filter((t) => t.sectionId === sectionId && t.isActive);

    return (
      <div className="space-y-5">
        <PageHeader
          title={view === 'schedule' ? "Today's Class Schedule" : 'Weekly Class Timetable'}
          subtitle={`Section timetable (${DAY_NAMES[activeDay]})`}
        />
        {secSlots.length === 0 ? (
          <EmptyState title="Timetable not configured" description="Your section timetable has not been published yet." />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60">
                <tr>
                  <th className="p-3">Day</th>
                  {activePeriods.map((p) => (
                    <th key={p.periodNumber} className="p-3 text-center min-w-[120px]">
                      <div>P{p.periodNumber}</div>
                      <div className="text-[10px] font-normal text-slate-500">{p.startTime}–{p.endTime}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {days.map((d) => (
                  <tr key={d}>
                    <td className="p-3 font-semibold">{DAY_NAMES[d]}</td>
                    {activePeriods.map((p) => {
                      const slot = secSlots.find((s) => s.dayOfWeek === d && s.periodNumber === p.periodNumber);
                      return (
                        <td key={p.periodNumber} className="p-2.5 text-center">
                          {slot ? (
                            <div className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2">
                              <p className="font-semibold truncate">{slot.subjectCode || slot.subjectName}</p>
                              <p className="text-[10px] text-slate-500 truncate">{slot.teacherName || 'Faculty'}</p>
                              {slot.room && <p className="text-[10px] text-slate-400">{slot.room}</p>}
                            </div>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-700">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // view === 'teachers'
  const sectionAssignments = assignments.filter((a) => !sectionId || a.sectionId === sectionId);
  const teacherIdsInSec = new Set(sectionAssignments.map((a) => a.teacherId));
  const visibleTeachers =
    teacherIdsInSec.size > 0
      ? teacherDirectory.filter((t) => teacherIdsInSec.has(t.id))
      : teacherDirectory;

  return (
    <div className="space-y-5">
      <PageHeader title="Subject Teachers Directory" subtitle="Faculty assigned to your class and subjects." />
      {visibleTeachers.length === 0 ? (
        <EmptyState title="No faculty records available" description="Faculty directory entries appear after teacher assignments." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleTeachers.map((t) => {
            const subs = Array.from(
              new Set(
                sectionAssignments
                  .filter((a) => a.teacherId === t.id)
                  .map((a) => a.subjectName || a.subjectCode || a.subjectId)
              )
            );
            return (
              <div
                key={t.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#0F294A] text-white flex items-center justify-center font-semibold">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{t.name}</h3>
                    <p className="text-xs text-slate-500">{t.designation || 'Faculty'} · {t.employeeId}</p>
                  </div>
                </div>
                {subs.length > 0 && (
                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                    Subjects: {subs.join(', ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StudentCalendarPage: React.FC = () => {
  const { studentId } = useCurrentStudent();
  const { records, holidays, settings } = useData();
  const { dateStr } = getISTDateParts();

  const [cursor, setCursor] = useState(() => {
    const [y, m] = dateStr.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [selectedDay, setSelectedDay] = useState<string>(dateStr);

  const myRecords = useMemo(() => records.filter((r) => r.studentId === studentId), [records, studentId]);
  const holidayByDate = useMemo(() => new Map(holidays.map((h) => [h.date, h])), [holidays]);

  const monthTitle = new Date(cursor.year, cursor.month, 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayOffset = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const shiftMonth = (delta: number) => {
    const d = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  const selectedRecs = myRecords
    .filter((r) => r.date === selectedDay)
    .sort((a, b) => a.periodNumber - b.periodNumber);
  const selectedHoliday = holidayByDate.get(selectedDay);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance Calendar"
        subtitle="Click any day to inspect period-by-period attendance or holiday details."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold min-w-[130px] text-center">{monthTitle}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] sm:text-xs font-semibold text-slate-500 mb-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((dayNum, idx) => {
              if (!dayNum) return <div key={`empty-${idx}`} className="h-11 sm:h-14" />;
              const dayStr = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const recs = myRecords.filter((r) => r.date === dayStr);
              const holiday = holidayByDate.get(dayStr);
              const dow = new Date(cursor.year, cursor.month, dayNum).getDay() || 7;
              const isNonWorking = !settings.workingDays.includes(dow);

              let bg = 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700';
              if (holiday) {
                bg = 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300';
              } else if (recs.length > 0) {
                const abs = recs.filter((r) => r.status === 'A' || r.status === 'LV' || r.status === 'Sus').length;
                if (abs === 0) {
                  bg = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300';
                } else if (abs === recs.length) {
                  bg = 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300';
                } else {
                  bg = 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300';
                }
              } else if (isNonWorking) {
                bg = 'bg-slate-100/70 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400';
              }

              return (
                <button
                  key={dayStr}
                  type="button"
                  onClick={() => setSelectedDay(dayStr)}
                  className={`h-11 sm:h-14 min-w-0 rounded-lg border p-1 sm:p-1.5 flex flex-col justify-between text-left transition-all ${bg} ${
                    selectedDay === dayStr ? 'ring-2 ring-[#0F294A]' : ''
                  }`}
                >
                  <span className="text-[11px] sm:text-xs font-semibold tabular-nums">{dayNum}</span>
                  <span className="text-[9px] sm:text-[10px] truncate w-full">
                    {holiday ? 'Hol' : recs.length > 0 ? `${recs.length}P` : isNonWorking ? 'Off' : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CalendarIcon className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
            <span>{selectedDay}</span>
          </div>
          {selectedHoliday ? (
            <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-3 text-xs text-blue-800 dark:text-blue-200">
              <p className="font-semibold">{selectedHoliday.title}</p>
              <p className="mt-1">{selectedHoliday.description || 'Institutional holiday'}</p>
            </div>
          ) : selectedRecs.length === 0 ? (
            <p className="text-xs text-slate-500">No attendance periods recorded on this date.</p>
          ) : (
            <div className="space-y-2">
              {selectedRecs.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 p-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium">P{r.periodNumber} · {r.subjectName}</p>
                    {r.remarks && <p className="text-[11px] text-slate-500">{r.remarks}</p>}
                  </div>
                  <StatusLabel status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const StudentCalculatorPage: React.FC = () => {
  const { studentId } = useCurrentStudent();
  const { settings, subjects, records, sessions, holidays } = useData();

  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const myRecords = useMemo(() => records.filter((r) => r.studentId === studentId), [records, studentId]);

  const [sourceMode, setSourceMode] = useState<'overall' | 'subject' | 'custom'>('overall');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');
  const [customConducted, setCustomConducted] = useState(40);
  const [customAttended, setCustomAttended] = useState(28);
  const [requiredPercent, setRequiredPercent] = useState(settings.minAttendancePercent || 75);
  const [futureTotal, setFutureTotal] = useState(10);
  const [futureAttended, setFutureAttended] = useState(10);

  const liveSummary = useMemo(() => {
    const filtered =
      sourceMode === 'subject'
        ? myRecords.filter((r) => r.subjectId === selectedSubjectId)
        : myRecords;
    return computeAttendanceSummary(filtered, settings, sessionsById, holidaysSet);
  }, [sourceMode, myRecords, selectedSubjectId, settings, sessionsById, holidaysSet]);

  const conducted = sourceMode === 'custom' ? customConducted : liveSummary.conducted;
  const attended = sourceMode === 'custom' ? customAttended : liveSummary.attended;

  const result = useMemo(
    () =>
      calculateAttendanceTarget({
        conducted,
        attended,
        requiredPercentage: requiredPercent,
        futureTotalClasses: futureTotal,
        futureAttendedClasses: futureAttended,
        provisional: sourceMode !== 'custom' && liveSummary.provisional,
      }),
    [conducted, attended, requiredPercent, futureTotal, futureAttended, sourceMode, liveSummary.provisional]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Eligibility Calculator"
        subtitle="Simulate upcoming classes, calculate safe leave margins, or plan recovery to meet threshold requirements."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-semibold">Input Data & Target</h3>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['overall', 'My Overall Data'],
                ['subject', 'Specific Subject'],
                ['custom', 'Custom What-If'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setSourceMode(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                  sourceMode === m
                    ? 'bg-[#0F294A] text-white border-[#0F294A]'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sourceMode === 'subject' && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {sourceMode === 'custom' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Conducted Periods</label>
                <input
                  type="number"
                  min={0}
                  value={customConducted}
                  onChange={(e) => setCustomConducted(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Attended Periods</label>
                <input
                  type="number"
                  min={0}
                  max={customConducted}
                  value={customAttended}
                  onChange={(e) =>
                    setCustomAttended(Math.min(customConducted, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs flex justify-between">
              <span>Live Recorded: {conducted} conducted · {attended} attended</span>
              {result.provisional && <span className="text-amber-600 font-medium">Provisional</span>}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Target Attendance Threshold ({requiredPercent}%)
            </label>
            <input
              type="range"
              min={50}
              max={100}
              value={requiredPercent}
              onChange={(e) => setRequiredPercent(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Upcoming Periods</label>
              <input
                type="number"
                min={0}
                value={futureTotal}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setFutureTotal(val);
                  if (futureAttended > val) setFutureAttended(val);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Plan to Attend</label>
              <input
                type="number"
                min={0}
                max={futureTotal}
                value={futureAttended}
                onChange={(e) => setFutureAttended(Math.min(futureTotal, Math.max(0, Number(e.target.value) || 0)))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-semibold">Calculated Result & Projection</h3>
          <div className="grid grid-cols-2 gap-4">
            <StatCard
              label="Current Percentage"
              value={`${result.currentPercentage}%`}
              tone={result.status === 'safe' ? 'success' : result.status === 'shortage' ? 'danger' : 'warning'}
            />
            <StatCard
              label="Projected Percentage"
              value={`${result.projectedPercentage}%`}
              hint={`After ${futureAttended}/${futureTotal} upcoming`}
              tone={result.projectedPercentage >= requiredPercent ? 'success' : 'warning'}
            />
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-4 text-sm space-y-2">
            {result.status === 'provisional_zero' && (
              <p className="flex items-start gap-2 text-slate-700 dark:text-slate-200">
                <Clock className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
                <span>
                  <strong>Provisional (0 conducted periods):</strong> No classes have been conducted yet. Attend your initial sessions to establish a baseline.
                </span>
              </p>
            )}
            {result.status === 'safe' && (
              <p className="text-emerald-700 dark:text-emerald-400 font-medium">
                Eligible: You meet {requiredPercent}% and can safely miss up to{' '}
                <strong className="tabular-nums">{result.canSkip}</strong> consecutive upcoming period(s) without falling below {requiredPercent}%.
              </p>
            )}
            {result.status === 'shortage' && (
              <p className="text-red-700 dark:text-red-400 font-medium">
                Recovery Required: You must attend the next{' '}
                <strong className="tabular-nums">{result.additionalNeeded}</strong> consecutive period(s) without absence to reach {requiredPercent}%.
              </p>
            )}
            {result.status === 'unreachable' && (
              <p className="text-amber-700 dark:text-amber-400 font-medium">
                Target Unreachable: Because {conducted - attended} period(s) were already missed, a 100% cumulative target is mathematically unreachable.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
