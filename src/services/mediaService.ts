import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import { normalizeMediaItem, type MediaItem } from '../types/adminGrowth';

const MEDIA_COLLECTION = 'media';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export class MediaUploadError extends Error {
  code: 'INVALID_TYPE' | 'FILE_TOO_LARGE' | 'STORAGE_UNAVAILABLE' | 'INVALID_URL';

  constructor(
    code: 'INVALID_TYPE' | 'FILE_TOO_LARGE' | 'STORAGE_UNAVAILABLE' | 'INVALID_URL',
    message: string
  ) {
    super(message);
    this.name = 'MediaUploadError';
    this.code = code;
  }
}

export function subscribeToMedia(
  onUpdate: (items: MediaItem[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, MEDIA_COLLECTION),
    (snap) => {
      const list: MediaItem[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeMediaItem(docSnap.id, docSnap.data());
        if (normalized) list.push(normalized);
      });
      list.sort((a, b) => {
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, MEDIA_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

export async function addMediaByUrl(
  rawUrl: string,
  rawName?: string,
  rawAltText?: string
): Promise<string> {
  const safeUrl = sanitizeExternalUrl(rawUrl.trim());
  if (!safeUrl || safeUrl.length > 1000) {
    throw new MediaUploadError('INVALID_URL', 'সঠিক https:// ইমেজ URL দিন।');
  }

  let derivedName = (rawName || '').trim();
  if (!derivedName) {
    try {
      const parsed = new URL(safeUrl);
      const lastSeg = parsed.pathname.split('/').filter(Boolean).pop() || '';
      derivedName = decodeURIComponent(lastSeg).slice(0, 120) || 'ছবি';
    } catch {
      derivedName = 'ছবি';
    }
  }

  const derivedAlt = (rawAltText || '').trim().slice(0, 240);
  if (!derivedAlt) {
    throw new MediaUploadError('INVALID_URL', 'SEO ও অ্যাক্সেসিবিলিটির জন্য ছবির Alt টেক্সট লিখুন।');
  }

  try {
    const docRef = await addDoc(collection(db, MEDIA_COLLECTION), {
      url: safeUrl,
      name: derivedName.slice(0, 120),
      altText: derivedAlt,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, MEDIA_COLLECTION);
  }
}

/**
 * Attempts image upload to Firebase Storage (max 5 MB) with live progress percentage.
 * If Storage is not provisioned/enabled or rejects the upload, throws `MediaUploadError('STORAGE_UNAVAILABLE')`
 * so the UI can show an honest 1-line note and keep URL-paste working smoothly.
 */
export async function uploadMediaFile(
  file: File,
  onProgress?: (percent: number) => void,
  rawAltText?: string
): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new MediaUploadError('INVALID_TYPE', 'শুধু ইমেজ ফাইল (PNG, JPG, WebP) আপলোড করা যাবে।');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new MediaUploadError('FILE_TOO_LARGE', 'ফাইলের সাইজ সর্বোচ্চ 5 MB হতে হবে।');
  }
  const cleanAlt = (rawAltText || '').trim().slice(0, 240);
  if (!cleanAlt) {
    throw new MediaUploadError('INVALID_URL', 'আপলোডের আগে ছবির Alt টেক্সট লিখুন।');
  }
  if (!storage) {
    throw new MediaUploadError(
      'STORAGE_UNAVAILABLE',
      'Firebase Storage চালু নেই — ইমেজ URL পেস্ট করে মিডিয়া যোগ করুন।'
    );
  }

  const safeFilename = file.name
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'image';
  const storageRef = ref(storage, `media/${Date.now()}-${safeFilename}`);

  const downloadUrl = await new Promise<string>((resolve, reject) => {
    try {
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type,
      });

      // Guard against hung uploads when Storage bucket isn't initialized in GCP
      let settled = false;
      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            task.cancel();
          } catch {
            // ignore cancel error
          }
          reject(
            new MediaUploadError(
              'STORAGE_UNAVAILABLE',
              'Firebase Storage থেকে সাড়া পাওয়া যায়নি — ইমেজ URL পেস্ট করে যোগ করুন।'
            )
          );
        }
      }, 15_000);

      task.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.totalBytes > 0) {
            const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            onProgress?.(pct);
          }
        },
        () => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            reject(
              new MediaUploadError(
                'STORAGE_UNAVAILABLE',
                'Firebase Storage আপলোড চালু নেই বা অনুমতি নেই — ইমেজ URL পেস্ট করে যোগ করুন।'
              )
            );
          }
        },
        async () => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            try {
              const url = await getDownloadURL(task.snapshot.ref);
              resolve(url);
            } catch {
              reject(
                new MediaUploadError(
                  'STORAGE_UNAVAILABLE',
                  'ইমেজ URL পাওয়া যায়নি — সরাসরি URL পেস্ট করে যোগ করুন।'
                )
              );
            }
          }
        }
      );
    } catch {
      reject(
        new MediaUploadError(
          'STORAGE_UNAVAILABLE',
          'Firebase Storage চালু নেই — ইমেজ URL পেস্ট করে যোগ করুন।'
        )
      );
    }
  });

  await addMediaByUrl(downloadUrl, file.name.slice(0, 120), cleanAlt);
  return downloadUrl;
}

export async function updateMediaItem(
  id: string,
  patch: { name?: string; altText?: string }
): Promise<void> {
  const path = `${MEDIA_COLLECTION}/${id}`;
  const updateData: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim().slice(0, 120);
    if (trimmed) updateData.name = trimmed;
  }
  if (patch.altText !== undefined) {
    updateData.altText = patch.altText.trim().slice(0, 240);
  }
  if (Object.keys(updateData).length === 0) return;
  try {
    await updateDoc(doc(db, MEDIA_COLLECTION, id), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMediaItem(id: string): Promise<void> {
  const path = `${MEDIA_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, MEDIA_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
