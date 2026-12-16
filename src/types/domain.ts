export type UserRole = 'admin' | 'teacher' | 'student';
export type AttendanceStatus = 'P' | 'A' | 'L' | 'OD' | 'LV' | 'Sus' | 'NM';
export type SubmissionStatus = 'pending' | 'draft' | 'submitted' | 'cancelled';
export type SlotType = 'regular' | 'lab' | 'free' | 'extra' | 'cancelled' | 'special' | 'break' | 'lunch';
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  teacherId?: string;
  studentId?: string;
  employeeId?: string;
  registerNumber?: string;
  departmentId?: string;
  sectionId?: string;
  assignedSectionIds?: string[];
  isActive: boolean;
  theme?: 'light' | 'dark';
  language?: string;
  notificationsEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  updatedAt?: unknown;
}

export interface InstitutionSettings {
  institutionName: string;
  address?: string;
  timezone: string;
  minAttendancePercent: number;
  periodsPerDay: number;
  workingDays: number[];
  submissionWindowMinutes?: number;
  lateCountsAsPresent?: boolean;
  lateWeight?: number;
  leaveCountsAsPresent?: boolean;
  onDutyCountsAsPresent?: boolean;
  maintenanceMode?: boolean;
  adminMasterKeyHash?: string;
  updatedAt?: unknown;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  headName?: string;
  description?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  createdAt?: unknown;
}

export interface Semester {
  id: string;
  academicYearId: string;
  name: string;
  number: number;
  startDate?: string;
  endDate?: string;
  isCurrent: boolean;
  createdAt?: unknown;
}

export interface AcademicClass {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  yearNumber: number;
  semesterId?: string;
  academicYearId?: string;
  isActive: boolean;
  createdAt?: unknown;
}

export interface Section {
  id: string;
  name: string;
  classId: string;
  departmentId: string;
  capacity?: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  classId: string;
  semesterId?: string;
  type: 'theory' | 'lab' | 'elective';
  credits?: number;
  minAttendancePercent?: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface Student {
  id: string;
  registerNumber: string;
  rollNumber?: string;
  name: string;
  email?: string;
  departmentId: string;
  classId: string;
  sectionId: string;
  yearNumber?: number;
  semesterId?: string;
  academicYearId?: string;
  uid?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  departmentId: string;
  designation?: string;
  assignedSectionIds?: string[];
  assignedSubjectIds?: string[];
  uid?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherDirectoryEntry {
  id: string;
  employeeId: string;
  name: string;
  departmentId: string;
  designation?: string;
  isActive: boolean;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  teacherName?: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  departmentId?: string;
  classId: string;
  sectionId: string;
  semesterId?: string;
  dayOfWeek: number;
  periodNumber: number;
  startTime?: string;
  endTime?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PeriodSlot {
  id: string;
  periodNumber: number;
  label: string;
  startTime: string;
  endTime: string;
  type: 'class' | 'break' | 'lunch' | 'lab';
  isActive: boolean;
  updatedAt?: unknown;
}

export interface TimetableSlot {
  id: string;
  sectionId: string;
  classId: string;
  departmentId?: string;
  dayOfWeek: number;
  periodNumber: number;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId?: string;
  teacherName?: string;
  coTeacherIds?: string[];
  coTeacherNames?: string[];
  slotType: SlotType;
  startTime?: string;
  endTime?: string;
  room?: string;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface TimetableOverride {
  id: string;
  date: string;
  sectionId: string;
  periodNumber: number;
  overrideType: 'cancelled' | 'extra' | 'special' | 'room_change';
  subjectId?: string;
  teacherId?: string;
  reason?: string;
  createdAt?: unknown;
}

export interface SubstituteAssignment {
  id: string;
  date: string;
  sectionId: string;
  classId?: string;
  periodNumber: number;
  subjectId?: string;
  subjectName?: string;
  originalTeacherId: string;
  originalTeacherName?: string;
  substituteTeacherId: string;
  substituteTeacherName?: string;
  status: 'assigned' | 'completed' | 'cancelled';
  reason?: string;
  createdAt?: unknown;
}

export interface Holiday {
  id: string;
  date: string;
  title: string;
  type: 'public' | 'institutional' | 'exam' | 'vacation';
  description?: string;
}

export interface AttendanceSession {
  id: string;
  date: string;
  periodNumber: number;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId: string;
  teacherName?: string;
  coTeacherIds?: string[];
  substituteTeacherId?: string;
  classId: string;
  sectionId: string;
  departmentId?: string;
  submissionStatus: SubmissionStatus;
  presentCount?: number;
  absentCount?: number;
  lateCount?: number;
  onDutyCount?: number;
  leaveCount?: number;
  suspendedCount?: number;
  totalStudents?: number;
  submittedAt?: unknown;
  submittedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  date: string;
  periodNumber: number;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId: string;
  classId?: string;
  sectionId: string;
  departmentId?: string;
  studentId: string;
  registerNumber?: string;
  studentName?: string;
  status: AttendanceStatus;
  remarks?: string;
  originalStatus?: AttendanceStatus;
  recordedByUid: string;
  modifiedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DraftEntry {
  studentId: string;
  status: AttendanceStatus;
  remarks: string;
}

export interface AttendanceDraft {
  id: string;
  sessionId: string;
  teacherId: string;
  sectionId: string;
  date?: string;
  periodNumber?: number;
  entries: DraftEntry[];
  savedByUid: string;
  updatedAt?: unknown;
}

export interface AttendanceCorrection {
  id: string;
  studentId: string;
  studentUid: string;
  studentName?: string;
  registerNumber?: string;
  sessionId: string;
  recordId?: string;
  date: string;
  periodNumber: number;
  subjectId?: string;
  subjectName?: string;
  teacherId: string;
  sectionId?: string;
  currentStatus: AttendanceStatus;
  requestedStatus: Exclude<AttendanceStatus, 'NM'>;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewReason?: string;
  reviewedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentUid: string;
  studentName?: string;
  registerNumber?: string;
  sectionId: string;
  classId?: string;
  leaveType: 'medical' | 'personal' | 'family' | 'academic' | 'other';
  startDate: string;
  endDate: string;
  selectedPeriods?: number[];
  reason: string;
  attachmentName?: string;
  status: RequestStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OnDutyRequest {
  id: string;
  studentId: string;
  studentUid: string;
  studentName?: string;
  registerNumber?: string;
  sectionId: string;
  classId?: string;
  category: 'college_event' | 'sports' | 'technical_competition' | 'workshop' | 'seminar' | 'industrial_visit' | 'other';
  eventTitle: string;
  date: string;
  selectedPeriods?: number[];
  reason: string;
  documentName?: string;
  status: RequestStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  recipientRole?: UserRole;
  title: string;
  message: string;
  category?: string;
  linkPath?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  targetRole: 'all' | UserRole;
  priority: 'normal' | 'important' | 'urgent';
  publishedByUid: string;
  publishedByName?: string;
  createdAt?: unknown;
}

export interface ReportExport {
  id: string;
  reportType: string;
  format: 'pdf' | 'excel' | 'csv' | 'print';
  title: string;
  dateRange?: string;
  generatedByUid: string;
  generatedByName?: string;
  rowCount?: number;
  createdAt?: unknown;
}

export interface ImportHistoryItem {
  id: string;
  fileName: string;
  sourceType: 'excel' | 'csv' | 'pdf' | 'word' | 'paste' | 'manual';
  totalRows: number;
  importedCount: number;
  skippedCount?: number;
  targetSectionId?: string;
  importedByUid: string;
  createdAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt?: unknown;
}

export interface BackupSnapshot {
  id: string;
  label: string;
  summary?: string;
  createdByUid: string;
  createdAt?: unknown;
}
