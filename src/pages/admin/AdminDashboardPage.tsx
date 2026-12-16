import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CalendarPlus,
  ClipboardCheck,
  Database,
  FileBarChart2,
  FileSpreadsheet,
  Table2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  getISTDateParts,
} from '../../lib/attendanceMath';
import { LoadingSkeleton, PageHeader, StatCard } from '../../components/UI';
import { SrecCampusPhoto, SrecLetterheadBanner } from '../../components/BrandAssets';

export const AdminDashboardPage: React.FC = () => {
  const {
    loading,
    schemaMissing,
    refreshData,
    settings,
    students,
    teachers,
    departments,
    classes,
    subjects,
    sessions,
    records,
    holidays,
    auditLogs,
    generateDailySessionsForDate,
  } = useData();
  const { showToast } = useToast();
  const [busyGen, setBusyGen] = useState(false);

  const { dateStr: todayStr } = getISTDateParts();
  const holidaySet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === todayStr).sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, todayStr]
  );

  const completedToday = todaySessions.filter((s) => s.submissionStatus === 'submitted').length;
  const pendingToday = todaySessions.filter(
    (s) => s.submissionStatus === 'pending' || s.submissionStatus === 'draft'
  ).length;

  const overallSummary = useMemo(
    () => computeAttendanceSummary(records, settings, sessionsById, holidaySet),
    [records, settings, sessionsById, holidaySet]
  );

  const shortageStudentsCount = useMemo(() => {
    const threshold = settings.minAttendancePercent ?? 75;
    let count = 0;
    for (const stu of students) {
      const stuRecords = records.filter((r) => r.studentId === stu.id);
      if (stuRecords.length === 0) continue;
      const sum = computeAttendanceSummary(stuRecords, settings, sessionsById, holidaySet);
      if (sum.conducted > 0 && sum.percentage < threshold) count += 1;
    }
    return count;
  }, [students, records, settings, sessionsById, holidaySet]);

  const weeklyTrend = useMemo(() => {
    const byDate = new Map<string, typeof records>();
    records.forEach((r) => {
      const arr = byDate.get(r.date) || [];
      arr.push(r);
      byDate.set(r.date, arr);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, recs]) => {
        const s = computeAttendanceSummary(recs, settings, sessionsById, holidaySet);
        return { date: date.slice(5), attendance: s.percentage, conducted: s.conducted };
      });
  }, [records, settings, sessionsById, holidaySet]);

  const deptComparison = useMemo(() => {
    return departments.map((d) => {
      const deptRecs = records.filter((r) => r.departmentId === d.id);
      const s = computeAttendanceSummary(deptRecs, settings, sessionsById, holidaySet);
      return { name: d.code, percentage: s.percentage, records: s.conducted };
    });
  }, [departments, records, settings, sessionsById, holidaySet]);

  const subjectComparison = useMemo(() => {
    return subjects.slice(0, 8).map((sub) => {
      const subRecs = records.filter((r) => r.subjectId === sub.id);
      const s = computeAttendanceSummary(subRecs, settings, sessionsById, holidaySet);
      return { code: sub.code, percentage: s.percentage };
    });
  }, [subjects, records, settings, sessionsById, holidaySet]);

  const handleGenerateToday = async () => {
    setBusyGen(true);
    try {
      const created = await generateDailySessionsForDate(todayStr);
      showToast(
        created > 0
          ? `Generated ${created} timetable sessions for ${todayStr}`
          : `All scheduled sessions for ${todayStr} already exist or today is a holiday`,
        'info'
      );
    } catch (err) {
      showToast('Failed to generate sessions', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusyGen(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrator Overview"
        subtitle={`${settings.institutionName} · IST Date: ${todayStr}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Database className="w-3.5 h-3.5" />
              Refresh Database
            </button>
            <button
              type="button"
              disabled={busyGen}
              onClick={handleGenerateToday}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Sync Today&apos;s Sessions
            </button>
            <Link
              to="/admin/attendance/overall"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
            >
              <Table2 className="w-3.5 h-3.5" />
              Overall Attendance Table
            </Link>
          </>
        }
      />

      <SrecLetterheadBanner />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 grid md:grid-cols-12">
        <div className="md:col-span-4 min-w-0 h-36 md:h-auto">
          <SrecCampusPhoto className="w-full h-full object-cover" />
        </div>
        <div className="md:col-span-8 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0F294A] dark:text-blue-400">
              Sri Ramakrishna Engineering College · Batch 2025 (Even Sem 2026–2027)
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Live Supabase PostgreSQL institutional workspace managing II/IV EEE A (50 students) &amp; II/IV EEE B (49 students), 23 assigned faculty members, and period-wise P / A / OD / Sus registers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/users"
              className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]"
            >
              Provision Teacher Accounts
            </Link>
            <Link
              to="/admin/reports/generate"
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Download Student Report by Roll No
            </Link>
          </div>
        </div>
      </div>

      {schemaMissing && (
        <div className="rounded-xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
              Supabase Database Tables Not Yet Created
            </h2>
            <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
              Your Supabase connection is active, but the SQL tables from <span className="font-mono">supabase/schema.sql</span> have not been executed yet. Paste and run <span className="font-mono">supabase/schema.sql</span> in Supabase SQL Editor, then click Check Connection &amp; Sync.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <a
              href="https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/sql/new"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-amber-700 hover:bg-amber-800 px-3.5 py-2 text-xs font-medium text-white"
            >
              Open Supabase SQL Editor →
            </a>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium"
            >
              Recheck Tables
            </button>
          </div>
        </div>
      )}

      {!schemaMissing && students.length === 0 && departments.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Initial Database Population Required</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              All records are stored strictly in PostgreSQL. Run <span className="font-mono">supabase/schema.sql</span> inside Supabase SQL Editor to insert departments, teachers, logins, students, and timetables.
            </p>
          </div>
          <a
            href="https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/sql/new"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] shrink-0"
          >
            <Database className="w-4 h-4" />
            Open Supabase SQL Editor →
          </a>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Registered Students" value={students.length} />
        <StatCard label="Faculty Members" value={teachers.length} />
        <StatCard label="Departments" value={departments.length} />
        <StatCard label="Classes" value={classes.length} />
        <StatCard label="Subjects" value={subjects.length} />
        <StatCard
          label="Overall Attendance"
          value={`${overallSummary.percentage}%`}
          tone={overallSummary.percentage >= settings.minAttendancePercent ? 'success' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Today's Periods" value={todaySessions.length} />
        <StatCard label="Completed Today" value={completedToday} tone="success" />
        <StatCard label="Pending Today" value={pendingToday} tone={pendingToday > 0 ? 'warning' : 'default'} />
        <StatCard label="Present Records" value={overallSummary.attended} />
        <StatCard label="Absent Records" value={overallSummary.missed} tone="danger" />
        <StatCard
          label="Below Requirement"
          value={shortageStudentsCount}
          hint={`Threshold ${settings.minAttendancePercent}%`}
          tone={shortageStudentsCount > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <Link
          to="/admin/attendance/teachers"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ClipboardCheck className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Teacher Tables
        </Link>
        <Link
          to="/admin/attendance/overall"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Table2 className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Overall Table
        </Link>
        <Link
          to="/admin/students/add"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <UserPlus className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Add Student
        </Link>
        <Link
          to="/admin/teachers/add"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Users className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Add Teacher
        </Link>
        <Link
          to="/admin/students/import"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Import Roster
        </Link>
        <Link
          to="/admin/reports/generate"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <FileBarChart2 className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          Generate Report
        </Link>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Recent Daily Attendance Trend (%)</h2>
          <div className="mt-4 h-64 w-full min-w-0">
            {weeklyTrend.length === 0 ? (
              <p className="text-xs text-slate-500 pt-20 text-center">
                No attendance submissions recorded yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="attendance" stroke="#0F294A" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Department &amp; Subject Attendance Comparison (%)</h2>
          <div className="mt-4 h-64 w-full min-w-0">
            {subjectComparison.length === 0 && deptComparison.length === 0 ? (
              <p className="text-xs text-slate-500 pt-20 text-center">
                Department and subject metrics will appear once sessions are marked.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    subjectComparison.length > 0
                      ? subjectComparison.map((s) => ({ label: s.code, percentage: s.percentage }))
                      : deptComparison.map((d) => ({ label: d.name, percentage: d.percentage }))
                  }
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="#0F294A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Today's Submission Status & Audit Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Today&apos;s Period Submission Status</h2>
            <Link to="/admin/attendance/daily" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              Open Day-Wise Register
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto w-full">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                  <th className="py-2 pr-3">Period</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Faculty</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Present / Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {todaySessions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      No sessions generated for {todayStr}. Click &ldquo;Sync Today&apos;s Sessions&rdquo; above.
                    </td>
                  </tr>
                ) : (
                  todaySessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3 font-mono">P{s.periodNumber}</td>
                      <td className="py-2.5 pr-3 font-medium">{s.subjectName}</td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-400">{s.teacherName}</td>
                      <td className="py-2.5 pr-3 capitalize">
                        <span
                          className={
                            s.submissionStatus === 'submitted'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : s.submissionStatus === 'cancelled'
                                ? 'text-slate-400'
                                : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {s.submissionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {s.presentCount ?? 0} / {s.totalStudents ?? 0}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Recent Institutional Activity</h2>
            <Link to="/admin/audit-logs" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              Audit Logs
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No audit entries yet.</p>
            ) : (
              auditLogs.slice(0, 7).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{log.action.replace(/_/g, ' ')}</p>
                    <p className="text-slate-500 truncate">{log.details || log.entityType}</p>
                  </div>
                  <span className="text-slate-400 shrink-0">{log.actorRole}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
