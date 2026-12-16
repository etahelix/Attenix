import { getISTDateParts } from '../lib/attendanceMath';
import type {
  AcademicClass,
  AcademicYear,
  Announcement,
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AuditLog,
  Department,
  Holiday,
  InstitutionSettings,
  LeaveRequest,
  NotificationItem,
  OnDutyRequest,
  PeriodSlot,
  Section,
  Semester,
  Student,
  Subject,
  Teacher,
  TeacherAssignment,
  TeacherDirectoryEntry,
  TimetableSlot,
  UserProfile,
} from '../types/domain';

export interface DemoUserAccount extends UserProfile {
  subtitle: string;
}

export const DEMO_USERS: DemoUserAccount[] = [
  {
    uid: 'demo_admin',
    email: 'admin.demo@smartattend.edu',
    displayName: 'Dr. Raghavan S. (Demo Admin)',
    role: 'admin',
    departmentId: 'dept_cse',
    isActive: true,
    theme: 'light',
    language: 'en-IN',
    notificationsEnabled: true,
    subtitle: 'Full institutional administration, timetable & analytics',
  },
  {
    uid: 'demo_tch_a',
    email: 'arvind.demo@smartattend.edu',
    displayName: 'Prof. Arvind Narayanan (Demo)',
    role: 'teacher',
    teacherId: 'tch_a',
    employeeId: 'FAC101',
    departmentId: 'dept_cse',
    assignedSectionIds: ['sec_cse2a'],
    isActive: true,
    theme: 'light',
    language: 'en-IN',
    notificationsEnabled: true,
    subtitle: 'FAC101 · Discrete Mathematics (II-CSE Section A)',
  },
  {
    uid: 'demo_tch_e',
    email: 'eswari.demo@smartattend.edu',
    displayName: 'Dr. Eswari Krishnan (Demo)',
    role: 'teacher',
    teacherId: 'tch_e',
    employeeId: 'FAC105',
    departmentId: 'dept_cse',
    assignedSectionIds: ['sec_cse2a'],
    isActive: true,
    theme: 'light',
    language: 'en-IN',
    notificationsEnabled: true,
    subtitle: 'FAC105 · Data Structures & Algorithms (II-CSE Section A)',
  },
  {
    uid: 'demo_stu_1',
    email: 'aarav.demo@smartattend.edu',
    displayName: 'Aarav Krishnan (Demo)',
    role: 'student',
    studentId: 'stu_24CSE001',
    registerNumber: '24CSE001',
    departmentId: 'dept_cse',
    sectionId: 'sec_cse2a',
    isActive: true,
    theme: 'light',
    language: 'en-IN',
    notificationsEnabled: true,
    subtitle: '24CSE001 · II Year CSE Section A (Eligible Standing)',
  },
  {
    uid: 'demo_stu_4',
    email: 'karthik.demo@smartattend.edu',
    displayName: 'Karthik Venkatesh (Demo)',
    role: 'student',
    studentId: 'stu_24CSE004',
    registerNumber: '24CSE004',
    departmentId: 'dept_cse',
    sectionId: 'sec_cse2a',
    isActive: true,
    theme: 'light',
    language: 'en-IN',
    notificationsEnabled: true,
    subtitle: '24CSE004 · II Year CSE Section A (Shortage Recovery View)',
  },
];

export function createDemoDataset() {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  const { dateStr, dayOfWeek } = getISTDateParts(now);
  const { dateStr: prevDateStr } = getISTDateParts(yesterday);

  const settings: InstitutionSettings = {
    institutionName: 'Novus Academia Institute of Technology (Demo)',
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

  const departments: Department[] = [
    { id: 'dept_cse', code: 'CSE', name: 'Computer Science & Engineering', headName: 'Dr. R. Subramanian', isActive: true },
    { id: 'dept_ece', code: 'ECE', name: 'Electronics & Communication Engineering', headName: 'Dr. M. Kavitha', isActive: true },
  ];

  const academicYears: AcademicYear[] = [
    { id: 'ay_2026_27', name: '2026–2027', startDate: '2026-07-01', endDate: '2027-05-31', isCurrent: true },
  ];

  const semesters: Semester[] = [
    { id: 'sem_3', academicYearId: 'ay_2026_27', name: 'Odd Semester (Sem III)', number: 3, startDate: '2026-07-15', endDate: '2026-12-20', isCurrent: true },
  ];

  const classes: AcademicClass[] = [
    { id: 'cls_cse2', code: 'II-CSE', name: 'B.E. II Year CSE', departmentId: 'dept_cse', yearNumber: 2, semesterId: 'sem_3', academicYearId: 'ay_2026_27', isActive: true },
  ];

  const sections: Section[] = [
    { id: 'sec_cse2a', name: 'Section A', classId: 'cls_cse2', departmentId: 'dept_cse', capacity: 60, isActive: true },
  ];

  const periods: PeriodSlot[] = [
    { id: 'p1', periodNumber: 1, label: 'Period 1', startTime: '08:45', endTime: '09:35', type: 'class', isActive: true },
    { id: 'p2', periodNumber: 2, label: 'Period 2', startTime: '09:35', endTime: '10:25', type: 'class', isActive: true },
    { id: 'p3', periodNumber: 3, label: 'Period 3', startTime: '10:40', endTime: '11:30', type: 'class', isActive: true },
    { id: 'p4', periodNumber: 4, label: 'Period 4', startTime: '11:30', endTime: '12:20', type: 'class', isActive: true },
    { id: 'p5', periodNumber: 5, label: 'Period 5', startTime: '13:15', endTime: '14:05', type: 'class', isActive: true },
    { id: 'p6', periodNumber: 6, label: 'Period 6', startTime: '14:05', endTime: '14:55', type: 'class', isActive: true },
    { id: 'p7', periodNumber: 7, label: 'Period 7', startTime: '15:05', endTime: '15:55', type: 'lab', isActive: true },
    { id: 'p8', periodNumber: 8, label: 'Period 8', startTime: '15:55', endTime: '16:45', type: 'lab', isActive: true },
  ];

  const subjects: Subject[] = [
    { id: 'sub_math', code: 'MA2301', name: 'Discrete Mathematics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 4, minAttendancePercent: 75, isActive: true },
    { id: 'sub_phys', code: 'PH2302', name: 'Applied Physics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 3, minAttendancePercent: 75, isActive: true },
    { id: 'sub_eng', code: 'HS2303', name: 'Technical Communication', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 2, minAttendancePercent: 75, isActive: true },
    { id: 'sub_elec', code: 'EC2304', name: 'Digital Electronics', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 3, minAttendancePercent: 75, isActive: true },
    { id: 'sub_prog', code: 'CS2305', name: 'Data Structures & Algorithms', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'theory', credits: 4, minAttendancePercent: 75, isActive: true },
    { id: 'sub_lab', code: 'CS2306L', name: 'Programming Laboratory', departmentId: 'dept_cse', classId: 'cls_cse2', semesterId: 'sem_3', type: 'lab', credits: 2, minAttendancePercent: 75, isActive: true },
  ];

  const teachers: Teacher[] = [
    { id: 'tch_a', employeeId: 'FAC101', name: 'Prof. Arvind Narayanan', email: 'arvind.demo@smartattend.edu', departmentId: 'dept_cse', designation: 'Associate Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_math'], uid: 'demo_tch_a', isActive: true },
    { id: 'tch_b', employeeId: 'FAC102', name: 'Dr. Bhavana Iyer', email: 'bhavana.demo@smartattend.edu', departmentId: 'dept_cse', designation: 'Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_phys'], isActive: true },
    { id: 'tch_c', employeeId: 'FAC103', name: 'Prof. Catherine Samuel', email: 'catherine.demo@smartattend.edu', departmentId: 'dept_cse', designation: 'Assistant Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_eng'], isActive: true },
    { id: 'tch_d', employeeId: 'FAC104', name: 'Prof. Deepak Verma', email: 'deepak.demo@smartattend.edu', departmentId: 'dept_ece', designation: 'Associate Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_elec'], isActive: true },
    { id: 'tch_e', employeeId: 'FAC105', name: 'Dr. Eswari Krishnan', email: 'eswari.demo@smartattend.edu', departmentId: 'dept_cse', designation: 'Professor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_prog'], uid: 'demo_tch_e', isActive: true },
    { id: 'tch_f', employeeId: 'FAC106', name: 'Prof. Farhan Siddiqui', email: 'farhan.demo@smartattend.edu', departmentId: 'dept_cse', designation: 'Lab Instructor', assignedSectionIds: ['sec_cse2a'], assignedSubjectIds: ['sub_lab'], isActive: true },
  ];

  const teacherDirectory: TeacherDirectoryEntry[] = teachers.map((t) => ({
    id: t.id,
    employeeId: t.employeeId,
    name: t.name,
    departmentId: t.departmentId,
    designation: t.designation,
    isActive: t.isActive,
  }));

  const students: Student[] = [
    { id: 'stu_24CSE001', registerNumber: '24CSE001', rollNumber: '01', name: 'Aarav Krishnan (Demo)', email: 'aarav.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', uid: 'demo_stu_1', isActive: true },
    { id: 'stu_24CSE002', registerNumber: '24CSE002', rollNumber: '02', name: 'Ananya Subramanian (Demo)', email: 'ananya.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    { id: 'stu_24CSE003', registerNumber: '24CSE003', rollNumber: '03', name: 'Diya Raghavan (Demo)', email: 'diya.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    { id: 'stu_24CSE004', registerNumber: '24CSE004', rollNumber: '04', name: 'Karthik Venkatesh (Demo)', email: 'karthik.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', uid: 'demo_stu_4', isActive: true },
    { id: 'stu_24CSE005', registerNumber: '24CSE005', rollNumber: '05', name: 'Meera Sundaram (Demo)', email: 'meera.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    { id: 'stu_24CSE006', registerNumber: '24CSE006', rollNumber: '06', name: 'Nikhil Menon (Demo)', email: 'nikhil.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    { id: 'stu_24CSE007', registerNumber: '24CSE007', rollNumber: '07', name: 'Priya Dharshini (Demo)', email: 'priya.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
    { id: 'stu_24CSE008', registerNumber: '24CSE008', rollNumber: '08', name: 'Rohan Deshmukh (Demo)', email: 'rohan.demo@smartattend.edu', departmentId: 'dept_cse', classId: 'cls_cse2', sectionId: 'sec_cse2a', yearNumber: 2, semesterId: 'sem_3', isActive: true },
  ];

  const periodMapping = [
    { period: 1, sub: subjects[0], tch: teachers[0], type: 'regular' as const },
    { period: 2, sub: subjects[1], tch: teachers[1], type: 'regular' as const },
    { period: 3, sub: subjects[2], tch: teachers[2], type: 'regular' as const },
    { period: 4, sub: subjects[3], tch: teachers[3], type: 'regular' as const },
    { period: 5, sub: subjects[4], tch: teachers[4], type: 'regular' as const },
    { period: 6, sub: subjects[0], tch: teachers[0], type: 'regular' as const },
    { period: 7, sub: subjects[5], tch: teachers[5], type: 'lab' as const },
    { period: 8, sub: subjects[5], tch: teachers[5], type: 'lab' as const },
  ];

  const timetables: TimetableSlot[] = [];
  const assignments: TeacherAssignment[] = [];

  for (let day = 1; day <= 6; day += 1) {
    for (const pm of periodMapping) {
      const pInfo = periods[pm.period - 1];
      timetables.push({
        id: `tt_sec_cse2a_d${day}_p${pm.period}`,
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

      assignments.push({
        id: `asg_sec_cse2a_d${day}_p${pm.period}`,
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

  const sessions: AttendanceSession[] = [];
  const records: AttendanceRecord[] = [];
  const activeDay = dayOfWeek >= 1 && dayOfWeek <= 6 ? dayOfWeek : 1;

  if (activeDay >= 1) {
    // Yesterday's submitted sessions (creates multi-day trends + shortage case for stu_24CSE004)
    periodMapping.slice(0, 5).forEach((pm) => {
      const sessId = `${prevDateStr}_sec_cse2a_p${pm.period}`;
      let pCount = 0;
      let aCount = 0;
      students.forEach((stu, idx) => {
        const status: AttendanceStatus = idx === 3 || (idx === 6 && pm.period % 2 === 0) ? 'A' : 'P';
        if (status === 'P') pCount += 1;
        else aCount += 1;
        records.push({
          id: `${sessId}_${stu.id}`,
          sessionId: sessId,
          date: prevDateStr,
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
          remarks: status === 'A' ? 'Absent' : '',
          recordedByUid: pm.tch.uid || 'demo_admin',
          modifiedByUid: pm.tch.uid || 'demo_admin',
        });
      });
      sessions.push({
        id: sessId,
        date: prevDateStr,
        periodNumber: pm.period,
        subjectId: pm.sub.id,
        subjectCode: pm.sub.code,
        subjectName: pm.sub.name,
        teacherId: pm.tch.id,
        teacherName: pm.tch.name,
        classId: 'cls_cse2',
        sectionId: 'sec_cse2a',
        departmentId: 'dept_cse',
        submissionStatus: 'submitted',
        presentCount: pCount,
        absentCount: aCount,
        lateCount: 0,
        onDutyCount: 0,
        leaveCount: 0,
        totalStudents: students.length,
        submittedByUid: pm.tch.uid || 'demo_admin',
      });
    });

    // Today's sessions: P1 & P2 submitted, P3..P8 pending for instant teacher marking
    periodMapping.forEach((pm) => {
      const sessId = `${dateStr}_sec_cse2a_p${pm.period}`;
      const isSubmitted = pm.period <= 2;
      sessions.push({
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
        submissionStatus: isSubmitted ? 'submitted' : 'pending',
        presentCount: isSubmitted ? 7 : 0,
        absentCount: isSubmitted ? 1 : 0,
        lateCount: 0,
        onDutyCount: 0,
        leaveCount: 0,
        totalStudents: students.length,
        submittedByUid: isSubmitted ? pm.tch.uid || 'demo_admin' : '',
      });

      if (isSubmitted) {
        students.forEach((stu, idx) => {
          const status: AttendanceStatus = idx === (pm.period === 1 ? 3 : 6) ? 'A' : 'P';
          records.push({
            id: `${sessId}_${stu.id}`,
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
            recordedByUid: pm.tch.uid || 'demo_admin',
            modifiedByUid: pm.tch.uid || 'demo_admin',
          });
        });
      }
    });
  }

  const holidays: Holiday[] = [
    {
      id: 'hol_rep_2026',
      date: '2026-12-25',
      title: 'Winter Institutional Break',
      type: 'institutional',
      description: 'Institutional holiday — excluded from attendance calculations.',
    },
  ];

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'lv_demo_1',
      studentId: 'stu_24CSE004',
      studentUid: 'demo_stu_4',
      studentName: 'Karthik Venkatesh (Demo)',
      registerNumber: '24CSE004',
      sectionId: 'sec_cse2a',
      classId: 'cls_cse2',
      leaveType: 'medical',
      startDate: dateStr,
      endDate: dateStr,
      reason: 'Dental appointment — doctor note attached.',
      attachmentName: 'clinic_slip.pdf',
      status: 'pending',
    },
  ];

  const onDutyRequests: OnDutyRequest[] = [
    {
      id: 'od_demo_1',
      studentId: 'stu_24CSE001',
      studentUid: 'demo_stu_1',
      studentName: 'Aarav Krishnan (Demo)',
      registerNumber: '24CSE001',
      sectionId: 'sec_cse2a',
      classId: 'cls_cse2',
      category: 'technical_competition',
      eventTitle: 'National Coding Hackathon Finals',
      date: prevDateStr,
      reason: 'Representing CSE Department at inter-university finals.',
      status: 'approved',
      reviewNotes: 'Approved by HOD CSE',
    },
  ];

  const corrections: AttendanceCorrection[] = [
    {
      id: 'cor_demo_1',
      studentId: 'stu_24CSE004',
      studentUid: 'demo_stu_4',
      studentName: 'Karthik Venkatesh (Demo)',
      registerNumber: '24CSE004',
      sessionId: `${dateStr}_sec_cse2a_p1`,
      recordId: `${dateStr}_sec_cse2a_p1_stu_24CSE004`,
      date: dateStr,
      periodNumber: 1,
      subjectId: 'sub_math',
      subjectName: 'Discrete Mathematics',
      teacherId: 'tch_a',
      sectionId: 'sec_cse2a',
      currentStatus: 'A',
      requestedStatus: 'P',
      reason: 'Entered classroom 4 minutes after roll call while library registration completed.',
      status: 'pending',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif_demo_1',
      recipientUid: 'demo_stu_4',
      recipientRole: 'student',
      title: 'Attendance Threshold Advisory',
      message: `Your overall attendance is below ${settings.minAttendancePercent}%. Use the Attendance Calculator to plan recovery.`,
      category: 'shortage',
      linkPath: '/student/calculator',
      isRead: false,
    },
    {
      id: 'notif_demo_2',
      recipientUid: 'demo_tch_a',
      recipientRole: 'teacher',
      title: 'Pending Period 6 Register',
      message: 'Discrete Mathematics (Period 6) is scheduled today for II-CSE Section A.',
      category: 'reminder',
      linkPath: '/teacher/schedule',
      isRead: false,
    },
  ];

  const announcements: Announcement[] = [
    {
      id: 'ann_demo_1',
      title: 'Odd Semester Attendance Cutoff Policy',
      body: 'All students must maintain at least 75% attendance per course to remain eligible for semester examinations. Approved On-Duty requests count toward attended hours.',
      targetRole: 'all',
      priority: 'important',
      publishedByUid: 'demo_admin',
      publishedByName: 'Office of Academic Affairs',
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'log_demo_1',
      actorUid: 'demo_tch_a',
      actorEmail: 'arvind.demo@smartattend.edu',
      actorRole: 'teacher',
      action: 'submit_attendance',
      entityType: 'attendance_sessions',
      entityId: `${dateStr}_sec_cse2a_p1`,
      details: 'Discrete Mathematics Period 1 (8 students)',
    },
  ];

  return {
    settings,
    departments,
    academicYears,
    semesters,
    classes,
    sections,
    subjects,
    teachers,
    teacherDirectory,
    students,
    periods,
    timetables,
    assignments,
    holidays,
    sessions,
    records,
    leaveRequests,
    onDutyRequests,
    corrections,
    notifications,
    announcements,
    auditLogs,
    users: DEMO_USERS.map((u) => ({ ...u })),
  };
}
