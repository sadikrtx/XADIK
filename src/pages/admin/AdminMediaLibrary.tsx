import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Save,
  Search,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  addMediaByUrl,
  deleteMediaItem,
  MediaUploadError,
  updateMediaItem,
  uploadMediaFile,
} from '../../services/mediaService';
import type { MediaItem } from '../../types/adminGrowth';
import type { BlogPost } from '../../types/blog';
import type { Product } from '../../types/product';
import type { PortfolioProject } from '../../types/project';
import type { SiteSettings } from '../../types/settings';
import { formatOrderDate } from '../../utils/format';
import {
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  copyAdminText,
  type AdminToastPayload,
} from './adminUi';

interface AdminMediaLibraryProps {
  mediaItems: MediaItem[];
  products?: Product[];
  projects?: PortfolioProject[];
  posts?: BlogPost[];
  settings?: SiteSettings;
  onToast: (payload: AdminToastPayload) => void;
}

const ITEMS_PER_PAGE = 15;
const MEDIA_SOFT_LIMIT = 200;

interface MediaUsageRef {
  kind: 'প্রোডাক্ট' | 'প্রজেক্ট' | 'ব্লগ' | 'সাইট সেটিংস';
  label: string;
}

export function AdminMediaLibrary({
  mediaItems,
  products = [],
  projects = [],
  posts = [],
  settings,
  onToast,
}: AdminMediaLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Unified Add Media Modal (Upload | URL tabs) — closed by default!
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [altTextInput, setAltTextInput] = useState('');
  const [addingUrl, setAddingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [storageNote, setStorageNote] = useState<string | null>(null);

  // Bulk select mode
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Detail modal & inline metadata edit
  const [activeItem, setActiveItem] = useState<MediaItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editAltText, setEditAltText] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mediaItems;
    return mediaItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.altText ?? '').toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
    );
  }, [mediaItems, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, safePage]);

  const usageMap = useMemo(() => {
    const map = new Map<string, MediaUsageRef[]>();
    const addRef = (rawUrl: string | undefined, ref: MediaUsageRef) => {
      const key = (rawUrl ?? '').trim();
      if (!key) return;
      const list = map.get(key) ?? [];
      list.push(ref);
      map.set(key, list);
    };

    for (const p of products) {
      addRef(p.imageUrl, { kind: 'প্রোডাক্ট', label: p.name });
      for (const img of p.images ?? []) {
        if (img && img !== p.imageUrl) {
          addRef(img, { kind: 'প্রোডাক্ট', label: `${p.name} (গ্যালারি)` });
        }
      }
    }
    for (const proj of projects) {
      addRef(proj.imageUrl, { kind: 'প্রজেক্ট', label: proj.name });
      for (const img of proj.galleryImages ?? []) {
        if (img && img !== proj.imageUrl) {
          addRef(img, { kind: 'প্রজেক্ট', label: `${proj.name} (গ্যালারি)` });
        }
      }
    }
    for (const post of posts) {
      addRef(post.coverImageUrl, { kind: 'ব্লগ', label: post.titleBn || post.titleEn });
    }
    if (settings) {
      addRef(settings.siteLogoUrl, { kind: 'সাইট সেটিংস', label: 'সাইট লোগো' });
      addRef(settings.heroPhotoUrl, { kind: 'সাইট সেটিংস', label: 'হিরো ছবি' });
      addRef(settings.aboutPhotoUrl, { kind: 'সাইট সেটিংস', label: 'আমার সম্পর্কে ছবি' });
      addRef(settings.faviconUrl, { kind: 'সাইট সেটিংস', label: 'ফ্যাভিকন' });
      addRef(settings.ogImageUrl, { kind: 'সাইট সেটিংস', label: 'শেয়ার OG ছবি' });
    }

    return map;
  }, [products, projects, posts, settings]);

  const validUrl = useMemo(() => Boolean(sanitizeExternalUrl(urlInput.trim())), [urlInput]);
  const storagePct = Math.min(100, Math.round((mediaItems.length / MEDIA_SOFT_LIMIT) * 100));

  const openDetailModal = (item: MediaItem) => {
    setActiveItem(item);
    setEditName(item.name);
    setEditAltText(item.altText ?? '');
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const validAlt = altTextInput.trim().length > 0;

  const handleAddUrl = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addingUrl || !validUrl || !validAlt) {
      if (!validAlt) {
        setUrlError('SEO ও অ্যাক্সেসিবিলিটির জন্য ছবির Alt টেক্সট লিখুন।');
      }
      return;
    }
    setUrlError(null);
    setAddingUrl(true);
    try {
      await addMediaByUrl(urlInput, nameInput, altTextInput);
      setUrlInput('');
      setNameInput('');
      setAltTextInput('');
      setAddModalOpen(false);
      onToast('ছবি লাইব্রেরিতে যোগ হয়েছে');
    } catch (error) {
      if (error instanceof MediaUploadError) {
        setUrlError(error.message);
      } else {
        setUrlError('ছবি যোগ করা যায়নি — সঠিক https:// URL ও Alt টেক্সট দিন।');
      }
    } finally {
      setAddingUrl(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    if (!validAlt) {
      setStorageNote('ছবি আপলোড করার আগে নিচে Alt টেক্সট লিখুন।');
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    setStorageNote(null);

    try {
      await uploadMediaFile(file, (pct) => setUploadProgress(pct), altTextInput);
      setAltTextInput('');
      setAddModalOpen(false);
      onToast('ছবি আপলোড ও সেভ হয়েছে');
    } catch (error) {
      if (error instanceof MediaUploadError) {
        setStorageNote(error.message);
      } else {
        setStorageNote('Firebase Storage চালু নেই — URL পেস্ট ট্যাব ব্যবহার করে যোগ করুন।');
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSaveMeta = async () => {
    if (!activeItem || savingMeta) return;
    const cleanName = editName.trim();
    if (!cleanName) return;
    setSavingMeta(true);
    try {
      await updateMediaItem(activeItem.id, {
        name: cleanName,
        altText: editAltText.trim(),
      });
      setActiveItem({
        ...activeItem,
        name: cleanName,
        altText: editAltText.trim(),
      });
      onToast('ছবির তথ্য আপডেট হয়েছে');
    } catch {
      onToast('তথ্য আপডেট করা যায়নি');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteMediaItem(deleteTarget.id);
      if (activeItem?.id === deleteTarget.id) {
        setActiveItem(null);
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      onToast('ছবি লাইব্রেরি থেকে মুছে ফেলা হয়েছে');
    } catch {
      onToast('ছবি মোছা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || deleting) return;
    setDeleting(true);
    try {
      await Promise.all(ids.map((id) => deleteMediaItem(id)));
      setSelectedIds(new Set());
      setSelectMode(false);
      setConfirmBulkDelete(false);
      onToast(`${ids.length}টি ছবি মুছে ফেলা হয়েছে`);
    } catch {
      onToast('সব ছবি মোছা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  const activeUsages = activeItem ? usageMap.get(activeItem.url.trim()) ?? [] : [];
  const metaDirty =
    activeItem !== null &&
    (editName.trim() !== activeItem.name || editAltText.trim() !== (activeItem.altText ?? ''));

  return (
    <div className="space-y-5">
      {/* Header + Single Primary CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">মিডিয়া লাইব্রেরি</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            প্রোডাক্ট, প্রজেক্ট, ব্লগ ও সাইট সেটিংসে ব্যবহৃত সব ছবি এক জায়গায়
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUrlError(null);
            setStorageNote(null);
            setAddModalOpen(true);
          }}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] px-4 py-2 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.22)] transition-opacity hover:opacity-95"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন মিডিয়া</span>
        </button>
      </div>

      {/* Search + Storage Meter + Bulk Select Toggle */}
      <div className="grid grid-cols-1 gap-3 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 lg:grid-cols-12 lg:items-center">
        <div className="relative lg:col-span-5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ছবির নাম, alt টেক্সট বা URL খুঁজুন…"
            className={`${adminInputClass} pl-10`}
          />
        </div>

        <div className="lg:col-span-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#9AA7B0]">লাইব্রেরি স্টোরেজ</span>
            <span className="font-semibold text-[#F4F1EA] tabular-nums">
              {mediaItems.length} / {MEDIA_SOFT_LIMIT} আইটেম
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
            <div
              style={{ width: `${Math.max(mediaItems.length > 0 ? 4 : 0, storagePct)}%` }}
              className={`h-full rounded-full transition-[width] duration-200 ${
                storagePct >= 85
                  ? 'bg-[#E9A426]'
                  : 'bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]'
              }`}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 lg:col-span-3">
          {mediaItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (selectMode) {
                  setSelectMode(false);
                  setSelectedIds(new Set());
                } else {
                  setSelectMode(true);
                }
              }}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                selectMode
                  ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                  : 'border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <CheckSquare className="h-4 w-4" aria-hidden="true" />
              <span>{selectMode ? 'নির্বাচন বন্ধ' : 'একাধিক নির্বাচন'}</span>
            </button>
          )}
        </div>
      </div>

      {/* WebP / AVIF & SEO Alt-text Optimization Tip */}
      <div className="rounded-[16px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/6 px-4 py-3 text-[12.5px] leading-relaxed text-[#9AA7B0]">
        <span className="font-bold text-[#2DD4BF]">স্পিড ও SEO টিপস: </span>
        প্রতিটি ছবি <strong className="text-[#F4F1EA]">WebP বা AVIF</strong> ফরম্যাটে{' '}
        <strong className="text-[#F4F1EA]">150KB-এর নিচে</strong> কম্প্রেস করে ব্যবহার করুন এবং স্পষ্ট{' '}
        <strong className="text-[#F4F1EA]">Alt টেক্সট</strong> দিন (হিরো ও প্রোডাক্ট কার্ড দ্রুত লোড হওয়ার জন্য)।
      </div>

      {/* Bulk Delete Bar */}
      {selectMode && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#2DD4BF]/35 bg-[#12181F] px-4 py-3">
          <span className="text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
            {selectedIds.size}টি ছবি নির্বাচিত
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.1] px-3 py-1.5 text-[12.5px] font-medium text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/12 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>নির্বাচিত মুছুন</span>
            </button>
          </div>
        </div>
      )}

      {/* List-first Square Thumbnail Grid */}
      {filteredItems.length === 0 ? (
        <AdminEmptyState
          icon={ImageIcon}
          title={mediaItems.length === 0 ? 'এখনো কোনো ছবি যোগ করা হয়নি' : 'খোঁজার সাথে মিলে এমন ছবি নেই'}
          description={
            mediaItems.length === 0
              ? 'উপরের “নতুন মিডিয়া” বাটনে ক্লিক করে আপলোড অথবা ইমেজ URL যোগ করুন।'
              : 'অন্য নাম বা শব্দ দিয়ে খুঁজে দেখুন।'
          }
          actionLabel={mediaItems.length === 0 ? 'নতুন মিডিয়া যোগ করুন' : undefined}
          onAction={mediaItems.length === 0 ? () => setAddModalOpen(true) : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {paginatedItems.map((item) => {
              const isSelected = selectedIds.has(item.id);
              const useCount = (usageMap.get(item.url.trim()) ?? []).length;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (selectMode) {
                      toggleSelectItem(item.id);
                    } else {
                      openDetailModal(item);
                    }
                  }}
                  className={`group relative aspect-square cursor-pointer overflow-hidden rounded-[14px] border bg-[#12181F] text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/30'
                      : 'border-white/[0.08] hover:border-[#2DD4BF]/60'
                  }`}
                >
                  <img
                    src={item.url}
                    alt={item.altText || item.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />

                  {selectMode && (
                    <span className="absolute top-2 left-2 inline-flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#0B0F14]/85 text-[#F4F1EA]">
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 text-[#9AA7B0]" aria-hidden="true" />
                      )}
                    </span>
                  )}

                  {useCount > 0 && (
                    <span className="absolute top-2 right-2 rounded-full bg-[#0B0F14]/85 px-2 py-0.5 text-[10px] font-bold text-[#2DD4BF] tabular-nums">
                      {useCount} জায়গায়
                    </span>
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/45 to-transparent px-2.5 py-2">
                    <p className="truncate text-[11px] font-medium text-[#F4F1EA]">{item.name}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[12.5px] text-[#9AA7B0] tabular-nums">
                পৃষ্ঠা {safePage} / {totalPages} ({filteredItems.length}টি ছবি)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.1] bg-[#12181F] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>আগের</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.1] bg-[#12181F] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] disabled:opacity-40"
                >
                  <span>পরের</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Unified Add Media Modal (Upload | URL Tabs) */}
      <AdminModal
        open={addModalOpen}
        title="নতুন মিডিয়া যোগ করুন"
        subtitle="ফাইল আপলোড করুন অথবা যেকোনো হোস্ট করা ছবির https:// লিংক পেস্ট করুন"
        onClose={() => {
          if (!uploading && !addingUrl) setAddModalOpen(false);
        }}
        maxWidthClass="max-w-[520px]"
      >
        {/* Segmented Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-1">
          <button
            type="button"
            onClick={() => setAddMode('upload')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3 py-1.5 text-[13px] font-bold transition-colors ${
              addMode === 'upload'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>ফাইল আপলোড</span>
          </button>
          <button
            type="button"
            onClick={() => setAddMode('url')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3 py-1.5 text-[13px] font-bold transition-colors ${
              addMode === 'url'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            <span>URL পেস্ট</span>
          </button>
        </div>

        <div className="mt-4">
          <label htmlFor="media-add-alt" className={adminLabelClass}>
            Alt টেক্সট (SEO / অ্যাক্সেসিবিলিটি) *
          </label>
          <input
            id="media-add-alt"
            type="text"
            required
            value={altTextInput}
            onChange={(e) => {
              setAltTextInput(e.target.value);
              if (urlError) setUrlError(null);
              if (storageNote) setStorageNote(null);
            }}
            placeholder="যেমন: PayVerify BD bKash ড্যাশবোর্ড স্ক্রিনশট"
            className={adminInputClass}
          />
        </div>

        {addMode === 'upload' ? (
          <div className="mt-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading || !validAlt}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[136px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-white/[0.18] bg-[#0B0F14]/75 px-4 py-6 text-center transition-colors hover:border-[#2DD4BF]/60 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-[#2DD4BF]" aria-hidden="true" />
                  <span className="text-[14px] font-semibold text-[#F4F1EA] tabular-nums">
                    আপলোড হচ্ছে… {uploadProgress}%
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-semibold text-[#F4F1EA]">
                    {validAlt ? 'ছবি নির্বাচন করুন' : 'আগে উপরে Alt টেক্সট লিখুন'}
                  </span>
                  <span className="text-[12px] text-[#9AA7B0]">
                    WebP / AVIF &lt;150KB প্রস্তাবিত — সর্বোচ্চ 5 MB
                  </span>
                </>
              )}
            </button>

            {uploading && (
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                <div
                  style={{ width: `${Math.max(6, uploadProgress)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] transition-[width] duration-150"
                />
              </div>
            )}

            {storageNote && (
              <div
                role="status"
                className="mt-3 space-y-2 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#E9A426]"
              >
                <p>{storageNote}</p>
                <button
                  type="button"
                  onClick={() => setAddMode('url')}
                  className="cursor-pointer font-bold underline"
                >
                  URL পেস্ট ট্যাবে যান →
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleAddUrl} className="mt-4 space-y-4">
            <div>
              <label htmlFor="media-url" className={adminLabelClass}>
                ছবির URL *
              </label>
              <input
                id="media-url"
                type="url"
                required
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://example.com/image.webp"
                className={adminInputClass}
              />
              {urlInput.trim().length > 0 && !validUrl && (
                <p className="mt-1.5 text-[12px] text-[#E9A426]">
                  সঠিক https:// দিয়ে শুরু হওয়া ছবির লিংক দিন
                </p>
              )}
            </div>

            <div>
              <label htmlFor="media-name" className={adminLabelClass}>
                ছবির নাম (ঐচ্ছিক)
              </label>
              <input
                id="media-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="যেমন: PayVerify ব্যানার"
                className={adminInputClass}
              />
            </div>

            {urlError && (
              <p role="alert" className="text-[13px] text-[#F87171]">
                {urlError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={addingUrl || !validUrl || !validAlt}
                className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {addingUrl ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>যোগ হচ্ছে…</span>
                  </>
                ) : (
                  <span>লাইব্রেরিতে যোগ করুন</span>
                )}
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Media Detail Modal */}
      <AdminModal
        open={activeItem !== null}
        title={activeItem?.name ?? 'ছবির বিস্তারিত'}
        subtitle={activeItem ? formatOrderDate(activeItem.createdAt) : undefined}
        onClose={() => setActiveItem(null)}
        maxWidthClass="max-w-[580px]"
      >
        {activeItem && (
          <div className="space-y-4">
            <div className="flex max-h-[38vh] items-center justify-center rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-3">
              <img
                src={activeItem.url}
                alt={activeItem.altText || activeItem.name}
                referrerPolicy="no-referrer"
                className="max-h-[34vh] max-w-full rounded-[10px] object-contain"
              />
            </div>

            {/* URL Copy Row */}
            <div className="flex items-center gap-2 rounded-[12px] border border-white/[0.08] bg-[#0B0F14] px-3 py-2.5">
              <p className="min-w-0 flex-1 truncate font-mono text-[12px] text-[#9AA7B0]">
                {activeItem.url}
              </p>
              <button
                type="button"
                onClick={async () => {
                  if (await copyAdminText(activeItem.url)) {
                    onToast('URL কপি হয়েছে');
                  }
                }}
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3 py-1 text-[12px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>কপি</span>
              </button>
            </div>

            {/* Inline Name & Alt-Text Editor */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="media-edit-name" className={adminLabelClass}>
                  ছবির নাম
                </label>
                <input
                  id="media-edit-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="media-edit-alt" className={adminLabelClass}>
                  Alt টেক্সট (SEO / অ্যাক্সেসিবিলিটি)
                </label>
                <input
                  id="media-edit-alt"
                  type="text"
                  value={editAltText}
                  onChange={(e) => setEditAltText(e.target.value)}
                  placeholder="ছবির সংক্ষিপ্ত বিবরণ"
                  className={adminInputClass}
                />
              </div>
            </div>

            {/* Where Used */}
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-3.5">
              <p className="text-[12px] font-bold text-[#F4F1EA]">কোথায় ব্যবহৃত</p>
              {activeUsages.length === 0 ? (
                <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
                  বর্তমানে কোনো প্রোডাক্ট, প্রজেক্ট, ব্লগ বা সাইট সেটিংসে ব্যবহৃত হচ্ছে না।
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeUsages.map((u, idx) => (
                    <span
                      key={`${u.kind}-${u.label}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-1 text-[11.5px] text-[#F4F1EA]"
                    >
                      <span className="font-bold text-[#2DD4BF]">{u.kind}:</span>
                      <span>{u.label}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(activeItem)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-4 py-2 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>মুছে ফেলুন</span>
              </button>

              <button
                type="button"
                disabled={savingMeta || !metaDirty || !editName.trim()}
                onClick={() => void handleSaveMeta()}
                className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 py-2 text-[13px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {savingMeta ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>তথ্য সেভ করুন</span>
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ছবি মুছে ফেলবেন?"
        description="এই ছবিটি মিডিয়া লাইব্রেরি থেকে সরানো হবে। আগে কোথাও বসানো URL কাজ করা চালিয়ে যাবে।"
        confirmLabel="মুছুন"
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        title={`${selectedIds.size}টি ছবি মুছে ফেলবেন?`}
        description="নির্বাচিত ছবিগুলো মিডিয়া লাইব্রেরি থেকে স্থায়ীভাবে সরানো হবে।"
        confirmLabel="সব মুছুন"
        danger
        busy={deleting}
        onConfirm={() => void handleBulkDelete()}
        onCancel={() => setConfirmBulkDelete(false)}
      />
    </div>
  );
}
