import { Image as ImageIcon, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MediaItem } from '../../types/adminGrowth';
import { adminInputClass } from './adminUi';

interface MediaPickerModalProps {
  open: boolean;
  items: MediaItem[];
  onSelect: (url: string) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  items,
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="মিডিয়া লাইব্রেরি থেকে ছবি বাছাই"
      className="fixed inset-0 z-[105] flex items-center justify-center bg-[#0B0F14]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-[680px] flex-col rounded-[20px] border border-white/[0.08] bg-[#12181F] shadow-[0_24px_64px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                মিডিয়া থেকে বেছে নিন
              </h2>
              <p className="text-[12px] text-[#9AA7B0] tabular-nums">
                {items.length}টি সংরক্ষিত ছবি
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-white/[0.06] px-5 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ছবির নাম বা URL খুঁজুন…"
              className={`${adminInputClass} pl-10`}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-white/[0.08] bg-[#0B0F14]/60 px-5 py-10 text-center">
              <p className="text-[14px] text-[#9AA7B0]">
                {items.length === 0
                  ? 'মিডিয়া লাইব্রেরিতে এখনো কোনো ছবি নেই। "মিডিয়া" ট্যাবে গিয়ে ছবি যোগ করুন।'
                  : 'খোঁজার সাথে মিলে এমন কোনো ছবি পাওয়া যায়নি।'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.url);
                    onClose();
                  }}
                  className="group relative aspect-square cursor-pointer overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0B0F14] text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#2DD4BF]"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 py-1.5">
                    <p className="truncate text-[11px] font-medium text-[#F4F1EA]">
                      {item.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
