import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  handleSupabaseError,
  isSchemaMissingError,
  OperationType,
  supabase,
  toCamelRow,
  toSnakeRow,
} from '../lib/supabase';
import { getISTDateParts } from '../lib/attendanceMath';
import { isEligibleAuthUser, useAuth } from './AuthContext';
import type {
  AcademicClass,
  AcademicYear,
  Announcement,
  AttendanceCorrection,
  AttendanceDraft,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AuditLog,
  BackupSnapshot,
  Department,
  DraftEntry,
  Holiday,
  ImportHistoryItem,
  InstitutionSettings,
  LeaveRequest,
  NotificationItem,
  OnDutyRequest,
  PeriodSlot,
  ReportExport,
  RoleDefinition,
  Section,
  Semester,
  Student,
  Subject,
  SubstituteAssignment,
  Teacher,
  TeacherAssignment,
  TeacherDirectoryEntry,
  TimetableOverride,
  TimetableSlot,
  UserProfile,
} from '../types/domain';

const DEFAULT_SETTINGS: InstitutionSettings = {
  institutionName: 'A T T E N I X',
  address: '',
  timezone: 'Asia/Kolkata',
  minAttendancePercent: 75,
  periodsPerDay: 8,
  workingDays: [1, 2, 3, 4, 5],
  submissionWindowMinutes: 180,
  lateCountsAsPresent: true,
  lateWeight: 1,
  leaveCountsAsPresent: false,
  onDutyCountsAsPresent: true,
  maintenanceMode: false,
};

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out as T;
}

interface DataContextValue {
  loading: boolean;
  schemaMissing: boolean;
  refreshData: () => Promise<void>;
  settings: InstitutionSettings;
  departments: Department[];
  academicYears: AcademicYear[];
  semesters: Semester[];
  classes: AcademicClass[];
  sections: Section[];
  subjects: Subject[];
  students: Student[];
  teachers: Teacher[];
  teacherDirectory: TeacherDirectoryEntry[];
  assignments: TeacherAssignment[];
  periods: PeriodSlot[];
  timetables: TimetableSlot[];
  overrides: TimetableOverride[];
  substitutions: SubstituteAssignment[];
  holidays: Holiday[];
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  drafts: AttendanceDraft[];
  corrections: AttendanceCorrection[];
  leaveRequests: LeaveRequest[];
  onDutyRequests: OnDutyRequest[];
  notifications: NotificationItem[];
  announcements: Announcement[];
  reportExports: ReportExport[];
  importHistory: ImportHistoryItem[];
  auditLogs: AuditLog[];
  users: UserProfile[];
  roles: RoleDefinition[];
  backups: BackupSnapshot[];

  saveSettings: (next: Partial<InstitutionSettings>) => Promise<void>;
  upsertDoc: <T extends { id: string }>(col: string, data: T) => Promise<void>;
  removeDoc: (col: string, id: string) => Promise<void>;
  saveStudent: (student: Student) => Promise<void>;
  bulkImportStudents: (
    rows: Omit<Student, 'id'>[],
    meta: { fileName: string; sourceType: ImportHistoryItem['sourceType']; totalRows: number; skippedCount: number; targetSectionId?: string }
  ) => Promise<number>;
  saveTeacher: (teacher: Teacher) => Promise<void>;
  generateDailySessionsForDate: (dateStr: string) => Promise<number>;
  saveAttendanceDraft: (session: AttendanceSession, entries: DraftEntry[]) => Promise<void>;
  submitAttendanceTransaction: (session: AttendanceSession, entries: DraftEntry[]) => Promise<void>;
  submitCorrection: (payload: Omit<AttendanceCorrection, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  reviewCorrection: (correction: AttendanceCorrection, decision: 'approved' | 'rejected', reviewReason: string) => Promise<void>;
  submitLeave: (payload: Omit<LeaveRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  reviewLeave: (leave: LeaveRequest, decision: 'approved' | 'rejected', reviewNotes: string) => Promise<void>;
  cancelLeave: (leaveId: string) => Promise<void>;
  submitOnDuty: (payload: Omit<OnDutyRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  reviewOnDuty: (od: OnDutyRequest, decision: 'approved' | 'rejected', reviewNotes: string) => Promise<void>;
  cancelOnDuty: (odId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  publishAnnouncement: (payload: { title: string; body: string; targetRole: Announcement['targetRole']; priority: Announcement['priority'] }) => Promise<void>;
  recordReportExport: (payload: Omit<ReportExport, 'id' | 'generatedByUid' | 'generatedByName' | 'createdAt'>) => Promise<void>;
  createBackupSnapshot: (label: string) => Promise<void>;
  logAudit: (action: string, entityType: string, entityId?: string, details?: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser, profile, authReady, isRealAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [settings, setSettings] = useState<InstitutionSettings>(DEFAULT_SETTINGS);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherDirectory, setTeacherDirectory] = useState<TeacherDirectoryEntry[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [periods, setPeriods] = useState<PeriodSlot[]>([]);
  const [timetables, setTimetables] = useState<TimetableSlot[]>([]);
  const [overrides, setOverrides] = useState<TimetableOverride[]>([]);
  const [substitutions, setSubstitutions] = useState<SubstituteAssignment[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [drafts, setDrafts] = useState<AttendanceDraft[]>([]);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [onDutyRequests, setOnDutyRequests] = useState<OnDutyRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [reportExports, setReportExports] = useState<ReportExport[]>([]);
  const [importHistory, setImportHistory] = useState<ImportHistoryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [backups, setBackups] = useState<BackupSnapshot[]>([]);

  const uid = authUser?.id || '';
  const role = isRealAdmin ? 'admin' : profile?.role;
  const teacherId = profile?.teacherId || '';
  const studentId = profile?.studentId || '';
  const sectionId = profile?.sectionId || '';
  const assignedSectionsKey = (profile?.assignedSectionIds || []).join(',');

  const refreshData = useCallback(async () => {
    if (!authReady || !authUser || !isEligibleAuthUser(authUser) || !profile) {
      setLoading(false);
      return;
    }

    let missingSchemaDetected = false;

    const queryList = async <T,>(
      table: string,
      maxRows = 500,
      filterFn?: (q: ReturnType<ReturnType<typeof supabase.from>['select']>) => any
    ): Promise<T[]> => {
      try {
        let q = supabase.from(table).select('*');
        if (filterFn) q = filterFn(q);
        q = q.limit(maxRows);
        const { data, error } = await q;
        if (error) {
          if (isSchemaMissingError(error)) {
            missingSchemaDetected = true;
            return [];
          }
          console.warn(`Supabase select ${table} note:`, error.message);
          return [];
        }
        return (data || []).map((row) => toCamelRow<T>(row as Record<string, unknown>));
      } catch (err) {
        console.warn(`Supabase select ${table} exception:`, err);
        return [];
      }
    };

    try {
      const settingsPromise = supabase
        .from('institution_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle()
        .then(({ data, error }) => {
          if (error) {
            if (isSchemaMissingError(error)) missingSchemaDetected = true;
            return null;
          }
          return data ? toCamelRow<InstitutionSettings>(data as Record<string, unknown>) : null;
        });

      const [
        settingsRes,
        deptsRes,
        ayRes,
        semRes,
        clsRes,
        secRes,
        subRes,
        perRes,
        holRes,
        tdRes,
        notifRes,
        annRes,
        expRes,
        rolesRes,
      ] = await Promise.all([
        settingsPromise,
        queryList<Department>('departments', 100),
        queryList<AcademicYear>('academic_years', 50),
        queryList<Semester>('semesters', 50),
        queryList<AcademicClass>('classes', 100),
        queryList<Section>('sections', 150),
        queryList<Subject>('subjects', 200),
        queryList<PeriodSlot>('periods', 30),
        queryList<Holiday>('holidays', 150),
        queryList<TeacherDirectoryEntry>('teacher_directory', 200),
        queryList<NotificationItem>('notifications', 200, (q) =>
          isRealAdmin ? q : q.eq('recipient_uid', uid)
        ),
        queryList<Announcement>('announcements', 100, (q) =>
          isRealAdmin ? q : q.in('target_role', ['all', role || 'student'])
        ),
        queryList<ReportExport>('report_exports', 100, (q) =>
          isRealAdmin ? q : q.eq('generated_by_uid', uid)
        ),
        queryList<RoleDefinition>('roles', 30),
      ]);

      if (missingSchemaDetected) {
        setSchemaMissing(true);
        setLoading(false);
        return;
      }

      setSchemaMissing(false);
      if (settingsRes) setSettings({ ...DEFAULT_SETTINGS, ...settingsRes });
      setDepartments(deptsRes);
      setAcademicYears(ayRes);
      setSemesters(semRes);
      setClasses(clsRes);
      setSections(secRes);
      setSubjects(subRes);
      setPeriods(perRes);
      setHolidays(holRes);
      setTeacherDirectory(tdRes);
      setNotifications(notifRes);
      setAnnouncements(annRes);
      setReportExports(expRes);
      setRoles(rolesRes);

      if (isRealAdmin) {
        const [
          stuRes,
          teaRes,
          asgRes,
          ttRes,
          ovRes,
          subAsgRes,
          sessRes,
          recRes,
          draftRes,
          corRes,
          lvRes,
          odRes,
          impRes,
          audRes,
          usrRes,
          bakRes,
        ] = await Promise.all([
          queryList<Student>('students', 500),
          queryList<Teacher>('teachers', 200),
          queryList<TeacherAssignment>('teacher_assignments', 500),
          queryList<TimetableSlot>('timetables', 500),
          queryList<TimetableOverride>('timetable_overrides', 200),
          queryList<SubstituteAssignment>('substitute_assignments', 200),
          queryList<AttendanceSession>('attendance_sessions', 500),
          queryList<AttendanceRecord>('attendance_records', 2000),
          queryList<AttendanceDraft>('attendance_drafts', 150),
          queryList<AttendanceCorrection>('attendance_corrections', 200),
          queryList<LeaveRequest>('leave_requests', 200),
          queryList<OnDutyRequest>('on_duty_requests', 200),
          queryList<ImportHistoryItem>('import_history', 100),
          queryList<AuditLog>('audit_logs', 200, (q) => q.order('created_at', { ascending: false })),
          queryList<UserProfile>('users', 300),
          queryList<BackupSnapshot>('backups', 50),
        ]);
        setStudents(stuRes);
        setTeachers(teaRes);
        setAssignments(asgRes);
        setTimetables(ttRes);
        setOverrides(ovRes);
        setSubstitutions(subAsgRes);
        setSessions(sessRes);
        setRecords(recRes);
        setDrafts(draftRes);
        setCorrections(corRes);
        setLeaveRequests(lvRes);
        setOnDutyRequests(odRes);
        setImportHistory(impRes);
        setAuditLogs(audRes);
        setUsers(usrRes);
        setBackups(bakRes);
      } else if (role === 'teacher' && teacherId) {
        const assignedSections = assignedSectionsKey ? assignedSectionsKey.split(',').filter(Boolean) : [];
        const [
          stuRes,
          lvRes,
          odRes,
          teaRes,
          asgRes,
          ttRes,
          subAsgRes,
          sessRes,
          recRes,
          draftRes,
          corRes,
        ] = await Promise.all([
          assignedSections.length > 0
            ? queryList<Student>('students', 300, (q) => q.in('section_id', assignedSections))
            : queryList<Student>('students', 300),
          assignedSections.length > 0
            ? queryList<LeaveRequest>('leave_requests', 150, (q) => q.in('section_id', assignedSections))
            : Promise.resolve([]),
          assignedSections.length > 0
            ? queryList<OnDutyRequest>('on_duty_requests', 150, (q) => q.in('section_id', assignedSections))
            : Promise.resolve([]),
          queryList<Teacher>('teachers', 10, (q) => q.eq('id', teacherId)),
          queryList<TeacherAssignment>('teacher_assignments', 150, (q) => q.eq('teacher_id', teacherId)),
          queryList<TimetableSlot>('timetables', 200),
          queryList<SubstituteAssignment>('substitute_assignments', 50, (q) =>
            q.eq('substitute_teacher_id', teacherId)
          ),
          queryList<AttendanceSession>('attendance_sessions', 300),
          queryList<AttendanceRecord>('attendance_records', 1000),
          queryList<AttendanceDraft>('attendance_drafts', 100),
          queryList<AttendanceCorrection>('attendance_corrections', 150, (q) =>
            q.eq('teacher_id', teacherId)
          ),
        ]);
        setStudents(stuRes);
        setLeaveRequests(lvRes);
        setOnDutyRequests(odRes);
        setTeachers(teaRes);
        setAssignments(asgRes);
        setTimetables(ttRes);
        setSubstitutions(subAsgRes);
        setSessions(sessRes);
        setRecords(recRes);
        setDrafts(draftRes);
        setCorrections(corRes);
      } else if (role === 'student') {
        const [stuRes, asgRes, ttRes, sessRes, recRes, corRes, lvRes, odRes] = await Promise.all([
          studentId
            ? queryList<Student>('students', 5, (q) => q.eq('id', studentId))
            : queryList<Student>('students', 5, (q) => q.eq('uid', uid)),
          sectionId
            ? queryList<TeacherAssignment>('teacher_assignments', 150, (q) => q.eq('section_id', sectionId))
            : Promise.resolve([]),
          sectionId
            ? queryList<TimetableSlot>('timetables', 150, (q) => q.eq('section_id', sectionId))
            : Promise.resolve([]),
          sectionId
            ? queryList<AttendanceSession>('attendance_sessions', 300, (q) => q.eq('section_id', sectionId))
            : Promise.resolve([]),
          studentId
            ? queryList<AttendanceRecord>('attendance_records', 600, (q) => q.eq('student_id', studentId))
            : Promise.resolve([]),
          queryList<AttendanceCorrection>('attendance_corrections', 100, (q) => q.eq('student_uid', uid)),
          queryList<LeaveRequest>('leave_requests', 100, (q) => q.eq('student_uid', uid)),
          queryList<OnDutyRequest>('on_duty_requests', 100, (q) => q.eq('student_uid', uid)),
        ]);
        setStudents(stuRes);
        setAssignments(asgRes);
        setTimetables(ttRes);
        setSessions(sessRes);
        setRecords(recRes);
        setCorrections(corRes);
        setLeaveRequests(lvRes);
        setOnDutyRequests(odRes);
      }
    } finally {
      setLoading(false);
    }
  }, [authReady, authUser, profile, isRealAdmin, uid, role, teacherId, studentId, sectionId, assignedSectionsKey]);

  useEffect(() => {
    setLoading(true);
    void refreshData();
  }, [refreshData]);

  // Realtime sync subscription
  useEffect(() => {
    if (!authReady || !authUser || !isEligibleAuthUser(authUser) || !profile || schemaMissing) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void refreshData();
      }, 450);
    };

    const channel = supabase
      .channel(`smartattend-sync-${uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_sessions' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_drafts' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_corrections' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'on_duty_requests' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [authReady, authUser, profile, schemaMissing, uid, refreshData]);

  const makeId = (prefix: string) =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  const logAudit = async (action: string, entityType: string, entityId = '', details = '') => {
    if (!authUser || schemaMissing) return;
    const id = makeId('log');
    try {
      await supabase.from('audit_logs').insert(
        toSnakeRow({
          id,
          actorUid: authUser.id,
          actorEmail: authUser.email || '',
          actorRole: isRealAdmin ? 'admin' : profile?.role || 'user',
          action: action.slice(0, 120),
          entityType: entityType.slice(0, 64),
          entityId: entityId.slice(0, 128),
          details: details.slice(0, 500),
          createdAt: new Date().toISOString(),
        })
      );
    } catch (err) {
      console.warn('Audit log write skipped:', err);
    }
  };

  const saveSettings = async (next: Partial<InstitutionSettings>) => {
    const nowIso = new Date().toISOString();
    const merged: InstitutionSettings = {
      ...settings,
      ...next,
      updatedAt: nowIso,
    };
    const { error } = await supabase
      .from('institution_settings')
      .upsert(toSnakeRow({ ...merged, id: 'default' }), { onConflict: 'id' });
    if (error) handleSupabaseError(error, OperationType.WRITE, 'institution_settings');
    setSettings(merged);
    await logAudit('update_institution_settings', 'institution_settings', 'default', merged.institutionName);
  };

  const upsertDoc = async <T extends { id: string }>(col: string, data: T) => {
    const cleanPayload = stripUndefined({ ...data } as Record<string, unknown>);
    if (col === 'users') {
      const targetUid = (cleanPayload.uid as string) || data.id;
      delete cleanPayload.id;
      cleanPayload.uid = targetUid;
      cleanPayload.updatedAt = new Date().toISOString();
      const { error } = await supabase
        .from('users')
        .upsert(toSnakeRow(cleanPayload), { onConflict: 'uid' });
      if (error) handleSupabaseError(error, OperationType.WRITE, `users/${targetUid}`);
      await logAudit(`upsert_${col}`, col, targetUid);
      await refreshData();
      return;
    }

    const { error } = await supabase
      .from(col)
      .upsert(toSnakeRow(cleanPayload), { onConflict: 'id' });
    if (error) handleSupabaseError(error, OperationType.WRITE, `${col}/${data.id}`);
    await logAudit(`upsert_${col}`, col, data.id);
    await refreshData();
  };

  const removeDoc = async (col: string, id: string) => {
    const pk = col === 'users' ? 'uid' : 'id';
    const { error } = await supabase.from(col).delete().eq(pk, id);
    if (error) handleSupabaseError(error, OperationType.DELETE, `${col}/${id}`);
    await logAudit(`delete_${col}`, col, id);
    await refreshData();
  };

  const saveStudent = async (student: Student) => {
    const nowIso = new Date().toISOString();
    const payload = stripUndefined({
      ...student,
      updatedAt: nowIso,
    });
    const { error } = await supabase
      .from('students')
      .upsert(toSnakeRow(payload), { onConflict: 'id' });
    if (error) handleSupabaseError(error, OperationType.WRITE, `students/${student.id}`);
    await logAudit('save_student', 'students', student.id, `${student.registerNumber} ${student.name}`);
    await refreshData();
  };

  const bulkImportStudents: DataContextValue['bulkImportStudents'] = async (rows, meta) => {
    if (!authUser) throw new Error('Must be signed in');
    const nowIso = new Date().toISOString();
    let imported = 0;
    const chunkSize = 200;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize).map((s) => {
        const cleanReg = s.registerNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
        const id = `stu_${cleanReg}`;
        imported += 1;
        return toSnakeRow(
          stripUndefined({
            ...s,
            id,
            createdAt: nowIso,
            updatedAt: nowIso,
          })
        );
      });
      const { error } = await supabase.from('students').upsert(chunk, { onConflict: 'id' });
      if (error) handleSupabaseError(error, OperationType.WRITE, 'students');
    }

    const histId = makeId('imp');
    const { error: histErr } = await supabase.from('import_history').insert(
      toSnakeRow({
        id: histId,
        fileName: meta.fileName,
        sourceType: meta.sourceType,
        totalRows: meta.totalRows,
        importedCount: imported,
        skippedCount: meta.skippedCount,
        targetSectionId: meta.targetSectionId || '',
        importedByUid: authUser.id,
        createdAt: nowIso,
      })
    );
    if (histErr) console.warn('Import history note:', histErr.message);

    await logAudit('bulk_import_students', 'students', histId, `Imported ${imported} students from ${meta.fileName}`);
    await refreshData();
    return imported;
  };

  const saveTeacher = async (teacher: Teacher) => {
    const nowIso = new Date().toISOString();
    const { error: teaErr } = await supabase
      .from('teachers')
      .upsert(toSnakeRow(stripUndefined({ ...teacher, updatedAt: nowIso })), { onConflict: 'id' });
    if (teaErr) handleSupabaseError(teaErr, OperationType.WRITE, `teachers/${teacher.id}`);

    const { error: dirErr } = await supabase.from('teacher_directory').upsert(
      toSnakeRow({
        id: teacher.id,
        employeeId: teacher.employeeId,
        name: teacher.name,
        departmentId: teacher.departmentId,
        designation: teacher.designation || 'Faculty',
        isActive: teacher.isActive,
      }),
      { onConflict: 'id' }
    );
    if (dirErr) console.warn('Teacher directory sync note:', dirErr.message);

    await logAudit('save_teacher', 'teachers', teacher.id, `${teacher.employeeId} ${teacher.name}`);
    await refreshData();
  };

  const generateDailySessionsForDate = async (dateStr: string): Promise<number> => {
    if (holidays.some((h) => h.date === dateStr)) return 0;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
    const { dayOfWeek } = getISTDateParts(dt);
    if (!settings.workingDays.includes(dayOfWeek)) return 0;

    const existingMap = new Map(sessions.map((s) => [s.id, s]));
    const activeSlots = timetables.filter(
      (t) =>
        t.isActive &&
        t.dayOfWeek === dayOfWeek &&
        t.subjectId &&
        t.teacherId &&
        t.slotType !== 'break' &&
        t.slotType !== 'lunch' &&
        t.slotType !== 'free'
    );

    const newSessions: AttendanceSession[] = [];
    for (const slot of activeSlots) {
      const sessId = `${dateStr}_${slot.sectionId}_p${slot.periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (existingMap.has(sessId)) continue;

      const override = overrides.find(
        (o) => o.date === dateStr && o.sectionId === slot.sectionId && o.periodNumber === slot.periodNumber
      );
      const sub = substitutions.find(
        (s) =>
          s.date === dateStr &&
          s.sectionId === slot.sectionId &&
          s.periodNumber === slot.periodNumber &&
          s.status === 'assigned'
      );
      const sectionStudents = students.filter((st) => st.sectionId === slot.sectionId && st.isActive);

      newSessions.push({
        id: sessId,
        date: dateStr,
        periodNumber: slot.periodNumber,
        subjectId: override?.subjectId || slot.subjectId!,
        subjectCode: slot.subjectCode || '',
        subjectName: slot.subjectName || 'Subject',
        teacherId: override?.teacherId || slot.teacherId!,
        teacherName: slot.teacherName || 'Faculty',
        coTeacherIds: slot.coTeacherIds || [],
        substituteTeacherId: sub?.substituteTeacherId || '',
        classId: slot.classId,
        sectionId: slot.sectionId,
        departmentId: slot.departmentId || '',
        submissionStatus: override?.overrideType === 'cancelled' ? 'cancelled' : 'pending',
        totalStudents: sectionStudents.length,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        onDutyCount: 0,
        leaveCount: 0,
        suspendedCount: 0,
      });
    }

    if (newSessions.length === 0) return 0;

    const nowIso = new Date().toISOString();
    const rows = newSessions.map((s) =>
      toSnakeRow({
        ...s,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    );
    const { error } = await supabase.from('attendance_sessions').upsert(rows, { onConflict: 'id' });
    if (error) handleSupabaseError(error, OperationType.WRITE, 'attendance_sessions');

    await logAudit('generate_daily_sessions', 'attendance_sessions', dateStr, `Generated ${newSessions.length} sessions`);
    await refreshData();
    return newSessions.length;
  };

  const saveAttendanceDraft = async (session: AttendanceSession, entries: DraftEntry[]) => {
    if (!authUser) return;
    const nowIso = new Date().toISOString();
    const draftId = session.id;

    const { error } = await supabase.from('attendance_drafts').upsert(
      toSnakeRow({
        id: draftId,
        sessionId: session.id,
        teacherId: session.teacherId,
        sectionId: session.sectionId,
        date: session.date,
        periodNumber: session.periodNumber,
        entries,
        savedByUid: authUser.id,
        updatedAt: nowIso,
      }),
      { onConflict: 'id' }
    );
    if (error) handleSupabaseError(error, OperationType.WRITE, `attendance_drafts/${draftId}`);

    if (session.submissionStatus === 'pending') {
      await supabase
        .from('attendance_sessions')
        .upsert(
          toSnakeRow({
            ...session,
            submissionStatus: 'draft',
            updatedAt: nowIso,
          }),
          { onConflict: 'id' }
        );
    }

    await refreshData();
  };

  const submitAttendanceTransaction = async (session: AttendanceSession, entries: DraftEntry[]) => {
    if (!authUser) throw new Error('Must be signed in');
    const studentById = new Map(students.map((s) => [s.id, s]));
    const nowIso = new Date().toISOString();

    const { data: existingRecs } = await supabase
      .from('attendance_records')
      .select('id, status, original_status')
      .eq('session_id', session.id);

    const existingMap = new Map<string, { status: string; original_status?: string }>();
    (existingRecs || []).forEach((r) => {
      const row = r as { id: string; status: string; original_status?: string };
      existingMap.set(row.id, row);
    });

    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let onDutyCount = 0;
    let leaveCount = 0;
    let suspendedCount = 0;

    const upsertRecordsPayload = entries.map((entry) => {
      if (entry.status === 'P') presentCount += 1;
      else if (entry.status === 'A') absentCount += 1;
      else if (entry.status === 'L') lateCount += 1;
      else if (entry.status === 'OD') onDutyCount += 1;
      else if (entry.status === 'LV') leaveCount += 1;
      else if (entry.status === 'Sus') suspendedCount += 1;

      const stu = studentById.get(entry.studentId);
      const recId = `${session.id}_${entry.studentId}`;
      const prev = existingMap.get(recId);
      const originalStatus = (prev?.original_status || prev?.status || entry.status) as AttendanceStatus;

      return toSnakeRow({
        id: recId,
        sessionId: session.id,
        date: session.date,
        periodNumber: session.periodNumber,
        subjectId: session.subjectId,
        subjectCode: session.subjectCode || '',
        subjectName: session.subjectName || '',
        teacherId: session.teacherId,
        classId: session.classId,
        sectionId: session.sectionId,
        departmentId: session.departmentId || '',
        studentId: entry.studentId,
        registerNumber: stu?.registerNumber || '',
        studentName: stu?.name || '',
        status: entry.status,
        remarks: entry.remarks || '',
        originalStatus,
        recordedByUid: authUser.id,
        modifiedByUid: authUser.id,
        updatedAt: nowIso,
      });
    });

    const chunkSize = 200;
    for (let i = 0; i < upsertRecordsPayload.length; i += chunkSize) {
      const chunk = upsertRecordsPayload.slice(i, i + chunkSize);
      const { error: recErr } = await supabase
        .from('attendance_records')
        .upsert(chunk, { onConflict: 'id' });
      if (recErr) handleSupabaseError(recErr, OperationType.WRITE, 'attendance_records');
    }

    const sessionPayload = toSnakeRow({
      id: session.id,
      date: session.date,
      periodNumber: session.periodNumber,
      subjectId: session.subjectId,
      subjectCode: session.subjectCode || '',
      subjectName: session.subjectName || '',
      teacherId: session.teacherId,
      teacherName: session.teacherName || '',
      coTeacherIds: session.coTeacherIds || [],
      substituteTeacherId: session.substituteTeacherId || '',
      classId: session.classId,
      sectionId: session.sectionId,
      departmentId: session.departmentId || '',
      submissionStatus: 'submitted',
      presentCount,
      absentCount,
      lateCount,
      onDutyCount,
      leaveCount,
      suspendedCount,
      totalStudents: entries.length,
      submittedAt: nowIso,
      submittedByUid: authUser.id,
      updatedAt: nowIso,
    });

    const { error: sessErr } = await supabase
      .from('attendance_sessions')
      .upsert(sessionPayload, { onConflict: 'id' });
    if (sessErr) handleSupabaseError(sessErr, OperationType.WRITE, `attendance_sessions/${session.id}`);

    await supabase.from('attendance_drafts').delete().eq('id', session.id);

    await logAudit(
      'submit_attendance',
      'attendance_sessions',
      session.id,
      `${session.subjectName} Period ${session.periodNumber} (${entries.length} students)`
    );
    await refreshData();
  };

  const submitCorrection: DataContextValue['submitCorrection'] = async (payload) => {
    const id = makeId('cor');
    const nowIso = new Date().toISOString();
    const { error } = await supabase.from('attendance_corrections').insert(
      toSnakeRow({
        ...payload,
        id,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `attendance_corrections/${id}`);
    await logAudit('request_correction', 'attendance_corrections', id, `${payload.date} P${payload.periodNumber}`);
    await refreshData();
  };

  const reviewCorrection: DataContextValue['reviewCorrection'] = async (
    correction,
    decision,
    reviewReason
  ) => {
    if (!authUser) return;
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from('attendance_corrections')
      .update({
        status: decision,
        review_reason: reviewReason,
        reviewed_by_uid: authUser.id,
        updated_at: nowIso,
      })
      .eq('id', correction.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `attendance_corrections/${correction.id}`);

    if (decision === 'approved' && correction.recordId) {
      const { data: recRow } = await supabase
        .from('attendance_records')
        .select('status, original_status')
        .eq('id', correction.recordId)
        .maybeSingle();
      if (recRow) {
        const orig = (recRow as { original_status?: string; status: string }).original_status || (recRow as { status: string }).status;
        await supabase
          .from('attendance_records')
          .update({
            status: correction.requestedStatus,
            original_status: orig,
            modified_by_uid: authUser.id,
            remarks: `Correction approved: ${reviewReason}`.slice(0, 300),
            updated_at: nowIso,
          })
          .eq('id', correction.recordId);
      }
    }

    if (correction.studentUid) {
      const notifId = makeId('notif');
      await supabase.from('notifications').insert(
        toSnakeRow({
          id: notifId,
          recipientUid: correction.studentUid,
          recipientRole: 'student',
          title: `Correction ${decision}`,
          message: `Your attendance correction for ${correction.subjectName || 'period'} on ${correction.date} was ${decision}.`,
          category: 'correction',
          linkPath: '/student/corrections',
          isRead: false,
          createdAt: nowIso,
        })
      );
    }

    await logAudit(`correction_${decision}`, 'attendance_corrections', correction.id, reviewReason);
    await refreshData();
  };

  const submitLeave: DataContextValue['submitLeave'] = async (payload) => {
    const id = makeId('lv');
    const nowIso = new Date().toISOString();
    const { error } = await supabase.from('leave_requests').insert(
      toSnakeRow({
        ...payload,
        id,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `leave_requests/${id}`);
    await logAudit('submit_leave', 'leave_requests', id, `${payload.startDate} to ${payload.endDate}`);
    await refreshData();
  };

  const reviewLeave: DataContextValue['reviewLeave'] = async (leave, decision, reviewNotes) => {
    if (!authUser) return;
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from('leave_requests')
      .update({
        status: decision,
        review_notes: reviewNotes,
        reviewed_by_uid: authUser.id,
        updated_at: nowIso,
      })
      .eq('id', leave.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `leave_requests/${leave.id}`);

    if (leave.studentUid) {
      const notifId = makeId('notif');
      await supabase.from('notifications').insert(
        toSnakeRow({
          id: notifId,
          recipientUid: leave.studentUid,
          recipientRole: 'student',
          title: `Leave request ${decision}`,
          message: `Your leave request (${leave.startDate} to ${leave.endDate}) was ${decision}.`,
          category: 'leave',
          linkPath: '/student/leave/history',
          isRead: false,
          createdAt: nowIso,
        })
      );
    }

    await logAudit(`leave_${decision}`, 'leave_requests', leave.id, reviewNotes);
    await refreshData();
  };

  const cancelLeave = async (leaveId: string) => {
    const { error } = await supabase
      .from('leave_requests')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', leaveId);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `leave_requests/${leaveId}`);
    await refreshData();
  };

  const submitOnDuty: DataContextValue['submitOnDuty'] = async (payload) => {
    const id = makeId('od');
    const nowIso = new Date().toISOString();
    const { error } = await supabase.from('on_duty_requests').insert(
      toSnakeRow({
        ...payload,
        id,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `on_duty_requests/${id}`);
    await logAudit('submit_on_duty', 'on_duty_requests', id, payload.eventTitle);
    await refreshData();
  };

  const reviewOnDuty: DataContextValue['reviewOnDuty'] = async (od, decision, reviewNotes) => {
    if (!authUser) return;
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from('on_duty_requests')
      .update({
        status: decision,
        review_notes: reviewNotes,
        reviewed_by_uid: authUser.id,
        updated_at: nowIso,
      })
      .eq('id', od.id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `on_duty_requests/${od.id}`);

    if (od.studentUid) {
      const notifId = makeId('notif');
      await supabase.from('notifications').insert(
        toSnakeRow({
          id: notifId,
          recipientUid: od.studentUid,
          recipientRole: 'student',
          title: `On-Duty request ${decision}`,
          message: `Your on-duty request for ${od.eventTitle} (${od.date}) was ${decision}.`,
          category: 'on_duty',
          linkPath: '/student/on-duty/history',
          isRead: false,
          createdAt: nowIso,
        })
      );
    }

    await logAudit(`on_duty_${decision}`, 'on_duty_requests', od.id, reviewNotes);
    await refreshData();
  };

  const cancelOnDuty = async (odId: string) => {
    const { error } = await supabase
      .from('on_duty_requests')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', odId);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `on_duty_requests/${odId}`);
    await refreshData();
  };

  const markNotificationRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (error) handleSupabaseError(error, OperationType.UPDATE, `notifications/${id}`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const publishAnnouncement: DataContextValue['publishAnnouncement'] = async (payload) => {
    if (!authUser) return;
    const id = makeId('ann');
    const { error } = await supabase.from('announcements').insert(
      toSnakeRow({
        id,
        ...payload,
        publishedByUid: authUser.id,
        publishedByName: profile?.displayName || authUser.email || 'Administrator',
        createdAt: new Date().toISOString(),
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `announcements/${id}`);
    await logAudit('publish_announcement', 'announcements', id, payload.title);
    await refreshData();
  };

  const recordReportExport: DataContextValue['recordReportExport'] = async (payload) => {
    if (!authUser || schemaMissing) return;
    const id = makeId('exp');
    try {
      await supabase.from('report_exports').insert(
        toSnakeRow({
          id,
          ...payload,
          generatedByUid: authUser.id,
          generatedByName: profile?.displayName || authUser.email || 'User',
          createdAt: new Date().toISOString(),
        })
      );
    } catch (err) {
      console.warn('Report export log note:', err);
    }
  };

  const createBackupSnapshot = async (label: string) => {
    if (!authUser) return;
    const id = makeId('bak');
    const summary = `Students: ${students.length}, Teachers: ${teachers.length}, Sessions: ${sessions.length}, Records: ${records.length}`;
    const { error } = await supabase.from('backups').insert(
      toSnakeRow({
        id,
        label,
        summary,
        createdByUid: authUser.id,
        createdAt: new Date().toISOString(),
      })
    );
    if (error) handleSupabaseError(error, OperationType.CREATE, `backups/${id}`);
    await logAudit('create_backup', 'backups', id, summary);
    await refreshData();
  };

  // Hydrate coTeacherIds & coTeacherNames from teacher_assignments if missing
  const hydratedTimetables = useMemo(() => {
    const bySlotKey = new Map<string, TeacherAssignment[]>();
    assignments.forEach((a) => {
      if (!a.isActive) return;
      const key = `${a.sectionId}_${a.dayOfWeek}_${a.periodNumber}`;
      const list = bySlotKey.get(key) || [];
      list.push(a);
      bySlotKey.set(key, list);
    });
    return timetables.map((slot) => {
      const slotAssigns = bySlotKey.get(`${slot.sectionId}_${slot.dayOfWeek}_${slot.periodNumber}`) || [];
      const coIds = Array.from(
        new Set([...(slot.coTeacherIds || []), ...slotAssigns.map((a) => a.teacherId)])
      ).filter(Boolean);
      const coNames = coIds.map((id) => {
        const a = slotAssigns.find((x) => x.teacherId === id);
        return a?.teacherName || id;
      });
      return coIds.length > 0
        ? {
            ...slot,
            coTeacherIds: coIds,
            coTeacherNames: slot.coTeacherNames?.length ? slot.coTeacherNames : coNames,
          }
        : slot;
    });
  }, [timetables, assignments]);

  const hydratedSessions = useMemo(() => {
    const ttByKey = new Map<string, TimetableSlot>();
    hydratedTimetables.forEach((t) => {
      ttByKey.set(`${t.sectionId}_${t.dayOfWeek}_${t.periodNumber}`, t);
    });
    return sessions.map((sess) => {
      if (sess.coTeacherIds && sess.coTeacherIds.length > 0) return sess;
      const [y, m, d] = sess.date.split('-').map(Number);
      if (!y || !m || !d) return sess;
      const { dayOfWeek } = getISTDateParts(new Date(Date.UTC(y, m - 1, d, 6, 0, 0)));
      const slot = ttByKey.get(`${sess.sectionId}_${dayOfWeek}_${sess.periodNumber}`);
      return slot?.coTeacherIds?.length ? { ...sess, coTeacherIds: slot.coTeacherIds } : sess;
    });
  }, [sessions, hydratedTimetables]);

  return (
    <DataContext.Provider
      value={{
        loading,
        schemaMissing,
        refreshData,
        settings,
        departments,
        academicYears,
        semesters,
        classes,
        sections,
        subjects,
        students,
        teachers,
        teacherDirectory,
        assignments,
        periods,
        timetables: hydratedTimetables,
        overrides,
        substitutions,
        holidays,
        sessions: hydratedSessions,
        records,
        drafts,
        corrections,
        leaveRequests,
        onDutyRequests,
        notifications,
        announcements,
        reportExports,
        importHistory,
        auditLogs,
        users,
        roles,
        backups,
        saveSettings,
        upsertDoc,
        removeDoc,
        saveStudent,
        bulkImportStudents,
        saveTeacher,
        generateDailySessionsForDate,
        saveAttendanceDraft,
        submitAttendanceTransaction,
        submitCorrection,
        reviewCorrection,
        submitLeave,
        reviewLeave,
        cancelLeave,
        submitOnDuty,
        reviewOnDuty,
        cancelOnDuty,
        markNotificationRead,
        publishAnnouncement,
        recordReportExport,
        createBackupSnapshot,
        logAudit,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
