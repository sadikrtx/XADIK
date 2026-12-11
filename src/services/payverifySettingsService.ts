import { doc, getDoc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_PAYVERIFY_SETTINGS,
  normalizePayVerifySettings,
  type PayVerifySettings,
} from '../types/payverify';

const PAYVERIFY_SETTINGS_PATH = 'settings/payverify';

function getPayVerifySettingsRef() {
  return doc(db, 'settings', 'payverify');
}

/**
 * Ensures `settings/payverify` exists in Firestore with built-in defaults ONLY when missing.
 * NEVER overwrites existing saved values. Contains NO secret keys.
 * Falls back gracefully to defaults if Firestore is unreachable.
 */
export async function ensurePayVerifySettingsSeeded(): Promise<PayVerifySettings> {
  const docRef = getPayVerifySettingsRef();

  try {
    let snap;
    try {
      snap = await getDoc(docRef);
    } catch (readError) {
      handleFirestoreError(readError, OperationType.GET, PAYVERIFY_SETTINGS_PATH);
    }

    if (snap.exists()) {
      return normalizePayVerifySettings(snap.data());
    }

    try {
      await setDoc(docRef, DEFAULT_PAYVERIFY_SETTINGS);
    } catch (writeError) {
      handleFirestoreError(writeError, OperationType.CREATE, PAYVERIFY_SETTINGS_PATH);
    }

    return DEFAULT_PAYVERIFY_SETTINGS;
  } catch {
    return DEFAULT_PAYVERIFY_SETTINGS;
  }
}

/**
 * Reads `settings/payverify` live via onSnapshot so Admin updates take effect without reload.
 */
export function subscribeToPayVerifySettings(
  onSettings: (settings: PayVerifySettings) => void
): Unsubscribe {
  const docRef = getPayVerifySettingsRef();

  try {
    return onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onSettings(normalizePayVerifySettings(snapshot.data()));
        } else {
          onSettings(DEFAULT_PAYVERIFY_SETTINGS);
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, PAYVERIFY_SETTINGS_PATH);
        } catch {
          onSettings(DEFAULT_PAYVERIFY_SETTINGS);
        }
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, PAYVERIFY_SETTINGS_PATH);
    } catch {
      onSettings(DEFAULT_PAYVERIFY_SETTINGS);
    }
    return () => {};
  }
}
