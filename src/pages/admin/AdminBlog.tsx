import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  deletePost,
  savePost,
  slugifyPostTitle,
  togglePostPublished,
  type SavePostInput,
} from '../../services/postsService';
import type { MediaItem } from '../../types/adminGrowth';
import type { BlogPost, PostCategory } from '../../types/blog';
import type { PortfolioProject } from '../../types/project';
import { formatOrderDate } from '../../utils/format';
import { SafeMarkdown } from '../../utils/markdown';
import {
  AdminCollapsible,
  AdminDirtyBar,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminBlogProps {
  posts: BlogPost[];
  projects: PortfolioProject[];
  mediaItems: MediaItem[];
  showBlogInNav?: boolean;
  initialOpenCreate?: boolean;
  onConsumeInitialCreate?: () => void;
  onOpenBlogNavSetting?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
}

const CATEGORY_LABELS: Record<PostCategory, string> = {
  'case-study': 'কেস স্টাডি',
  guide: 'গাইড',
  news: 'খবর',
};

const EMPTY_FORM: SavePostInput = {
  slug: '',
  titleBn: '',
  titleEn: '',
  excerptBn: '',
  excerptEn: '',
  bodyBn: '',
  bodyEn: '',
  coverImageUrl: '',
  category: 'guide',
  tags: [],
  relatedProjectSlug: '',
  seoDescription: '',
  published: false,
};

function countWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function makeSlugFromTitle(raw: string): string {
  const ascii = slugifyPostTitle(raw);
  if (ascii.length >= 2) return ascii;
  const fallback = `post-${Date.now().toString(36).slice(-5)}`;
  return fallback;
}

export function AdminBlog({
  posts,
  projects,
  mediaItems,
  showBlogInNav = true,
  initialOpenCreate,
  onConsumeInitialCreate,
  onOpenBlogNavSetting,
  onDirtyChange,
  onToast,
}: AdminBlogProps) {
  const [editingSlug, setEditingSlug] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<SavePostInput>(EMPTY_FORM);
  const [tagsText, setTagsText] = useState('');
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(EMPTY_FORM));
  const [slugTouched, setSlugTouched] = useState(false);
  const [activeLang, setActiveLang] = useState<'bn' | 'en'>('bn');
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [draftRecoveredAt, setDraftRecoveredAt] = useState<string | null>(null);

  const isDirty =
    editingSlug !== null &&
    JSON.stringify({
      ...form,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    }) !== savedSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  // Autosave draft to localStorage when editing
  useEffect(() => {
    if (!editingSlug || !isDirty) return;
    const key = `xadik_blog_draft_${editingSlug}`;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          key,
          JSON.stringify({ form, tagsText, savedAt: new Date().toISOString() })
        );
      } catch {
        // Ignore storage errors
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [editingSlug, form, tagsText, isDirty]);

  const clearDraftKey = (slugKey: string) => {
    try {
      window.localStorage.removeItem(`xadik_blog_draft_${slugKey}`);
    } catch {
      // Ignore
    }
  };

  const openCreate = () => {
    let initial = EMPTY_FORM;
    let initialTags = '';
    let recovered: string | null = null;
    try {
      const raw = window.localStorage.getItem('xadik_blog_draft_new');
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: SavePostInput;
          tagsText?: string;
          savedAt?: string;
        };
        if (parsed.form) {
          initial = { ...EMPTY_FORM, ...parsed.form };
          initialTags = parsed.tagsText ?? '';
          recovered = parsed.savedAt ?? null;
        }
      }
    } catch {
      // Ignore malformed draft
    }
    setForm(initial);
    setTagsText(initialTags);
    setSavedSnapshot(JSON.stringify(EMPTY_FORM));
    setDraftRecoveredAt(recovered);
    setSlugTouched(Boolean(initial.slug));
    setActiveLang('bn');
    setPreviewMode(false);
    setFormError(null);
    setEditingSlug('new');
  };

  const openEdit = (post: BlogPost) => {
    const mapped: SavePostInput = {
      slug: post.slug,
      titleBn: post.titleBn,
      titleEn: post.titleEn,
      excerptBn: post.excerptBn,
      excerptEn: post.excerptEn,
      bodyBn: post.bodyBn,
      bodyEn: post.bodyEn,
      coverImageUrl: post.coverImageUrl,
      category: post.category,
      tags: post.tags ?? [],
      relatedProjectSlug: post.relatedProjectSlug,
      seoDescription: post.seoDescription ?? '',
      published: post.published,
    };
    setForm(mapped);
    setTagsText((post.tags ?? []).join(', '));
    setSavedSnapshot(JSON.stringify(mapped));
    setDraftRecoveredAt(null);
    setSlugTouched(true);
    setActiveLang('bn');
    setPreviewMode(false);
    setFormError(null);
    setEditingSlug(post.slug);
  };

  useEffect(() => {
    if (!initialOpenCreate) return;
    openCreate();
    onConsumeInitialCreate?.();
  }, [initialOpenCreate]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !editingSlug) return;

    const cleanSlug = (form.slug || makeSlugFromTitle(form.titleEn || form.titleBn))
      .trim()
      .toLowerCase();
    if (!/^[a-z0-9-]{2,120}$/.test(cleanSlug)) {
      setFormError('স্লাগে শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন (-) দিন।');
      return;
    }
    if (!form.titleBn.trim() && !form.titleEn.trim()) {
      setFormError('কমপক্ষে বাংলা বা ইংরেজি শিরোনাম লিখুন।');
      return;
    }

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    setSaving(true);
    setFormError(null);
    try {
      await savePost(
        { ...form, slug: cleanSlug, tags: parsedTags },
        editingSlug === 'new'
      );
      clearDraftKey(editingSlug);
      onDirtyChange?.(false);
      onToast(editingSlug === 'new' ? 'নতুন পোস্ট সংরক্ষণ হয়েছে' : 'পোস্ট আপডেট হয়েছে');
      setEditingSlug(null);
    } catch (error) {
      if (error instanceof Error && error.message === 'SLUG_ALREADY_EXISTS') {
        setFormError('এই স্লাগে ইতিমধ্যে একটি পোস্ট আছে — অন্য স্লাগ দিন।');
      } else if (error instanceof Error && error.message === 'INVALID_SLUG') {
        setFormError('স্লাগের ফরম্যাট সঠিক নয়।');
      } else {
        setFormError('সেভ করা যায়নি — আবার চেষ্টা করুন।');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (post: BlogPost, next: boolean) => {
    setBusySlug(post.slug);
    try {
      await togglePostPublished(post.slug, next);
      onToast({
        message: next ? 'পোস্ট পাবলিশ হয়েছে' : 'পোস্ট ড্রাফট করা হয়েছে',
        undoLabel: 'আনডু',
        onUndo: () => {
          void togglePostPublished(post.slug, !next);
        },
      });
    } catch {
      onToast('স্ট্যাটাস পরিবর্তন করা যায়নি');
    } finally {
      setBusySlug(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusySlug(deleteTarget.slug);
    try {
      await deletePost(deleteTarget.slug);
      onToast('পোস্ট ডিলিট হয়েছে');
      setDeleteTarget(null);
    } catch {
      onToast('ডিলিট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusySlug(null);
    }
  };

  const totalWords = useMemo(
    () => countWords(activeLang === 'bn' ? form.bodyBn : form.bodyEn),
    [activeLang, form.bodyBn, form.bodyEn]
  );

  // Editorial Composer View
  if (editingSlug !== null) {
    const isNew = editingSlug === 'new';
    const safeCover = sanitizeExternalUrl(form.coverImageUrl);
    const hasTitle = Boolean(form.titleBn.trim() || form.titleEn.trim());
    const validSlug = /^[a-z0-9-]{2,120}$/.test(form.slug.trim().toLowerCase());
    const invalidReason = !hasTitle
      ? 'বাংলা বা ইংরেজি শিরোনাম লিখুন'
      : !validSlug
        ? 'সঠিক URL স্লাগ দিন (কমপক্ষে ২ অক্ষর)'
        : null;

    return (
      <form onSubmit={handleSave} className="space-y-5 pb-20 min-[900px]:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (isDirty) setLeaveConfirmOpen(true);
              else setEditingSlug(null);
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব পোস্ট</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[12px] text-[#9AA7B0] tabular-nums">
              {totalWords} শব্দ · {isDirty ? 'ড্রাফট অটো-সেভড' : 'সেভ করা'}
            </span>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA]">
              <span>{form.published ? 'পাবলিশড' : 'ড্রাফট'}</span>
              <ToggleSwitch
                checked={form.published}
                onChange={(next) => setForm((prev) => ({ ...prev, published: next }))}
                label="পাবলিশ স্ট্যাটাস"
              />
            </label>
          </div>
        </div>

        {/* Nav Visibility Warning Banner */}
        {!showBlogInNav && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-4 py-3 text-[13px]">
            <div className="flex items-center gap-2 text-[#E9A426]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>টপ মেনুতে ব্লগ বন্ধ আছে — পাবলিশ করলে শুধু ফুটারে দেখাবে।</span>
            </div>
            {onOpenBlogNavSetting && (
              <button
                type="button"
                onClick={onOpenBlogNavSetting}
                className="cursor-pointer text-[12px] font-bold text-[#F4F1EA] underline hover:text-[#2DD4BF]"
              >
                মেনু সেটিংস দেখুন
              </button>
            )}
          </div>
        )}

        {/* Recovered Draft Banner */}
        {draftRecoveredAt && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2.5 text-[12px] text-[#2DD4BF]">
            <span>আগের অসম্পূর্ণ ড্রাফট রিকভার করা হয়েছে।</span>
            <button
              type="button"
              onClick={() => {
                clearDraftKey('new');
                setForm(EMPTY_FORM);
                setTagsText('');
                setDraftRecoveredAt(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 font-bold underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>নতুন করে শুরু</span>
            </button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[#F87171]/40 bg-[#F87171]/10 px-4 py-3 text-[13px] text-[#F87171]"
          >
            {formError}
          </div>
        )}

        {/* Title-First Language-Tabbed Composer */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-1">
              <button
                type="button"
                onClick={() => setActiveLang('bn')}
                className={`min-h-[34px] cursor-pointer rounded-[9px] px-3.5 text-[13px] font-bold transition-colors ${
                  activeLang === 'bn'
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setActiveLang('en')}
                className={`min-h-[34px] cursor-pointer rounded-[9px] px-3.5 text-[13px] font-bold transition-colors ${
                  activeLang === 'en'
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                previewMode
                  ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                  : 'border-white/[0.10] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{previewMode ? 'এডিটরে ফিরুন' : 'লাইভ প্রিভিউ'}</span>
            </button>
          </div>

          {previewMode ? (
            <div className="mx-auto max-w-[740px] rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-5 sm:p-7">
              <h2 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
                {(activeLang === 'bn' ? form.titleBn || form.titleEn : form.titleEn || form.titleBn) ||
                  'শিরোনাম নেই'}
              </h2>
              {(activeLang === 'bn' ? form.excerptBn : form.excerptEn) && (
                <p className="mt-2 text-[14px] text-[#9AA7B0]">
                  {activeLang === 'bn' ? form.excerptBn : form.excerptEn}
                </p>
              )}
              <div className="mt-5 border-t border-white/[0.06] pt-5">
                <SafeMarkdown
                  content={
                    activeLang === 'bn' ? form.bodyBn || form.bodyEn : form.bodyEn || form.bodyBn
                  }
                />
              </div>
            </div>
          ) : activeLang === 'bn' ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="post-title-bn" className={adminLabelClass}>
                  শিরোনাম (বাংলা) *
                </label>
                <input
                  id="post-title-bn"
                  type="text"
                  value={form.titleBn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => ({
                      ...p,
                      titleBn: val,
                      slug:
                        isNew && !slugTouched && !p.slug && val.trim()
                          ? makeSlugFromTitle(val)
                          : p.slug,
                    }));
                  }}
                  placeholder="যেমন: PayVerify BD কীভাবে অটো পেমেন্ট কাজ করে"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="post-excerpt-bn" className={adminLabelClass}>
                  সংক্ষিপ্তসার (বাংলা)
                </label>
                <textarea
                  id="post-excerpt-bn"
                  rows={2}
                  value={form.excerptBn}
                  onChange={(e) => setForm((p) => ({ ...p, excerptBn: e.target.value }))}
                  placeholder="২ লাইনের সংক্ষিপ্ত বিবরণ…"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="post-body-bn" className={adminLabelClass}>
                  মূল লেখা (Markdown — বাংলা)
                </label>
                <textarea
                  id="post-body-bn"
                  rows={12}
                  value={form.bodyBn}
                  onChange={(e) => setForm((p) => ({ ...p, bodyBn: e.target.value }))}
                  placeholder={'## ভূমিকা\n\nএখানে বিস্তারিত লিখুন…'}
                  className={`${adminInputClass} font-mono text-[13px]`}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="post-title-en" className={adminLabelClass}>
                  Title (English)
                </label>
                <input
                  id="post-title-en"
                  type="text"
                  value={form.titleEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => ({
                      ...p,
                      titleEn: val,
                      slug: isNew && !slugTouched ? slugifyPostTitle(val) || p.slug : p.slug,
                    }));
                  }}
                  placeholder="e.g. How PayVerify BD Automates Local Payments"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="post-excerpt-en" className={adminLabelClass}>
                  Excerpt (English)
                </label>
                <textarea
                  id="post-excerpt-en"
                  rows={2}
                  value={form.excerptEn}
                  onChange={(e) => setForm((p) => ({ ...p, excerptEn: e.target.value }))}
                  placeholder="Short 2-line summary…"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="post-body-en" className={adminLabelClass}>
                  Body (Markdown — English)
                </label>
                <textarea
                  id="post-body-en"
                  rows={12}
                  value={form.bodyEn}
                  onChange={(e) => setForm((p) => ({ ...p, bodyEn: e.target.value }))}
                  placeholder={'## Overview\n\nWrite your article here…'}
                  className={`${adminInputClass} font-mono text-[13px]`}
                />
              </div>
            </div>
          )}
        </section>

        {/* Meta, Tags & Cover */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="post-slug" className={adminLabelClass}>
                স্লাগ (URL) *
              </label>
              <input
                id="post-slug"
                type="text"
                required
                disabled={!isNew}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((p) => ({
                    ...p,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                  }));
                }}
                placeholder="how-we-built-payverify"
                className={`${adminInputClass} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="post-category" className={adminLabelClass}>
                ক্যাটাগরি
              </label>
              <select
                id="post-category"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as PostCategory }))
                }
                className={adminInputClass}
              >
                <option value="case-study">কেস স্টাডি (Case Study)</option>
                <option value="guide">গাইড (Guide)</option>
                <option value="news">খবর (News)</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-project" className={adminLabelClass}>
                সম্পর্কিত প্রজেক্ট (ঐচ্ছিক)
              </label>
              <select
                id="post-project"
                value={form.relatedProjectSlug}
                onChange={(e) => setForm((p) => ({ ...p, relatedProjectSlug: e.target.value }))}
                className={adminInputClass}
              >
                <option value="">কোনো প্রজেক্ট নয়</option>
                {projects.map((proj) => (
                  <option key={proj.slug} value={proj.slug}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-tags" className={adminLabelClass}>
                ট্যাগ (কমা দিয়ে আলাদা, ঐচ্ছিক)
              </label>
              <input
                id="post-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="ai, automation, bkash"
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="post-cover" className={adminLabelClass}>
                কভার ছবি URL (ঐচ্ছিক)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="post-cover"
                  type="url"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, coverImageUrl: e.target.value }))}
                  placeholder="https://..."
                  className={`${adminInputClass} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 text-[12px] font-semibold text-[#2DD4BF]"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>মিডিয়া</span>
                </button>
              </div>
            </div>
          </div>

          {safeCover && (
            <div className="mt-3 aspect-[16/9] w-full max-w-[260px] overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#0B0F14]">
              <img
                src={safeCover}
                alt="কভার প্রিভিউ"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </section>

        {/* Collapsed SEO Accordion (Closed by default) */}
        <AdminCollapsible
          storageKey="xadik_admin_blog_seo"
          defaultOpen={false}
          title="SEO (ঐচ্ছিক)"
          subtitle="সোশ্যাল শেয়ার ও সার্চ রেজাল্টের মেটা বিবরণ"
          badge={(form.seoDescription ?? '').trim() ? 'সেট আছে' : 'ঐচ্ছিক'}
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="post-seo-desc" className={adminLabelClass}>
              SEO মেটা বিবরণ
            </label>
            <span className="text-[11px] text-[#9AA7B0] tabular-nums">
              {(form.seoDescription ?? '').length}/300
            </span>
          </div>
          <input
            id="post-seo-desc"
            type="text"
            maxLength={300}
            value={form.seoDescription ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
            placeholder="খালি রাখলে সংক্ষিপ্তসার (Excerpt) স্বয়ংক্রিয়ভাবে ব্যবহৃত হবে"
            className={adminInputClass}
          />
        </AdminCollapsible>

        <AdminDirtyBar
          dirty={isDirty || isNew}
          saving={saving}
          disabled={Boolean(invalidReason)}
          disabledHint={invalidReason ?? undefined}
          submitLabel={isNew ? 'পোস্ট সংরক্ষণ করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
        />

        <ConfirmDialog
          open={leaveConfirmOpen}
          title="অসংরক্ষিত পরিবর্তন ছেড়ে যাবেন?"
          description="আপনার লেখা লোকাল ড্রাফট হিসেবে সংরক্ষিত আছে, তবে সার্ভারে সেভ করা হয়নি।"
          confirmLabel="ফিরে যান"
          cancelLabel="থাকুন"
          danger
          onCancel={() => setLeaveConfirmOpen(false)}
          onConfirm={() => {
            setLeaveConfirmOpen(false);
            setEditingSlug(null);
            onDirtyChange?.(false);
          }}
        />

        <MediaPickerModal
          open={mediaPickerOpen}
          items={mediaItems}
          onSelect={(pickedUrl) => setForm((prev) => ({ ...prev, coverImageUrl: pickedUrl }))}
          onClose={() => setMediaPickerOpen(false)}
        />
      </form>
    );
  }

  // List-First View — SINGLE "নতুন পোস্ট" button
  const publishedCount = posts.filter((p) => p.published).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            ব্লগ ও কেস স্টাডি
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            মোট {posts.length}টি পোস্ট · {publishedCount}টি পাবলিশড
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 self-start rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন পোস্ট</span>
        </button>
      </div>

      {!showBlogInNav && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#E9A426]/30 bg-[#E9A426]/10 px-4 py-3 text-[13px]">
          <div className="flex items-center gap-2 text-[#E9A426]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>টপ মেনুতে ব্লগ বন্ধ আছে — পাবলিশ করলে শুধু ফুটারে দেখাবে।</span>
          </div>
          {onOpenBlogNavSetting && (
            <button
              type="button"
              onClick={onOpenBlogNavSetting}
              className="cursor-pointer text-[12px] font-bold text-[#F4F1EA] underline hover:text-[#2DD4BF]"
            >
              চালু করুন
            </button>
          )}
        </div>
      )}

      {posts.length === 0 ? (
        <AdminEmptyState
          icon={BookOpen}
          title="এখনো কোনো ব্লগ বা কেস স্টাডি নেই"
          description="উপরের 'নতুন পোস্ট' বাটনে ক্লিক করে প্রথম লেখা তৈরি করুন।"
        />
      ) : (
        <div className="space-y-2.5">
          {posts.map((post) => {
            const safeCover = sanitizeExternalUrl(post.coverImageUrl);
            const dateVal = post.publishedAt ?? post.createdAt;
            const isBusy = busySlug === post.slug;

            return (
              <article
                key={post.slug}
                className="flex flex-col gap-3.5 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="aspect-[16/10] w-20 shrink-0 overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#0B0F14]">
                    {safeCover ? (
                      <img
                        src={safeCover}
                        alt={post.titleBn || post.titleEn}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#9AA7B0]/50">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        {CATEGORY_LABELS[post.category]}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          post.published
                            ? 'bg-[#2DD4BF] text-[#0B0F14]'
                            : 'border border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]'
                        }`}
                      >
                        {post.published ? 'পাবলিশড' : 'ড্রাফট'}
                      </span>
                      {dateVal && (
                        <span className="text-[11px] text-[#9AA7B0] tabular-nums">
                          {formatOrderDate(dateVal)}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display mt-1 truncate text-[15px] font-bold text-[#F4F1EA]">
                      {post.titleBn || post.titleEn}
                    </h2>
                    {post.tags && post.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {post.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-[#9AA7B0]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.06] pt-3 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                  <ToggleSwitch
                    checked={post.published}
                    disabled={isBusy}
                    onChange={(next) => void handleTogglePublished(post, next)}
                    label={`${post.titleBn || post.titleEn} পাবলিশ`}
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>এডিট</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(post)}
                      aria-label="ডিলিট করুন"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#F87171]/30 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="পোস্ট ডিলিট করবেন?"
        description={`"${deleteTarget?.titleBn || deleteTarget?.titleEn || ''}" স্থায়ীভাবে মুছে ফেলা হবে।`}
        confirmLabel="ডিলিট করুন"
        danger
        busy={Boolean(deleteTarget && busySlug === deleteTarget.slug)}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
