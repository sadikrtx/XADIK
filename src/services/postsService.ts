import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { normalizePost, type BlogPost, type PostCategory } from '../types/blog';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';

const POSTS_COLLECTION = 'posts';

/**
 * Subscribes live to published blog posts ONLY (for public Navbar/Blog/Sitemap).
 * Seeds ZERO posts — if empty, returns an empty array honestly.
 */
export function subscribeToPublishedPosts(
  onUpdate: (posts: BlogPost[]) => void,
  onError?: () => void
): Unsubscribe {
  const q = query(collection(db, POSTS_COLLECTION), where('published', '==', true));

  return onSnapshot(
    q,
    (snap) => {
      const items: BlogPost[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizePost(docSnap.id, docSnap.data());
        if (normalized && normalized.published) {
          items.push(normalized);
        }
      });
      items.sort((a, b) => {
        const aMs = (a.publishedAt ?? a.createdAt)?.getTime() ?? 0;
        const bMs = (b.publishedAt ?? b.createdAt)?.getTime() ?? 0;
        return bMs - aMs || a.slug.localeCompare(b.slug);
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
      } catch {
        onUpdate([]);
        onError?.();
      }
    }
  );
}

/**
 * Direct lookup of a single published post by slug (for `/blog/:slug`).
 * Drafts (`published: false`) are rejected by Firestore rules and also filtered client-side.
 */
export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]{2,120}$/.test(cleanSlug)) return null;
  const path = `${POSTS_COLLECTION}/${cleanSlug}`;
  try {
    const snap = await getDoc(doc(db, POSTS_COLLECTION, cleanSlug));
    if (!snap.exists()) return null;
    const normalized = normalizePost(snap.id, snap.data());
    if (!normalized || !normalized.published) return null;
    return normalized;
  } catch {
    return null;
  }
}

/**
 * Admin-only live subscription to all posts (drafts + published).
 */
export function subscribeToAllPosts(
  onUpdate: (posts: BlogPost[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, POSTS_COLLECTION),
    (snap) => {
      const items: BlogPost[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizePost(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        const aMs = (a.updatedAt ?? a.publishedAt ?? a.createdAt)?.getTime() ?? 0;
        const bMs = (b.updatedAt ?? b.publishedAt ?? b.createdAt)?.getTime() ?? 0;
        return bMs - aMs || a.slug.localeCompare(b.slug);
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

export interface SavePostInput {
  slug: string;
  titleBn: string;
  titleEn: string;
  excerptBn: string;
  excerptEn: string;
  bodyBn: string;
  bodyEn: string;
  coverImageUrl: string;
  category: PostCategory;
  relatedProjectSlug: string;
  seoDescription?: string;
  tags?: string[];
  published: boolean;
}

export function slugifyPostTitle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

export async function savePost(input: SavePostInput, isNew: boolean): Promise<BlogPost> {
  const cleanSlug = input.slug.trim().toLowerCase();
  if (!/^[a-z0-9-]{2,120}$/.test(cleanSlug)) {
    throw new Error('INVALID_SLUG');
  }

  const titleBn = input.titleBn.trim().slice(0, 200);
  const titleEn = input.titleEn.trim().slice(0, 200);
  if (!titleBn && !titleEn) {
    throw new Error('TITLE_REQUIRED');
  }

  const path = `${POSTS_COLLECTION}/${cleanSlug}`;
  const ref = doc(db, POSTS_COLLECTION, cleanSlug);

  try {
    const existingSnap = await getDoc(ref);
    if (isNew && existingSnap.exists()) {
      throw new Error('SLUG_ALREADY_EXISTS');
    }

    const prevData = existingSnap.exists() ? (existingSnap.data() as Record<string, unknown>) : null;
    const prevPublishedAt = prevData?.publishedAt ?? null;
    const wasPublished = Boolean(prevData?.published);

    const payload: Record<string, unknown> = {
      slug: cleanSlug,
      titleBn: titleBn || titleEn,
      titleEn: titleEn || titleBn,
      excerptBn: input.excerptBn.trim().slice(0, 500),
      excerptEn: input.excerptEn.trim().slice(0, 500),
      bodyBn: input.bodyBn.trim().slice(0, 20000),
      bodyEn: input.bodyEn.trim().slice(0, 20000),
      coverImageUrl: input.coverImageUrl.trim().slice(0, 1000),
      category: input.category,
      relatedProjectSlug: input.relatedProjectSlug.trim().toLowerCase().slice(0, 120),
      seoDescription: (input.seoDescription ?? '').trim().slice(0, 300),
      tags: (input.tags ?? [])
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8),
      published: Boolean(input.published),
      updatedAt: serverTimestamp(),
    };

    if (input.published) {
      if (isNew || !wasPublished || !prevPublishedAt) {
        payload.publishedAt = serverTimestamp();
      } else {
        payload.publishedAt = prevPublishedAt;
      }
    } else if (!isNew && prevPublishedAt) {
      payload.publishedAt = prevPublishedAt;
    } else {
      payload.publishedAt = null;
    }

    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, stripUndefinedDeep(payload));
    } else {
      await updateDoc(ref, stripUndefinedDeep(payload));
    }

    const fresh = await getDoc(ref);
    const normalized = fresh.exists() ? normalizePost(fresh.id, fresh.data()) : null;
    if (!normalized) {
      throw new Error('RELOAD_FAILED');
    }
    return normalized;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'INVALID_SLUG' ||
        error.message === 'TITLE_REQUIRED' ||
        error.message === 'SLUG_ALREADY_EXISTS' ||
        error.message === 'RELOAD_FAILED')
    ) {
      throw error;
    }
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function togglePostPublished(slug: string, published: boolean): Promise<void> {
  const cleanSlug = slug.trim().toLowerCase();
  const path = `${POSTS_COLLECTION}/${cleanSlug}`;
  const ref = doc(db, POSTS_COLLECTION, cleanSlug);
  try {
    const updateData: Record<string, unknown> = {
      published,
      updatedAt: serverTimestamp(),
    };
    if (published) {
      const snap = await getDoc(ref);
      const existing = snap.exists() ? (snap.data() as Record<string, unknown>) : null;
      if (!existing?.publishedAt) {
        updateData.publishedAt = serverTimestamp();
      }
    }
    await updateDoc(ref, stripUndefinedDeep(updateData));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePost(slug: string): Promise<void> {
  const cleanSlug = slug.trim().toLowerCase();
  const path = `${POSTS_COLLECTION}/${cleanSlug}`;
  try {
    await deleteDoc(doc(db, POSTS_COLLECTION, cleanSlug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
