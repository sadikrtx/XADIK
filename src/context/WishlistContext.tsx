import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const WISHLIST_KEY = 'xadik_wishlist_slugs_v1';
const WISHLIST_USED_KEY = 'xadik_wishlist_used_v1';
const RECENTLY_VIEWED_KEY = 'xadik_recently_viewed_v1';
const MAX_RECENTLY_VIEWED = 8;

function readSlugList(key: string, maxLen: number): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const slug = item.trim();
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      unique.push(slug);
      if (unique.length >= maxLen) break;
    }
    return unique;
  } catch {
    return [];
  }
}

function readBooleanFlag(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

interface WishlistContextValue {
  wishlistSlugs: string[];
  wishlistCount: number;
  hasUsedWishlist: boolean;
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string) => boolean;
  removeFromWishlist: (slug: string) => void;
  recentlyViewedSlugs: string[];
  recordRecentlyViewed: (slug: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistSlugs, setWishlistSlugs] = useState<string[]>(() =>
    readSlugList(WISHLIST_KEY, 100)
  );
  const [hasUsedWishlist, setHasUsedWishlist] = useState<boolean>(
    () => readBooleanFlag(WISHLIST_USED_KEY) || readSlugList(WISHLIST_KEY, 100).length > 0
  );
  const [recentlyViewedSlugs, setRecentlyViewedSlugs] = useState<string[]>(() =>
    readSlugList(RECENTLY_VIEWED_KEY, MAX_RECENTLY_VIEWED)
  );

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WISHLIST_KEY) {
        const next = readSlugList(WISHLIST_KEY, 100);
        setWishlistSlugs(next);
        if (next.length > 0) setHasUsedWishlist(true);
      } else if (event.key === WISHLIST_USED_KEY) {
        if (event.newValue === '1') setHasUsedWishlist(true);
      } else if (event.key === RECENTLY_VIEWED_KEY) {
        setRecentlyViewedSlugs(readSlugList(RECENTLY_VIEWED_KEY, MAX_RECENTLY_VIEWED));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const persistWishlist = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, []);

  const toggleWishlist = useCallback(
    (rawSlug: string): boolean => {
      const slug = rawSlug.trim();
      if (!slug) return false;

      let added = false;
      setWishlistSlugs((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [slug, ...prev];
        added = !exists;
        persistWishlist(next);
        return next;
      });

      if (!hasUsedWishlist) {
        setHasUsedWishlist(true);
        try {
          window.localStorage.setItem(WISHLIST_USED_KEY, '1');
        } catch {
          // Ignore
        }
      }
      return added;
    },
    [hasUsedWishlist, persistWishlist]
  );

  const removeFromWishlist = useCallback(
    (rawSlug: string) => {
      const slug = rawSlug.trim();
      if (!slug) return;
      setWishlistSlugs((prev) => {
        if (!prev.includes(slug)) return prev;
        const next = prev.filter((s) => s !== slug);
        persistWishlist(next);
        return next;
      });
    },
    [persistWishlist]
  );

  const isWishlisted = useCallback(
    (slug: string) => wishlistSlugs.includes(slug.trim()),
    [wishlistSlugs]
  );

  const recordRecentlyViewed = useCallback((rawSlug: string) => {
    const slug = rawSlug.trim();
    if (!slug) return;
    setRecentlyViewedSlugs((prev) => {
      if (prev[0] === slug) return prev;
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, MAX_RECENTLY_VIEWED);
      try {
        window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistSlugs,
      wishlistCount: wishlistSlugs.length,
      hasUsedWishlist: hasUsedWishlist || wishlistSlugs.length > 0,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      recentlyViewedSlugs,
      recordRecentlyViewed,
    }),
    [
      wishlistSlugs,
      hasUsedWishlist,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      recentlyViewedSlugs,
      recordRecentlyViewed,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
