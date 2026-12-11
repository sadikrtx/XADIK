import { doc, getDoc, onSnapshot, setDoc, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeSiteSettings,
  type SiteSettings,
} from '../types/settings';

const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'site';
const SETTINGS_PATH = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;

function getSiteSettingsRef() {
  return doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
}

/**
 * Ensures `settings/site` exists in Firestore on first run.
 * NEVER overwrites an existing document or any existing saved field so admin edits survive every reload and rebuild.
 * Only backfills newly added fields (`aboutTitle`, `aboutText`, `aboutPhotoUrl`) when strictly missing.
 * Gracefully falls back to seed defaults if Firestore is unreachable.
 */
export async function ensureSiteSettingsSeeded(): Promise<SiteSettings> {
  const docRef = getSiteSettingsRef();

  try {
    let snap;
    try {
      snap = await getDoc(docRef);
    } catch (readError) {
      handleFirestoreError(readError, OperationType.GET, SETTINGS_PATH);
    }

    if (snap.exists()) {
      const existingData = snap.data() as Record<string, unknown>;
      const missingPatch: Record<string, unknown> = {};

      if (!('siteName' in existingData)) {
        missingPatch.siteName = DEFAULT_SITE_SETTINGS.siteName;
      }
      if (!('siteLogoUrl' in existingData)) {
        missingPatch.siteLogoUrl = DEFAULT_SITE_SETTINGS.siteLogoUrl ?? '';
      }
      if (!('aboutTitle' in existingData)) {
        missingPatch.aboutTitle = DEFAULT_SITE_SETTINGS.aboutTitle;
      }
      if (!('aboutText' in existingData)) {
        missingPatch.aboutText = DEFAULT_SITE_SETTINGS.aboutText;
      }
      if (!('aboutPhotoUrl' in existingData)) {
        missingPatch.aboutPhotoUrl = DEFAULT_SITE_SETTINGS.aboutPhotoUrl ?? '';
      }

      if (Object.keys(missingPatch).length > 0) {
        try {
          await updateDoc(docRef, missingPatch);
        } catch (patchError) {
          try {
            handleFirestoreError(patchError, OperationType.UPDATE, SETTINGS_PATH);
          } catch {
            // Fall back cleanly with in-memory merged defaults without crashing UI.
          }
        }
      }

      return normalizeSiteSettings({ ...missingPatch, ...existingData });
    }

    try {
      await setDoc(docRef, DEFAULT_SITE_SETTINGS);
    } catch (writeError) {
      handleFirestoreError(writeError, OperationType.CREATE, SETTINGS_PATH);
    }

    return DEFAULT_SITE_SETTINGS;
  } catch {
    // Structured error already logged via handleFirestoreError; never crash or hang UI.
    return DEFAULT_SITE_SETTINGS;
  }
}

/**
 * Subscribes live to `settings/site` via onSnapshot so admin edits appear immediately.
 * Falls back to seed defaults on error or missing document without crashing.
 */
export function subscribeToSiteSettings(
  onSettings: (settings: SiteSettings) => void
): Unsubscribe {
  const docRef = getSiteSettingsRef();

  try {
    return onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onSettings(normalizeSiteSettings(snapshot.data()));
        } else {
          onSettings(DEFAULT_SITE_SETTINGS);
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, SETTINGS_PATH);
        } catch {
          // Structured error logged; fall back silently to built-in seed defaults.
          onSettings(DEFAULT_SITE_SETTINGS);
        }
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, SETTINGS_PATH);
    } catch {
      onSettings(DEFAULT_SITE_SETTINGS);
    }
    return () => {};
  }
}
