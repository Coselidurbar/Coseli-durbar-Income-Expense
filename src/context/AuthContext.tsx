import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db, DEFAULT_BUSINESS_ID } from '../lib/firebase';
import { UserProfile, UserRole } from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'coselidurbar@gmail.com';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  hasTeamAccess: boolean;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (email: string, pass: string, name: string, role?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasTeamAccess, setHasTeamAccess] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Verify if a user is authorized (Strictly restricted to coselidurbar@gmail.com)
  const checkUserAuthorization = async (
    user: User,
    fallbackName?: string
  ): Promise<{ authorized: boolean; role: UserRole; name: string }> => {
    const normEmail = (user.email || '').trim().toLowerCase();
    if (!normEmail) return { authorized: false, role: 'Team Member', name: 'User' };

    // Strictly check against BOOTSTRAP_ADMIN_EMAIL (coselidurbar@gmail.com)
    if (normEmail === BOOTSTRAP_ADMIN_EMAIL) {
      return { authorized: true, role: 'Admin', name: user.displayName || fallbackName || 'Coseli Durbar Admin' };
    }

    // Reject all other emails
    return { authorized: false, role: 'Team Member', name: 'User' };
  };

  // Pre-flight check for email/password actions before creating/authenticating accounts
  const checkEmailAuthorizedPreflight = async (email: string): Promise<boolean> => {
    const normEmail = email.trim().toLowerCase();
    return normEmail === BOOTSTRAP_ADMIN_EMAIL;
  };

  // Sync user profile if authorized
  const syncUserProfile = async (user: User, fallbackName?: string, fallbackRole?: UserRole) => {
    const normEmail = (user.email || '').trim().toLowerCase();
    const authResult = await checkUserAuthorization(user, fallbackName);

    if (!authResult.authorized) {
      return false;
    }

    const appRole = authResult.role;
    const displayName = authResult.name;

    setUserProfile({
      uid: user.uid,
      email: normEmail,
      name: displayName,
      role: appRole,
      createdAt: new Date().toISOString(),
    });
    setHasTeamAccess(true);

    try {
      const bizRef = doc(db, 'businesses', DEFAULT_BUSINESS_ID);
      const bizSnap = await getDoc(bizRef);
      if (!bizSnap.exists()) {
        await setDoc(bizRef, {
          businessName: 'Coseli Durbar',
          logoUrl: '',
          orderPrefix: 'CD-',
          currencySymbol: 'Rs.',
          createdAt: serverTimestamp(),
        });
      }

      const teamRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, user.uid);
      await setDoc(
        teamRef,
        {
          displayName,
          email: normEmail,
          role: appRole === 'Admin' ? 'admin' : 'member',
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      const userRef = doc(db, 'users', user.uid);
      await setDoc(
        userRef,
        {
          displayName,
          email: normEmail,
          businessId: DEFAULT_BUSINESS_ID,
          role: appRole,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Background sync of user profile to Firestore:', err);
    }

    return true;
  };

  // Track session and enforce single active session
  const setSessionTokenInFirestore = async (user: User) => {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem('coseli_active_session_id', sessionId);
    try {
      await setDoc(doc(db, 'system', 'active_session'), {
        activeUid: user.uid,
        activeSessionId: sessionId,
        activeEmail: user.email,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Could not write active session lock:', err);
    }
    return sessionId;
  };

  useEffect(() => {
    let teamUnsub: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      if (user) {
        const normEmail = (user.email || '').trim().toLowerCase();
        const allowed = await syncUserProfile(user);

        if (allowed) {
          setCurrentUser(user);
          const teamRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, user.uid);
          teamUnsub = onSnapshot(
            teamRef,
            (snap) => {
              if (snap.exists()) {
                const data = snap.data();
                const roleStr = (data.role || 'member').toLowerCase();
                const updatedRole: UserRole = roleStr === 'admin' ? 'Admin' : 'Team Member';
                setUserProfile((prev) => ({
                  uid: user.uid,
                  email: normEmail,
                  name: data.displayName || prev?.name || user.displayName || 'Team Member',
                  role: updatedRole,
                  createdAt: data.createdAt || prev?.createdAt || new Date().toISOString(),
                }));
                setHasTeamAccess(true);
              } else {
                setHasTeamAccess(false);
                setUserProfile(null);
              }
            },
            (err) => {
              console.warn('Team listener notice:', err?.message || err);
            }
          );
        } else {
          // Immediately sign out unauthorized accounts
          await signOut(auth);
          setCurrentUser(null);
          setUserProfile(null);
          setHasTeamAccess(false);
        }
      } else {
        if (teamUnsub) teamUnsub();
        setCurrentUser(null);
        setUserProfile(null);
        setHasTeamAccess(false);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (teamUnsub) teamUnsub();
    };
  }, []);

  const login = async (email: string, pass: string) => {
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !pass) {
      throw new Error('Please enter both email and password.');
    }

    const isAuth = await checkEmailAuthorizedPreflight(normEmail);
    if (!isAuth) {
      throw new Error(`Access Denied: Access is strictly restricted to coselidurbar@gmail.com. (${normEmail} is not authorized).`);
    }

    try {
      const res = await signInWithEmailAndPassword(auth, normEmail, pass);
      if (res.user) {
        const allowed = await syncUserProfile(res.user);
        if (!allowed) {
          await signOut(auth);
          throw new Error(`Access Denied: ${normEmail} is not authorized to access this workspace.`);
        }
        await setSessionTokenInFirestore(res.user);
        setCurrentUser(res.user);
        return;
      }
    } catch (err: any) {
      console.warn('Firebase login error:', err?.code || err?.message);

      if (
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        throw new Error('Incorrect password. Please enter the correct password.');
      }

      if (err.code === 'auth/user-not-found') {
        throw new Error('No account found for this email. Please click Sign Up to register your password.');
      }

      if (err.code === 'auth/too-many-requests') {
        throw new Error('Access temporarily blocked due to multiple failed login attempts. Please try again later.');
      }

      if (err.code === 'auth/user-disabled') {
        throw new Error('This user account has been disabled in Firebase.');
      }

      throw new Error(err.message || 'Authentication failed. Please verify your credentials.');
    }
  };

  const register = async (email: string, pass: string, name: string, role: UserRole = 'Admin') => {
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !pass) {
      throw new Error('Please enter both email and password.');
    }

    const isAuth = await checkEmailAuthorizedPreflight(normEmail);
    if (!isAuth) {
      throw new Error(`Registration Denied: Access is strictly restricted to coselidurbar@gmail.com. (${normEmail} is not authorized).`);
    }

    if (pass.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    try {
      const res = await createUserWithEmailAndPassword(auth, normEmail, pass);
      if (res.user) {
        const allowed = await syncUserProfile(res.user, name, 'Admin');
        if (!allowed) {
          await signOut(auth);
          throw new Error(`Registration Denied: ${normEmail} is not authorized.`);
        }
        await setSessionTokenInFirestore(res.user);
        setCurrentUser(res.user);
      }
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        throw new Error(`An account for ${normEmail} already exists. Please switch to Sign In and enter your password.`);
      }
      if (err.code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      }
      if (err.code === 'auth/weak-password') {
        throw new Error('Password must be at least 6 characters long.');
      }
      throw new Error(err.message || 'Registration failed.');
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const res = await signInWithPopup(auth, provider);
      if (res.user) {
        const normEmail = (res.user.email || '').trim().toLowerCase();
        const allowed = await syncUserProfile(res.user, res.user.displayName || undefined);
        if (!allowed) {
          await signOut(auth);
          setCurrentUser(null);
          setUserProfile(null);
          setHasTeamAccess(false);
          throw new Error(`Access Denied: Google account (${normEmail}) is not authorized. Only coselidurbar@gmail.com is allowed.`);
        }
        await setSessionTokenInFirestore(res.user);
        setCurrentUser(res.user);
      }
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        console.info('Google Sign-In popup closed by user.');
        const cancelErr = new Error('Sign-In cancelled. The popup was closed.');
        (cancelErr as any).code = err.code;
        throw cancelErr;
      }
      if (err.message?.includes('Access Denied')) {
        console.warn('Google Sign-In Access Denied:', err.message);
        throw err;
      }
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/popup-blocked') {
        throw new Error('Google Sign-In popup was blocked by browser settings. Please allow popups.');
      }
      if (err.code === 'auth/unauthorized-domain' || err.message?.includes('unauthorized-domain')) {
        const domain = window.location.hostname;
        throw new Error(
          `Domain '${domain}' is not authorized in Firebase Console. Please add '${domain}' to Authorized Domains in Firebase Console > Authentication > Settings.`
        );
      }
      if (
        err.code === 'auth/operation-not-allowed' ||
        err.message?.includes('operation-not-allowed')
      ) {
        throw new Error('Google Sign-In is not enabled in Firebase Console.');
      }
      throw new Error(err.message || 'Google Sign-In failed');
    }
  };

  const logout = async () => {
    localStorage.removeItem('coseli_active_session_id');
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Signout warning:', e);
    }
    setCurrentUser(null);
    setUserProfile(null);
    setHasTeamAccess(false);
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, hasTeamAccess, loading, login, loginWithGoogle, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}



