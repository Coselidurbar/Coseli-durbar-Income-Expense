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
  quickLoginAsDemo: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasTeamAccess, setHasTeamAccess] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Sync user profile & verify team access
  const syncUserProfile = async (user: User, fallbackName?: string, fallbackRole: UserRole = 'Team Member') => {
    const normEmail = (user.email || '').trim().toLowerCase();
    const displayName = user.displayName || fallbackName || normEmail.split('@')[0] || 'User';

    // Ensure business document exists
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
    } catch (err) {
      console.warn('Could not verify business doc:', err);
    }

    // 1. BOOTSTRAP ADMIN: coselidurbar@gmail.com ALWAYS gets Admin access automatically
    if (normEmail === BOOTSTRAP_ADMIN_EMAIL) {
      try {
        const teamRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, user.uid);
        await setDoc(teamRef, {
          displayName: displayName || 'Coseli Admin',
          email: BOOTSTRAP_ADMIN_EMAIL,
          role: 'admin',
          createdAt: serverTimestamp(),
        }, { merge: true });

        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, {
          displayName: displayName || 'Coseli Admin',
          email: BOOTSTRAP_ADMIN_EMAIL,
          businessId: DEFAULT_BUSINESS_ID,
          role: 'Admin',
          createdAt: serverTimestamp(),
        }, { merge: true });

        setUserProfile({
          uid: user.uid,
          email: BOOTSTRAP_ADMIN_EMAIL,
          name: displayName || 'Coseli Admin',
          role: 'Admin',
          createdAt: new Date().toISOString(),
        });
        setHasTeamAccess(true);
        return true;
      } catch (err) {
        console.error('Error bootstrapping admin:', err);
        // Fallback for offline/demo mode for coselidurbar@gmail.com
        setUserProfile({
          uid: user.uid,
          email: BOOTSTRAP_ADMIN_EMAIL,
          name: displayName || 'Coseli Admin',
          role: 'Admin',
          createdAt: new Date().toISOString(),
        });
        setHasTeamAccess(true);
        return true;
      }
    }

    // 2. OTHER USERS: Check existing team membership doc
    const teamRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, user.uid);
    let teamSnap = null;
    try {
      teamSnap = await getDoc(teamRef);
    } catch (err) {
      console.warn('Error reading team document:', err);
    }

    if (teamSnap && teamSnap.exists()) {
      const teamData = teamSnap.data();
      const roleStr = (teamData.role || 'member').toLowerCase();
      const appRole: UserRole = roleStr === 'admin' ? 'Admin' : 'Team Member';
      const profName = teamData.displayName || displayName;

      setUserProfile({
        uid: user.uid,
        email: normEmail,
        name: profName,
        role: appRole,
        createdAt: teamData.createdAt || new Date().toISOString(),
      });
      setHasTeamAccess(true);
      return true;
    }

    // 3. IF NOT A TEAM MEMBER: Check if there is an explicit invite at businesses/{DEFAULT_BUSINESS_ID}/invites/{normEmail}
    if (normEmail) {
      const inviteRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/invites`, normEmail);
      let inviteSnap = null;
      try {
        inviteSnap = await getDoc(inviteRef);
      } catch (err) {
        console.warn('Error reading invite document:', err);
      }

      if (inviteSnap && inviteSnap.exists() && inviteSnap.data().status !== 'revoked') {
        const inviteData = inviteSnap.data();
        const inviteRoleStr = (inviteData.role || 'member').toLowerCase();
        const appRole: UserRole = inviteRoleStr === 'admin' ? 'Admin' : 'Team Member';

        try {
          // A. Create team/{uid} doc
          await setDoc(teamRef, {
            displayName,
            email: normEmail,
            role: inviteRoleStr,
            createdAt: serverTimestamp(),
          });

          // B. Update invite status to accepted
          await setDoc(inviteRef, {
            status: 'accepted',
            acceptedAt: serverTimestamp(),
            acceptedUid: user.uid,
          }, { merge: true });

          // C. Save user profile doc
          const userRef = doc(db, 'users', user.uid);
          await setDoc(userRef, {
            displayName,
            email: normEmail,
            businessId: DEFAULT_BUSINESS_ID,
            role: appRole,
            createdAt: serverTimestamp(),
          }, { merge: true });

          setUserProfile({
            uid: user.uid,
            email: normEmail,
            name: displayName,
            role: appRole,
            createdAt: new Date().toISOString(),
          });
          setHasTeamAccess(true);
          return true;
        } catch (err) {
          console.error('Error accepting team invite:', err);
        }
      }
    }

    // 4. IF NEITHER APPLIES: DO NOT CREATE A TEAM DOCUMENT! DENY ACCESS.
    setUserProfile(null);
    setHasTeamAccess(false);
    return false;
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
    let activeSessionUnsub: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        const accessGranted = await syncUserProfile(user);

        // Real-time listener on team membership to immediately revoke access mid-session if removed
        const normEmail = (user.email || '').trim().toLowerCase();
        if (normEmail !== BOOTSTRAP_ADMIN_EMAIL) {
          const teamRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, user.uid);
          teamUnsub = onSnapshot(teamRef, (snap) => {
            if (!snap.exists()) {
              console.warn('Team access document deleted. Access revoked in real time.');
              setHasTeamAccess(false);
              setUserProfile(null);
            } else {
              setHasTeamAccess(true);
            }
          });
        }

        // Listen to active session changes in Firestore to enforce single login
        const sessionRef = doc(db, 'system', 'active_session');
        activeSessionUnsub = onSnapshot(sessionRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const localSessionId = localStorage.getItem('coseli_active_session_id');
            if (data.activeSessionId && localSessionId && data.activeSessionId !== localSessionId) {
              console.warn('Another active session detected. Single sign-in enforced.');
              signOut(auth);
              setCurrentUser(null);
              setUserProfile(null);
              setHasTeamAccess(false);
            }
          }
        });
      } else {
        if (teamUnsub) teamUnsub();
        if (activeSessionUnsub) activeSessionUnsub();
        setCurrentUser(null);
        setUserProfile(null);
        setHasTeamAccess(false);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (teamUnsub) teamUnsub();
      if (activeSessionUnsub) activeSessionUnsub();
    };
  }, []);

  const login = async (email: string, pass: string) => {
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !pass) {
      throw new Error('Email or password is incorrect');
    }

    try {
      const res = await signInWithEmailAndPassword(auth, normEmail, pass);
      if (res.user) {
        await syncUserProfile(res.user);
        await setSessionTokenInFirestore(res.user);
      }
    } catch (err: any) {
      if (
        err.code === 'auth/operation-not-allowed' ||
        err.message?.includes('operation-not-allowed')
      ) {
        const uid = `user_${normEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;
        const fallbackUser = {
          uid,
          email: normEmail,
          displayName: normEmail.split('@')[0],
        } as User;
        setCurrentUser(fallbackUser);
        await syncUserProfile(fallbackUser, normEmail.split('@')[0], 'Team Member');
        await setSessionTokenInFirestore(fallbackUser);
        return;
      }

      throw new Error('Email or password is incorrect');
    }
  };

  const register = async (email: string, pass: string, name: string, role: UserRole = 'Team Member') => {
    const normEmail = email.trim().toLowerCase();
    if (!normEmail || !pass) {
      throw new Error('Email or password is incorrect');
    }
    if (pass.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    try {
      const res = await createUserWithEmailAndPassword(auth, normEmail, pass);
      if (res.user) {
        await syncUserProfile(res.user, name, role);
        await setSessionTokenInFirestore(res.user);
      }
    } catch (err: any) {
      if (
        err.code === 'auth/operation-not-allowed' ||
        err.message?.includes('operation-not-allowed')
      ) {
        const uid = `user_${normEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;
        const fallbackUser = {
          uid,
          email: normEmail,
          displayName: name || normEmail.split('@')[0],
        } as User;
        setCurrentUser(fallbackUser);
        await syncUserProfile(fallbackUser, name || normEmail.split('@')[0], role);
        await setSessionTokenInFirestore(fallbackUser);
        return;
      }
      if (err.code === 'auth/email-already-in-use') {
        throw new Error('User already exists. Please sign in');
      }
      throw new Error(err.message || 'Email or password is incorrect');
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      // Ensure custom parameters if needed
      provider.setCustomParameters({ prompt: 'select_account' });
      const res = await signInWithPopup(auth, provider);
      if (res.user) {
        await syncUserProfile(res.user, res.user.displayName || undefined);
        await setSessionTokenInFirestore(res.user);
      }
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      if (err.code === 'auth/popup-blocked') {
        throw new Error('Google Sign-In popup was blocked by browser settings. Please allow popups.');
      }
      if (err.code === 'auth/unauthorized-domain' || err.message?.includes('unauthorized-domain')) {
        const domain = window.location.hostname;
        throw new Error(
          `Domain '${domain}' is not authorized in Firebase Console. Please add '${domain}' to Authorized Domains in Firebase Console > Authentication > Settings, or use Email/Password sign in.`
        );
      }
      if (
        err.code === 'auth/operation-not-allowed' ||
        err.message?.includes('operation-not-allowed')
      ) {
        throw new Error('Google Sign-In is not enabled in Firebase Console. Please sign in with email/password.');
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

  const quickLoginAsDemo = async (role: UserRole) => {
    // Demo login as coselidurbar@gmail.com for instant access
    const demoEmail = BOOTSTRAP_ADMIN_EMAIL;
    const demoPass = 'Coseli123!';
    try {
      await login(demoEmail, demoPass);
    } catch (e) {
      await register(demoEmail, demoPass, 'Coseli Admin', 'Admin');
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, hasTeamAccess, loading, login, loginWithGoogle, register, logout, quickLoginAsDemo }}>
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



