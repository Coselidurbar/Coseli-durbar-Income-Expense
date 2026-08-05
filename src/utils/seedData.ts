import { db, logActivity, DEFAULT_BUSINESS_ID } from '../lib/firebase';
import { collection, getDocs, doc, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

const COLLECTIONS_TO_CLEAR = [
  'products',
  'digitalGifts',
  'orders',
  'finance',
  'inventory',
  'customers',
  'marketingCalendar',
  'contentPlanner',
  'checklist',
  'collaborators',
  'suppliers',
  'returnsFeedback',
  'goals',
  'giftIdeas',
  'activities'
];

export async function clearAllSampleWorkspaceData(userEmail: string = 'coselidurbar@gmail.com') {
  if (!db) return false;
  try {
    const bizId = DEFAULT_BUSINESS_ID;
    console.log('Clearing all sample data from workspace...');

    for (const colName of COLLECTIONS_TO_CLEAR) {
      const colRef = collection(db, `businesses/${bizId}/${colName}`);
      const snap = await getDocs(colRef);
      for (const docItem of snap.docs) {
        await deleteDoc(doc(db, `businesses/${bizId}/${colName}`, docItem.id));
      }
    }

    // Ensure business root doc exists
    const bizRef = doc(db, 'businesses', bizId);
    await setDoc(bizRef, {
      businessName: 'Coseli Durbar',
      orderPrefix: 'CD-',
      currencySymbol: 'Rs.',
      updatedAt: serverTimestamp(),
    }, { merge: true });

    // Ensure settings config exists with dropdown categories
    const settingsConfigRef = doc(db, `businesses/${bizId}/settings`, 'config');
    await setDoc(settingsConfigRef, {
      productCategories: ['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos', 'Leaf Art', 'Keychains', 'Lockets'],
      expenseCategories: ['Raw Materials', 'Packaging', 'Marketing/Ads', 'Delivery/Shipping', 'Tools & Equipment', 'Rent/Utilities', 'Platform/Software Fees', 'Other'],
      paymentMethods: ['eSewa', 'Khalti', 'Bank Transfer', 'Cash on Delivery'],
      orderStatuses: ['Pending', 'In Progress', 'Delivered'],
      updatedAt: serverTimestamp(),
      updatedBy: userEmail
    }, { merge: true });

    console.log('Sample data cleared successfully!');
    return true;
  } catch (error) {
    console.error('Error clearing workspace sample data:', error);
    return false;
  }
}

export async function seedInitialDataIfEmpty(userEmail: string = 'coselidurbar@gmail.com') {
  if (!db) return false;
  try {
    const bizId = DEFAULT_BUSINESS_ID;
    const bizRef = doc(db, 'businesses', bizId);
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

    // Ensure settings config doc exists
    const settingsConfigRef = doc(db, `businesses/${bizId}/settings`, 'config');
    const settingsSnap = await getDoc(settingsConfigRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsConfigRef, {
        productCategories: ['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos', 'Leaf Art', 'Keychains', 'Lockets'],
        expenseCategories: ['Raw Materials', 'Packaging', 'Marketing/Ads', 'Delivery/Shipping', 'Tools & Equipment', 'Rent/Utilities', 'Platform/Software Fees', 'Other'],
        paymentMethods: ['eSewa', 'Khalti', 'Bank Transfer', 'Cash on Delivery'],
        orderStatuses: ['Pending', 'In Progress', 'Delivered'],
        createdAt: serverTimestamp(),
        updatedBy: userEmail
      });
    }

    // Initialize root documents if they don't exist yet, without wiping user collections
    return true;
  } catch (error) {
    console.error('Error initializing workspace:', error);
    return false;
  }
}

export const seedDatabaseIfEmpty = seedInitialDataIfEmpty;
