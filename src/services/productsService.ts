import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeProduct, type Product } from '../types/product';
import type { PortfolioProject } from '../types/project';

const PRODUCTS_COLLECTION = 'products';
const SAFE_DOC_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;

let activeProductsCache: { items: Product[]; fetchedAt: number } | null = null;
let inflightProductsRequest: Promise<Product[]> | null = null;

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
      const q = query(
        collection(db, PRODUCTS_COLLECTION),
        where('active', '==', true)
      );
      const snapshot = await getDocs(q);
      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        const normalized = normalizeProduct(docSnap.id, docSnap.data());
        if (normalized && normalized.active) {
          items.push(normalized);
        }
      });
      activeProductsCache = { items, fetchedAt: Date.now() };
      return items;
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
      } catch {
        // Absorb error so Store lookup never blocks or crashes Project Detail pages
      }
      return activeProductsCache?.items ?? [];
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
          product.name.trim().toLowerCase() === targetName)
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
