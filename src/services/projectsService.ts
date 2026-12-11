import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  normalizeProject,
  SEED_PROJECTS,
  type PortfolioProject,
} from '../types/project';

const PROJECTS_COLLECTION = 'projects';
const PROJECTS_CACHE_KEY = 'xadik_projects_cache_v1';
const SAFE_SLUG_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

let memoryProjectsCache: PortfolioProject[] | null = null;
const prefetchedImageUrls = new Set<string>();

function sortProjectsByOrder(list: PortfolioProject[]): PortfolioProject[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Synchronously reads cached projects from memory or localStorage so Home and
 * `/project/:slug` paint immediately without waiting for a Firestore round-trip.
 */
export function readCachedProjects(): PortfolioProject[] | null {
  if (memoryProjectsCache && memoryProjectsCache.length > 0) {
    return memoryProjectsCache;
  }
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(PROJECTS_CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const items: PortfolioProject[] = [];
    for (const entry of parsed) {
      if (entry && typeof entry === 'object' && 'slug' in entry) {
        const fallbackId = typeof (entry as Record<string, unknown>).slug === 'string'
          ? String((entry as Record<string, unknown>).slug)
          : '';
        const normalized = normalizeProject(entry, fallbackId);
        if (normalized && normalized.active) {
          items.push(normalized);
        }
      }
    }
    if (items.length === 0) return null;

    const sorted = sortProjectsByOrder(items);
    memoryProjectsCache = sorted;
    return sorted;
  } catch {
    return null;
  }
}

export function writeCachedProjects(projects: PortfolioProject[]): void {
  const sorted = sortProjectsByOrder(projects);
  memoryProjectsCache = sorted;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROJECTS_CACHE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore quota or storage restriction errors silently.
  }
}

/**
 * Warms browser image cache for a project's primary banner and gallery images on hover/focus.
 */
export function prefetchProjectAssets(project: PortfolioProject): void {
  if (typeof window === 'undefined') return;
  const urls: string[] = [];
  if (project.imageUrl) urls.push(project.imageUrl);
  if (Array.isArray(project.galleryImages)) {
    for (const img of project.galleryImages.slice(0, 4)) {
      if (img) urls.push(img);
    }
  }

  for (const rawUrl of urls) {
    const trimmed = rawUrl.trim();
    if (!trimmed || prefetchedImageUrls.has(trimmed)) continue;
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://') && !trimmed.startsWith('/')) {
      continue;
    }
    prefetchedImageUrls.add(trimmed);
    const img = new window.Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.src = trimmed;
  }
}

/**
 * Direct single-document lookup for a project slug (used only when an uncached custom slug
 * is opened directly before the full collection snapshot completes).
 */
export async function fetchProjectBySlugFast(slug: string): Promise<PortfolioProject | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug || !SAFE_SLUG_PATTERN.test(cleanSlug)) return null;

  const path = `${PROJECTS_COLLECTION}/${cleanSlug}`;
  try {
    const snap = await getDoc(doc(db, PROJECTS_COLLECTION, cleanSlug));
    if (!snap.exists()) return null;
    const normalized = normalizeProject(snap.data(), snap.id);
    if (!normalized || !normalized.active) return null;
    return normalized;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return null;
    }
  }
}

/**
 * Seeds each of the 6 projects ONLY if a document with that slug does not yet exist.
 * NEVER overwrites an existing document (even if edited or set to active: false).
 * Gracefully absorbs offline/network failures so the UI never hangs or crashes.
 */
export async function ensureProjectsSeeded(): Promise<boolean> {
  try {
    await Promise.all(
      SEED_PROJECTS.map(async (seedProject) => {
        const docRef = doc(db, PROJECTS_COLLECTION, seedProject.slug);
        const path = `${PROJECTS_COLLECTION}/${seedProject.slug}`;

        let snap;
        try {
          snap = await getDoc(docRef);
        } catch (readError) {
          handleFirestoreError(readError, OperationType.GET, path);
        }

        if (snap.exists()) {
          return;
        }

        try {
          await setDoc(docRef, seedProject);
        } catch (writeError) {
          handleFirestoreError(writeError, OperationType.CREATE, path);
        }
      })
    );
    return true;
  } catch {
    // Structured error already logged via handleFirestoreError; fallback stays active.
    return false;
  }
}

/**
 * Subscribes live to active projects in Firestore (`where('active', '==', true)`),
 * sorted ascending by `sortOrder`. Falls back cleanly to built-in seed projects on failure.
 */
export function subscribeToActiveProjects(
  onUpdate: (projects: PortfolioProject[], fromFirestore: boolean) => void,
  onFallback: () => void
): Unsubscribe {
  try {
    const activeQuery = query(
      collection(db, PROJECTS_COLLECTION),
      where('active', '==', true)
    );

    return onSnapshot(
      activeQuery,
      (snapshot) => {
        const items: PortfolioProject[] = [];
        snapshot.forEach((docSnap) => {
          const normalized = normalizeProject(docSnap.data(), docSnap.id);
          if (normalized && normalized.active) {
            items.push(normalized);
          }
        });
        const sorted = sortProjectsByOrder(items);
        if (sorted.length > 0) {
          writeCachedProjects(sorted);
        }
        onUpdate(sorted, true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
        } catch {
          // Structured error logged; fall back to built-in seed defaults.
          onFallback();
        }
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, PROJECTS_COLLECTION);
    } catch {
      onFallback();
    }
    return () => {};
  }
}
