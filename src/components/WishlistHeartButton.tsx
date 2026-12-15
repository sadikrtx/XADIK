import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';

interface WishlistHeartButtonProps {
  slug: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function WishlistHeartButton({
  slug,
  size = 'sm',
  className = '',
}: WishlistHeartButtonProps) {
  const { t } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [pulsing, setPulsing] = useState(false);

  const saved = isWishlisted(slug);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(slug);
    setPulsing(true);
    window.setTimeout(() => setPulsing(false), 220);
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
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center border backdrop-blur-md transition-transform duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${sizeClass} ${
        saved
          ? 'border-[#E9A426]/55 bg-[#0B0F14]/85 text-[#E9A426]'
          : 'border-white/[0.14] bg-[#0B0F14]/75 text-[#F4F1EA]/85 hover:border-[#E9A426]/50 hover:text-[#E9A426]'
      } ${pulsing ? 'scale-110 motion-reduce:scale-100' : 'scale-100'} ${className}`}
    >
      <Heart
        className={`${size === 'md' ? 'h-5 w-5' : 'h-4 w-4'} transition-transform duration-200 motion-reduce:transition-none ${
          saved ? 'fill-[#E9A426] text-[#E9A426]' : ''
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
