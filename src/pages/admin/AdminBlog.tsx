import {
  ArrowLeft,
  BookOpen,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
import { adminInputClass, adminLabelClass, ConfirmDialog, ToggleSwitch } from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminBlogProps {
  posts: BlogPost[];
  projects: PortfolioProject[];
  mediaItems: MediaItem[];
  onToast: (message: string) => void;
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
  relatedProjectSlug: '',
  seoDescription: '',
  published: false,
};

export function AdminBlog({ posts, projects, mediaItems, onToast }: AdminBlogProps) {
  const [editingSlug, setEditingSlug] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<SavePostInput>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [previewLang, setPreviewLang] = useState<'none' | 'bn' | 'en'>('none');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setPreviewLang('none');
    setFormError(null);
    setEditingSlug('new');
  };

  const openEdit = (post: BlogPost) => {
    setForm({
      slug: post.slug,
      titleBn: post.titleBn,
      titleEn: post.titleEn,
      excerptBn: post.excerptBn,
      excerptEn: post.excerptEn,
      bodyBn: post.bodyBn,
      bodyEn: post.bodyEn,
      coverImageUrl: post.coverImageUrl,
      category: post.category,
      relatedProjectSlug: post.relatedProjectSlug,
      seoDescription: post.seoDescription ?? '',
      published: post.published,
    });
    setSlugTouched(true);
    setPreviewLang('none');
    setFormError(null);
    setEditingSlug(post.slug);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !editingSlug) return;

    const cleanSlug = form.slug.trim().toLowerCase();
    if (!/^[a-z0-9-]{2,120}$/.test(cleanSlug)) {
      setFormError('স্লাগে শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন (-) দিন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    if (!form.titleBn.trim() && !form.titleEn.trim()) {
      setFormError('কমপক্ষে বাংলা বা ইংরেজি শিরোনাম লিখুন।');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await savePost({ ...form, slug: cleanSlug }, editingSlug === 'new');
      onToast(editingSlug === 'new' ? 'নতুন লেখা সেভ হয়েছে' : 'লেখা আপডেট হয়েছে');
      setEditingSlug(null);
    } catch (error) {
      if (error instanceof Error && error.message === 'SLUG_ALREADY_EXISTS') {
        setFormError('এই স্লাগে ইতিমধ্যে একটি লেখা আছে — অন্য স্লাগ দিন।');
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
      onToast(next ? 'লেখা পাবলিশ হয়েছে' : 'লেখা ড্রাফট করা হয়েছে');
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
      onToast('লেখা ডিলিট হয়েছে');
      setDeleteTarget(null);
    } catch {
      onToast('ডিলিট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusySlug(null);
    }
  };

  // Editorial Composer View
  if (editingSlug !== null) {
    const isNew = editingSlug === 'new';
    const safeCover = sanitizeExternalUrl(form.coverImageUrl);

    return (
      <form onSubmit={handleSave} className="space-y-6 pb-28 min-[900px]:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setEditingSlug(null)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব লেখা</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/[0.08] bg-[#12181F] px-3.5 py-1.5 text-[13px] font-semibold text-[#F4F1EA]">
              <span>{form.published ? 'পাবলিশড' : 'ড্রাফট'}</span>
              <ToggleSwitch
                checked={form.published}
                onChange={(next) => setForm((prev) => ({ ...prev, published: next }))}
                label="পাবলিশ স্ট্যাটাস"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'সেভ হচ্ছে…' : 'সেভ করুন'}</span>
            </button>
          </div>
        </div>

        <div>
          <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
            {isNew ? 'নতুন ব্লগ বা কেস স্টাডি লিখুন' : 'লেখা এডিট করুন'}
          </h1>
          <p className="mt-1 text-[13px] text-[#9AA7B0]">
            মার্কডাউন সাপোর্ট: শিরোনাম (# / ##), বোল্ড (**টেক্সট**), তালিকা (- আইটেম), লিংক ও ছবি
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[#F87171]/40 bg-[#F87171]/10 px-4 py-3 text-[13px] text-[#F87171]"
          >
            {formError}
          </div>
        )}

        {/* Meta & Cover Card */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="post-slug" className={adminLabelClass}>
                স্লাগ (URL)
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

          <div className="mt-4">
            <label htmlFor="post-cover" className={adminLabelClass}>
              কভার ছবি URL (ঐচ্ছিক)
            </label>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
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
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-2 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>মিডিয়া থেকে বেছে নিন</span>
              </button>
            </div>
            {safeCover && (
              <div className="mt-3 aspect-[16/9] w-full max-w-[300px] overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#0B0F14]">
                <img
                  src={safeCover}
                  alt="কভার প্রিভিউ"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="post-seo-desc" className={adminLabelClass}>
                SEO বিবরণ (Meta / Share Description — ঐচ্ছিক)
              </label>
              <span className="text-[11.5px] text-[#9AA7B0] tabular-nums">
                {(form.seoDescription ?? '').length}/300
              </span>
            </div>
            <input
              id="post-seo-desc"
              type="text"
              maxLength={300}
              value={form.seoDescription ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
              placeholder="খালি রাখলে সংক্ষিপ্তসার (Excerpt) স্বয়ংক্রিয়ভাবে ব্যবহৃত হবে"
              className={adminInputClass}
            />
          </div>
        </section>

        {/* Bilingual Side-by-Side Composer (BN | EN) */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              বাংলা ও ইংরেজি কনটেন্ট
            </h2>
            <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0B0F14] p-1">
              <button
                type="button"
                onClick={() => setPreviewLang('none')}
                className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                  previewLang === 'none'
                    ? 'bg-[#2DD4BF] text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                এডিটর
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('bn')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                  previewLang === 'bn'
                    ? 'bg-[#2DD4BF] text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>প্রিভিউ (BN)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('en')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                  previewLang === 'en'
                    ? 'bg-[#2DD4BF] text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview (EN)</span>
              </button>
            </div>
          </div>

          {previewLang !== 'none' ? (
            <div className="mx-auto max-w-[760px] rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-5 sm:p-7">
              <h3 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
                {(previewLang === 'bn' ? form.titleBn || form.titleEn : form.titleEn || form.titleBn) ||
                  'শিরোনাম নেই'}
              </h3>
              {(previewLang === 'bn' ? form.excerptBn : form.excerptEn) && (
                <p className="mt-2 text-[15px] text-[#9AA7B0]">
                  {previewLang === 'bn' ? form.excerptBn : form.excerptEn}
                </p>
              )}
              <div className="mt-5 border-t border-white/[0.06] pt-5">
                <SafeMarkdown
                  content={
                    previewLang === 'bn'
                      ? form.bodyBn || form.bodyEn
                      : form.bodyEn || form.bodyBn
                  }
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Bangla Column */}
              <div className="space-y-4 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/55 p-4">
                <p className="font-display text-[13px] font-bold tracking-wide text-[#2DD4BF]">
                  বাংলা ভার্সন
                </p>

                <div>
                  <label htmlFor="post-title-bn" className={adminLabelClass}>
                    শিরোনাম (বাংলা)
                  </label>
                  <input
                    id="post-title-bn"
                    type="text"
                    value={form.titleBn}
                    onChange={(e) => setForm((p) => ({ ...p, titleBn: e.target.value }))}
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
                    placeholder={'## ভূমিকা\n\nএখানে বিস্তারিত লিখুন…\n\n- পয়েন্ট ১\n- পয়েন্ট ২'}
                    className={`${adminInputClass} font-mono text-[13px]`}
                  />
                </div>
              </div>

              {/* English Column */}
              <div className="space-y-4 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/55 p-4">
                <p className="font-display text-[13px] font-bold tracking-wide text-[#22D3EE]">
                  English Version
                </p>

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
                        slug: isNew && !slugTouched ? slugifyPostTitle(val) : p.slug,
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
                    placeholder={'## Overview\n\nWrite your article here…\n\n- Key takeaway 1\n- Key takeaway 2'}
                    className={`${adminInputClass} font-mono text-[13px]`}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <MediaPickerModal
          open={mediaPickerOpen}
          items={mediaItems}
          onSelect={(pickedUrl) => setForm((prev) => ({ ...prev, coverImageUrl: pickedUrl }))}
          onClose={() => setMediaPickerOpen(false)}
        />
      </form>
    );
  }

  // Editorial List View
  const publishedCount = posts.filter((p) => p.published).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            ব্লগ ও কেস স্টাডি
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            মোট {posts.length}টি লেখা · {publishedCount}টি পাবলিশড (পাবলিশ করলে ফুটারে ব্লগ লিংক দেখাবে; টপ মেনুতে দেখাতে সাইট সেটিংস চালু করুন)
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 self-start rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন লেখা</span>
        </button>
      </div>

      {posts.length === 0 ? (
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-14 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-4 text-[18px] font-bold text-[#F4F1EA]">
            এখনো কোনো ব্লগ বা কেস স্টাডি নেই
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-[#9AA7B0]">
            প্রথম লেখা পাবলিশ করলেই ফুটারে ও /blog পেজে তা দেখানো শুরু হবে।
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="bg-gradient-accent mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-[14px] font-bold text-[#0B0F14]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>প্রথম লেখা তৈরি করুন</span>
          </button>
        </section>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const safeCover = sanitizeExternalUrl(post.coverImageUrl);
            const dateVal = post.publishedAt ?? post.createdAt;
            const isBusy = busySlug === post.slug;

            return (
              <article
                key={post.slug}
                className="flex flex-col gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#0B0F14]">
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
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        {CATEGORY_LABELS[post.category]}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          post.published
                            ? 'bg-[#2DD4BF] text-[#0B0F14]'
                            : 'border border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]'
                        }`}
                      >
                        {post.published ? 'পাবলিশড' : 'ড্রাফট'}
                      </span>
                      {dateVal && (
                        <span className="text-[12px] text-[#9AA7B0] tabular-nums">
                          {formatOrderDate(dateVal)}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display mt-1.5 truncate text-[16px] font-bold text-[#F4F1EA]">
                      {post.titleBn || post.titleEn}
                    </h2>
                    {post.titleEn && post.titleEn !== post.titleBn && (
                      <p className="truncate text-[12px] text-[#9AA7B0]">{post.titleEn}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.06] pt-3 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#9AA7B0]">পাবলিশ</span>
                    <ToggleSwitch
                      checked={post.published}
                      disabled={isBusy}
                      onChange={(next) => void handleTogglePublished(post, next)}
                      label={`${post.titleBn || post.titleEn} পাবলিশ`}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>এডিট</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(post)}
                      aria-label="ডিলিট করুন"
                      className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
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
        title="লেখাটি ডিলিট করবেন?"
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
