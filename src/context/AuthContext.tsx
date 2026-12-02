import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { UserRole } from '../types/campus';

interface AuthContextValue {
  user: User | null;
  userRole: UserRole | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  getToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site or open the app in a new browser tab and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in popup was closed before completing. Click Sign In with Google again to continue.';
    case 'auth/unauthorized-domain':
      return `This app domain (${host}) is not authorized in Firebase Authentication. Add ${host} to Firebase Console -> Authentication -> Settings -> Authorized domains.`;
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Sign-In. Please check your internet connection and retry.';
    default:
      return error instanceof Error
        ? error.message
        : 'Google sign-in failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const syncUserRole = useCallback(
    async (firebaseUser: User | null, forceRefresh = false) => {
      if (!firebaseUser) {
        setUserRole(null);
        return;
      }
      try {
        let token = await firebaseUser.getIdToken(forceRefresh);
        let res = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401 && !forceRefresh) {
          token = await firebaseUser.getIdToken(true);
          res = await fetch('/api/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setAuthError(
            data.error ||
              'Unable to verify your login session with the CampusSphere server.'
          );
          setUserRole(null);
          return;
        }

        const role = data.user?.role;
        if (role === 'admin' || role === 'faculty' || role === 'student') {
          setUserRole(role);
        } else {
          setUserRole('student');
        }
        setAuthError(null);
      } catch {
        setAuthError(
          'Could not reach CampusSphere server to verify your account role.'
        );
        setUserRole(null);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      void (async () => {
        await syncUserRole(firebaseUser);
        setLoading(false);
      })();
    });
    return () => unsubscribe();
  }, [syncUserRole]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      setUser(result.user);
      await syncUserRole(result.user, true);
      return result.user;
    } catch (error) {
      setAuthError(formatFirebaseAuthError(error));
      return null;
    }
  }, [syncUserRole]);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setUser(null);
    setUserRole(null);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    await syncUserRole(auth.currentUser, true);
  }, [syncUserRole]);

  const getToken = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      if (!auth.currentUser) return null;
      return await auth.currentUser.getIdToken(forceRefresh);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        loading,
        authError,
        clearAuthError,
        signInWithGoogle,
        logout,
        refreshSession,
        getToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
