/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalLayout } from './components/PortalLayout';
import { LoadingSkeleton } from './components/UI';
import { AuthProvider, isEligibleAuthUser, useAuth } from './contexts/AuthContext';
import { DataProvider, useData } from './contexts/DataContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import type { UserRole } from './types/domain';

import {
  AccessDeniedPage,
  FeaturesPage,
  HelpSupportPage,
  LandingPage,
  MaintenancePage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/PublicPages';
import {
  ChangePasswordPage,
  ForgotPasswordPage,
  LoginPortalPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import {
  AdminBulkImportPage,
  AdminStudentFormPage,
  AdminStudentListPage,
  AdminStudentProfilePage,
} from './pages/admin/AdminStudentsModule';
import {
  AdminAcademicsCrudPage,
  AdminTeacherAssignmentsPage,
  AdminTeacherFormPage,
  AdminTeacherListPage,
  AdminTeacherProfilePage,
} from './pages/admin/AdminTeachersAcademicsModule';
import {
  AdminHolidayPage,
  AdminPeriodConfigPage,
  AdminSubstitutionsPage,
  AdminTimetableViewPage,
} from './pages/admin/AdminTimetableModule';
import {
  AbsenteesPage,
  AttendanceOverviewPage,
  DayWiseAttendancePage,
  IndividualStudentAttendancePage,
  PendingSubmissionsPage,
  PeriodRangeAttendancePage,
  PeriodWiseAttendancePage,
  ShortageListPage,
  SubjectWiseAttendancePage,
} from './pages/shared/AttendanceViewsModule';
import {
  OverallAttendanceTablePage,
  TeacherAttendanceDirectoryPage,
  TeacherAttendanceTablePage,
} from './pages/shared/SrecAttendanceTables';
import {
  MarkAttendancePage,
  TeacherClassesPage,
  TeacherClassStudentsPage,
  TeacherDashboardPage,
  TeacherSchedulePage,
  TeacherSessionBucketsPage,
  TeacherSubjectsPage,
  TeacherSubstitutionsPage,
  TeacherTimetablePage,
} from './pages/teacher/TeacherPortalModule';
import {
  StudentAttendanceViewsPage,
  StudentCalculatorPage,
  StudentCalendarPage,
  StudentDashboardPage,
} from './pages/student/StudentPortalModule';
import {
  AdminAuditLogsPage,
  AdminBackupsPage,
  AdminPermissionsPage,
  AdminSettingsPage,
  AdminUsersPage,
  AnnouncementsPortalPage,
  CorrectionsPortalPage,
  LeavePortalPage,
  NotificationsPortalPage,
  OnDutyPortalPage,
  ProfileSettingsHelpPage,
  ReportsPortalPage,
} from './pages/shared/WorkflowsReportsModule';

const ProtectedPortalRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { authReady, authUser, profile, effectiveRole, isRealAdmin } = useAuth();
  const { settings } = useData();

  if (!authReady) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  const isAuthenticated =
    Boolean(authUser) && isEligibleAuthUser(authUser) && Boolean(profile);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!profile?.isActive) {
    return <Navigate to="/403" replace />;
  }

  if (settings.maintenanceMode && !isRealAdmin) {
    return <Navigate to="/maintenance" replace />;
  }

  const role = effectiveRole || 'student';
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/403" replace />;
  }

  return <PortalLayout>{children}</PortalLayout>;
};

const AuthRequiredStandalone: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authReady, authUser } = useAuth();
  if (!authReady) {
    return (
      <div className="p-8 max-w-xl mx-auto">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (!authUser) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <DataProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public and Authentication Pages (1-14) */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPortalPage />} />
                  <Route path="/login/admin" element={<LoginPortalPage forcedRole="admin" />} />
                  <Route path="/login/teacher" element={<LoginPortalPage forcedRole="teacher" />} />
                  <Route path="/login/student" element={<LoginPortalPage forcedRole="student" />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route
                    path="/change-password"
                    element={
                      <AuthRequiredStandalone>
                        <ChangePasswordPage />
                      </AuthRequiredStandalone>
                    }
                  />
                  <Route path="/features" element={<FeaturesPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/help" element={<HelpSupportPage />} />
                  <Route path="/403" element={<AccessDeniedPage />} />
                  <Route path="/404" element={<NotFoundPage />} />
                  <Route path="/maintenance" element={<MaintenancePage />} />

                  {/* Administrator Pages (15-60) */}
                  <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminDashboardPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/students"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminStudentListPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/students/add"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminStudentFormPage mode="add" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/students/import"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminBulkImportPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/students/:id/edit"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminStudentFormPage mode="edit" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/students/:id"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminStudentProfilePage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/teachers"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTeacherListPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/teachers/add"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTeacherFormPage mode="add" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/teachers/:id/edit"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTeacherFormPage mode="edit" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/teachers/:id"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTeacherProfilePage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/assignments"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTeacherAssignmentsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/departments"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="departments" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/classes"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="classes" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/sections"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="sections" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/subjects"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="subjects" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/academic-years"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="academic_years" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/semesters"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAcademicsCrudPage entity="semesters" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/timetable"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTimetableViewPage editorMode={false} />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/timetable/editor"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminTimetableViewPage editorMode={true} />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/periods"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminPeriodConfigPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/holidays"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminHolidayPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/substitutions"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminSubstitutionsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AttendanceOverviewPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/period"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <PeriodWiseAttendancePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/daily"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <DayWiseAttendancePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/subject"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <SubjectWiseAttendancePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/monthly"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <PeriodRangeAttendancePage portal="admin" mode="monthly" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/semester"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <PeriodRangeAttendancePage portal="admin" mode="semester" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/student/:id"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <IndividualStudentAttendancePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/absentees"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AbsenteesPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/shortage"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <ShortageListPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/pending"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <PendingSubmissionsPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/teachers"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <TeacherAttendanceDirectoryPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/teacher/:teacherId"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <TeacherAttendanceTablePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance/overall"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <OverallAttendanceTablePage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/corrections"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <CorrectionsPortalPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/leave"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <LeavePortalPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/on-duty"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <OnDutyPortalPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <ReportsPortalPage portal="admin" mode="dashboard" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/reports/generate"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <ReportsPortalPage portal="admin" mode="generate" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/reports/history"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <ReportsPortalPage portal="admin" mode="history" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/notifications"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <NotificationsPortalPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/announcements"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AnnouncementsPortalPage portal="admin" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminUsersPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/permissions"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminPermissionsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/audit-logs"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminAuditLogsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/backups"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminBackupsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/settings"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <AdminSettingsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/admin/profile"
                    element={
                      <ProtectedPortalRoute allowedRoles={['admin']}>
                        <ProfileSettingsHelpPage portal="admin" section="profile" />
                      </ProtectedPortalRoute>
                    }
                  />

                  {/* Teacher Pages (61-89) */}
                  <Route
                    path="/teacher/dashboard"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherDashboardPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/schedule"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSchedulePage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/timetable"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherTimetablePage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/subjects"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSubjectsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/classes"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherClassesPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/classes/:id/students"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherClassStudentsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/mark/:sessionId"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <MarkAttendancePage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/current"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherAttendanceTablePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/upcoming"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSessionBucketsPage mode="upcoming" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/drafts"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSessionBucketsPage mode="drafts" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/submitted"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSessionBucketsPage mode="submitted" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/pending"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <PendingSubmissionsPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/period"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <PeriodWiseAttendancePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/daily"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <DayWiseAttendancePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/subject"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <SubjectWiseAttendancePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/monthly"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <PeriodRangeAttendancePage portal="teacher" mode="monthly" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/students/:id/attendance"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <IndividualStudentAttendancePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/shortage"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <ShortageListPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/absentees"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <AbsenteesPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/register"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherAttendanceTablePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/attendance/overall"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <OverallAttendanceTablePage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/corrections"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <CorrectionsPortalPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/leave"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <LeavePortalPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/on-duty"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <OnDutyPortalPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/substitutions"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <TeacherSubstitutionsPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/reports"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <ReportsPortalPage portal="teacher" mode="generate" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/notifications"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <NotificationsPortalPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/announcements"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <AnnouncementsPortalPage portal="teacher" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/profile"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <ProfileSettingsHelpPage portal="teacher" section="profile" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/settings"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <ProfileSettingsHelpPage portal="teacher" section="settings" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/teacher/help"
                    element={
                      <ProtectedPortalRoute allowedRoles={['teacher']}>
                        <ProfileSettingsHelpPage portal="teacher" section="help" />
                      </ProtectedPortalRoute>
                    }
                  />

                  {/* Student Pages (90-117) */}
                  <Route
                    path="/student/dashboard"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentDashboardPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/today"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="today" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/period"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="period" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/daily"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="daily" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/subject"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="subject" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/subjects/:id"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="subjectDetail" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/monthly"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="monthly" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/semester"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="semester" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/attendance/history"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="history" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/calendar"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentCalendarPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/calculator"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentCalculatorPage />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/shortage"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="shortage" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/schedule"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="schedule" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/timetable"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="timetable" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/subjects"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="subjects" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/teachers"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <StudentAttendanceViewsPage view="teachers" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/leave/apply"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <LeavePortalPage portal="student" mode="apply" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/leave/history"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <LeavePortalPage portal="student" mode="history" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/on-duty/apply"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <OnDutyPortalPage portal="student" mode="apply" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/on-duty/history"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <OnDutyPortalPage portal="student" mode="history" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/corrections/new"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <CorrectionsPortalPage portal="student" mode="new" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/corrections"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <CorrectionsPortalPage portal="student" mode="list" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/reports"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <ReportsPortalPage portal="student" mode="generate" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/notifications"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <NotificationsPortalPage portal="student" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/announcements"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <AnnouncementsPortalPage portal="student" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/profile"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <ProfileSettingsHelpPage portal="student" section="profile" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/settings"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <ProfileSettingsHelpPage portal="student" section="settings" />
                      </ProtectedPortalRoute>
                    }
                  />
                  <Route
                    path="/student/help"
                    element={
                      <ProtectedPortalRoute allowedRoles={['student']}>
                        <ProfileSettingsHelpPage portal="student" section="help" />
                      </ProtectedPortalRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </BrowserRouter>
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
