import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeToPublishedPosts } from '../services/postsService';
import type { BlogPost } from '../types/blog';

interface PostsContextValue {
  publishedPosts: BlogPost[];
  loading: boolean;
  getPublishedPostBySlug: (slug: string) => BlogPost | undefined;
}

const PostsContext = createContext<PostsContextValue | undefined>(undefined);

export const PostsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [publishedPosts, setPublishedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = subscribeToPublishedPosts(
      (items) => {
        setPublishedPosts(items);
        setLoading(false);
      },
      () => {
        setPublishedPosts([]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const value = useMemo<PostsContextValue>(
    () => ({
      publishedPosts,
      loading,
      getPublishedPostBySlug: (slug: string) =>
        publishedPosts.find((post) => post.slug === slug.trim().toLowerCase()),
    }),
    [publishedPosts, loading]
  );

  return <PostsContext.Provider value={value}>{children}</PostsContext.Provider>;
};

export function usePosts(): PostsContextValue {
  const ctx = useContext(PostsContext);
  if (!ctx) {
    throw new Error('usePosts must be used inside PostsProvider');
  }
  return ctx;
}
