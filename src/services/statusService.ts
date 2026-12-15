import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_OWN_SERVICES,
  normalizeServiceStatus,
  normalizeStatusIncident,
  type ServiceStatusRecord,
  type StatusIncident,
} from '../types/status';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';

const SERVICE_STATUS_COLLECTION = 'serviceStatus';
const INCIDENTS_COLLECTION = 'statusIncidents';

export function subscribeToServiceStatuses(
  onUpdate: (services: ServiceStatusRecord[]) => void,
  onError?: () => void
): Unsubscribe {
  return onSnapshot(
    collection(db, SERVICE_STATUS_COLLECTION),
    (snap) => {
      const byId = new Map<string, ServiceStatusRecord>();
      for (const def of DEFAULT_OWN_SERVICES) {
        byId.set(def.id, { ...def });
      }
      snap.forEach((docSnap) => {
        const fallback = byId.get(docSnap.id);
        byId.set(docSnap.id, normalizeServiceStatus(docSnap.id, docSnap.data(), fallback));
      });
      const list = Array.from(byId.values()).sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      );
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SERVICE_STATUS_COLLECTION);
      } catch {
        onUpdate(DEFAULT_OWN_SERVICES.map((s) => ({ ...s })));
        onError?.();
      }
    }
  );
}

export function subscribeToStatusIncidents(
  onUpdate: (incidents: StatusIncident[]) => void,
  onError?: () => void
): Unsubscribe {
  return onSnapshot(
    collection(db, INCIDENTS_COLLECTION),
    (snap) => {
      const items: StatusIncident[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeStatusIncident(docSnap.id, docSnap.data());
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
        handleFirestoreError(error, OperationType.LIST, INCIDENTS_COLLECTION);
      } catch {
        onUpdate([]);
        onError?.();
      }
    }
  );
}

export interface SaveServiceMonitorInput {
  id: string;
  name: string;
  liveUrl: string;
  healthUrl: string;
  sortOrder: number;
  existing?: ServiceStatusRecord;
}

export async function saveServiceMonitorConfigs(items: SaveServiceMonitorInput[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      const ref = doc(db, SERVICE_STATUS_COLLECTION, item.id);
      const ex = item.existing;
      batch.set(
        ref,
        stripUndefinedDeep({
          id: item.id,
          name: item.name.trim().slice(0, 100),
          liveUrl: item.liveUrl.trim().slice(0, 500),
          healthUrl: item.healthUrl.trim().slice(0, 500),
          status: ex ? ex.status : 'unchecked',
          latencyMs: ex ? ex.latencyMs : null,
          lastCheckedAt: ex ? ex.lastCheckedAt : null,
          totalChecks30d: ex ? ex.totalChecks30d : 0,
          upChecks30d: ex ? ex.upChecks30d : 0,
          uptime30d: ex ? ex.uptime30d : null,
          sortOrder: Math.max(0, Math.floor(item.sortOrder)),
        }),
        { merge: true }
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SERVICE_STATUS_COLLECTION);
  }
}

export interface SaveIncidentInput {
  productId: string;
  productName: string;
  date: string;
  noteBn: string;
  noteEn: string;
  resolved: boolean;
}

export async function createStatusIncident(input: SaveIncidentInput): Promise<void> {
  try {
    await addDoc(
      collection(db, INCIDENTS_COLLECTION),
      stripUndefinedDeep({
        productId: input.productId.trim().slice(0, 80) || 'all',
        productName: input.productName.trim().slice(0, 100) || 'XADIK',
        date: /^\d{4}-\d{2}-\d{2}$/.test(input.date.trim())
          ? input.date.trim()
          : new Date().toISOString().slice(0, 10),
        noteBn: input.noteBn.trim().slice(0, 1000),
        noteEn: (input.noteEn.trim() || input.noteBn.trim()).slice(0, 1000),
        resolved: Boolean(input.resolved),
        createdAt: serverTimestamp(),
        resolvedAt: input.resolved ? serverTimestamp() : null,
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, INCIDENTS_COLLECTION);
  }
}

export async function updateStatusIncident(
  id: string,
  patch: Partial<SaveIncidentInput>
): Promise<void> {
  const path = `${INCIDENTS_COLLECTION}/${id}`;
  const clean: Record<string, unknown> = {};
  if (patch.productId !== undefined) clean.productId = patch.productId.trim().slice(0, 80) || 'all';
  if (patch.productName !== undefined) {
    clean.productName = patch.productName.trim().slice(0, 100) || 'XADIK';
  }
  if (patch.date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(patch.date.trim())) {
    clean.date = patch.date.trim();
  }
  if (patch.noteBn !== undefined) clean.noteBn = patch.noteBn.trim().slice(0, 1000);
  if (patch.noteEn !== undefined) clean.noteEn = patch.noteEn.trim().slice(0, 1000);
  if (patch.resolved !== undefined) {
    clean.resolved = Boolean(patch.resolved);
    clean.resolvedAt = patch.resolved ? serverTimestamp() : null;
  }
  try {
    await updateDoc(doc(db, INCIDENTS_COLLECTION, id), stripUndefinedDeep(clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStatusIncident(id: string): Promise<void> {
  const path = `${INCIDENTS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, INCIDENTS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function triggerWorkerHealthCheck(
  deliveryWorkerUrl: string
): Promise<{ ok: boolean; checked?: number; error?: string }> {
  const cleanUrl = deliveryWorkerUrl.trim().replace(/\/+$/, '');
  if (!/^https:\/\//i.test(cleanUrl)) {
    return { ok: false, error: 'Worker URL সেট করা নেই।' };
  }
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'অ্যাডমিন লগইন প্রয়োজন।' };
  }
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${cleanUrl}/health-check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) {
      return { ok: false, error: `Worker উত্তর দেয়নি (${res.status})।` };
    }
    const data = (await res.json()) as { ok?: boolean; checked?: number };
    return { ok: Boolean(data.ok), checked: typeof data.checked === 'number' ? data.checked : 0 };
  } catch {
    return { ok: false, error: 'Worker-এ কানেক্ট করা যায়নি।' };
  }
}

export async function ensureServiceStatusDocExists(service: ServiceStatusRecord): Promise<void> {
  const ref = doc(db, SERVICE_STATUS_COLLECTION, service.id);
  await setDoc(
    ref,
    stripUndefinedDeep({
      id: service.id,
      name: service.name,
      liveUrl: service.liveUrl,
      healthUrl: service.healthUrl,
      status: service.status,
      latencyMs: service.latencyMs,
      lastCheckedAt: service.lastCheckedAt,
      totalChecks30d: service.totalChecks30d,
      upChecks30d: service.upChecks30d,
      uptime30d: service.uptime30d,
      sortOrder: service.sortOrder,
    }),
    { merge: true }
  );
}
