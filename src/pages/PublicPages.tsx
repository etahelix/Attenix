import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Shield,
  Users,
  Wrench,
} from 'lucide-react';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAComponents';

const PublicTopBar: React.FC = () => (
  <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 sticky top-0 z-30">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
      <Link
        to="/"
        className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0F294A] dark:text-white whitespace-nowrap shrink-0"
      >
        <img
          src="/src/assets/images/institution_emblem_1797396224220.jpg"
          alt="Institution Crest"
          className="w-8 h-8 rounded object-cover"
          referrerPolicy="no-referrer"
        />
        <span>SmartAttend</span>
      </Link>

      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
        <a href="/#features" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap shrink-0">
          Features
        </a>
        <a href="/#portals" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap shrink-0">
          Role Portals
        </a>
        <Link to="/help" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap shrink-0">
          Help
        </Link>
        <Link to="/privacy" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap shrink-0">
          Privacy
        </Link>
      </nav>

      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/login"
          className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#173B69] transition-colors whitespace-nowrap shrink-0"
        >
          Portal Sign In
        </Link>
      </div>
    </div>
  </header>
);

const PublicFooter: React.FC = () => (
  <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      <div>
        <p className="font-display font-semibold text-slate-900 dark:text-white">SmartAttend</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Every Student. Every Period. Every Day. · Institutional Attendance Platform
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
        <Link to="/login/admin" className="hover:text-slate-900 dark:hover:text-white">
          Administrator Login
        </Link>
        <Link to="/login/teacher" className="hover:text-slate-900 dark:hover:text-white">
          Teacher Login
        </Link>
        <Link to="/login/student" className="hover:text-slate-900 dark:hover:text-white">
          Student Login
        </Link>
        <Link to="/help" className="hover:text-slate-900 dark:hover:text-white">
          Help & Support
        </Link>
        <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
          Privacy Policy
        </Link>
        <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">
          Terms of Use
        </Link>
      </div>
    </div>
  </footer>
);

export const LandingPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#0F294A] dark:text-blue-400 tracking-wide">
              Novus Academia · Institutional Attendance Management
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Every Student. Every Period. Every Day.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              SmartAttend unifies automatic timetable scheduling, independent period-wise faculty attendance marking, day-wise consolidated registers, and transparent student analytics in a single secure institutional database.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/login/teacher"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] transition-colors whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                Teacher Login
              </Link>
              <Link
                to="/login/student"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4" />
                Student Login
              </Link>
              <Link
                to="/login/admin"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Shield className="w-4 h-4" />
                Administrator Login
              </Link>
              <PWAInstallButton />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src="/src/assets/images/hero_campus_hall_1797396225598.jpg"
                alt="Novus Academia campus courtyard"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Role Portals */}
      <section id="portals" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Dedicated Institutional Role Portals
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every account is provisioned and verified by the institution. Role permissions are enforced at the database layer.
          </p>

          <div className="mt-8 grid md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">01. Subject Teacher Portal</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Automatically detects the active period in Asia/Kolkata time, loads the enrolled roster, supports mobile-friendly marking and drafts, and commits transactions to the central register.
                </p>
              </div>
              <Link
                to="/login/teacher"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
              >
                Open Teacher Sign In <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">02. Student Portal</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Track period-by-period attendance, subject percentages, monthly calendar logs, interactive 75% target calculator, and submit leave, on-duty, or correction requests.
                </p>
              </div>
              <Link
                to="/login/student"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
              >
                Open Student Sign In <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">03. Administrator Console</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Import existing student lists from Excel, CSV, Word, or PDF tables, manage teacher assignments, edit weekly timetables with conflict prevention, and export official reports.
                </p>
              </div>
              <Link
                to="/login/admin"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
              >
                Open Admin Sign In <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Core Academic Capabilities
        </h2>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <ClipboardCheck className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Independent Period Marking</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Each subject teacher submits their assigned period independently without overwriting other periods.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <Calendar className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Conflict-Free Timetables</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Visual Monday–Saturday 8-period editor prevents double-booking faculty across sections.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <FileSpreadsheet className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Multi-Format Roster Import</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Parse Excel, CSV, Word, and PDF student lists with column mapping and duplicate checks.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <CheckCircle2 className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Official PDF & Excel Exports</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Generate signed institutional reports for daily, monthly, subject, and shortage registers.
            </p>
          </div>
        </div>
      </section>
    </main>
    <PublicFooter />
    <OfflineIndicator />
  </div>
);

export const PrivacyPolicyPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        SmartAttend processes institutional academic records strictly for verified administrators, faculty members, and enrolled students. Student attendance records, register numbers, and academic profiles are never exposed on public routes or shared caches.
      </p>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Data Isolation & Access Control</h2>
          <p className="mt-1">
            Students may only view their own attendance records, leave requests, and on-duty history. Teachers may only access classes and periods explicitly assigned to them or authorized via official substitute assignments.
          </p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">2. Auditability & Retention</h2>
          <p className="mt-1">
            All attendance submissions, corrections, and administrative modifications are recorded in an immutable institutional audit log preserving original status values and timestamps.
          </p>
        </section>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Terms and Conditions</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        Use of SmartAttend is restricted to authorized institutional personnel and students. Unauthorized account sharing, proxy attendance marking, or automated scraping is prohibited and logged.
      </p>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Institutional Account Provisioning</h2>
          <p className="mt-1">
            Only authorized institutional administrators may create student and faculty accounts or assign timetable permissions.
          </p>
        </section>
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-white">2. Attendance Calculation Policy</h2>
          <p className="mt-1">
            Attendance percentages are computed strictly from conducted eligible periods excluding institutional holidays, free periods, and cancelled sessions.
          </p>
        </section>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const HelpSupportPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Help and Support</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Guidance for Administrators, Subject Teachers, and Students using SmartAttend.
      </p>
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">For Subject Teachers</h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Sign in before your period begins. Your current period appears automatically at the top of the Teacher Dashboard. Mark Present (P), Absent (A), Late (L), On Duty (OD), or Leave (LV), save drafts if needed, and submit to lock the session into the day-wise register.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">For Students</h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Sign in with your institutional account to review period-wise logs, subject percentages, and use the Attendance Calculator. To request corrections or apply for Leave / On-Duty, open the corresponding sidebar page.
          </p>
        </div>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const AccessDeniedPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
      <p className="font-mono text-sm font-semibold text-red-600">HTTP 403</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Access Denied</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Your institutional account does not have permission to view this resource.
      </p>
      <Link
        to="/login"
        className="mt-6 inline-block rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]"
      >
        Return to Portal
      </Link>
    </div>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
      <p className="font-mono text-sm font-semibold text-slate-500">HTTP 404</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The requested SmartAttend route could not be located.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]"
      >
        Back to SmartAttend
      </Link>
    </div>
  </div>
);

export const MaintenancePage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
      <Wrench className="w-8 h-8 text-[#0F294A] dark:text-blue-400 mx-auto" />
      <h1 className="mt-3 font-display text-2xl font-bold">Scheduled Maintenance</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        SmartAttend is undergoing scheduled institutional maintenance. Please check back shortly.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2 text-sm font-medium"
      >
        Return Home
      </Link>
    </div>
  </div>
);
