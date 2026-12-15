import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  ensureProductsSeeded,
  readCachedProducts,
  subscribeToActiveProducts,
} from '../services/productsService';
import type { Product } from '../types/product';

interface ProductsContextValue {
  products: Product[];
  loading: boolean;
}

const ProductsContext = createContext<ProductsContextValue>({
  products: [],
  loading: false,
});

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => readCachedProducts());
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeToActiveProducts((liveProducts) => {
      if (!active) return;
      setProducts(liveProducts);
      setLoading(false);
    });

    // Seed any missing built-in slugs once without ever overwriting existing Firestore docs
    void ensureProductsSeeded();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <ProductsContext.Provider value={{ products, loading }}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts(): ProductsContextValue {
  return useContext(ProductsContext);
}
