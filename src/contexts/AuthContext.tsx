import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithCredentials,
  signInWithGoogle,
  testConnection,
} from '../lib/firebase';
import type { UserProfile, UserRole } from '../types/domain';

const BOOTSTRAP_ADMIN_EMAIL = 'suryanarayananks2007@gmail.com';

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
  effectiveRole: UserRole | null;
  effectiveTeacherId: string | undefined;
  effectiveStudentId: string | undefined;
  effectiveSectionId: string | undefined;
  effectiveAssignedSectionIds: string[];
  previewOverride: PreviewOverride | null;
  setPreviewOverride: (ov: PreviewOverride | null) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isRealAdmin, setIsRealAdmin] = useState(false);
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
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        await syncUserRecord(fbUser);
      } else {
        setProfile(null);
        setIsRealAdmin(false);
        setPreviewOverride(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loginWithGoogle = async () => {
    await signInWithGoogle();
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithCredentials(email, password);
  };

  const logout = async () => {
    setPreviewOverride(null);
    await logOut();
  };

  const refreshProfile = async () => {
    if (firebaseUser && firebaseUser.emailVerified) {
      await syncUserRecord(firebaseUser);
    }
  };

  const effectiveRole: UserRole | null =
    isRealAdmin && previewOverride ? previewOverride.role : profile?.role ?? null;

  const effectiveTeacherId =
    isRealAdmin && previewOverride?.role === 'teacher'
      ? previewOverride.teacherId
      : profile?.teacherId;

  const effectiveStudentId =
    isRealAdmin && previewOverride?.role === 'student'
      ? previewOverride.studentId
      : profile?.studentId;

  const effectiveSectionId =
    isRealAdmin && previewOverride?.role === 'student'
      ? previewOverride.sectionId
      : profile?.sectionId;

  const effectiveAssignedSectionIds =
    isRealAdmin && previewOverride?.role === 'teacher'
      ? []
      : profile?.assignedSectionIds || [];

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isRealAdmin,
        effectiveRole,
        effectiveTeacherId,
        effectiveStudentId,
        effectiveSectionId,
        effectiveAssignedSectionIds,
        previewOverride,
        setPreviewOverride,
        loginWithGoogle,
        loginWithEmail,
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
