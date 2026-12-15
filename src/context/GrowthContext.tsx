import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { subscribeActiveCampaigns } from '../services/growthService';
import { subscribeAllApprovedReviewsForRatings } from '../services/reviewsService';
import {
  computeRealProductRatings,
  type Campaign,
  type ProductRatingSummary,
} from '../types/growthCampaigns';
import type { Review } from '../types/review';

interface GrowthContextValue {
  campaigns: Campaign[];
  ratingsMap: Record<string, ProductRatingSummary>;
  now: Date;
}

const GrowthContext = createContext<GrowthContextValue>({
  campaigns: [],
  ratingsMap: {},
  now: new Date(),
});

export function GrowthProvider({ children }: { children: ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const unsubCampaigns = subscribeActiveCampaigns(setCampaigns);
    const unsubReviews = subscribeAllApprovedReviewsForRatings(setApprovedReviews);
    return () => {
      unsubCampaigns();
      unsubReviews();
    };
  }, []);

  const hasLiveCountdown = useMemo(() => {
    return campaigns.some(
      (c) =>
        c.type === 'flash_sale' &&
        c.active &&
        c.discountPercent >= 1 &&
        c.endAt !== null &&
        c.endAt.getTime() > nowMs
    );
  }, [campaigns, nowMs]);

  useEffect(() => {
    if (!hasLiveCountdown) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [hasLiveCountdown]);

  const ratingsMap = useMemo(
    () => computeRealProductRatings(approvedReviews),
    [approvedReviews]
  );

  const now = useMemo(() => new Date(nowMs), [nowMs]);

  const value = useMemo<GrowthContextValue>(
    () => ({ campaigns, ratingsMap, now }),
    [campaigns, ratingsMap, now]
  );

  return <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>;
}

export function useGrowth(): GrowthContextValue {
  return useContext(GrowthContext);
}
