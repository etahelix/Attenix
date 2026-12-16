import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, Shield, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { changeCurrentPassword, completePasswordReset, sendResetEmail } from '../lib/firebase';
import { DEMO_USERS } from '../data/demoData';
import type { UserRole } from '../types/domain';

const INSTITUTION_ADMIN_EMAIL = 'suryanarayananks2007@gmail.com';
const FIREBASE_AUTH_SETTINGS_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0503241119/authentication/settings';

export const LoginPortalPage: React.FC<{ forcedRole?: UserRole }> = ({ forcedRole }) => {
  const navigate = useNavigate();
  const {
    firebaseUser,
    isDemoMode,
    effectiveRole,
    loginWithGoogle,
    loginWithGoogleRedirect,
    loginWithEmail,
    loginAsDemoUser,
  } = useAuth();
  const { showToast } = useToast();

  const [selectedRole, setSelectedRole] = useState<UserRole>(forcedRole || 'teacher');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState('');

  useEffect(() => {
    if (forcedRole) setSelectedRole(forcedRole);
  }, [forcedRole]);

  useEffect(() => {
    if ((firebaseUser?.emailVerified || isDemoMode) && effectiveRole) {
      navigate(`/${effectiveRole}/dashboard`, { replace: true });
    }
  }, [firebaseUser, isDemoMode, effectiveRole, navigate]);

  const handleAuthError = (err: unknown, fallbackMsg: string) => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : fallbackMsg;
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      setUnauthorizedHost(host);
      setErrorMsg(
        `Domain "${host}" is not yet authorized for Firebase Google Sign-In. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
      );
      return;
    }
    setUnauthorizedHost('');
    if (code === 'auth/popup-closed-by-user') {
      setErrorMsg('Sign-in popup was closed before completing. Click below to retry or use Redirect Sign-In.');
    } else if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
      setErrorMsg(
        'Email/password sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Email/Password, or use Google Sign-In.'
      );
    } else if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
      setErrorMsg(
        'Invalid email/username or password. Administrators can sign in with Google once and set the common administrator password under Admin Profile or /change-password.'
      );
    } else {
      setErrorMsg(msg);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setUnauthorizedHost('');
    setBusy(true);
    try {
      await loginWithGoogle();
      showToast('Signed in successfully', 'success');
    } catch (err) {
      handleAuthError(err, 'Unable to sign in with Google.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleRedirect = async () => {
    setErrorMsg('');
    setUnauthorizedHost('');
    setBusy(true);
    try {
      await loginWithGoogleRedirect();
    } catch (err) {
      handleAuthError(err, 'Unable to redirect to Google Sign-In.');
      setBusy(false);
    }
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setUnauthorizedHost('');
    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setErrorMsg('Please enter your institutional identifier and password.');
      return;
    }
    const resolvedEmail =
      selectedRole === 'admin' && !trimmed.includes('@') && trimmed.toLowerCase() === 'admin'
        ? INSTITUTION_ADMIN_EMAIL
        : trimmed;
    setBusy(true);
    try {
      await loginWithEmail(resolvedEmail, password);
      showToast('Authenticated', 'success');
    } catch (err) {
      handleAuthError(err, 'Credential sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const roleLabels: Record<UserRole, { title: string; idLabel: string; placeholder: string }> = {
    admin: {
      title: 'Administrator Sign In',
      idLabel: 'Administrator Email or "admin"',
      placeholder: 'admin or suryanarayananks2007@gmail.com',
    },
    teacher: {
      title: 'Subject Teacher Sign In',
      idLabel: 'Employee ID or Registered Email',
      placeholder: 'FAC101 or teacher@institution.edu',
    },
    student: {
      title: 'Student Sign In',
      idLabel: 'Register Number or Registered Email',
      placeholder: '24CSE001 or student@institution.edu',
    },
  };

  const meta = roleLabels[selectedRole];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/src/assets/images/institution_emblem_1797396224220.jpg"
              alt="SmartAttend"
              className="w-8 h-8 rounded object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-lg font-bold text-[#0F294A] dark:text-white">
              SmartAttend
            </span>
          </Link>
          <Link to="/help" className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white">
            Help
          </Link>
        </div>

        {!forcedRole && (
          <div className="mt-6 grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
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
                  onClick={() => setSelectedRole(tab.id)}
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

        <h1 className="mt-6 font-display text-xl font-bold text-slate-900 dark:text-white">
          {meta.title}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Every Student. Every Period. Every Day.
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-700 dark:text-red-300 space-y-2">
            <p>{errorMsg}</p>
            {unauthorizedHost && (
              <a
                href={FIREBASE_AUTH_SETTINGS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-block font-semibold underline text-red-800 dark:text-red-200"
              >
                Open Firebase Authorized Domains Settings →
              </a>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="mt-5 w-full flex items-center justify-center gap-2.5 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173B69] disabled:opacity-60 transition-colors"
        >
          <span>Continue with Institutional Google Account</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleRedirect}
          className="mt-2 w-full text-center text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
        >
          Use full-page Google redirect instead (mobile / popup blocked)
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          <span>or institutional credentials</span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
        </div>

        <form onSubmit={handleCredentialSubmit} className="space-y-4">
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
                placeholder="Enter your password"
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

          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-[#0F294A] dark:text-blue-400 hover:underline">
              Forgot password?
            </Link>
            <Link to="/privacy" className="text-slate-500 hover:underline">
              Privacy Policy
            </Link>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60"
          >
            Sign In with Password
          </button>
        </form>

        <div className="mt-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Instant Demo Users ({selectedRole.toUpperCase()})
            </p>
            <div className="flex gap-2 text-[11px]">
              <Link to="/login/student" className="text-[#0F294A] dark:text-blue-400 hover:underline">Student</Link>
              <Link to="/login/teacher" className="text-[#0F294A] dark:text-blue-400 hover:underline">Teacher</Link>
              <Link to="/login/admin" className="text-[#0F294A] dark:text-blue-400 hover:underline">Admin</Link>
            </div>
          </div>
          <div className="space-y-1.5">
            {DEMO_USERS.filter((u) => u.role === selectedRole).map((du) => (
              <button
                key={du.uid}
                type="button"
                onClick={() => {
                  loginAsDemoUser(du.uid);
                  showToast('Demo session started', 'info', du.displayName);
                  navigate(`/${du.role}/dashboard`, { replace: true });
                }}
                className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 hover:border-[#0F294A] dark:hover:border-blue-500 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {du.displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{du.subtitle}</p>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[11px] text-slate-500 text-center">
          Demo accounts run locally for preview. Production accounts use verified Google or Email sign-in.
        </p>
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
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <h1 className="font-display text-xl font-bold">Password Recovery</h1>
        <p className="mt-1 text-xs text-slate-500">
          Enter your institutional email address to receive a password reset link.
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
              placeholder="name@institution.edu"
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
  const [params] = useSearchParams();
  const oobCode = params.get('oobCode') || '';
  const [newPass, setNewPass] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await completePasswordReset(oobCode, newPass);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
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
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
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
