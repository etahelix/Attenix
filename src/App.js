var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppIconLoadingScreen } from "./components/BrandAssets";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PortalLayout } from "./components/PortalLayout";
import { LoadingSkeleton } from "./components/UI";
import { AuthProvider, isEligibleAuthUser, useAuth } from "./contexts/AuthContext";
import { DataProvider, useData } from "./contexts/DataContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import {
  AccessDeniedPage,
  FeaturesPage,
  HelpSupportPage,
  LandingPage,
  MaintenancePage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage
} from "./pages/PublicPages";
import {
  ChangePasswordPage,
  ForgotPasswordPage,
  LoginPortalPage,
  ResetPasswordPage
} from "./pages/AuthPages";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import {
  AdminBulkImportPage,
  AdminStudentFormPage,
  AdminStudentListPage,
  AdminStudentProfilePage
} from "./pages/admin/AdminStudentsModule";
import {
  AdminAcademicsCrudPage,
  AdminTeacherAssignmentsPage,
  AdminTeacherFormPage,
  AdminTeacherListPage,
  AdminTeacherProfilePage
} from "./pages/admin/AdminTeachersAcademicsModule";
import {
  AdminHolidayPage,
  AdminPeriodConfigPage,
  AdminSubstitutionsPage,
  AdminTimetableViewPage
} from "./pages/admin/AdminTimetableModule";
import {
  AbsenteesPage,
  AttendanceOverviewPage,
  DayWiseAttendancePage,
  IndividualStudentAttendancePage,
  PendingSubmissionsPage,
  PeriodRangeAttendancePage,
  PeriodWiseAttendancePage,
  ShortageListPage,
  SubjectWiseAttendancePage
} from "./pages/shared/AttendanceViewsModule";
import {
  OverallAttendanceTablePage,
  TeacherAttendanceDirectoryPage,
  TeacherAttendanceTablePage
} from "./pages/shared/SrecAttendanceTables";
import {
  MarkAttendancePage,
  TeacherClassesPage,
  TeacherClassStudentsPage,
  TeacherDashboardPage,
  TeacherSchedulePage,
  TeacherSessionBucketsPage,
  TeacherSubjectsPage,
  TeacherSubstitutionsPage,
  TeacherTimetablePage
} from "./pages/teacher/TeacherPortalModule";
import {
  StudentAttendanceViewsPage,
  StudentCalculatorPage,
  StudentCalendarPage,
  StudentDashboardPage
} from "./pages/student/StudentPortalModule";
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
  ReportsPortalPage
} from "./pages/shared/WorkflowsReportsModule";
const ProtectedPortalRoute = /* @__PURE__ */ __name(({ allowedRoles, children }) => {
  const { authReady, authUser, profile, effectiveRole, isRealAdmin } = useAuth();
  const { settings } = useData();
  if (!authReady) {
    return /* @__PURE__ */ jsx(AppIconLoadingScreen, { subtitle: "Verifying Institutional Session..." });
  }
  const isAuthenticated = Boolean(authUser) && isEligibleAuthUser(authUser) && Boolean(profile);
  if (!isAuthenticated) {
    return /* @__PURE__ */ jsx(Navigate, { to: "/login", replace: true });
  }
  if (!profile?.isActive) {
    return /* @__PURE__ */ jsx(Navigate, { to: "/403", replace: true });
  }
  if (settings.maintenanceMode && !isRealAdmin) {
    return /* @__PURE__ */ jsx(Navigate, { to: "/maintenance", replace: true });
  }
  const role = effectiveRole || "student";
  if (!allowedRoles.includes(role)) {
    return /* @__PURE__ */ jsx(Navigate, { to: "/403", replace: true });
  }
  return /* @__PURE__ */ jsx(PortalLayout, { children });
}, "ProtectedPortalRoute");
const AuthRequiredStandalone = /* @__PURE__ */ __name(({ children }) => {
  const { authReady, authUser } = useAuth();
  if (!authReady) {
    return /* @__PURE__ */ jsx(AppIconLoadingScreen, { subtitle: "Verifying Institutional Session..." });
  }
  if (!authUser) {
    return /* @__PURE__ */ jsx(Navigate, { to: "/login", replace: true });
  }
  return /* @__PURE__ */ jsx(Fragment, { children });
}, "AuthRequiredStandalone");
function AppSplashGate({ children }) {
  const { authReady } = useAuth();
  const [bootSplash, setBootSplash] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBootSplash(false), 850);
    return () => clearTimeout(timer);
  }, []);
  if (bootSplash || !authReady) {
    return /* @__PURE__ */ jsx(AppIconLoadingScreen, { subtitle: !authReady ? "Restoring Institutional Session..." : "Starting A T T E N I X..." });
  }
  return children;
}
__name(AppSplashGate, "AppSplashGate");
function App() {
  return /* @__PURE__ */ jsx(ErrorBoundary, { children: /* @__PURE__ */ jsx(ThemeProvider, { children: /* @__PURE__ */ jsx(ToastProvider, { children: /* @__PURE__ */ jsx(AuthProvider, { children: /* @__PURE__ */ jsx(DataProvider, { children: /* @__PURE__ */ jsx(AppSplashGate, { children: /* @__PURE__ */ jsx(BrowserRouter, { children: /* @__PURE__ */ jsxs(Routes, { children: [
    /* @__PURE__ */ jsx(Route, { path: "/", element: /* @__PURE__ */ jsx(LandingPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/login", element: /* @__PURE__ */ jsx(LoginPortalPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/login/admin", element: /* @__PURE__ */ jsx(LoginPortalPage, { forcedRole: "admin" }) }),
    /* @__PURE__ */ jsx(Route, { path: "/login/teacher", element: /* @__PURE__ */ jsx(LoginPortalPage, { forcedRole: "teacher" }) }),
    /* @__PURE__ */ jsx(Route, { path: "/login/student", element: /* @__PURE__ */ jsx(LoginPortalPage, { forcedRole: "student" }) }),
    /* @__PURE__ */ jsx(Route, { path: "/forgot-password", element: /* @__PURE__ */ jsx(ForgotPasswordPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/reset-password", element: /* @__PURE__ */ jsx(ResetPasswordPage, {}) }),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/change-password",
        element: /* @__PURE__ */ jsx(AuthRequiredStandalone, { children: /* @__PURE__ */ jsx(ChangePasswordPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(Route, { path: "/features", element: /* @__PURE__ */ jsx(FeaturesPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/privacy", element: /* @__PURE__ */ jsx(PrivacyPolicyPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/terms", element: /* @__PURE__ */ jsx(TermsPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/help", element: /* @__PURE__ */ jsx(HelpSupportPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/403", element: /* @__PURE__ */ jsx(AccessDeniedPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/404", element: /* @__PURE__ */ jsx(NotFoundPage, {}) }),
    /* @__PURE__ */ jsx(Route, { path: "/maintenance", element: /* @__PURE__ */ jsx(MaintenancePage, {}) }),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/dashboard",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminDashboardPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/students",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminStudentListPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/students/add",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminStudentFormPage, { mode: "add" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/students/import",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminBulkImportPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/students/:id/edit",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminStudentFormPage, { mode: "edit" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/students/:id",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminStudentProfilePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/teachers",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTeacherListPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/teachers/add",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTeacherFormPage, { mode: "add" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/teachers/:id/edit",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTeacherFormPage, { mode: "edit" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/teachers/:id",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTeacherProfilePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/assignments",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTeacherAssignmentsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/departments",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "departments" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/classes",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "classes" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/sections",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "sections" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/subjects",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "subjects" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/academic-years",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "academic_years" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/semesters",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAcademicsCrudPage, { entity: "semesters" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/timetable",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTimetableViewPage, { editorMode: false }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/timetable/editor",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminTimetableViewPage, { editorMode: true }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/periods",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminPeriodConfigPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/holidays",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminHolidayPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/substitutions",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminSubstitutionsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AttendanceOverviewPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/period",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(PeriodWiseAttendancePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/daily",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(DayWiseAttendancePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/subject",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(SubjectWiseAttendancePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/monthly",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(PeriodRangeAttendancePage, { portal: "admin", mode: "monthly" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/semester",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(PeriodRangeAttendancePage, { portal: "admin", mode: "semester" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/student/:id",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(IndividualStudentAttendancePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/absentees",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AbsenteesPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/shortage",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(ShortageListPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/pending",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(PendingSubmissionsPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/teachers",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(TeacherAttendanceDirectoryPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/teacher/:teacherId",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(TeacherAttendanceTablePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/attendance/overall",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(OverallAttendanceTablePage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/corrections",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(CorrectionsPortalPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/leave",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(LeavePortalPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/on-duty",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(OnDutyPortalPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/reports",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(ReportsPortalPage, { portal: "admin", mode: "dashboard" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/reports/generate",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(ReportsPortalPage, { portal: "admin", mode: "generate" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/reports/history",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(ReportsPortalPage, { portal: "admin", mode: "history" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/notifications",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(NotificationsPortalPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/announcements",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AnnouncementsPortalPage, { portal: "admin" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/users",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminUsersPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/permissions",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminPermissionsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/audit-logs",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminAuditLogsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/backups",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminBackupsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/settings",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(AdminSettingsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/admin/profile",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["admin"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "admin", section: "profile" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/dashboard",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherDashboardPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/schedule",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSchedulePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/timetable",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherTimetablePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/subjects",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSubjectsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/classes",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherClassesPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/classes/:id/students",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherClassStudentsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/mark",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(MarkAttendancePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/mark/:sessionId",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(MarkAttendancePage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/current",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherAttendanceTablePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/upcoming",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSessionBucketsPage, { mode: "upcoming" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/drafts",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSessionBucketsPage, { mode: "drafts" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/submitted",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSessionBucketsPage, { mode: "submitted" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/pending",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(PendingSubmissionsPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/period",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(PeriodWiseAttendancePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/daily",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(DayWiseAttendancePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/subject",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(SubjectWiseAttendancePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/monthly",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(PeriodRangeAttendancePage, { portal: "teacher", mode: "monthly" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/students/:id/attendance",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(IndividualStudentAttendancePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/shortage",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(ShortageListPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/absentees",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(AbsenteesPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/register",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherAttendanceTablePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/attendance/overall",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(OverallAttendanceTablePage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/corrections",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(CorrectionsPortalPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/leave",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(LeavePortalPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/on-duty",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(OnDutyPortalPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/substitutions",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(TeacherSubstitutionsPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/reports",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(ReportsPortalPage, { portal: "teacher", mode: "generate" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/notifications",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(NotificationsPortalPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/announcements",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(AnnouncementsPortalPage, { portal: "teacher" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/profile",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "teacher", section: "profile" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/settings",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "teacher", section: "settings" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/teacher/help",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["teacher"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "teacher", section: "help" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/dashboard",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentDashboardPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/today",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "today" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/period",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "period" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/daily",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "daily" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/subject",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "subject" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/subjects/:id",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "subjectDetail" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/monthly",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "monthly" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/semester",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "semester" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/attendance/history",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "history" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/calendar",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentCalendarPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/calculator",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentCalculatorPage, {}) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/shortage",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "shortage" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/schedule",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "schedule" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/timetable",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "timetable" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/subjects",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "subjects" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/teachers",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(StudentAttendanceViewsPage, { view: "teachers" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/leave/apply",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(LeavePortalPage, { portal: "student", mode: "apply" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/leave/history",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(LeavePortalPage, { portal: "student", mode: "history" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/on-duty/apply",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(OnDutyPortalPage, { portal: "student", mode: "apply" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/on-duty/history",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(OnDutyPortalPage, { portal: "student", mode: "history" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/corrections/new",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(CorrectionsPortalPage, { portal: "student", mode: "new" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/corrections",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(CorrectionsPortalPage, { portal: "student", mode: "list" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/reports",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(ReportsPortalPage, { portal: "student", mode: "generate" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/notifications",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(NotificationsPortalPage, { portal: "student" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/announcements",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(AnnouncementsPortalPage, { portal: "student" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/profile",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "student", section: "profile" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/settings",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "student", section: "settings" }) })
      }
    ),
    /* @__PURE__ */ jsx(
      Route,
      {
        path: "/student/help",
        element: /* @__PURE__ */ jsx(ProtectedPortalRoute, { allowedRoles: ["student"], children: /* @__PURE__ */ jsx(ProfileSettingsHelpPage, { portal: "student", section: "help" }) })
      }
    ),
    /* @__PURE__ */ jsx(Route, { path: "*", element: /* @__PURE__ */ jsx(NotFoundPage, {}) })
  ] }) }) }) }) }) }) }) });
}
__name(App, "App");
export {
  App as default
};
