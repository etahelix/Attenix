import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Save,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  buildHolidayDateSet,
  computeAttendanceSummary,
  detectCurrentPeriod,
  detectNextPeriod,
  getISTDateParts,
} from '../../lib/attendanceMath';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatCard,
  STATUS_META,
} from '../../components/UI';
import { SrecCampusPhoto, SrecLetterheadBanner } from '../../components/BrandAssets';
import type { AttendanceStatus, DraftEntry } from '../../types/domain';

const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MARK_STATUSES: Exclude<AttendanceStatus, 'NM'>[] = ['P', 'A', 'OD', 'Sus'];

function useCurrentTeacher() {
  const { effectiveTeacherId, isRealAdmin, profile } = useAuth();
  const { teachers } = useData();

  const teacher = useMemo(() => {
    if (effectiveTeacherId) return teachers.find((t) => t.id === effectiveTeacherId) || null;
    if (isRealAdmin && teachers.length > 0) return teachers[0];
    return null;
  }, [effectiveTeacherId, teachers, isRealAdmin]);

  return {
    teacher,
    teacherId: teacher?.id || effectiveTeacherId || '',
    profile,
  };
}

export const TeacherDashboardPage: React.FC = () => {
  const { teacher, teacherId } = useCurrentTeacher();
  const {
    periods,
    sessions,
    timetables,
    sections,
    subjects,
    substitutions,
    notifications,
    announcements,
    assignments,
  } = useData();

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const ist = useMemo(() => getISTDateParts(now), [now]);
  const currentPeriod = useMemo(() => detectCurrentPeriod(periods, now), [periods, now]);
  const nextPeriod = useMemo(() => detectNextPeriod(periods, now), [periods, now]);

  const myTodaySessions = useMemo(
    () =>
      sessions
        .filter(
          (s) =>
            s.date === ist.dateStr &&
            (s.teacherId === teacherId ||
              s.coTeacherIds?.includes(teacherId) ||
              s.substituteTeacherId === teacherId)
        )
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, ist.dateStr, teacherId]
  );

  const activeSession = useMemo(() => {
    if (currentPeriod) {
      const match = myTodaySessions.find((s) => s.periodNumber === currentPeriod.periodNumber);
      if (match) return match;
    }
    return myTodaySessions.find((s) => s.submissionStatus !== 'submitted' && s.submissionStatus !== 'cancelled') || myTodaySessions[0] || null;
  }, [currentPeriod, myTodaySessions]);

  const myDraftOrPending = useMemo(
    () =>
      sessions.filter(
        (s) =>
          (s.teacherId === teacherId ||
            s.coTeacherIds?.includes(teacherId) ||
            s.substituteTeacherId === teacherId) &&
          (s.submissionStatus === 'pending' || s.submissionStatus === 'draft')
      ),
    [sessions, teacherId]
  );

  const mySubmittedToday = myTodaySessions.filter((s) => s.submissionStatus === 'submitted').length;
  const mySubjectsCount = useMemo(() => {
    const set = new Set<string>();
    timetables
      .filter((t) => (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId)) && t.subjectId)
      .forEach((t) => set.add(t.subjectId!));
    assignments
      .filter((a) => a.isActive && a.teacherId === teacherId && a.subjectId)
      .forEach((a) => set.add(a.subjectId));
    return set.size;
  }, [timetables, assignments, teacherId]);

  const mySubCount = substitutions.filter(
    (s) => s.substituteTeacherId === teacherId && s.status === 'assigned'
  ).length;

  return (
    <div className="space-y-6">
      <SrecLetterheadBanner />

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 grid md:grid-cols-12">
        <div className="md:col-span-4 min-w-0 h-32 md:h-auto">
          <SrecCampusPhoto className="w-full h-full object-cover" />
        </div>
        <div className="md:col-span-8 min-w-0 p-4 flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F294A] dark:text-blue-400">
            Sri Ramakrishna Engineering College · Faculty Workspace
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Mark period-wise P / A / OD / Sus attendance registers, monitor pending periods, and generate Roll Number reports.
          </p>
        </div>
      </div>

      <PageHeader
        title={teacher ? `Faculty Portal · ${teacher.name}` : 'Faculty Portal'}
        subtitle={`${ist.displayDateTime} · ${DAY_NAMES[ist.dayOfWeek] || 'Academic Day'}${
          currentPeriod ? ` · Live Period ${currentPeriod.periodNumber} (${currentPeriod.startTime}–${currentPeriod.endTime})` : ''
        }`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/teacher/attendance/register"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Mark Attendance Register
            </Link>
            {activeSession && (
              <Link
                to={`/teacher/attendance/mark/${activeSession.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69] whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Period {activeSession.periodNumber} Attendance
              </Link>
            )}
          </div>
        }
      />

      {!teacherId && (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200">
          Your user account is not yet linked to a Faculty profile. Ask your Administrator in User Management to assign your Teacher ID.
        </div>
      )}

      {/* Auto-detected Current Period Highlight */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              {currentPeriod ? `Active Period ${currentPeriod.periodNumber}` : nextPeriod ? `Upcoming Period ${nextPeriod.periodNumber}` : "Today's Teaching Focus"}
            </p>
            {activeSession ? (
              <>
                <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {activeSession.subjectCode ? `${activeSession.subjectCode} · ` : ''}
                  {activeSession.subjectName}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Section: {sections.find((s) => s.id === activeSession.sectionId)?.name || activeSession.sectionId} · Period{' '}
                  {activeSession.periodNumber} · Status:{' '}
                  <span className="font-medium capitalize">{activeSession.submissionStatus}</span>
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                No timetable period sessions found for {ist.dateStr}. Check your Weekly Timetable or ask an admin to generate daily sessions.
              </p>
            )}
          </div>
          {activeSession && (
            <Link
              to={`/teacher/attendance/mark/${activeSession.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white shrink-0"
            >
              {activeSession.submissionStatus === 'submitted' ? 'Review / Edit Register' : 'Open Attendance Register'}
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Periods" value={myTodaySessions.length} hint={`${mySubmittedToday} submitted`} />
        <StatCard
          label="Pending & Drafts"
          value={myDraftOrPending.length}
          tone={myDraftOrPending.length > 0 ? 'warning' : 'success'}
        />
        <StatCard label="Assigned Subjects" value={mySubjectsCount} hint={`${subjects.length} institution courses`} />
        <StatCard label="Substitute Duties" value={mySubCount} hint="Assigned cover classes" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Today&apos;s Teaching Schedule ({ist.dateStr})</h3>
            <Link to="/teacher/schedule" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              Full schedule
            </Link>
          </div>
          {myTodaySessions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No scheduled periods today.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myTodaySessions.map((sess) => {
                const pSlot = periods.find((p) => p.periodNumber === sess.periodNumber);
                const sec = sections.find((s) => s.id === sess.sectionId);
                return (
                  <div key={sess.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">
                        Period {sess.periodNumber} · {sess.subjectCode ? `${sess.subjectCode} ` : ''}{sess.subjectName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sec?.name || sess.sectionId}
                        {pSlot ? ` · ${pSlot.startTime}–${pSlot.endTime}` : ''}
                        {' · '}
                        <span className="capitalize">{sess.submissionStatus}</span>
                      </p>
                    </div>
                    <Link
                      to={`/teacher/attendance/mark/${sess.id}`}
                      className={`inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium ${
                        sess.submissionStatus === 'submitted'
                          ? 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          : 'bg-[#0F294A] text-white hover:bg-[#173B69]'
                      }`}
                    >
                      {sess.submissionStatus === 'submitted' ? 'Submitted (Edit)' : 'Mark Attendance'}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Institutional Notices</h3>
            <Link to="/teacher/reports" className="text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
              Reports
            </Link>
          </div>
          {announcements.slice(0, 3).map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <p className="text-xs font-semibold">{a.title}</p>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{a.body}</p>
            </div>
          ))}
          {notifications.slice(0, 3).map((n) => (
            <div key={n.id} className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <p className="text-xs font-medium">{n.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
            </div>
          ))}
          {announcements.length === 0 && notifications.length === 0 && (
            <p className="text-xs text-slate-500">No recent notifications or announcements.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export const TeacherSchedulePage: React.FC = () => {
  const { teacherId } = useCurrentTeacher();
  const { sessions, periods, sections } = useData();
  const { dateStr } = getISTDateParts();

  const todaySessions = useMemo(
    () =>
      sessions
        .filter(
          (s) =>
            s.date === dateStr &&
            (s.teacherId === teacherId ||
              s.coTeacherIds?.includes(teacherId) ||
              s.substituteTeacherId === teacherId)
        )
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [sessions, dateStr, teacherId]
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Today's Teaching Schedule" subtitle={`Active sessions on ${dateStr}`} />
      {todaySessions.length === 0 ? (
        <EmptyState
          title="No classes scheduled today"
          description="Either today is a holiday or no timetable sessions are generated for your ID."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {todaySessions.map((sess) => {
            const p = periods.find((x) => x.periodNumber === sess.periodNumber);
            const sec = sections.find((s) => s.id === sess.sectionId);
            return (
              <div
                key={sess.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    Period {sess.periodNumber} {p ? `· ${p.startTime}–${p.endTime}` : ''}
                  </p>
                  <h3 className="text-base font-semibold mt-1">
                    {sess.subjectCode ? `${sess.subjectCode} ` : ''}{sess.subjectName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {sec?.name || sess.sectionId} · Status: <span className="capitalize font-medium">{sess.submissionStatus}</span>
                  </p>
                </div>
                <Link
                  to={`/teacher/attendance/mark/${sess.id}`}
                  className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] whitespace-nowrap"
                >
                  {sess.submissionStatus === 'submitted' ? 'Edit' : 'Mark Attendance'}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TeacherTimetablePage: React.FC = () => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, periods, sections, settings } = useData();

  const days = settings.workingDays?.length ? settings.workingDays : [1, 2, 3, 4, 5, 6];
  const activePeriods = periods
    .filter((p) => p.isActive && (p.type === 'class' || p.type === 'lab'))
    .sort((a, b) => a.periodNumber - b.periodNumber);

  const mySlots = timetables.filter(
    (t) => t.isActive && (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Weekly Teaching Timetable" subtitle="Monday–Saturday period schedule across sections." />
      {mySlots.length === 0 ? (
        <EmptyState title="No timetable slots assigned" description="Your weekly timetable has not been configured yet." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr>
                <th className="p-3 font-semibold">Day</th>
                {activePeriods.map((p) => (
                  <th key={p.periodNumber} className="p-3 text-center font-semibold min-w-[120px]">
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
                    const slot = mySlots.find((s) => s.dayOfWeek === d && s.periodNumber === p.periodNumber);
                    const sec = slot ? sections.find((x) => x.id === slot.sectionId) : null;
                    return (
                      <td key={p.periodNumber} className="p-2.5 text-center">
                        {slot ? (
                          <div className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {slot.subjectCode || slot.subjectName}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{sec?.name || slot.sectionId}</p>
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
};

export const TeacherSubjectsPage: React.FC = () => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, assignments, subjects, records, sessions, holidays, settings } = useData();

  const mySubjectIds = useMemo(() => {
    const set = new Set<string>();
    timetables
      .filter((t) => (t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId)) && t.subjectId)
      .forEach((t) => set.add(t.subjectId!));
    assignments
      .filter((a) => a.isActive && a.teacherId === teacherId && a.subjectId)
      .forEach((a) => set.add(a.subjectId));
    return set;
  }, [timetables, assignments, teacherId]);

  const mySubjects = subjects.filter((s) => mySubjectIds.has(s.id));
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  return (
    <div className="space-y-5">
      <PageHeader title="Assigned Subjects" subtitle="Subjects mapped to your teaching timetable." />
      {mySubjects.length === 0 ? (
        <EmptyState title="No assigned subjects" description="Assign subjects in the institutional timetable." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mySubjects.map((sub) => {
            const subRecs = records.filter((r) => r.subjectId === sub.id && r.teacherId === teacherId);
            const sum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
            return (
              <div
                key={sub.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <p className="font-mono text-xs text-slate-500">{sub.code}</p>
                <h3 className="text-base font-semibold mt-1">{sub.name}</h3>
                <p className="text-xs text-slate-500 capitalize mt-1">{sub.type} · Credits: {sub.credits ?? '—'}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Average Attendance</span>
                  <span className="font-semibold tabular-nums">
                    {sum.conducted > 0 ? `${sum.percentage}%` : 'No sessions yet'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TeacherClassesPage: React.FC = () => {
  const { teacherId } = useCurrentTeacher();
  const { timetables, assignments, sections, classes, students } = useData();
  const [params] = useSearchParams();
  const q = (params.get('q') || '').toLowerCase();

  const mySectionIds = useMemo(() => {
    const set = new Set<string>();
    timetables
      .filter((t) => t.teacherId === teacherId || t.coTeacherIds?.includes(teacherId))
      .forEach((t) => set.add(t.sectionId));
    assignments
      .filter((a) => a.isActive && a.teacherId === teacherId)
      .forEach((a) => set.add(a.sectionId));
    return set;
  }, [timetables, assignments, teacherId]);

  const mySections = sections.filter(
    (s) => mySectionIds.has(s.id) && (!q || s.name.toLowerCase().includes(q))
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Assigned Classes & Sections" subtitle="Sections you handle in the current academic term." />
      {mySections.length === 0 ? (
        <EmptyState title="No assigned classes" description="No sections are assigned to your timetable yet." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mySections.map((sec) => {
            const cls = classes.find((c) => c.id === sec.classId);
            const count = students.filter((st) => st.sectionId === sec.id && st.isActive).length;
            return (
              <div
                key={sec.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500">{cls?.name || sec.classId}</p>
                  <h3 className="text-base font-semibold mt-1">{sec.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {count} active students
                  </p>
                </div>
                <Link
                  to={`/teacher/classes/${sec.id}/students`}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  View Student Roster
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TeacherClassStudentsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { sections, students, records, sessions, holidays, settings } = useData();
  const [search, setSearch] = useState('');

  const section = sections.find((s) => s.id === id);
  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  const roster = useMemo(
    () =>
      students
        .filter(
          (st) =>
            st.sectionId === id &&
            st.isActive &&
            (!search ||
              st.name.toLowerCase().includes(search.toLowerCase()) ||
              st.registerNumber.toLowerCase().includes(search.toLowerCase()))
        )
        .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber)),
    [students, id, search]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Class Roster · ${section?.name || id}`}
        subtitle={`${roster.length} students enrolled`}
        actions={
          <Link
            to="/teacher/classes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Classes
          </Link>
        }
      />
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search register no or name..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
        />
      </div>
      {roster.length === 0 ? (
        <EmptyState title="No students in this section" description="Enrol students via Admin Students or Bulk Import." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Register No</th>
                <th className="p-3">Name</th>
                <th className="p-3 text-right">Conducted</th>
                <th className="p-3 text-right">Attendance %</th>
                <th className="p-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {roster.map((st) => {
                const recs = records.filter((r) => r.studentId === st.id);
                const sum = computeAttendanceSummary(recs, settings, sessionsById, holidaysSet);
                return (
                  <tr key={st.id}>
                    <td className="p-3 font-mono text-xs">{st.registerNumber}</td>
                    <td className="p-3 font-medium">{st.name}</td>
                    <td className="p-3 text-right tabular-nums">{sum.conducted}</td>
                    <td className="p-3 text-right tabular-nums font-semibold">
                      {sum.conducted > 0 ? `${sum.percentage}%` : '—'}
                    </td>
                    <td className="p-3 text-right">
                      <Link
                        to={`/teacher/students/${st.id}/attendance`}
                        className="text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
                      >
                        View History
                      </Link>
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

export const MarkAttendancePage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const { isRealAdmin } = useAuth();
  const { teacherId } = useCurrentTeacher();
  const {
    sessions,
    students,
    sections,
    records,
    drafts,
    periods,
    saveAttendanceDraft,
    submitAttendanceTransaction,
  } = useData();
  const { showToast } = useToast();

  const { dateStr } = getISTDateParts();
  const currentP = detectCurrentPeriod(periods);

  const resolvedSession = useMemo(() => {
    if (sessionId) return sessions.find((s) => s.id === sessionId) || null;
    const myToday = sessions
      .filter(
        (s) =>
          s.date === dateStr &&
          (isRealAdmin ||
            s.teacherId === teacherId ||
            s.coTeacherIds?.includes(teacherId) ||
            s.substituteTeacherId === teacherId)
      )
      .sort((a, b) => a.periodNumber - b.periodNumber);
    if (currentP) {
      const exact = myToday.find((s) => s.periodNumber === currentP.periodNumber);
      if (exact) return exact;
    }
    return myToday.find((s) => s.submissionStatus !== 'submitted' && s.submissionStatus !== 'cancelled') || myToday[0] || null;
  }, [sessionId, sessions, dateStr, isRealAdmin, teacherId, currentP]);

  const roster = useMemo(() => {
    if (!resolvedSession) return [];
    return students
      .filter((s) => s.sectionId === resolvedSession.sectionId && s.isActive)
      .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber));
  }, [resolvedSession, students]);

  const [entriesMap, setEntriesMap] = useState<Record<string, DraftEntry>>({});
  const [undoStack, setUndoStack] = useState<Record<string, DraftEntry>[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'absent' | 'other' | 'unmarked'>('all');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!resolvedSession) return;
    const existingRecords = records.filter((r) => r.sessionId === resolvedSession.id);
    const existingDraft = drafts.find((d) => d.sessionId === resolvedSession.id);

    const nextMap: Record<string, DraftEntry> = {};
    roster.forEach((stu) => {
      const rec = existingRecords.find((r) => r.studentId === stu.id);
      const draftEntry = existingDraft?.entries.find((e) => e.studentId === stu.id);
      if (rec) {
        nextMap[stu.id] = { studentId: stu.id, status: rec.status, remarks: rec.remarks || '' };
      } else if (draftEntry) {
        nextMap[stu.id] = { ...draftEntry };
      } else {
        nextMap[stu.id] = { studentId: stu.id, status: 'NM', remarks: '' };
      }
    });
    setEntriesMap(nextMap);
    setUndoStack([]);
  }, [resolvedSession?.id, roster.length, records.length, drafts.length]);

  if (!resolvedSession) {
    return (
      <EmptyState
        title="No active period session selected"
        description="Pick a pending or scheduled session from Today's Schedule to begin marking attendance."
        action={
          <Link to="/teacher/schedule" className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white">
            View Today&apos;s Schedule
          </Link>
        }
      />
    );
  }

  const authorized =
    isRealAdmin ||
    resolvedSession.teacherId === teacherId ||
    resolvedSession.coTeacherIds?.includes(teacherId) ||
    resolvedSession.substituteTeacherId === teacherId;

  if (!authorized) {
    return (
      <EmptyState
        title="Access Restricted"
        description="You are not assigned as the subject teacher or substitute for this period session."
        action={
          <Link to="/teacher/dashboard" className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white">
            Return to Dashboard
          </Link>
        }
      />
    );
  }

  const pushUndo = (current: Record<string, DraftEntry>) => {
    setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(current))]);
  };

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    pushUndo(entriesMap);
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { studentId, remarks: '' }), status },
    }));
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { studentId, status: 'NM' }), remarks },
    }));
  };

  const markAll = (status: 'P' | 'A') => {
    pushUndo(entriesMap);
    setEntriesMap((prev) => {
      const copy = { ...prev };
      roster.forEach((stu) => {
        copy[stu.id] = { ...(copy[stu.id] || { studentId: stu.id, remarks: '' }), status };
      });
      return copy;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setEntriesMap(prev);
  };

  const filteredRoster = roster.filter((stu) => {
    const entry = entriesMap[stu.id];
    const st = entry?.status || 'NM';
    if (search) {
      const q = search.toLowerCase();
      if (!stu.name.toLowerCase().includes(q) && !stu.registerNumber.toLowerCase().includes(q)) return false;
    }
    if (statusFilter === 'absent') return st === 'A' || st === 'Sus';
    if (statusFilter === 'other') return st === 'OD';
    if (statusFilter === 'unmarked') return st === 'NM';
    return true;
  });

  const stats = roster.reduce(
    (acc, stu) => {
      const st = entriesMap[stu.id]?.status || 'NM';
      acc[st] += 1;
      return acc;
    },
    { P: 0, A: 0, L: 0, OD: 0, LV: 0, Sus: 0, NM: 0 } as Record<AttendanceStatus, number>
  );

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const list = roster.map((stu) => entriesMap[stu.id] || { studentId: stu.id, status: 'NM', remarks: '' });
      await saveAttendanceDraft(resolvedSession, list);
      showToast('Draft saved', 'success', 'You can resume marking this period anytime.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitConfirmed = async () => {
    setSaving(true);
    try {
      const list = roster.map((stu) => {
        const entry = entriesMap[stu.id] || { studentId: stu.id, status: 'P', remarks: '' };
        return {
          ...entry,
          status: entry.status === 'NM' ? 'P' : entry.status,
        };
      });
      await submitAttendanceTransaction(resolvedSession, list);
      setConfirmOpen(false);
      showToast('Attendance submitted', 'success', `Period ${resolvedSession.periodNumber} register locked and consolidated.`);
      navigate('/teacher/attendance/register');
    } finally {
      setSaving(false);
    }
  };

  const secName = sections.find((s) => s.id === resolvedSession.sectionId)?.name || resolvedSession.sectionId;
  const pSlot = periods.find((p) => p.periodNumber === resolvedSession.periodNumber);

  return (
    <div className="space-y-4">
      <SrecLetterheadBanner />

      <PageHeader
        title={`Mark Attendance · Period ${resolvedSession.periodNumber}`}
        subtitle={`${resolvedSession.subjectCode ? `${resolvedSession.subjectCode} ` : ''}${resolvedSession.subjectName} · ${secName} · ${resolvedSession.date}${
          pSlot ? ` (${pSlot.startTime}–${pSlot.endTime})` : ''
        }`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={saving || roster.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Submit Attendance
            </button>
          </div>
        }
      />

      {/* Quick Batch Controls & Live Counters */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => markAll('P')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 px-3.5 py-2 text-xs font-medium text-white"
            >
              <Check className="w-3.5 h-3.5" /> Mark All Present
            </button>
            <button
              type="button"
              onClick={() => markAll('A')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 hover:bg-red-900 px-3.5 py-2 text-xs font-medium text-white"
            >
              Mark All Absent
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums font-semibold">
            <span className="px-2 py-1 border border-slate-300 dark:border-slate-700">Total: {roster.length}</span>
            <span className="px-2 py-1 bg-emerald-800 text-white">P: {stats.P}</span>
            <span className="px-2 py-1 bg-red-800 text-white">A: {stats.A}</span>
            <span className="px-2 py-1 bg-blue-800 text-white">OD: {stats.OD}</span>
            <span className="px-2 py-1 bg-purple-900 text-white">Sus: {stats.Sus}</span>
            <span className="px-2 py-1 bg-slate-600 text-white">NM: {stats.NM}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search register number or student name..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['unmarked', `Unmarked (${stats.NM})`],
                ['absent', `A / Sus (${stats.A + stats.Sus})`],
                ['other', `OD (${stats.OD})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                  statusFilter === key
                    ? 'bg-[#0F294A] text-white border-[#0F294A]'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredRoster.length === 0 ? (
        <EmptyState title="No students match filter" description="Clear search or status filter to see the class roster." />
      ) : (
        <div className="bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse border-2 border-slate-900 dark:border-slate-500">
            <thead>
              <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                <th className="py-1.5 px-2 w-12 border-2 border-slate-900 dark:border-slate-500 font-bold text-center">
                  S.No
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                  Roll Number
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold">
                  Student Name
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold text-center">
                  Attendance (P / A / OD / Sus)
                </th>
                <th className="py-1.5 px-2 border-2 border-slate-900 dark:border-slate-500 font-bold min-w-[140px]">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRoster.map((stu, idx) => {
                const entry = entriesMap[stu.id] || { studentId: stu.id, status: 'NM', remarks: '' };
                return (
                  <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-0.5 px-2 tabular-nums text-center font-medium border-2 border-slate-800 dark:border-slate-600">
                      {idx + 1}
                    </td>
                    <td className="py-0.5 px-2 font-mono font-semibold border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
                      {stu.registerNumber}
                    </td>
                    <td className="py-0.5 px-2 font-medium border-2 border-slate-800 dark:border-slate-600 whitespace-nowrap">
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
                              className={`h-7 px-1.5 border text-[11px] font-bold transition-colors rounded-none ${
                                selected
                                  ? `${meta.bg} ${meta.text} border-slate-950 dark:border-white`
                                  : 'border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {code}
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={`Submit Period ${resolvedSession.periodNumber} Attendance?`}
        description={`Summary: Present ${stats.P}${stats.NM > 0 ? ` (+ ${stats.NM} unmarked will default to Present)` : ''}, Absent ${stats.A}, On Duty ${stats.OD}, Suspended ${stats.Sus}. This will consolidate immediately into student and daily registers.`}
        confirmLabel={saving ? 'Submitting...' : 'Confirm & Submit'}
        onConfirm={handleSubmitConfirmed}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export const TeacherSessionBucketsPage: React.FC<{
  mode: 'upcoming' | 'drafts' | 'submitted';
}> = ({ mode }) => {
  const { isRealAdmin } = useAuth();
  const { teacherId } = useCurrentTeacher();
  const { sessions, sections } = useData();
  const { dateStr } = getISTDateParts();

  const filtered = useMemo(() => {
    const mine = sessions.filter(
      (s) =>
        isRealAdmin ||
        s.teacherId === teacherId ||
        s.coTeacherIds?.includes(teacherId) ||
        s.substituteTeacherId === teacherId
    );
    if (mode === 'upcoming') {
      return mine.filter((s) => s.date >= dateStr && s.submissionStatus === 'pending');
    }
    if (mode === 'drafts') {
      return mine.filter((s) => s.submissionStatus === 'draft');
    }
    return mine.filter((s) => s.submissionStatus === 'submitted');
  }, [sessions, isRealAdmin, teacherId, mode, dateStr]);

  const title =
    mode === 'upcoming'
      ? 'Upcoming Periods'
      : mode === 'drafts'
        ? 'Attendance Drafts'
        : 'Submitted Attendance';

  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle={`${filtered.length} session(s) in this queue`} />
      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${mode} sessions`}
          description="Check Today's Schedule or Attendance History for other periods."
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Period</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Section</th>
                <th className="p-3 text-right">Counts</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="p-3 font-mono text-xs">{s.date}</td>
                  <td className="p-3 text-xs">Period {s.periodNumber}</td>
                  <td className="p-3 font-medium">{s.subjectName}</td>
                  <td className="p-3 text-xs">{sections.find((sec) => sec.id === s.sectionId)?.name || s.sectionId}</td>
                  <td className="p-3 text-right text-xs tabular-nums">
                    {s.submissionStatus === 'submitted'
                      ? `P: ${s.presentCount ?? 0} · A: ${s.absentCount ?? 0}`
                      : s.submissionStatus}
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      to={`/teacher/attendance/mark/${s.id}`}
                      className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]"
                    >
                      {mode === 'submitted' ? 'View / Edit' : 'Open Register'}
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

export const TeacherSubstitutionsPage: React.FC = () => {
  const { isRealAdmin } = useAuth();
  const { teacherId } = useCurrentTeacher();
  const { substitutions, sections, sessions } = useData();

  const mine = substitutions.filter(
    (s) => isRealAdmin || s.substituteTeacherId === teacherId || s.originalTeacherId === teacherId
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Substitute Class Assignments"
        subtitle="Assigned cover classes where you are authorized to submit attendance."
      />
      {mine.length === 0 ? (
        <EmptyState title="No substitute assignments" description="No substitute duties are assigned to your profile." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Period</th>
                <th className="p-3">Section</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Original Faculty</th>
                <th className="p-3">Substitute</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {mine.map((sub) => {
                const matchingSession = sessions.find(
                  (sess) =>
                    sess.date === sub.date &&
                    sess.sectionId === sub.sectionId &&
                    sess.periodNumber === sub.periodNumber
                );
                return (
                  <tr key={sub.id}>
                    <td className="p-3 font-mono text-xs">{sub.date}</td>
                    <td className="p-3 text-xs">P{sub.periodNumber}</td>
                    <td className="p-3 text-xs">{sections.find((s) => s.id === sub.sectionId)?.name || sub.sectionId}</td>
                    <td className="p-3 font-medium">{sub.subjectName || sub.subjectId}</td>
                    <td className="p-3 text-xs">{sub.originalTeacherName || sub.originalTeacherId}</td>
                    <td className="p-3 text-xs">{sub.substituteTeacherName || sub.substituteTeacherId}</td>
                    <td className="p-3 text-right">
                      {matchingSession ? (
                        <Link
                          to={`/teacher/attendance/mark/${matchingSession.id}`}
                          className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Mark Attendance
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">Session pending</span>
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
