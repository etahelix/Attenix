import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  Lock,
  Menu,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAComponents';
import {
  EtaHelixLogo,
  SnrTrustLogo,
  SrecCampusPhoto,
  SrecLogo,
} from '../components/BrandAssets';

const PublicTopBar: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur sticky top-0 z-30 w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        <Link
          to="/"
          className="flex flex-col font-display text-sm sm:text-lg font-bold tracking-tight text-[#0F294A] dark:text-white min-w-0 flex-1"
        >
          <span className="tracking-[0.18em] sm:tracking-[0.22em] font-extrabold text-[#0F294A] dark:text-white leading-none truncate">
            A T T E N I X
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-none truncate">
            Eta Helix · Sri Ramakrishna Engineering College (SREC)
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 shrink-0">
          <Link to="/" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Home
          </Link>
          <Link to="/features" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Features
          </Link>
          <a href="/#portals" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Role Portals
          </a>
          <Link to="/privacy" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Terms
          </Link>
          <Link to="/help" className="hover:text-[#0F294A] dark:hover:text-white whitespace-nowrap">
            Help
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/login"
            className="rounded-lg bg-[#0F294A] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#173B69] transition-colors whitespace-nowrap shrink-0"
          >
            Portal Sign In
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 grid grid-cols-2 gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
          <Link to="/" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Home
          </Link>
          <Link to="/features" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Features
          </Link>
          <a href="/#portals" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Role Portals
          </a>
          <Link to="/privacy" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Privacy Policy
          </Link>
          <Link to="/terms" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Terms of Use
          </Link>
          <Link to="/help" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
            Help &amp; Support
          </Link>
        </nav>
      )}
    </header>
  );
};

const PublicFooter: React.FC = () => (
  <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 sm:py-12 w-full">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <EtaHelixLogo className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0" />
          <SrecLogo className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0" />
          <SnrTrustLogo className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0 hidden sm:block" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm sm:text-base font-bold tracking-[0.12em] sm:tracking-[0.16em] text-slate-900 dark:text-white break-words">
            A T T E N I X · Powered by Eta Helix
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 break-words">
            Built by Eta Helix for Sri Ramakrishna Engineering College (SREC), Coimbatore
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-slate-600 dark:text-slate-400">
        <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
          Home
        </Link>
        <Link to="/features" className="hover:text-slate-900 dark:hover:text-white">
          Features
        </Link>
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
          Help &amp; Support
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
  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 min-w-0 w-full">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 min-w-0 flex flex-col justify-center animate-fade-up">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 mb-5">
              <EtaHelixLogo className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white object-contain p-1.5 shadow-sm animate-float-slow shrink-0" />
              <SrecLogo className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white object-contain p-1.5 shadow-sm shrink-0" />
              <SnrTrustLogo className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1.5 shadow-sm shrink-0" />
            </div>
            <p className="text-[11px] sm:text-xs font-bold text-[#0F294A] dark:text-blue-400 tracking-[0.16em] sm:tracking-[0.22em] uppercase break-words">
              A T T E N I X · Sri Ramakrishna Engineering College (SREC)
            </p>
            <h1 className="mt-3 font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight break-words">
              Every Student. Every Period. Every Day.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Built by Eta Helix for Sri Ramakrishna Engineering College (SREC) institutions — unifying period-wise faculty attendance registers, consolidated class matrices, and verified student portal analytics in real time.
            </p>
            <div className="mt-6 sm:mt-7 grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <Link
                to="/login/teacher"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-white hover:bg-[#173B69] transition-all hover:-translate-y-0.5 whitespace-nowrap"
              >
                <Users className="w-4 h-4 shrink-0" />
                Teacher Login
              </Link>
              <Link
                to="/login/student"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all hover:-translate-y-0.5 whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                Student Login
              </Link>
              <Link
                to="/login/admin"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all hover:-translate-y-0.5 whitespace-nowrap"
              >
                <Shield className="w-4 h-4 shrink-0" />
                Administrator Login
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F294A] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                Explore Features
              </Link>
              <PWAInstallButton />
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0 animate-scale-in animate-delay-1">
            <div className="h-full min-h-[220px] sm:min-h-[320px] rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 relative shadow-md">
              <SrecCampusPhoto className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]" />
            </div>
          </div>
        </div>
      </section>

      {/* Role Portals */}
      <section id="portals" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up">
            Dedicated Institutional Role Portals
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl animate-fade-up animate-delay-1">
            Role permissions are strictly enforced at the Supabase PostgreSQL Row Level Security (RLS) layer.
          </p>

          <div className="mt-8 grid md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-card-hover">
              <div>
                <h3 className="font-display text-lg font-semibold">01. Subject Teacher Portal</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Automatically detects the active period in Asia/Kolkata time, loads the enrolled SREC roster, supports compact dark-filled P / A / OD / Sus marking, and commits directly to Supabase.
                </p>
              </div>
              <Link
                to="/login/teacher"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
              >
                Open Teacher Sign In <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-delay-1 animate-card-hover">
              <div>
                <h3 className="font-display text-lg font-semibold">02. Student Portal (@srec.ac.in)</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Authenticate securely with your official @srec.ac.in Google account to view period-by-period attendance, subject percentages, 75% calculator, and submit leave or OD requests.
                </p>
              </div>
              <Link
                to="/login/student"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
              >
                Open Student Sign In <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-fade-up animate-delay-2 animate-card-hover">
              <div>
                <h3 className="font-display text-lg font-semibold">03. Administrator Console</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Protected by Administrator Email/Password and Master Key. Create teacher login credentials, manage SREC timetables, inspect overall registers, and export reports by roll number.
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

      {/* Features Summary */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up">
              Core Academic Capabilities
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Complete workflow coverage for SREC Department of EEE II Year A &amp; B and campus-wide expansion.
            </p>
          </div>
          <Link
            to="/features"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F294A] dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            View All Features Page <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-card-hover">
            <ClipboardCheck className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Compact P / A / OD / Sus Grid</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Thick-bordered Excel-style register with high-contrast dark fills for Present, Absent, On Duty, and Suspended statuses.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1 animate-card-hover">
            <Calendar className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Conflict-Free SREC Timetables</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              8-period Mon–Fri SREC schedule matrix assigning each teacher their exact periods and sections automatically.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-2 animate-card-hover">
            <FileSpreadsheet className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Multi-Format Roster Import</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Parse Excel, CSV, Word, and PDF student lists with column mapping and duplicate verification.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-3 animate-card-hover">
            <CheckCircle2 className="w-5 h-5 text-[#0F294A] dark:text-blue-400" />
            <h3 className="mt-3 text-sm font-semibold">Roll Number PDF &amp; Excel Exports</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Look up any student by Roll Number (e.g. 71812503001 or 2503132) and export official PDF, Excel, or CSV reports.
            </p>
          </div>
        </div>
      </section>

      {/* All Platform Pages Directory */}
      <section id="pages" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white animate-fade-up">
            All A T T E N I X Pages &amp; Documentation
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Quick access to every public module, policy, guide, and role login portal.
          </p>
          <div className="mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Features & Capabilities Page', desc: 'Explore attendance registers, timetables, roll-number downloads, and Supabase sync.', to: '/features', icon: Sparkles },
              { title: 'Privacy Policy Page', desc: 'Review institutional RLS isolation, @srec.ac.in student auth, and audit log retention.', to: '/privacy', icon: Lock },
              { title: 'Terms & Conditions Page', desc: 'Institutional usage rules, account provisioning, and 75% attendance computation policy.', to: '/terms', icon: FileText },
              { title: 'Help & Support Center', desc: 'Operational walkthroughs for Admins, Subject Teachers, and Students.', to: '/help', icon: HelpCircle },
              { title: 'Teacher Login Portal', desc: 'Faculty sign-in using Admin-provisioned username or @srec.ac.in email & password.', to: '/login/teacher', icon: Users },
              { title: 'Student Login Portal', desc: 'Direct @srec.ac.in Google Workspace sign-in for SREC students.', to: '/login/student', icon: GraduationCap },
              { title: 'Administrator Login Console', desc: 'Protected Email/Password & Master Key access for institution coordinators.', to: '/login/admin', icon: ShieldCheck },
              { title: 'Portal Role Switcher', desc: 'Unified sign-in hub for choosing Student, Teacher, or Admin access.', to: '/login', icon: BookOpen },
              { title: 'Password Recovery Page', desc: 'Reset teacher or administrator credentials via Supabase email recovery.', to: '/forgot-password', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-3.5 animate-card-hover"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#0F294A]/10 dark:bg-blue-500/10 text-[#0F294A] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Embedded Privacy Policy & Help Highlights */}
      <section id="privacy" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-fade-up animate-card-hover">
            <div className="flex items-center gap-2.5 text-[#0F294A] dark:text-blue-400">
              <Lock className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Privacy Policy &amp; Data Isolation
              </h2>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A T T E N I X enforces strict PostgreSQL Row Level Security across all 31 Supabase tables. Students sign in exclusively with <span className="font-mono">@srec.ac.in</span> Google accounts and view only their own records; faculty access only assigned sections and periods; administrators require credentials plus Master Key verification.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/privacy"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
              >
                Read Full Privacy Policy <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/terms"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Terms of Use
              </Link>
            </div>
          </div>

          <div id="help" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-fade-up animate-delay-1 animate-card-hover">
            <div className="flex items-center gap-2.5 text-[#0F294A] dark:text-blue-400">
              <HelpCircle className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Help, Onboarding &amp; Support
              </h2>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Need help setting up faculty credentials, importing SREC class sheets, downloading a student&apos;s period-wise register by Roll Number, or configuring Supabase? Visit our dedicated Help Center for step-by-step guides.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/help"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
              >
                Open Help Center <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Explore All Features
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
    <PublicFooter />
    <OfflineIndicator />
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10 animate-page-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6 sm:pb-8">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.2em] text-[#0F294A] dark:text-blue-400 uppercase">
            A T T E N I X · Platform Capabilities
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold">
            Complete Features for Sri Ramakrishna Engineering College (SREC)
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Built by Eta Helix for SREC institutions to streamline period-wise marking, teacher registers, roll-number student reporting, and 75% eligibility tracking.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <EtaHelixLogo className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1" />
          <SrecLogo className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1" />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          {
            title: 'Excel-Style Period Marking Grid',
            desc: 'Thick-bordered, compact high-contrast marking sheet supporting Present (P), Absent (A), On Duty (OD), and Suspended (Sus) with dark solid cell fills.',
          },
          {
            title: 'Separate Teacher Attendance Pages',
            desc: 'Each SREC faculty member gets a dedicated period register showing only their assigned classes, subjects, and periods from the official timetable.',
          },
          {
            title: 'Overall Consolidated Register',
            desc: 'Live section-wide overall matrix summing conducted periods, attended counts, percentage eligibility, and shortage alerts.',
          },
          {
            title: 'Download Any Student by Roll Number',
            desc: 'Enter any student roll number in Reports to preview subject-wise and period-wise history and export official PDF, Excel, CSV, or print sheets.',
          },
          {
            title: 'Strict Role Authentication',
            desc: 'Students authenticate exclusively with @srec.ac.in Google accounts; Teachers sign in with Admin-provisioned credentials; Admins authenticate with Email/Password + Master Key.',
          },
          {
            title: '75% Eligibility & Recovery Calculator',
            desc: 'Interactive student calculator computing safe skip margins or exact consecutive periods needed to recover above institutional thresholds.',
          },
        ].map((feat, idx) => (
          <div
            key={feat.title}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-fade-up animate-card-hover"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <h2 className="font-display text-base font-bold text-[#0F294A] dark:text-white">
              {feat.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {feat.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold">Ready to access your SREC portal?</h3>
          <p className="text-xs text-slate-500 mt-1">Choose Teacher, Student (@srec.ac.in), or Administrator sign in.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/login" className="rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]">
            Go to Portal Sign In
          </Link>
          <Link to="/privacy" className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium">
            Privacy Policy
          </Link>
        </div>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const PrivacyPolicyPage: React.FC = () => (
  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <SrecLogo className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.2em] text-[#0F294A] dark:text-blue-400 uppercase">
            A T T E N I X · Privacy &amp; Governance
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Privacy Policy</h1>
        </div>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        A T T E N I X (built by Eta Helix for Sri Ramakrishna Engineering College) processes institutional academic records strictly for verified administrators, faculty members, and enrolled students. Student attendance records, roll numbers, and academic profiles are never exposed on public routes or shared caches.
      </p>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up">
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Data Isolation &amp; Supabase Row Level Security (RLS)</h2>
          <p className="mt-1">
            Students sign in exclusively with verified <span className="font-mono">@srec.ac.in</span> Google accounts and may only view their own attendance records, leave requests, and on-duty history. Teachers access only classes and periods explicitly assigned to them or authorized via official substitute assignments.
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1">
          <h2 className="font-semibold text-slate-900 dark:text-white">2. Administrator &amp; Master Key Protection</h2>
          <p className="mt-1">
            Administrative access is protected by dedicated email/password authentication and optional Master Key verification without public Google auto-provisioning. All attendance submissions, corrections, and administrative modifications are recorded in an append-only institutional audit log.
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-2">
          <h2 className="font-semibold text-slate-900 dark:text-white">3. Retention &amp; Official Institutional Exports</h2>
          <p className="mt-1">
            Attendance registers and Roll Number PDF/Excel exports are logged under institutional audit trails so SREC Department of EEE coordinators can verify semester compliance accurately.
          </p>
        </section>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter">
      <h1 className="font-display text-2xl sm:text-3xl font-bold">Terms and Conditions</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        Use of A T T E N I X is restricted to authorized Sri Ramakrishna Engineering College (SREC) personnel and enrolled students. Unauthorized account sharing, proxy attendance marking, or automated scraping is prohibited and audit-logged.
      </p>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">1. Institutional Account Provisioning</h2>
          <p className="mt-1">
            Main Administrators provision teacher usernames/passwords under Admin → User Management. Students authenticate with official @srec.ac.in Google accounts.
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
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
  <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <PublicTopBar />
    <main className="flex-1 w-full min-w-0 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-page-enter">
      <h1 className="font-display text-2xl sm:text-3xl font-bold">Help and Support</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Guidance for SREC Administrators, Subject Teachers, and Students using A T T E N I X.
      </p>
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-card-hover">
          <h2 className="font-semibold text-slate-900 dark:text-white">For Subject Teachers</h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Sign in at /login/teacher using the username/email and password provisioned by your Administrator. Mark Present (P), Absent (A), On Duty (OD), or Suspended (Sus) in the compact Excel-style grid and submit to save to Supabase and view your Register &amp; Overall Attendance.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-fade-up animate-delay-1 animate-card-hover">
          <h2 className="font-semibold text-slate-900 dark:text-white">For Students (@srec.ac.in)</h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Sign in at /login/student with your official @srec.ac.in Google account to review period-wise logs, subject percentages, and use the 75% Attendance Calculator.
          </p>
        </div>
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const AccessDeniedPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in">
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
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in">
      <p className="font-mono text-sm font-semibold text-slate-500">HTTP 404</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The requested A T T E N I X route could not be located.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173B69]"
      >
        Back to A T T E N I X Home
      </Link>
    </div>
  </div>
);

export const MaintenancePage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center animate-scale-in">
      <Wrench className="w-8 h-8 text-[#0F294A] dark:text-blue-400 mx-auto" />
      <h1 className="mt-3 font-display text-2xl font-bold">Scheduled Maintenance</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        A T T E N I X is undergoing scheduled institutional maintenance. Please check back shortly.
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
