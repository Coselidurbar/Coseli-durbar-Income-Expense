import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

export const firebaseConfig = {
  apiKey: "AIzaSyBCIsuOJbxvdsKr6CTPYYd331XIxUYTrnU",
  authDomain: "coseli-durbar-income-expenses.firebaseapp.com",
  projectId: "coseli-durbar-income-expenses",
  storageBucket: "coseli-durbar-income-expenses.firebasestorage.app",
  messagingSenderId: "60773404217",
  appId: "1:60773404217:web:aaf85d2a6607eb171587e8"
};

// Primary app for Firebase Auth using the configured credentials
export const app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Firestore App configured with deployed permissions rule database
const dbApp = getApps().find(a => a.name === 'appletDb') || initializeApp(appletConfig, 'appletDb');
export const db = getFirestore(dbApp, appletConfig.firestoreDatabaseId);

export const DEFAULT_BUSINESS_ID = 'coseli-durbar-main';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Notice:', errInfo.error, `(Op: ${operationType}, Path: ${path})`);
}

export async function logActivity(
  moduleName: string,
  text: string,
  userEmail: string = 'Team Member',
  businessId: string = DEFAULT_BUSINESS_ID
) {
  if (!db) return;
  try {
    const actPath = `businesses/${businessId}/activities`;
    await addDoc(collection(db, actPath), {
      module: moduleName,
      text,
      userEmail,
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: userEmail
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}

// Connection initialized successfully



