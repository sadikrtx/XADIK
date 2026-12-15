import {
  Copy,
  Image as ImageIcon,
  Link2,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  addMediaByUrl,
  deleteMediaItem,
  MediaUploadError,
  uploadMediaFile,
} from '../../services/mediaService';
import type { MediaItem } from '../../types/adminGrowth';
import { formatOrderDate } from '../../utils/format';
import {
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  copyAdminText,
} from './adminUi';

interface AdminMediaLibraryProps {
  mediaItems: MediaItem[];
  onToast: (message: string) => void;
}

export function AdminMediaLibrary({ mediaItems, onToast }: AdminMediaLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [addingUrl, setAddingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [storageNote, setStorageNote] = useState<string | null>(null);

  const [activeItem, setActiveItem] = useState<MediaItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleAddUrl = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addingUrl) return;
    setUrlError(null);
    setAddingUrl(true);
    try {
      await addMediaByUrl(urlInput, nameInput);
      setUrlInput('');
      setNameInput('');
      onToast('ছবি লাইব্রেরিতে যোগ হয়েছে');
    } catch (error) {
      if (error instanceof MediaUploadError) {
        setUrlError(error.message);
      } else {
        setUrlError('ছবি যোগ করা যায়নি — সঠিক https:// URL দিন।');
      }
    } finally {
      setAddingUrl(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    setUploading(true);
    setUploadProgress(5);
    setStorageNote(null);

    try {
      await uploadMediaFile(file, (pct) => setUploadProgress(pct));
      onToast('ছবি আপলোড ও সেভ হয়েছে');
    } catch (error) {
      if (error instanceof MediaUploadError) {
        setStorageNote(error.message);
      } else {
        setStorageNote('Firebase Storage চালু নেই — ইমেজ URL পেস্ট করে যোগ করুন।');
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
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
      setDeleteTarget(null);
      onToast('ছবি লাইব্রেরি থেকে মুছে ফেলা হয়েছে');
    } catch {
      onToast('ছবি মোছা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">মিডিয়া লাইব্রেরি</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          সব প্রোডাক্ট, প্রজেক্ট ও সাইট সেটিংসে ব্যবহারের জন্য ছবি সংরক্ষণ করুন ({mediaItems.length}টি)
        </p>
      </div>

      {/* Upload + Paste URL Dual Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Direct Image Upload (max 5 MB) */}
        <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                <Upload className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                  ইমেজ আপলোড
                </h2>
                <p className="text-[12px] text-[#9AA7B0]">PNG, JPG, WebP — সর্বোচ্চ 5 MB</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 flex min-h-[84px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-white/[0.16] bg-[#0B0F14]/70 px-4 py-4 text-center transition-colors hover:border-[#2DD4BF]/60 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
                    আপলোড হচ্ছে… {uploadProgress}%
                  </span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold text-[#F4F1EA]">
                    ফাইল নির্বাচন করুন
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
              <p
                role="status"
                className="mt-3 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3 py-2 text-[12px] leading-relaxed text-[#E9A426]"
              >
                {storageNote}
              </p>
            )}
          </div>
        </section>

        {/* Paste Image URL Form (Always Available) */}
        <form
          onSubmit={handleAddUrl}
          className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 lg:col-span-7"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#22D3EE]/12 text-[#22D3EE]">
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                ইমেজ URL যোগ করুন
              </h2>
              <p className="text-[12px] text-[#9AA7B0]">
                যেকোনো হোস্ট করা ছবির https:// লিংক সরাসরি সংরক্ষণ করুন
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
                placeholder="https://..."
                className={adminInputClass}
              />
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

            <div className="flex items-end">
              <button
                type="submit"
                disabled={addingUrl}
                className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] disabled:opacity-65"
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
          </div>

          {urlError && (
            <p role="alert" className="mt-2.5 text-[13px] text-[#F87171]">
              {urlError}
            </p>
          )}
        </form>
      </div>

      {/* Square Thumbnail Grid (3 cols mobile, 4-5 cols desktop) */}
      {mediaItems.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.04] text-[#9AA7B0]">
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] text-[#9AA7B0]">
            এখনো কোনো ছবি যোগ করা হয়নি। আপলোড বা ইমেজ URL দিয়ে শুরু করুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {mediaItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveItem(item)}
              className="group relative aspect-square cursor-pointer overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#12181F] text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#2DD4BF]/60"
            >
              <img
                src={item.url}
                alt={item.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2.5 py-2">
                <p className="truncate text-[11px] font-medium text-[#F4F1EA]">{item.name}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Media Detail Sheet / Modal */}
      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ছবির বিস্তারিত"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0F14]/82 p-4 backdrop-blur-sm"
          onClick={() => setActiveItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#12181F] shadow-[0_24px_64px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="font-display truncate text-[16px] font-bold text-[#F4F1EA]">
                  {activeItem.name}
                </h2>
                <p className="text-[11px] text-[#9AA7B0] tabular-nums">
                  {formatOrderDate(activeItem.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex max-h-[46vh] items-center justify-center bg-[#0B0F14] p-4">
              <img
                src={activeItem.url}
                alt={activeItem.name}
                referrerPolicy="no-referrer"
                className="max-h-[42vh] max-w-full rounded-[12px] object-contain"
              />
            </div>

            <div className="space-y-4 p-5">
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

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeItem)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-4 py-2 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>মুছে ফেলুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
}
