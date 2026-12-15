import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  normalizeChangelogEntry,
  normalizeRoadmapItem,
  type ChangelogEntry,
  type ChangelogType,
  type RoadmapColumn,
  type RoadmapItem,
} from '../types/proofAndUpdates';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';

const CHANGELOG_COLLECTION = 'changelog';
const ROADMAP_COLLECTION = 'roadmap';
const DEVICE_ID_STORAGE_KEY = 'xadik_device_id_v1';
const VOTED_IDS_STORAGE_KEY = 'xadik_roadmap_voted_v1';

export function subscribeToChangelog(
  onUpdate: (entries: ChangelogEntry[]) => void,
  onError?: () => void
): Unsubscribe {
  return onSnapshot(
    collection(db, CHANGELOG_COLLECTION),
    (snap) => {
      const items: ChangelogEntry[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeChangelogEntry(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CHANGELOG_COLLECTION);
      } catch {
        onUpdate([]);
        onError?.();
      }
    }
  );
}

export function subscribeToRoadmap(
  onUpdate: (items: RoadmapItem[]) => void,
  onError?: () => void
): Unsubscribe {
  return onSnapshot(
    collection(db, ROADMAP_COLLECTION),
    (snap) => {
      const items: RoadmapItem[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeRoadmapItem(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => b.votes - a.votes || a.sortOrder - b.sortOrder);
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ROADMAP_COLLECTION);
      } catch {
        onUpdate([]);
        onError?.();
      }
    }
  );
}

export interface SaveChangelogInput {
  productSlug: string;
  productName: string;
  date: string;
  type: ChangelogType;
  titleBn: string;
  titleEn: string;
  linesBn: string[];
  linesEn: string[];
}

export async function saveChangelogEntry(
  input: SaveChangelogInput,
  existingId?: string
): Promise<void> {
  const cleanLinesBn = input.linesBn
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((s) => s.slice(0, 300));
  const cleanLinesEn = input.linesEn
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((s) => s.slice(0, 300));

  const payload = {
    productSlug: input.productSlug.trim().slice(0, 100) || 'all',
    productName: input.productName.trim().slice(0, 120) || 'XADIK',
    date: /^\d{4}-\d{2}-\d{2}$/.test(input.date.trim())
      ? input.date.trim()
      : new Date().toISOString().slice(0, 10),
    type: input.type,
    titleBn: input.titleBn.trim().slice(0, 200),
    titleEn: (input.titleEn.trim() || input.titleBn.trim()).slice(0, 200),
    linesBn: cleanLinesBn,
    linesEn: cleanLinesEn.length > 0 ? cleanLinesEn : cleanLinesBn,
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, CHANGELOG_COLLECTION, existingId), stripUndefinedDeep(payload));
    } else {
      await addDoc(
        collection(db, CHANGELOG_COLLECTION),
        stripUndefinedDeep({
          ...payload,
          createdAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      existingId ? `${CHANGELOG_COLLECTION}/${existingId}` : CHANGELOG_COLLECTION
    );
  }
}

export async function deleteChangelogEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, CHANGELOG_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${CHANGELOG_COLLECTION}/${id}`);
  }
}

export interface SaveRoadmapInput {
  productSlug: string;
  productName: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  column: RoadmapColumn;
  sortOrder?: number;
}

export async function saveRoadmapItem(
  input: SaveRoadmapInput,
  existingId?: string
): Promise<void> {
  const payload = {
    productSlug: input.productSlug.trim().slice(0, 100) || 'all',
    productName: input.productName.trim().slice(0, 120) || 'XADIK',
    titleBn: input.titleBn.trim().slice(0, 200),
    titleEn: (input.titleEn.trim() || input.titleBn.trim()).slice(0, 200),
    descriptionBn: input.descriptionBn.trim().slice(0, 500),
    descriptionEn: (input.descriptionEn.trim() || input.descriptionBn.trim()).slice(0, 500),
    column: input.column,
    sortOrder: Math.max(0, Math.floor(input.sortOrder ?? 0)),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, ROADMAP_COLLECTION, existingId), stripUndefinedDeep(payload));
    } else {
      await addDoc(
        collection(db, ROADMAP_COLLECTION),
        stripUndefinedDeep({
          ...payload,
          votes: 0,
          createdAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      existingId ? `${ROADMAP_COLLECTION}/${existingId}` : ROADMAP_COLLECTION
    );
  }
}

export async function deleteRoadmapItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ROADMAP_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ROADMAP_COLLECTION}/${id}`);
  }
}

export function getOrCreateDeviceVoteId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
    return id;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getVotedRoadmapIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VOTED_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function markVotedLocally(itemId: string): void {
  try {
    const current = new Set(getVotedRoadmapIds());
    current.add(itemId);
    window.localStorage.setItem(VOTED_IDS_STORAGE_KEY, JSON.stringify(Array.from(current)));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Atomically casts ONE vote per device for a roadmap item using a Firestore batch:
 * 1) Creates `roadmap/{itemId}/voters/{deviceId}` (rules enforce `!exists`, preventing duplicate votes)
 * 2) Increments `roadmap/{itemId}.votes` by +1 (rules enforce atomic sentinel creation + exact +1 delta)
 */
export async function voteForRoadmapItem(
  itemId: string
): Promise<'voted' | 'already-voted' | 'error'> {
  if (getVotedRoadmapIds().includes(itemId)) {
    return 'already-voted';
  }
  const deviceId = getOrCreateDeviceVoteId();
  try {
    const batch = writeBatch(db);
    const voterRef = doc(db, ROADMAP_COLLECTION, itemId, 'voters', deviceId);
    const itemRef = doc(db, ROADMAP_COLLECTION, itemId);
    batch.set(voterRef, {
      deviceId,
      createdAt: serverTimestamp(),
    });
    batch.update(itemRef, {
      votes: increment(1),
      lastVoterId: deviceId,
    });
    await batch.commit();
    markVotedLocally(itemId);
    return 'voted';
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (/permission|already/i.test(msg)) {
      markVotedLocally(itemId);
      return 'already-voted';
    }
    return 'error';
  }
}
