import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeProduct, SEED_PRODUCTS, type Product } from '../types/product';
import type { PortfolioProject } from '../types/project';

const PRODUCTS_COLLECTION = 'products';
const SAFE_DOC_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const PRODUCTS_CACHE_KEY = 'xadik_products_v1';
const PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;

let activeProductsCache: { items: Product[]; fetchedAt: number } | null = null;
let inflightProductsRequest: Promise<Product[]> | null = null;
let seedAttempted = false;

export function sortProducts(items: Product[]): Product[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function readCachedProducts(): Product[] {
  if (activeProductsCache && activeProductsCache.items.length > 0) {
    return activeProductsCache.items;
  }
  if (typeof window === 'undefined') return [...SEED_PRODUCTS];
  try {
    const raw = window.localStorage.getItem(PRODUCTS_CACHE_KEY);
    if (!raw) return [...SEED_PRODUCTS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEED_PRODUCTS];
    const normalized = parsed
      .map((item) => {
        const id =
          item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string'
            ? (item as { id: string }).id
            : '';
        return normalizeProduct(id, item);
      })
      .filter((item): item is Product => item !== null && item.active);
    return normalized.length > 0 ? sortProducts(normalized) : [...SEED_PRODUCTS];
  } catch {
    return [...SEED_PRODUCTS];
  }
}

export function writeCachedProducts(products: Product[]): void {
  const sorted = sortProducts(products.filter((p) => p.active));
  activeProductsCache = { items: sorted, fetchedAt: Date.now() };
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota errors
  }
}

function buildSeedPayload(product: Product) {
  return {
    slug: product.slug,
    name: product.name,
    taglineBn: product.taglineBn,
    taglineEn: product.taglineEn,
    descriptionBn: product.descriptionBn,
    descriptionEn: product.descriptionEn,
    featuresBn: [...product.featuresBn],
    featuresEn: [...product.featuresEn],
    category: product.category,
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [] as string[],
    deliveryType: product.deliveryType,
    deliveryFileUrl: '',
    featured: product.featured,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: product.sortOrder,
    active: true,
  };
}

/**
 * Seeds ONLY missing product documents by slug. Never overwrites existing Firestore docs.
 */
export async function ensureProductsSeeded(forceCheck = false): Promise<void> {
  if (seedAttempted && !forceCheck) return;
  seedAttempted = true;

  for (const seed of SEED_PRODUCTS) {
    const docRef = doc(db, PRODUCTS_COLLECTION, seed.slug);
    const path = `${PRODUCTS_COLLECTION}/${seed.slug}`;
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        await setDoc(docRef, buildSeedPayload(seed));
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch {
        // Keep public store resilient even if Firestore is offline or restricted
      }
    }
  }
}

/**
 * Live subscription to active products ordered by sortOrder.
 * Falls back to built-in SEED_PRODUCTS if Firestore is unreachable.
 */
export function subscribeToActiveProducts(
  onUpdate: (products: Product[], fromLive: boolean) => void
): Unsubscribe {
  const q = query(collection(db, PRODUCTS_COLLECTION), where('active', '==', true));

  try {
    return onSnapshot(
      q,
      (snapshot) => {
        const items: Product[] = [];
        snapshot.forEach((docSnap) => {
          const normalized = normalizeProduct(docSnap.id, docSnap.data());
          if (normalized && normalized.active) {
            items.push(normalized);
          }
        });

        const sorted = sortProducts(items);
        if (sorted.length > 0) {
          writeCachedProducts(sorted);
          onUpdate(sorted, true);
        } else {
          // If collection is empty right before first-visit seeding completes, keep seeds visible
          onUpdate(readCachedProducts(), true);
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
        } catch {
          // Fallback silently to cached/seed products
        }
        onUpdate(readCachedProducts(), false);
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
    } catch {
      // Fallback silently to cached/seed products
    }
    onUpdate(readCachedProducts(), false);
    return () => {};
  }
}

/**
 * Returns the cached active Store products list (deduplicating concurrent fetches)
 * so Project Detail pages can check for a linked Store product without slowing render.
 */
export async function getActiveProductsCached(): Promise<Product[]> {
  if (
    activeProductsCache &&
    Date.now() - activeProductsCache.fetchedAt < PRODUCTS_CACHE_TTL_MS
  ) {
    return activeProductsCache.items;
  }

  if (inflightProductsRequest) {
    return inflightProductsRequest;
  }

  inflightProductsRequest = (async () => {
    try {
      const q = query(collection(db, PRODUCTS_COLLECTION), where('active', '==', true));
      const snapshot = await getDocs(q);
      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        const normalized = normalizeProduct(docSnap.id, docSnap.data());
        if (normalized && normalized.active) {
          items.push(normalized);
        }
      });
      if (items.length > 0) {
        const sorted = sortProducts(items);
        writeCachedProducts(sorted);
        return sorted;
      }
      return readCachedProducts();
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
      } catch {
        // Absorb error so Store lookup never blocks or crashes pages
      }
      return readCachedProducts();
    } finally {
      inflightProductsRequest = null;
    }
  })();

  return inflightProductsRequest;
}

/**
 * Synchronously peeks at already-fetched active products in memory (returns null if not fetched yet).
 */
export function peekActiveProductsCache(): Product[] | null {
  return activeProductsCache ? activeProductsCache.items : null;
}

/**
 * Finds an active Store product linked to a given portfolio project (exact slug/id or normalized name match).
 */
export function findLinkedProductForProject(
  products: Product[],
  project: Pick<PortfolioProject, 'slug' | 'name'>
): Product | null {
  const targetSlug = project.slug.trim().toLowerCase();
  const targetName = project.name.trim().toLowerCase();

  return (
    products.find(
      (product) =>
        product.active &&
        (product.slug.toLowerCase() === targetSlug ||
          product.id.toLowerCase() === targetSlug ||
          product.name.trim().toLowerCase() === targetName ||
          product.name.trim().toLowerCase().startsWith(`${targetName} `))
    ) ?? null
  );
}

/**
 * Reads a product FRESH from Firestore by slug (or doc ID).
 * Supports both slug-keyed product docs and auto-ID docs with a `slug` field.
 */
export async function getProductBySlugFresh(slug: string): Promise<Product | null> {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  // 1. Direct lookup if slug is a valid Firestore document ID
  if (SAFE_DOC_ID_PATTERN.test(trimmed)) {
    const directPath = `${PRODUCTS_COLLECTION}/${trimmed}`;
    try {
      const snap = await getDoc(doc(db, PRODUCTS_COLLECTION, trimmed));
      if (snap.exists()) {
        return normalizeProduct(snap.id, snap.data());
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.GET, directPath);
      } catch {
        // Continue to query fallback below
      }
    }
  }

  // 2. Fallback query by `slug` field (active == true matches security rule for list)
  try {
    const q = query(
      collection(db, PRODUCTS_COLLECTION),
      where('slug', '==', trimmed),
      where('active', '==', true),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const firstDoc = snapshot.docs[0];
      return normalizeProduct(firstDoc.id, firstDoc.data());
    }
    return null;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
    } catch {
      return null;
    }
  }
}

export function getSeedProductBySlug(slug: string): Product | null {
  const trimmed = slug.trim().toLowerCase();
  return SEED_PRODUCTS.find((p) => p.slug === trimmed) ?? null;
}
