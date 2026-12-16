import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  completeGoogleRedirect,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithCredentials,
  signInWithGoogle,
  signInWithGoogleRedirect,
  testConnection,
} from '../lib/firebase';
import { DEMO_USERS } from '../data/demoData';
import type { UserProfile, UserRole } from '../types/domain';

const BOOTSTRAP_ADMIN_EMAIL = 'suryanarayananks2007@gmail.com';
const DEMO_SESSION_KEY = 'smartattend_demo_uid';

export interface PreviewOverride {
  role: UserRole;
  teacherId?: string;
  studentId?: string;
  sectionId?: string;
  displayName?: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isRealAdmin: boolean;
  isDemoMode: boolean;
  canAdminPreview: boolean;
  effectiveRole: UserRole | null;
  effectiveTeacherId: string | undefined;
  effectiveStudentId: string | undefined;
  effectiveSectionId: string | undefined;
  effectiveAssignedSectionIds: string[];
  previewOverride: PreviewOverride | null;
  setPreviewOverride: (ov: PreviewOverride | null) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleRedirect: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginAsDemoUser: (demoUid: string) => void;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isRealAdmin, setIsRealAdmin] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [previewOverride, setPreviewOverride] = useState<PreviewOverride | null>(null);

  useEffect(() => {
    void testConnection();
  }, []);

  const syncUserRecord = async (fbUser: User) => {
    const email = (fbUser.email || '').toLowerCase();
    const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified;

    let adminExists = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
      adminExists = adminSnap.exists();
    } catch {
      adminExists = false;
    }

    const adminFlag = isBootstrapAdmin || adminExists;
    setIsRealAdmin(adminFlag);

    if (isBootstrapAdmin && !adminExists) {
      try {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          uid: fbUser.uid,
          email: fbUser.email || BOOTSTRAP_ADMIN_EMAIL,
          displayName: fbUser.displayName || 'Institution Administrator',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Admin bootstrap record note:', err);
      }
    }

    const userRef = doc(db, 'users', fbUser.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        if (adminFlag && data.role !== 'admin') {
          await setDoc(
            userRef,
            { ...data, role: 'admin', isActive: true, updatedAt: serverTimestamp() },
            { merge: true }
          );
          setProfile({ ...data, role: 'admin', isActive: true });
        } else {
          setProfile(data);
        }
      } else {
        const initialProfile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          role: adminFlag ? 'admin' : 'student',
          isActive: true,
          theme: 'light',
          language: 'en-IN',
          notificationsEnabled: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, initialProfile);
        setProfile(initialProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${fbUser.uid}`);
    }
  };

  useEffect(() => {
    void completeGoogleRedirect().catch((err) => {
      console.warn('Google redirect check note:', err);
    });
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        sessionStorage.removeItem(DEMO_SESSION_KEY);
        setIsDemoMode(false);
        await syncUserRecord(fbUser);
      } else {
        const savedDemoUid = sessionStorage.getItem(DEMO_SESSION_KEY);
        const demoUser = savedDemoUid ? DEMO_USERS.find((u) => u.uid === savedDemoUid) : null;
        if (demoUser) {
          setIsDemoMode(true);
          setIsRealAdmin(false);
          setProfile(demoUser);
        } else {
          setIsDemoMode(false);
          setProfile(null);
          setIsRealAdmin(false);
          setPreviewOverride(null);
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loginWithGoogle = async () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithGoogle();
  };

  const loginWithGoogleRedirect = async () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithGoogleRedirect();
  };

  const loginWithEmail = async (email: string, password: string) => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithCredentials(email, password);
  };

  const loginAsDemoUser = (demoUid: string) => {
    const demoUser = DEMO_USERS.find((u) => u.uid === demoUid);
    if (!demoUser) return;
    sessionStorage.setItem(DEMO_SESSION_KEY, demoUser.uid);
    setPreviewOverride(null);
    setIsRealAdmin(false);
    setIsDemoMode(true);
    setProfile(demoUser);
    setAuthReady(true);
  };

  const logout = async () => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    setPreviewOverride(null);
    setProfile(null);
    if (firebaseUser) {
      await logOut();
    }
  };

  const refreshProfile = async () => {
    if (firebaseUser && firebaseUser.emailVerified) {
      await syncUserRecord(firebaseUser);
    }
  };

  const canAdminPreview = isRealAdmin || (isDemoMode && profile?.role === 'admin');

  const effectiveRole: UserRole | null =
    canAdminPreview && previewOverride ? previewOverride.role : profile?.role ?? null;

  const effectiveTeacherId =
    canAdminPreview && previewOverride?.role === 'teacher'
      ? previewOverride.teacherId
      : profile?.teacherId;

  const effectiveStudentId =
    canAdminPreview && previewOverride?.role === 'student'
      ? previewOverride.studentId
      : profile?.studentId;

  const effectiveSectionId =
    canAdminPreview && previewOverride?.role === 'student'
      ? previewOverride.sectionId
      : profile?.sectionId;

  const effectiveAssignedSectionIds =
    canAdminPreview && previewOverride?.role === 'teacher'
      ? []
      : profile?.assignedSectionIds || [];

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isRealAdmin,
        isDemoMode,
        canAdminPreview,
        effectiveRole,
        effectiveTeacherId,
        effectiveStudentId,
        effectiveSectionId,
        effectiveAssignedSectionIds,
        previewOverride,
        setPreviewOverride,
        loginWithGoogle,
        loginWithGoogleRedirect,
        loginWithEmail,
        loginAsDemoUser,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
