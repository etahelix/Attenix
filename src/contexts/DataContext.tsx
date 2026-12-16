import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Query,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getISTDateParts } from '../lib/attendanceMath';
import { createDemoDataset } from '../data/demoData';
import { useAuth } from './AuthContext';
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
  institutionName: 'Novus Academia Institute of Technology',
  address: '100 Academic Avenue, Bengaluru 560001',
  timezone: 'Asia/Kolkata',
  minAttendancePercent: 75,
  periodsPerDay: 8,
  workingDays: [1, 2, 3, 4, 5, 6],
  submissionWindowMinutes: 180,
  lateCountsAsPresent: true,
  lateWeight: 1,
  leaveCountsAsPresent: false,
  onDutyCountsAsPresent: true,
  maintenanceMode: false,
};

interface DataContextValue {
  loading: boolean;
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
  loadDemoInstitutionData: () => Promise<void>;
  logAudit: (action: string, entityType: string, entityId?: string, details?: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, profile, authReady, isRealAdmin, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(true);
  const demoSeededRef = useRef(false);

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

  const uid = firebaseUser?.uid || (isDemoMode ? profile?.uid || '' : '');
  const actorEmail = firebaseUser?.email || profile?.email || '';
  const actorName = profile?.displayName || actorEmail || 'User';
  const role = isRealAdmin ? 'admin' : profile?.role;
  const teacherId = profile?.teacherId || '';
  const studentId = profile?.studentId || '';
  const sectionId = profile?.sectionId || '';
  const assignedSectionsKey = (profile?.assignedSectionIds || []).join(',');

  const applyDemoDatasetToState = () => {
    const demo = createDemoDataset();
    setSettings(demo.settings);
    setDepartments(demo.departments);
    setAcademicYears(demo.academicYears);
    setSemesters(demo.semesters);
    setClasses(demo.classes);
    setSections(demo.sections);
    setSubjects(demo.subjects);
    setTeachers(demo.teachers);
    setTeacherDirectory(demo.teacherDirectory);
    setStudents(demo.students);
    setPeriods(demo.periods);
    setTimetables(demo.timetables);
    setAssignments(demo.assignments);
    setHolidays(demo.holidays);
    setSessions(demo.sessions);
    setRecords(demo.records);
    setDrafts([]);
    setCorrections(demo.corrections);
    setLeaveRequests(demo.leaveRequests);
    setOnDutyRequests(demo.onDutyRequests);
    setNotifications(demo.notifications);
    setAnnouncements(demo.announcements);
    setReportExports([]);
    setImportHistory([]);
    setAuditLogs(demo.auditLogs);
    setUsers(demo.users);
    setRoles([]);
    setBackups([]);
    setOverrides([]);
    setSubstitutions([]);
  };

  useEffect(() => {
    if (isDemoMode && profile) {
      if (!demoSeededRef.current) {
        applyDemoDatasetToState();
        demoSeededRef.current = true;
      }
      setLoading(false);
      return;
    }

    demoSeededRef.current = false;

    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !profile) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubs: Unsubscribe[] = [];

    const listen = <T,>(
      pathName: string,
      q: Query,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const unsub = onSnapshot(
        q,
        (snap) => {
          setter(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, pathName);
        }
      );
      unsubs.push(unsub);
    };

    // Institution-wide metadata (allowed for all verified signed-in users)
    unsubs.push(
      onSnapshot(
        doc(db, 'institution_settings', 'default'),
        (snap) => {
          if (snap.exists()) {
            setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as InstitutionSettings) });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'institution_settings/default')
      )
    );

    listen<Department>('departments', query(collection(db, 'departments'), limit(100)), setDepartments);
    listen<AcademicYear>('academic_years', query(collection(db, 'academic_years'), limit(50)), setAcademicYears);
    listen<Semester>('semesters', query(collection(db, 'semesters'), limit(50)), setSemesters);
    listen<AcademicClass>('classes', query(collection(db, 'classes'), limit(100)), setClasses);
    listen<Section>('sections', query(collection(db, 'sections'), limit(150)), setSections);
    listen<Subject>('subjects', query(collection(db, 'subjects'), limit(200)), setSubjects);
    listen<PeriodSlot>('periods', query(collection(db, 'periods'), limit(30)), setPeriods);
    listen<Holiday>('holidays', query(collection(db, 'holidays'), limit(150)), setHolidays);
    listen<TeacherDirectoryEntry>(
      'teacher_directory',
      query(collection(db, 'teacher_directory'), limit(200)),
      setTeacherDirectory
    );
    listen<NotificationItem>(
      'notifications',
      isRealAdmin
        ? query(collection(db, 'notifications'), limit(200))
        : query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(100)),
      setNotifications
    );
    listen<Announcement>(
      'announcements',
      isRealAdmin
        ? query(collection(db, 'announcements'), limit(100))
        : query(
            collection(db, 'announcements'),
            where('targetRole', 'in', ['all', role || 'student']),
            limit(100)
          ),
      setAnnouncements
    );
    listen<ReportExport>(
      'report_exports',
      isRealAdmin
        ? query(collection(db, 'report_exports'), limit(100))
        : query(collection(db, 'report_exports'), where('generatedByUid', '==', uid), limit(50)),
      setReportExports
    );
    listen<RoleDefinition>('roles', query(collection(db, 'roles'), limit(30)), setRoles);

    if (isRealAdmin) {
      listen<Student>('students', query(collection(db, 'students'), limit(400)), setStudents);
      listen<Teacher>('teachers', query(collection(db, 'teachers'), limit(200)), setTeachers);
      listen<TeacherAssignment>(
        'teacher_assignments',
        query(collection(db, 'teacher_assignments'), limit(400)),
        setAssignments
      );
      listen<TimetableSlot>('timetables', query(collection(db, 'timetables'), limit(500)), setTimetables);
      listen<TimetableOverride>(
        'timetable_overrides',
        query(collection(db, 'timetable_overrides'), limit(200)),
        setOverrides
      );
      listen<SubstituteAssignment>(
        'substitute_assignments',
        query(collection(db, 'substitute_assignments'), limit(200)),
        setSubstitutions
      );
      listen<AttendanceSession>(
        'attendance_sessions',
        query(collection(db, 'attendance_sessions'), limit(400)),
        setSessions
      );
      listen<AttendanceRecord>(
        'attendance_records',
        query(collection(db, 'attendance_records'), limit(1000)),
        setRecords
      );
      listen<AttendanceDraft>('attendance_drafts', query(collection(db, 'attendance_drafts'), limit(100)), setDrafts);
      listen<AttendanceCorrection>(
        'attendance_corrections',
        query(collection(db, 'attendance_corrections'), limit(200)),
        setCorrections
      );
      listen<LeaveRequest>('leave_requests', query(collection(db, 'leave_requests'), limit(200)), setLeaveRequests);
      listen<OnDutyRequest>(
        'on_duty_requests',
        query(collection(db, 'on_duty_requests'), limit(200)),
        setOnDutyRequests
      );
      listen<ImportHistoryItem>(
        'import_history',
        query(collection(db, 'import_history'), limit(100)),
        setImportHistory
      );
      listen<AuditLog>('audit_logs', query(collection(db, 'audit_logs'), limit(200)), setAuditLogs);
      listen<UserProfile>('users', query(collection(db, 'users'), limit(250)), setUsers);
      listen<BackupSnapshot>('backups', query(collection(db, 'backups'), limit(50)), setBackups);
    } else if (role === 'teacher' && teacherId) {
      const assignedSections = assignedSectionsKey ? assignedSectionsKey.split(',').slice(0, 10) : [];
      if (assignedSections.length > 0) {
        listen<Student>(
          'students',
          query(collection(db, 'students'), where('sectionId', 'in', assignedSections), limit(300)),
          setStudents
        );
        listen<LeaveRequest>(
          'leave_requests',
          query(collection(db, 'leave_requests'), where('sectionId', 'in', assignedSections), limit(150)),
          setLeaveRequests
        );
        listen<OnDutyRequest>(
          'on_duty_requests',
          query(collection(db, 'on_duty_requests'), where('sectionId', 'in', assignedSections), limit(150)),
          setOnDutyRequests
        );
      }
      listen<Teacher>('teachers', query(collection(db, 'teachers'), where('id', '==', teacherId), limit(5)), setTeachers);
      listen<TeacherAssignment>(
        'teacher_assignments',
        query(collection(db, 'teacher_assignments'), where('teacherId', '==', teacherId), limit(100)),
        setAssignments
      );
      listen<TimetableSlot>(
        'timetables',
        query(collection(db, 'timetables'), where('teacherId', '==', teacherId), limit(150)),
        setTimetables
      );
      listen<SubstituteAssignment>(
        'substitute_assignments',
        query(collection(db, 'substitute_assignments'), where('substituteTeacherId', '==', teacherId), limit(50)),
        setSubstitutions
      );
      listen<AttendanceSession>(
        'attendance_sessions',
        query(collection(db, 'attendance_sessions'), where('teacherId', '==', teacherId), limit(250)),
        setSessions
      );
      listen<AttendanceRecord>(
        'attendance_records',
        query(collection(db, 'attendance_records'), where('teacherId', '==', teacherId), limit(600)),
        setRecords
      );
      listen<AttendanceDraft>(
        'attendance_drafts',
        query(collection(db, 'attendance_drafts'), where('teacherId', '==', teacherId), limit(50)),
        setDrafts
      );
      listen<AttendanceCorrection>(
        'attendance_corrections',
        query(collection(db, 'attendance_corrections'), where('teacherId', '==', teacherId), limit(100)),
        setCorrections
      );
    } else if (role === 'student') {
      listen<Student>('students', query(collection(db, 'students'), where('uid', '==', uid), limit(5)), setStudents);
      if (sectionId) {
        listen<TeacherAssignment>(
          'teacher_assignments',
          query(collection(db, 'teacher_assignments'), where('sectionId', '==', sectionId), limit(100)),
          setAssignments
        );
        listen<TimetableSlot>(
          'timetables',
          query(collection(db, 'timetables'), where('sectionId', '==', sectionId), limit(150)),
          setTimetables
        );
        listen<AttendanceSession>(
          'attendance_sessions',
          query(collection(db, 'attendance_sessions'), where('sectionId', '==', sectionId), limit(250)),
          setSessions
        );
      }
      if (studentId) {
        listen<AttendanceRecord>(
          'attendance_records',
          query(collection(db, 'attendance_records'), where('studentId', '==', studentId), limit(500)),
          setRecords
        );
      }
      listen<AttendanceCorrection>(
        'attendance_corrections',
        query(collection(db, 'attendance_corrections'), where('studentUid', '==', uid), limit(100)),
        setCorrections
      );
      listen<LeaveRequest>(
        'leave_requests',
        query(collection(db, 'leave_requests'), where('studentUid', '==', uid), limit(100)),
        setLeaveRequests
      );
      listen<OnDutyRequest>(
        'on_duty_requests',
        query(collection(db, 'on_duty_requests'), where('studentUid', '==', uid), limit(100)),
        setOnDutyRequests
      );
    }

    setLoading(false);
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, profile, isRealAdmin, isDemoMode, uid, role, teacherId, studentId, sectionId, assignedSectionsKey]);

  const makeId = (prefix: string) =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  const upsertListById = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    item: NoInfer<T>
  ) => {
    setter((prev) => {
      const idx = prev.findIndex((p) => p.id === item.id);
      if (idx === -1) return [...prev, item];
      const next = [...prev];
      next[idx] = { ...next[idx], ...item };
      return next;
    });
  };

  const removeListById = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    id: string
  ) => {
    setter((prev) => prev.filter((p) => p.id !== id));
  };

  const logAudit = async (action: string, entityType: string, entityId = '', details = '') => {
    const id = makeId('log');
    if (isDemoMode) {
      setAuditLogs((prev) => [
        {
          id,
          actorUid: uid || 'demo_user',
          actorEmail,
          actorRole: profile?.role || 'user',
          action: action.slice(0, 120),
          entityType: entityType.slice(0, 64),
          entityId: entityId.slice(0, 128),
          details: details.slice(0, 500),
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }
    if (!firebaseUser) return;
    try {
      await setDoc(doc(db, 'audit_logs', id), {
        id,
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isRealAdmin ? 'admin' : profile?.role || 'user',
        action: action.slice(0, 120),
        entityType: entityType.slice(0, 64),
        entityId: entityId.slice(0, 128),
        details: details.slice(0, 500),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Audit log write skipped:', err);
    }
  };

  const saveSettings = async (next: Partial<InstitutionSettings>) => {
    if (isDemoMode) {
      const mergedDemo: InstitutionSettings = {
        ...settings,
        ...next,
        updatedAt: new Date().toISOString(),
      };
      setSettings(mergedDemo);
      await logAudit('update_institution_settings', 'institution_settings', 'default', mergedDemo.institutionName);
      return;
    }
    const merged: InstitutionSettings = {
      ...settings,
      ...next,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'institution_settings', 'default'), merged);
      await logAudit('update_institution_settings', 'institution_settings', 'default', merged.institutionName);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'institution_settings/default');
    }
  };

  const upsertDoc = async <T extends { id: string }>(col: string, data: T) => {
    if (isDemoMode) {
      switch (col) {
        case 'departments':
          upsertListById(setDepartments, data as unknown as Department);
          break;
        case 'academic_years':
          upsertListById(setAcademicYears, data as unknown as AcademicYear);
          break;
        case 'semesters':
          upsertListById(setSemesters, data as unknown as Semester);
          break;
        case 'classes':
          upsertListById(setClasses, data as unknown as AcademicClass);
          break;
        case 'sections':
          upsertListById(setSections, data as unknown as Section);
          break;
        case 'subjects':
          upsertListById(setSubjects, data as unknown as Subject);
          break;
        case 'periods':
          upsertListById(setPeriods, data as unknown as PeriodSlot);
          break;
        case 'timetables':
          upsertListById(setTimetables, data as unknown as TimetableSlot);
          break;
        case 'timetable_overrides':
          upsertListById(setOverrides, data as unknown as TimetableOverride);
          break;
        case 'substitute_assignments':
          upsertListById(setSubstitutions, data as unknown as SubstituteAssignment);
          break;
        case 'holidays':
          upsertListById(setHolidays, data as unknown as Holiday);
          break;
        case 'roles':
          upsertListById(setRoles, data as unknown as RoleDefinition);
          break;
        case 'teacher_assignments':
          upsertListById(setAssignments, data as unknown as TeacherAssignment);
          break;
        case 'announcements':
          upsertListById(setAnnouncements, data as unknown as Announcement);
          break;
        case 'notifications':
          upsertListById(setNotifications, data as unknown as NotificationItem);
          break;
        case 'students':
          upsertListById(setStudents, data as unknown as Student);
          break;
        case 'teachers':
          upsertListById(setTeachers, data as unknown as Teacher);
          break;
        case 'users': {
          const uItem = data as unknown as UserProfile & { id?: string };
          const targetUid: string = uItem.uid || data.id;
          setUsers((prev) => {
            const idx = prev.findIndex((u) => u.uid === targetUid);
            if (idx === -1) return [...prev, { ...uItem, uid: targetUid }];
            const next = [...prev];
            next[idx] = { ...next[idx], ...uItem, uid: targetUid };
            return next;
          });
          break;
        }
        default:
          break;
      }
      await logAudit(`upsert_${col}`, col, data.id);
      return;
    }

    try {
      await setDoc(doc(db, col, data.id), { ...data }, { merge: true });
      await logAudit(`upsert_${col}`, col, data.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${col}/${data.id}`);
    }
  };

  const removeDoc = async (col: string, id: string) => {
    if (isDemoMode) {
      switch (col) {
        case 'departments':
          removeListById(setDepartments, id);
          break;
        case 'academic_years':
          removeListById(setAcademicYears, id);
          break;
        case 'semesters':
          removeListById(setSemesters, id);
          break;
        case 'classes':
          removeListById(setClasses, id);
          break;
        case 'sections':
          removeListById(setSections, id);
          break;
        case 'subjects':
          removeListById(setSubjects, id);
          break;
        case 'periods':
          removeListById(setPeriods, id);
          break;
        case 'timetables':
          removeListById(setTimetables, id);
          break;
        case 'timetable_overrides':
          removeListById(setOverrides, id);
          break;
        case 'substitute_assignments':
          removeListById(setSubstitutions, id);
          break;
        case 'holidays':
          removeListById(setHolidays, id);
          break;
        case 'roles':
          removeListById(setRoles, id);
          break;
        case 'teacher_assignments':
          removeListById(setAssignments, id);
          break;
        case 'announcements':
          removeListById(setAnnouncements, id);
          break;
        case 'notifications':
          removeListById(setNotifications, id);
          break;
        case 'students':
          removeListById(setStudents, id);
          break;
        case 'teachers':
          removeListById(setTeachers, id);
          removeListById(setTeacherDirectory, id);
          break;
        case 'users':
          setUsers((prev) => prev.filter((u) => u.uid !== id));
          break;
        default:
          break;
      }
      await logAudit(`delete_${col}`, col, id);
      return;
    }

    try {
      await deleteDoc(doc(db, col, id));
      await logAudit(`delete_${col}`, col, id);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${col}/${id}`);
    }
  };

  const saveStudent = async (student: Student) => {
    if (isDemoMode) {
      upsertListById(setStudents, { ...student, updatedAt: new Date().toISOString() });
      await logAudit('save_student', 'students', student.id, `${student.registerNumber} ${student.name}`);
      return;
    }
    try {
      await setDoc(doc(db, 'students', student.id), {
        ...student,
        updatedAt: serverTimestamp(),
      });
      await logAudit('save_student', 'students', student.id, `${student.registerNumber} ${student.name}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${student.id}`);
    }
  };

  const bulkImportStudents: DataContextValue['bulkImportStudents'] = async (rows, meta) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      const importedStudents: Student[] = rows.map((s) => {
        const cleanReg = s.registerNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
        return {
          ...s,
          id: `stu_${cleanReg}`,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      });
      setStudents((prev) => {
        const map = new Map(prev.map((st) => [st.id, st]));
        importedStudents.forEach((st) => map.set(st.id, st));
        return Array.from(map.values());
      });
      const histId = makeId('imp');
      setImportHistory((prev) => [
        {
          id: histId,
          fileName: meta.fileName,
          sourceType: meta.sourceType,
          totalRows: meta.totalRows,
          importedCount: importedStudents.length,
          skippedCount: meta.skippedCount,
          targetSectionId: meta.targetSectionId || '',
          importedByUid: uid || 'demo_admin',
          createdAt: nowIso,
        },
        ...prev,
      ]);
      await logAudit(
        'bulk_import_students',
        'students',
        histId,
        `Imported ${importedStudents.length} students from ${meta.fileName}`
      );
      return importedStudents.length;
    }

    if (!firebaseUser) throw new Error('Must be signed in');
    let imported = 0;
    const chunkSize = 400;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const s of chunk) {
        const cleanReg = s.registerNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
        const id = `stu_${cleanReg}`;
        batch.set(doc(db, 'students', id), {
          ...s,
          id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        imported += 1;
      }
      await batch.commit();
    }

    const histId = makeId('imp');
    await setDoc(doc(db, 'import_history', histId), {
      id: histId,
      fileName: meta.fileName,
      sourceType: meta.sourceType,
      totalRows: meta.totalRows,
      importedCount: imported,
      skippedCount: meta.skippedCount,
      targetSectionId: meta.targetSectionId || '',
      importedByUid: firebaseUser.uid,
      createdAt: serverTimestamp(),
    });
    await logAudit('bulk_import_students', 'students', histId, `Imported ${imported} students from ${meta.fileName}`);
    return imported;
  };

  const saveTeacher = async (teacher: Teacher) => {
    if (isDemoMode) {
      upsertListById(setTeachers, { ...teacher, updatedAt: new Date().toISOString() });
      upsertListById(setTeacherDirectory, {
        id: teacher.id,
        employeeId: teacher.employeeId,
        name: teacher.name,
        departmentId: teacher.departmentId,
        designation: teacher.designation || 'Faculty',
        isActive: teacher.isActive,
      });
      await logAudit('save_teacher', 'teachers', teacher.id, `${teacher.employeeId} ${teacher.name}`);
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'teachers', teacher.id), {
        ...teacher,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'teacher_directory', teacher.id), {
        id: teacher.id,
        employeeId: teacher.employeeId,
        name: teacher.name,
        departmentId: teacher.departmentId,
        designation: teacher.designation || 'Faculty',
        isActive: teacher.isActive,
      });
      await batch.commit();
      await logAudit('save_teacher', 'teachers', teacher.id, `${teacher.employeeId} ${teacher.name}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teachers/${teacher.id}`);
    }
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
      });
    }

    if (newSessions.length === 0) return 0;

    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setSessions((prev) => [
        ...prev,
        ...newSessions.map((s) => ({ ...s, createdAt: nowIso, updatedAt: nowIso })),
      ]);
      await logAudit('generate_daily_sessions', 'attendance_sessions', dateStr, `Generated ${newSessions.length} sessions`);
      return newSessions.length;
    }

    const batch = writeBatch(db);
    newSessions.forEach((s) => {
      batch.set(doc(db, 'attendance_sessions', s.id), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    await logAudit('generate_daily_sessions', 'attendance_sessions', dateStr, `Generated ${newSessions.length} sessions`);
    return newSessions.length;
  };

  const saveAttendanceDraft = async (session: AttendanceSession, entries: DraftEntry[]) => {
    const draftId = session.id;
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      upsertListById(setDrafts, {
        id: draftId,
        sessionId: session.id,
        teacherId: session.teacherId,
        sectionId: session.sectionId,
        date: session.date,
        periodNumber: session.periodNumber,
        entries,
        savedByUid: uid || 'demo_teacher',
        updatedAt: nowIso,
      });
      if (session.submissionStatus === 'pending') {
        setSessions((prev) =>
          prev.map((s) => (s.id === session.id ? { ...s, submissionStatus: 'draft', updatedAt: nowIso } : s))
        );
      }
      return;
    }

    if (!firebaseUser) return;
    try {
      await setDoc(doc(db, 'attendance_drafts', draftId), {
        id: draftId,
        sessionId: session.id,
        teacherId: session.teacherId,
        sectionId: session.sectionId,
        date: session.date,
        periodNumber: session.periodNumber,
        entries,
        savedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      if (session.submissionStatus === 'pending') {
        await updateDoc(doc(db, 'attendance_sessions', session.id), {
          submissionStatus: 'draft',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `attendance_drafts/${draftId}`);
    }
  };

  const submitAttendanceTransaction = async (session: AttendanceSession, entries: DraftEntry[]) => {
    const studentById = new Map(students.map((s) => [s.id, s]));

    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      const actor = uid || 'demo_teacher';
      let presentCount = 0;
      let absentCount = 0;
      let lateCount = 0;
      let onDutyCount = 0;
      let leaveCount = 0;

      const existingMap = new Map(records.map((r) => [r.id, r]));
      const updatedRecords: AttendanceRecord[] = entries.map((entry) => {
        if (entry.status === 'P') presentCount += 1;
        else if (entry.status === 'A') absentCount += 1;
        else if (entry.status === 'L') lateCount += 1;
        else if (entry.status === 'OD') onDutyCount += 1;
        else if (entry.status === 'LV') leaveCount += 1;

        const stu = studentById.get(entry.studentId);
        const recId = `${session.id}_${entry.studentId}`;
        const prevRec = existingMap.get(recId);
        return {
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
          originalStatus: prevRec?.originalStatus || prevRec?.status || entry.status,
          recordedByUid: prevRec?.recordedByUid || actor,
          modifiedByUid: actor,
          createdAt: prevRec?.createdAt || nowIso,
          updatedAt: nowIso,
        };
      });

      setRecords((prev) => {
        const nextMap = new Map(prev.map((r) => [r.id, r]));
        updatedRecords.forEach((r) => nextMap.set(r.id, r));
        return Array.from(nextMap.values());
      });

      upsertListById(setSessions, {
        ...session,
        submissionStatus: 'submitted',
        presentCount,
        absentCount,
        lateCount,
        onDutyCount,
        leaveCount,
        totalStudents: entries.length,
        submittedAt: nowIso,
        submittedByUid: actor,
        updatedAt: nowIso,
      });

      removeListById(setDrafts, session.id);

      await logAudit(
        'submit_attendance',
        'attendance_sessions',
        session.id,
        `${session.subjectName} Period ${session.periodNumber} (${entries.length} students)`
      );
      return;
    }

    if (!firebaseUser) throw new Error('Must be signed in');

    try {
      await runTransaction(db, async (tx) => {
        const sessRef = doc(db, 'attendance_sessions', session.id);
        const sessSnap = await tx.get(sessRef);

        const existingRecSnaps = await Promise.all(
          entries.map((e) => tx.get(doc(db, 'attendance_records', `${session.id}_${e.studentId}`)))
        );

        let presentCount = 0;
        let absentCount = 0;
        let lateCount = 0;
        let onDutyCount = 0;
        let leaveCount = 0;

        entries.forEach((entry, idx) => {
          if (entry.status === 'P') presentCount += 1;
          else if (entry.status === 'A') absentCount += 1;
          else if (entry.status === 'L') lateCount += 1;
          else if (entry.status === 'OD') onDutyCount += 1;
          else if (entry.status === 'LV') leaveCount += 1;

          const stu = studentById.get(entry.studentId);
          const recId = `${session.id}_${entry.studentId}`;
          const recRef = doc(db, 'attendance_records', recId);
          const existingSnap = existingRecSnaps[idx];
          const prevStatus = existingSnap.exists()
            ? (existingSnap.data().originalStatus as AttendanceStatus | undefined) ||
              (existingSnap.data().status as AttendanceStatus)
            : entry.status;

          if (existingSnap.exists()) {
            tx.update(recRef, {
              status: entry.status,
              remarks: entry.remarks || '',
              originalStatus: prevStatus,
              modifiedByUid: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(recRef, {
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
              originalStatus: entry.status,
              recordedByUid: firebaseUser.uid,
              modifiedByUid: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        const sessionPayload = {
          id: session.id,
          date: session.date,
          periodNumber: session.periodNumber,
          subjectId: session.subjectId,
          subjectCode: session.subjectCode || '',
          subjectName: session.subjectName || '',
          teacherId: session.teacherId,
          teacherName: session.teacherName || '',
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
          totalStudents: entries.length,
          submittedAt: serverTimestamp(),
          submittedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        };

        if (sessSnap.exists()) {
          tx.update(sessRef, {
            submissionStatus: 'submitted',
            presentCount,
            absentCount,
            lateCount,
            onDutyCount,
            leaveCount,
            totalStudents: entries.length,
            submittedAt: serverTimestamp(),
            submittedByUid: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(sessRef, {
            ...sessionPayload,
            createdAt: serverTimestamp(),
          });
        }

        tx.delete(doc(db, 'attendance_drafts', session.id));
      });

      await logAudit(
        'submit_attendance',
        'attendance_sessions',
        session.id,
        `${session.subjectName} Period ${session.periodNumber} (${entries.length} students)`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `attendance_sessions/${session.id}`);
    }
  };

  const submitCorrection: DataContextValue['submitCorrection'] = async (payload) => {
    const id = makeId('cor');
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setCorrections((prev) => [
        {
          ...payload,
          id,
          status: 'pending',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      await logAudit('request_correction', 'attendance_corrections', id, `${payload.date} P${payload.periodNumber}`);
      return;
    }

    try {
      await setDoc(doc(db, 'attendance_corrections', id), {
        ...payload,
        id,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('request_correction', 'attendance_corrections', id, `${payload.date} P${payload.periodNumber}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `attendance_corrections/${id}`);
    }
  };

  const reviewCorrection: DataContextValue['reviewCorrection'] = async (
    correction,
    decision,
    reviewReason
  ) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      const actor = uid || 'demo_reviewer';
      setCorrections((prev) =>
        prev.map((c) =>
          c.id === correction.id
            ? { ...c, status: decision, reviewReason, reviewedByUid: actor, updatedAt: nowIso }
            : c
        )
      );
      if (decision === 'approved' && correction.recordId) {
        setRecords((prev) =>
          prev.map((r) =>
            r.id === correction.recordId
              ? {
                  ...r,
                  status: correction.requestedStatus,
                  originalStatus: r.originalStatus || r.status,
                  modifiedByUid: actor,
                  remarks: `Correction approved: ${reviewReason}`.slice(0, 300),
                  updatedAt: nowIso,
                }
              : r
          )
        );
      }
      if (correction.studentUid) {
        const notifId = makeId('notif');
        setNotifications((prev) => [
          {
            id: notifId,
            recipientUid: correction.studentUid,
            recipientRole: 'student',
            title: `Correction ${decision}`,
            message: `Your attendance correction for ${correction.subjectName || 'period'} on ${correction.date} was ${decision}.`,
            category: 'correction',
            linkPath: '/student/corrections',
            isRead: false,
            createdAt: nowIso,
          },
          ...prev,
        ]);
      }
      await logAudit(`correction_${decision}`, 'attendance_corrections', correction.id, reviewReason);
      return;
    }

    if (!firebaseUser) return;
    try {
      await runTransaction(db, async (tx) => {
        const corRef = doc(db, 'attendance_corrections', correction.id);
        tx.update(corRef, {
          status: decision,
          reviewReason,
          reviewedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });

        if (decision === 'approved' && correction.recordId) {
          const recRef = doc(db, 'attendance_records', correction.recordId);
          const recSnap = await tx.get(recRef);
          if (recSnap.exists()) {
            const orig = recSnap.data().originalStatus || recSnap.data().status;
            tx.update(recRef, {
              status: correction.requestedStatus,
              originalStatus: orig,
              modifiedByUid: firebaseUser.uid,
              remarks: `Correction approved: ${reviewReason}`.slice(0, 300),
              updatedAt: serverTimestamp(),
            });
          }
        }
      });

      if (correction.studentUid) {
        const notifId = makeId('notif');
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          recipientUid: correction.studentUid,
          recipientRole: 'student',
          title: `Correction ${decision}`,
          message: `Your attendance correction for ${correction.subjectName || 'period'} on ${correction.date} was ${decision}.`,
          category: 'correction',
          linkPath: '/student/corrections',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      await logAudit(`correction_${decision}`, 'attendance_corrections', correction.id, reviewReason);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `attendance_corrections/${correction.id}`);
    }
  };

  const submitLeave: DataContextValue['submitLeave'] = async (payload) => {
    const id = makeId('lv');
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setLeaveRequests((prev) => [
        {
          ...payload,
          id,
          status: 'pending',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      await logAudit('submit_leave', 'leave_requests', id, `${payload.startDate} to ${payload.endDate}`);
      return;
    }

    try {
      await setDoc(doc(db, 'leave_requests', id), {
        ...payload,
        id,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('submit_leave', 'leave_requests', id, `${payload.startDate} to ${payload.endDate}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `leave_requests/${id}`);
    }
  };

  const reviewLeave: DataContextValue['reviewLeave'] = async (leave, decision, reviewNotes) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setLeaveRequests((prev) =>
        prev.map((l) =>
          l.id === leave.id ? { ...l, status: decision, reviewNotes, reviewedByUid: uid, updatedAt: nowIso } : l
        )
      );
      if (leave.studentUid) {
        const notifId = makeId('notif');
        setNotifications((prev) => [
          {
            id: notifId,
            recipientUid: leave.studentUid,
            recipientRole: 'student',
            title: `Leave request ${decision}`,
            message: `Your leave request (${leave.startDate} to ${leave.endDate}) was ${decision}.`,
            category: 'leave',
            linkPath: '/student/leave/history',
            isRead: false,
            createdAt: nowIso,
          },
          ...prev,
        ]);
      }
      await logAudit(`leave_${decision}`, 'leave_requests', leave.id, reviewNotes);
      return;
    }

    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'leave_requests', leave.id), {
        status: decision,
        reviewNotes,
        reviewedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      if (leave.studentUid) {
        const notifId = makeId('notif');
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          recipientUid: leave.studentUid,
          recipientRole: 'student',
          title: `Leave request ${decision}`,
          message: `Your leave request (${leave.startDate} to ${leave.endDate}) was ${decision}.`,
          category: 'leave',
          linkPath: '/student/leave/history',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      await logAudit(`leave_${decision}`, 'leave_requests', leave.id, reviewNotes);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `leave_requests/${leave.id}`);
    }
  };

  const cancelLeave = async (leaveId: string) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setLeaveRequests((prev) =>
        prev.map((l) => (l.id === leaveId ? { ...l, status: 'cancelled', updatedAt: nowIso } : l))
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'leave_requests', leaveId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `leave_requests/${leaveId}`);
    }
  };

  const submitOnDuty: DataContextValue['submitOnDuty'] = async (payload) => {
    const id = makeId('od');
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setOnDutyRequests((prev) => [
        {
          ...payload,
          id,
          status: 'pending',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
      await logAudit('submit_on_duty', 'on_duty_requests', id, payload.eventTitle);
      return;
    }

    try {
      await setDoc(doc(db, 'on_duty_requests', id), {
        ...payload,
        id,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('submit_on_duty', 'on_duty_requests', id, payload.eventTitle);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `on_duty_requests/${id}`);
    }
  };

  const reviewOnDuty: DataContextValue['reviewOnDuty'] = async (od, decision, reviewNotes) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setOnDutyRequests((prev) =>
        prev.map((o) =>
          o.id === od.id ? { ...o, status: decision, reviewNotes, reviewedByUid: uid, updatedAt: nowIso } : o
        )
      );
      if (od.studentUid) {
        const notifId = makeId('notif');
        setNotifications((prev) => [
          {
            id: notifId,
            recipientUid: od.studentUid,
            recipientRole: 'student',
            title: `On-Duty request ${decision}`,
            message: `Your on-duty request for ${od.eventTitle} (${od.date}) was ${decision}.`,
            category: 'on_duty',
            linkPath: '/student/on-duty/history',
            isRead: false,
            createdAt: nowIso,
          },
          ...prev,
        ]);
      }
      await logAudit(`on_duty_${decision}`, 'on_duty_requests', od.id, reviewNotes);
      return;
    }

    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'on_duty_requests', od.id), {
        status: decision,
        reviewNotes,
        reviewedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      if (od.studentUid) {
        const notifId = makeId('notif');
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          recipientUid: od.studentUid,
          recipientRole: 'student',
          title: `On-Duty request ${decision}`,
          message: `Your on-duty request for ${od.eventTitle} (${od.date}) was ${decision}.`,
          category: 'on_duty',
          linkPath: '/student/on-duty/history',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      await logAudit(`on_duty_${decision}`, 'on_duty_requests', od.id, reviewNotes);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `on_duty_requests/${od.id}`);
    }
  };

  const cancelOnDuty = async (odId: string) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setOnDutyRequests((prev) =>
        prev.map((o) => (o.id === odId ? { ...o, status: 'cancelled', updatedAt: nowIso } : o))
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'on_duty_requests', odId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `on_duty_requests/${odId}`);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (isDemoMode) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      return;
    }

    try {
      await updateDoc(doc(db, 'notifications', id), { isRead: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  const publishAnnouncement: DataContextValue['publishAnnouncement'] = async (payload) => {
    const id = makeId('ann');
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      setAnnouncements((prev) => [
        {
          id,
          ...payload,
          publishedByUid: uid || 'demo_admin',
          publishedByName: actorName || 'Administrator',
          createdAt: nowIso,
        },
        ...prev,
      ]);
      await logAudit('publish_announcement', 'announcements', id, payload.title);
      return;
    }

    if (!firebaseUser) return;
    try {
      await setDoc(doc(db, 'announcements', id), {
        id,
        ...payload,
        publishedByUid: firebaseUser.uid,
        publishedByName: profile?.displayName || firebaseUser.email || 'Administrator',
        createdAt: serverTimestamp(),
      });
      await logAudit('publish_announcement', 'announcements', id, payload.title);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `announcements/${id}`);
    }
  };

  const recordReportExport: DataContextValue['recordReportExport'] = async (payload) => {
    const id = makeId('exp');
    if (isDemoMode) {
      setReportExports((prev) => [
        {
          id,
          ...payload,
          generatedByUid: uid || 'demo_user',
          generatedByName: actorName,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }

    if (!firebaseUser) return;
    try {
      await setDoc(doc(db, 'report_exports', id), {
        id,
        ...payload,
        generatedByUid: firebaseUser.uid,
        generatedByName: profile?.displayName || firebaseUser.email || 'User',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Report export log note:', err);
    }
  };

  const createBackupSnapshot = async (label: string) => {
    const id = makeId('bak');
    const summary = `Students: ${students.length}, Teachers: ${teachers.length}, Sessions: ${sessions.length}, Records: ${records.length}`;
    if (isDemoMode) {
      setBackups((prev) => [
        {
          id,
          label,
          summary,
          createdByUid: uid || 'demo_admin',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      await logAudit('create_backup', 'backups', id, summary);
      return;
    }

    if (!firebaseUser) return;
    try {
      await setDoc(doc(db, 'backups', id), {
        id,
        label,
        summary,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });
      await logAudit('create_backup', 'backups', id, summary);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `backups/${id}`);
    }
  };

  const loadDemoInstitutionData = async () => {
    if (isDemoMode) {
      if (profile?.role !== 'admin') throw new Error('Only administrators can load demonstration data');
      applyDemoDatasetToState();
      await logAudit('load_demo_dataset', 'institution_settings', 'default', 'Reset local demonstration dataset');
      return;
    }
    if (!firebaseUser || !isRealAdmin) throw new Error('Only administrators can load demonstration data');
    const batch = writeBatch(db);
    const { dateStr, dayOfWeek } = getISTDateParts();

    batch.set(doc(db, 'institution_settings', 'default'), {
      ...DEFAULT_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    const deptCSE: Department = { id: 'dept_cse', code: 'CSE', name: 'Computer Science & Engineering', headName: 'Dr. R. Subramanian', isActive: true };
    const deptECE: Department = { id: 'dept_ece', code: 'ECE', name: 'Electronics & Communication Engineering', headName: 'Dr. M. Kavitha', isActive: true };
    batch.set(doc(db, 'departments', deptCSE.id), deptCSE);
    batch.set(doc(db, 'departments', deptECE.id), deptECE);

    batch.set(doc(db, 'academic_years', 'ay_2026_27'), { id: 'ay_2026_27', name: '2026–2027', startDate: '2026-07-01', endDate: '2027-05-31', isCurrent: true });
    batch.set(doc(db, 'semesters', 'sem_3'), { id: 'sem_3', academicYearId: 'ay_2026_27', name: 'Odd Semester (Sem III)', number: 3, startDate: '2026-07-15', endDate: '2026-12-20', isCurrent: true });

    batch.set(doc(db, 'classes', 'cls_cse2'), { id: 'cls_cse2', code: 'II-CSE', name: 'B.E. II Year CSE', departmentId: 'dept_cse', yearNumber: 2, semesterId: 'sem_3', academicYearId: 'ay_2026_27', isActive: true });
    batch.set(doc(db, 'sections', 'sec_cse2a'), { id: 'sec_cse2a', name: 'Section A', classId: 'cls_cse2', departmentId: 'dept_cse', capacity: 60, isActive: true });

    const periodDefs: PeriodSlot[] = [
      { id: 'p1', periodNumber: 1, label: 'Period 1', startTime: '08:45', endTime: '09:35', type: 'class', isActive: true },
      { id: 'p2', periodNumber: 2, label: 'Period 2', startTime: '09:35', endTime: '10:25', type: 'class', isActive: true },
      { id: 'p3', periodNumber: 3, label: 'Period 3', startTime: '10:40', endTime: '11:30', type: 'class', isActive: true },
      { id: 'p4', periodNumber: 4, label: 'Period 4', startTime: '11:30', endTime: '12:20', type: 'class', isActive: true },
      { id: 'p5', periodNumber: 5, label: 'Period 5', startTime: '13:15', endTime: '14:05', type: 'class', isActive: true },
      { id: 'p6', periodNumber: 6, label: 'Period 6', startTime: '14:05', endTime: '14:55', type: 'class', isActive: true },
      { id: 'p7', periodNumber: 7, label: 'Period 7', startTime: '15:05', endTime: '15:55', type: 'lab', isActive: true },
      { id: 'p8', periodNumber: 8, label: 'Period 8', startTime: '15:55', endTime: '16:45', type: 'lab', isActive: true },
    ];
    periodDefs.forEach((p) => batch.set(doc(db, 'periods', p.id), p));

    const demoSubjects: Subject[] = [
      { id: 'sub_math', code: 'MA2301', name: 'Discrete Mathematics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 4, minAttendancePercent: 75, isActive: true },
      { id: 'sub_phys', code: 'PH2302', name: 'Applied Physics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 3, minAttendancePercent: 75, isActive: true },
      { id: 'sub_eng', code: 'HS2303', name: 'Technical Communication', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 2, minAttendancePercent: 75, isActive: true },
      { id: 'sub_elec', code: 'EC2304', name: 'Digital Electronics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 3, minAttendancePercent: 75, isActive: true },
      { id: 'sub_prog', code: 'CS2305', name: 'Data Structures & Algorithms', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 4, minAttendancePercent: 75, isActive: true },
      { id: 'sub_lab', code: 'CS2306L', name: 'Programming Laboratory', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'lab', credits: 2, minAttendancePercent: 75, isActive: true },
    ];
    demoSubjects.forEach((s) => batch.set(doc(db, 'subjects', s.id), s));

    const demoTeachers: Teacher[] = [
      { id: 'tch_a', employeeId: 'FAC101', name: 'Prof. Arvind Narayanan', email: 'arvind.n@institution.edu', departmentId: 'dept_cse', designation: 'Associate Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_math'], isActive: true },
      { id: 'tch_b', employeeId: 'FAC102', name: 'Dr. Bhavana Iyer', email: 'bhavana.i@institution.edu', departmentId: 'dept_cse', designation: 'Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_phys'], isActive: true },
      { id: 'tch_c', employeeId: 'FAC103', name: 'Prof. Catherine Samuel', email: 'catherine.s@institution.edu', departmentId: 'dept_cse', designation: 'Assistant Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_eng'], isActive: true },
      { id: 'tch_d', employeeId: 'FAC104', name: 'Prof. Deepak Verma', email: 'deepak.v@institution.edu', departmentId: 'dept_ece', designation: 'Associate Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_elec'], isActive: true },
      { id: 'tch_e', employeeId: 'FAC105', name: 'Dr. Eswari Krishnan', email: 'eswari.k@institution.edu', departmentId: 'dept_cse', designation: 'Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_prog'], isActive: true },
      { id: 'tch_f', employeeId: 'FAC106', name: 'Prof. Farhan Siddiqui', email: 'farhan.s@institution.edu', departmentId: 'dept_cse', designation: 'Lab Instructor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_lab'], isActive: true },
    ];
    demoTeachers.forEach((t) => {
      batch.set(doc(db, 'teachers', t.id), t);
      batch.set(doc(db, 'teacher_directory', t.id), {
        id: t.id,
        employeeId: t.employeeId,
        name: t.name,
        departmentId: t.departmentId,
        designation: t.designation,
        isActive: true,
      });
    });

    const demoStudents: Student[] = [
      { id: 'stu_24CSE001', registerNumber: '24CSE001', rollNumber: '01', name: 'Aarav Krishnan (Demo)', email: 'aarav.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE002', registerNumber: '24CSE002', rollNumber: '02', name: 'Ananya Subramanian (Demo)', email: 'ananya.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE003', registerNumber: '24CSE003', rollNumber: '03', name: 'Diya Raghavan (Demo)', email: 'diya.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE004', registerNumber: '24CSE004', rollNumber: '04', name: 'Karthik Venkatesh (Demo)', email: 'karthik.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE005', registerNumber: '24CSE005', rollNumber: '05', name: 'Meera Sundaram (Demo)', email: 'meera.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE006', registerNumber: '24CSE006', rollNumber: '06', name: 'Nikhil Menon (Demo)', email: 'nikhil.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE007', registerNumber: '24CSE007', rollNumber: '07', name: 'Priya Dharshini (Demo)', email: 'priya.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
      { id: 'stu_24CSE008', registerNumber: '24CSE008', rollNumber: '08', name: 'Rohan Deshmukh (Demo)', email: 'rohan.demo@institution.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    ];
    demoStudents.forEach((st) => batch.set(doc(db, 'students', st.id), st));

    const periodMapping = [
      { period: 1, sub: demoSubjects[0], tch: demoTeachers[0], type: 'regular' as const },
      { period: 2, sub: demoSubjects[1], tch: demoTeachers[1], type: 'regular' as const },
      { period: 3, sub: demoSubjects[2], tch: demoTeachers[2], type: 'regular' as const },
      { period: 4, sub: demoSubjects[3], tch: demoTeachers[3], type: 'regular' as const },
      { period: 5, sub: demoSubjects[4], tch: demoTeachers[4], type: 'regular' as const },
      { period: 6, sub: demoSubjects[0], tch: demoTeachers[0], type: 'regular' as const },
      { period: 7, sub: demoSubjects[5], tch: demoTeachers[5], type: 'lab' as const },
      { period: 8, sub: demoSubjects[5], tch: demoTeachers[5], type: 'lab' as const },
    ];

    for (let day = 1; day <= 6; day += 1) {
      for (const pm of periodMapping) {
        const pInfo = periodDefs[pm.period - 1];
        const ttId = `tt_sec_cse2a_d${day}_p${pm.period}`;
        batch.set(doc(db, 'timetables', ttId), {
          id: ttId,
          sectionId: 'sec_cse2a',
          classId: 'cls_cse2',
          departmentId: 'dept_cse',
          dayOfWeek: day,
          periodNumber: pm.period,
          subjectId: pm.sub.id,
          subjectCode: pm.sub.code,
          subjectName: pm.sub.name,
          teacherId: pm.tch.id,
          teacherName: pm.tch.name,
          slotType: pm.type,
          startTime: pInfo.startTime,
          endTime: pInfo.endTime,
          room: pm.type === 'lab' ? 'Lab 204' : 'Room 302',
          isActive: true,
        });

        const assignId = `asg_sec_cse2a_d${day}_p${pm.period}`;
        batch.set(doc(db, 'teacher_assignments', assignId), {
          id: assignId,
          teacherId: pm.tch.id,
          teacherName: pm.tch.name,
          subjectId: pm.sub.id,
          subjectCode: pm.sub.code,
          subjectName: pm.sub.name,
          departmentId: 'dept_cse',
          classId: 'cls_cse2',
          sectionId: 'sec_cse2a',
          semesterId: 'sem_3',
          dayOfWeek: day,
          periodNumber: pm.period,
          startTime: pInfo.startTime,
          endTime: pInfo.endTime,
          isActive: true,
        });
      }
    }

    // Create today's sessions (if working day 1..6; otherwise use Monday's schedule for dateStr)
    const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;
    if (activeDay >= 1) {
      periodMapping.forEach((pm) => {
        const sessId = `${dateStr}_sec_cse2a_p${pm.period}`;
        const isFirstTwo = pm.period <= 2;
        batch.set(doc(db, 'attendance_sessions', sessId), {
          id: sessId,
          date: dateStr,
          periodNumber: pm.period,
          subjectId: pm.sub.id,
          subjectCode: pm.sub.code,
          subjectName: pm.sub.name,
          teacherId: pm.tch.id,
          teacherName: pm.tch.name,
          classId: 'cls_cse2',
          sectionId: 'sec_cse2a',
          departmentId: 'dept_cse',
          submissionStatus: isFirstTwo ? 'submitted' : 'pending',
          presentCount: isFirstTwo ? 7 : 0,
          absentCount: isFirstTwo ? 1 : 0,
          lateCount: 0,
          onDutyCount: 0,
          leaveCount: 0,
          totalStudents: demoStudents.length,
          submittedByUid: isFirstTwo ? firebaseUser.uid : '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (isFirstTwo) {
          demoStudents.forEach((stu, idx) => {
            const status: AttendanceStatus = idx === (pm.period === 1 ? 3 : 6) ? 'A' : 'P';
            const recId = `${sessId}_${stu.id}`;
            batch.set(doc(db, 'attendance_records', recId), {
              id: recId,
              sessionId: sessId,
              date: dateStr,
              periodNumber: pm.period,
              subjectId: pm.sub.id,
              subjectCode: pm.sub.code,
              subjectName: pm.sub.name,
              teacherId: pm.tch.id,
              classId: 'cls_cse2',
              sectionId: 'sec_cse2a',
              departmentId: 'dept_cse',
              studentId: stu.id,
              registerNumber: stu.registerNumber,
              studentName: stu.name,
              status,
              originalStatus: status,
              remarks: status === 'A' ? 'Notified absence' : '',
              recordedByUid: firebaseUser.uid,
              modifiedByUid: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        }
      });
    }

    batch.set(doc(db, 'holidays', 'hol_rep_2026'), {
      id: 'hol_rep_2026',
      date: '2026-12-25',
      title: 'Winter Institutional Break',
      type: 'institutional',
      description: 'Institutional holiday — excluded from attendance calculations.',
    });

    await batch.commit();
    await logAudit('load_demo_dataset', 'institution_settings', 'default', 'Loaded clearly labelled institutional demonstration dataset');
  };

  return (
    <DataContext.Provider
      value={{
        loading,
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
        timetables,
        overrides,
        substitutions,
        holidays,
        sessions,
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
        loadDemoInstitutionData,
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
