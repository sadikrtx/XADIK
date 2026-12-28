import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';

interface WishlistHeartButtonProps {
  slug: string;
  size?: 'sm' | 'md';
  className?: string;
}

const HEART_BURST_DOTS = [
  { x: 0, y: -22, color: '#E9A426' },
  { x: 19, y: -11, color: '#2DD4BF' },
  { x: 19, y: 11, color: '#E9A426' },
  { x: 0, y: 22, color: '#22D3EE' },
  { x: -19, y: 11, color: '#E9A426' },
  { x: -19, y: -11, color: '#2DD4BF' },
];

export function WishlistHeartButton({
  slug,
  size = 'sm',
  className = '',
}: WishlistHeartButtonProps) {
  const { t } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [burstKey, setBurstKey] = useState(0);
  const [pulsing, setPulsing] = useState(false);

  const saved = isWishlisted(slug);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const nextSaved = !saved;
    toggleWishlist(slug);
    if (nextSaved) {
      setBurstKey((k) => k + 1);
    }
    setPulsing(true);
    window.setTimeout(() => setPulsing(false), 320);
  };

  const sizeClass =
    size === 'md'
      ? 'h-11 w-11 rounded-[14px]'
      : 'h-9 w-9 rounded-full sm:h-10 sm:w-10';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={saved ? t.wishlist.removeAria : t.wishlist.addAria}
      title={saved ? t.wishlist.removeAria : t.wishlist.addAria}
      className={`relative inline-flex shrink-0 cursor-pointer items-center justify-center border transition-[transform,border-color,color,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${sizeClass} ${
        saved
          ? 'border-[#E9A426]/55 bg-[#0B0F14]/92 text-[#E9A426] shadow-[0_0_18px_rgba(233,164,38,0.22)]'
          : 'border-white/[0.14] bg-[#0B0F14]/88 text-[#F4F1EA]/85 hover:border-[#E9A426]/50 hover:text-[#E9A426]'
      } ${pulsing ? 'scale-120 motion-reduce:scale-100' : 'scale-100'} ${className}`}
    >
      {burstKey > 0 && (
        <span key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="heart-burst-ring absolute inset-0 rounded-[inherit] border border-[#E9A426]" />
          {HEART_BURST_DOTS.map((dot, idx) => (
            <span
              key={idx}
              style={{
                backgroundColor: dot.color,
                ['--dot-x' as string]: `${dot.x}px`,
                ['--dot-y' as string]: `${dot.y}px`,
              }}
              className="heart-burst-dot absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            />
          ))}
        </span>
      )}
      <Heart
        className={`${size === 'md' ? 'h-5 w-5' : 'h-4 w-4'} transition-transform duration-250 motion-reduce:transition-none ${
          saved ? 'scale-105 fill-[#E9A426] text-[#E9A426]' : 'scale-100'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
