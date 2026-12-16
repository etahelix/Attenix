import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, KeyRound, Shield, Users } from 'lucide-react';
import { isEligibleAuthUser, useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  ADMIN_MASTER_KEY_ENV,
  changeCurrentPassword,
  hashSecretSha256,
  logOut,
  provisionEmailPasswordAccount,
  sendResetEmail,
  supabase,
} from '../lib/supabase';
import {
  CenteredBrandLogoTrio,
  EtaHelixLogo,
  SnrTrustLogo,
  SrecCampusPhoto,
  SrecLogo,
} from '../components/BrandAssets';
import type { UserRole } from '../types/domain';

const INSTITUTION_ADMIN_EMAIL = 'suryanarayananks2007@gmail.com';
const SUPABASE_AUTH_SETTINGS_URL =
  'https://supabase.com/dashboard/project/bdmwcdokbptuohkccefe/auth/providers';

async function resolveTeacherLoginIdentifier(input: string): Promise<string> {
  const trimmed = input.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();

  try {
    const { data, error } = await supabase.rpc('resolve_teacher_login_email', {
      identifier: trimmed,
    });
    if (!error && typeof data === 'string' && data.includes('@')) {
      return data.toLowerCase();
    }
  } catch {
    // Fallback below if RPC is unavailable
  }

  return `${trimmed.toLowerCase().replace(/\s+/g, '.')}@srec.ac.in`;
}

export const LoginPortalPage: React.FC<{ forcedRole?: UserRole }> = ({ forcedRole }) => {
  const navigate = useNavigate();
  const {
    authUser,
    profile,
    authError,
    clearAuthError,
    effectiveRole,
    loginWithGoogle,
    loginWithEmail,
  } = useAuth();
  const { showToast } = useToast();

  const [selectedRole, setSelectedRole] = useState<UserRole>(forcedRole || 'teacher');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [masterKey, setMasterKey] = useState('');
  const [adminSetupMode, setAdminSetupMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [iframeOAuthUrl, setIframeOAuthUrl] = useState('');

  useEffect(() => {
    if (forcedRole) setSelectedRole(forcedRole);
  }, [forcedRole]);

  useEffect(() => {
    if (authError) setErrorMsg(authError);
  }, [authError]);

  useEffect(() => {
    if (authUser && isEligibleAuthUser(authUser) && profile && effectiveRole) {
      navigate(`/${effectiveRole}/dashboard`, { replace: true });
    }
  }, [authUser, profile, effectiveRole, navigate]);

  const handleAuthError = (err: unknown, fallbackMsg: string) => {
    const msg = err instanceof Error ? err.message : fallbackMsg;
    const lower = msg.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      setErrorMsg(
        selectedRole === 'teacher'
          ? 'Invalid teacher username/email or password. Contact your Administrator under Admin -> User Management to create or reset your teacher login.'
          : 'Invalid admin credentials. If this is your first login with Email & Password, click "First-Time Admin Setup" below to initialize your common admin password.'
      );
    } else if (lower.includes('provider is not enabled')) {
      setErrorMsg(
        'Google Sign-In is not yet enabled in Supabase Dashboard -> Authentication -> Providers -> Google.'
      );
    } else {
      setErrorMsg(msg);
    }
  };

  const handleGoogleSignIn = async (expectedRole: UserRole) => {
    setErrorMsg('');
    setIframeOAuthUrl('');
    clearAuthError();
    setBusy(true);
    try {
      const res = await loginWithGoogle(expectedRole);
      if (res?.inIframe && res.url) {
        setIframeOAuthUrl(res.url);
        setBusy(false);
      }
    } catch (err) {
      handleAuthError(err, 'Unable to start Google Sign-In.');
      setBusy(false);
    }
  };

  const verifyEnvMasterKey = (enteredKey: string): boolean => {
    if (!ADMIN_MASTER_KEY_ENV) return true;
    return enteredKey.trim() === ADMIN_MASTER_KEY_ENV;
  };

  const verifyDbMasterKeyAfterLogin = async (enteredKey: string): Promise<boolean> => {
    try {
      const { data } = await supabase
        .from('institution_settings')
        .select('admin_master_key_hash')
        .eq('id', 'default')
        .maybeSingle();
      const dbHash = (data as { admin_master_key_hash?: string | null } | null)?.admin_master_key_hash;
      if (!dbHash) return true;
      if (!enteredKey.trim()) return false;
      const enteredHash = await hashSecretSha256(enteredKey);
      return enteredHash === dbHash;
    } catch {
      return true;
    }
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRole === 'student') return;
    setErrorMsg('');
    clearAuthError();
    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setErrorMsg('Please enter your institutional username/email and password.');
      return;
    }

    let resolvedEmail = trimmed;
    if (selectedRole === 'admin') {
      resolvedEmail =
        !trimmed.includes('@') && trimmed.toLowerCase() === 'admin'
          ? INSTITUTION_ADMIN_EMAIL
          : trimmed.toLowerCase();

      if (!verifyEnvMasterKey(masterKey)) {
        setErrorMsg('Invalid Administrator Master Key.');
        return;
      }

      if (adminSetupMode) {
        if (resolvedEmail !== INSTITUTION_ADMIN_EMAIL) {
          setErrorMsg(
            `First-time setup is restricted to the institutional bootstrap admin email (${INSTITUTION_ADMIN_EMAIL}) or username "admin".`
          );
          return;
        }
        if (password.length < 8) {
          setErrorMsg('Administrator password must be at least 8 characters.');
          return;
        }
        setBusy(true);
        try {
          const { needsEmailConfirm } = await provisionEmailPasswordAccount(
            resolvedEmail,
            password,
            { role: 'admin', full_name: 'SREC Institution Administrator' }
          );
          if (needsEmailConfirm) {
            showToast(
              'Admin password created',
              'warning',
              'Confirm email in your inbox or disable "Confirm email" in Supabase Auth -> Providers -> Email, then sign in.'
            );
            setAdminSetupMode(false);
          } else {
            await loginWithEmail(resolvedEmail, password);
            showToast('Administrator account activated & signed in', 'success');
          }
        } catch (err) {
          handleAuthError(err, 'Unable to initialize administrator password.');
        } finally {
          setBusy(false);
        }
        return;
      }
    } else if (selectedRole === 'teacher') {
      setBusy(true);
      resolvedEmail = await resolveTeacherLoginIdentifier(trimmed);
    }

    setBusy(true);
    try {
      await loginWithEmail(resolvedEmail, password);
      if (selectedRole === 'admin') {
        const masterOk = await verifyDbMasterKeyAfterLogin(masterKey);
        if (!masterOk) {
          await logOut();
          setErrorMsg('Invalid Administrator Master Key.');
          setBusy(false);
          return;
        }
      }
      showToast('Authenticated', 'success');
    } catch (err) {
      handleAuthError(err, 'Credential sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const roleLabels: Record<UserRole, { title: string; subtitle: string; idLabel: string; placeholder: string }> = {
    admin: {
      title: adminSetupMode ? 'Initialize Administrator Password' : 'Administrator Sign In',
      subtitle:
        'Email/Password only with common username ("admin") and Master Key verification.',
      idLabel: 'Admin Email or Common Username ("admin")',
      placeholder: 'admin or your admin email',
    },
    teacher: {
      title: 'Subject Teacher Sign In',
      subtitle: 'Enter your Employee ID, faculty name, or @srec.ac.in email & password.',
      idLabel: 'Teacher Employee ID / Name / Email',
      placeholder: 'FAC-EEE01 or faculty@srec.ac.in',
    },
    student: {
      title: 'Student Sign In (@srec.ac.in)',
      subtitle: 'Student access is strictly authenticated via official @srec.ac.in Google accounts.',
      idLabel: 'Official Google Account',
      placeholder: 'rollnumber@srec.ac.in',
    },
  };

  const meta = roleLabels[selectedRole];

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-3 sm:p-4 py-8">
      {/* Centered Big Animated Institutional Logos */}
      <div className="mb-6 w-full max-w-md">
        <CenteredBrandLogoTrio
          size="md"
          showTitle={true}
          subtitle="Autonomous Institution · Department of EEE · Coimbatore"
        />
      </div>

      <div className="w-full max-w-md min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl animate-scale-in">
        {/* Campus Visual Header */}
        <div className="relative h-36 sm:h-40 bg-[#0F294A]">
          <SrecCampusPhoto className="w-full h-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F294A] via-[#0F294A]/50 to-transparent" />
          <div className="absolute inset-x-3 sm:inset-x-4 bottom-2.5 sm:bottom-3 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <SrecLogo className="w-11 h-11 sm:w-16 sm:h-16 rounded-xl bg-white object-contain p-1 shrink-0 shadow" />
              <div className="text-white min-w-0">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-blue-200">
                  A T T E N I X
                </p>
                <p className="text-xs sm:text-sm font-bold truncate">Sri Ramakrishna Engineering College</p>
                <p className="text-[10px] sm:text-[11px] text-slate-200 truncate">SREC · Coimbatore</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <SnrTrustLogo className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg bg-white object-contain p-0.5 shadow" />
              <EtaHelixLogo className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-white object-contain p-1 shadow" />
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-7">
          <div className="flex items-center justify-between">
            <Link to="/" className="font-display text-sm font-bold tracking-[0.18em] text-[#0F294A] dark:text-white">
              A T T E N I X PORTAL
            </Link>
            <Link to="/help" className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white">
              Help
            </Link>
          </div>

          {!forcedRole && (
            <div className="mt-5 grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'teacher', label: 'Teacher', icon: Users },
                  { id: 'student', label: 'Student', icon: GraduationCap },
                  { id: 'admin', label: 'Admin', icon: Shield },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = selectedRole === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(tab.id);
                      setErrorMsg('');
                      setAdminSetupMode(false);
                      clearAuthError();
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-[#0F294A] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <h1 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{meta.subtitle}</p>

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-700 dark:text-red-300 space-y-1.5">
              <p>{errorMsg}</p>
              {errorMsg.includes('Supabase Dashboard') && (
                <a
                  href={SUPABASE_AUTH_SETTINGS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block font-semibold underline"
                >
                  Open Supabase Auth Providers →
                </a>
              )}
            </div>
          )}

          {/* Student: ONLY @srec.ac.in Google Sign-In */}
          {selectedRole === 'student' && (
            <div className="mt-5 space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn('student')}
                className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 sm:px-4 py-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700/70 shadow-sm disabled:opacity-60 transition-colors text-center"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{busy ? 'Redirecting to Google...' : 'Continue with Google (@srec.ac.in)'}</span>
              </button>

              {iframeOAuthUrl && (
                <a
                  href={iframeOAuthUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#173B69] transition-colors text-center"
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Open Google Sign-In in New Tab →</span>
                </a>
              )}

              <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300">
                Student sign-in uses Google Workspace exclusively with your official{' '}
                <span className="font-mono font-semibold">@srec.ac.in</span> email address. Personal Gmail accounts are rejected automatically.
              </p>
            </div>
          )}

          {/* Teacher (Username/Password ONLY) & Admin (Email/Username + Password + Master Key ONLY — NO Google) */}
          {(selectedRole === 'teacher' || selectedRole === 'admin') && (
            <form onSubmit={handleCredentialSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {meta.idLabel}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={meta.placeholder}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={adminSetupMode ? 'Choose strong password (min 8 chars)' : 'Enter your password'}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {selectedRole === 'admin' && (
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-[#0F294A] dark:text-blue-400" />
                    <span>
                      Administrator Master Key{' '}
                      {ADMIN_MASTER_KEY_ENV ? '(Required)' : '(Required if configured)'}
                    </span>
                  </label>
                  <input
                    type="password"
                    required={Boolean(ADMIN_MASTER_KEY_ENV)}
                    value={masterKey}
                    onChange={(e) => setMasterKey(e.target.value)}
                    placeholder="Enter institutional Master Key..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <Link to="/forgot-password" className="text-[#0F294A] dark:text-blue-400 hover:underline">
                  Forgot password?
                </Link>
                {selectedRole === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAdminSetupMode((v) => !v);
                      setErrorMsg('');
                    }}
                    className="text-[#0F294A] dark:text-blue-400 font-medium hover:underline"
                  >
                    {adminSetupMode ? 'Back to Admin Sign In' : 'First-Time Admin Setup'}
                  </button>
                ) : (
                  <Link to="/privacy" className="text-slate-500 hover:underline">
                    Privacy Policy
                  </Link>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-60 transition-colors"
              >
                {busy
                  ? adminSetupMode
                    ? 'Creating Admin Account...'
                    : 'Signing In...'
                  : adminSetupMode
                  ? 'Initialize Admin Password'
                  : 'Sign In'}
              </button>
            </form>
          )}

          {selectedRole === 'admin' && (
            <p className="mt-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300">
              Admin sign-in accepts your admin email or common username <span className="font-mono font-semibold">admin</span> with password and Master Key verification. Configure or rotate the Master Key under Admin → Profile.
            </p>
          )}

          {selectedRole === 'teacher' && (
            <p className="mt-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300">
              Faculty accounts (username/email and password) are created and managed exclusively by the Main Administrator under Admin → User Management.
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Built by Eta Helix for SREC</span>
            <div className="flex gap-3">
              <Link to="/login/student" className="text-[#0F294A] dark:text-blue-400 hover:underline">
                Student
              </Link>
              <Link to="/login/teacher" className="text-[#0F294A] dark:text-blue-400 hover:underline">
                Teacher
              </Link>
              <Link to="/login/admin" className="text-[#0F294A] dark:text-blue-400 hover:underline">
                Admin
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await sendResetEmail(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send recovery email.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in">
        <h1 className="font-display text-xl font-bold">Password Recovery</h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your institutional email address to receive a Supabase password reset link.
        </p>
        {sent ? (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
            Recovery instructions have been sent if an account exists for {email}.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@srec.ac.in"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white hover:bg-[#173B69]"
            >
              Send Reset Link
            </button>
          </form>
        )}
        <Link to="/login" className="mt-4 inline-block text-xs text-[#0F294A] dark:text-blue-400 hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [newPass, setNewPass] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password: newPass });
      if (updateErr) throw updateErr;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in">
        <h1 className="font-display text-xl font-bold">Reset Password</h1>
        {done ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-emerald-700">Your password has been updated.</p>
            <Link to="/login" className="inline-block rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && <p className="text-xs text-red-600">{error}</p>}
            <input
              type="password"
              required
              minLength={8}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white"
            >
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const ChangePasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPass.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('Passwords do not match.');
      return;
    }
    try {
      await changeCurrentPassword(newPass);
      showToast('Password changed successfully', 'success');
      navigate(-1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-scale-in">
        <h1 className="font-display text-xl font-bold">Change Password</h1>
        <p className="mt-1 text-xs text-slate-500">
          Set a strong institutional password for your account.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <p className="text-xs text-red-600">{error}</p>}
          <input
            type="password"
            required
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
          />
          <input
            type="password"
            required
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="Confirm new password"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-[#0F294A] py-2.5 text-sm font-medium text-white hover:bg-[#173B69]"
          >
            Save New Password
          </button>
        </form>
      </div>
    </div>
  );
};
