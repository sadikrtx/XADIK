import {
  Download,
  ExternalLink,
  FilePlus2,
  Globe,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  deleteLandingPage,
  deleteNewsletterSubscriber,
  normalizeLandingSlug,
  saveLandingPage,
  toggleLandingPagePublished,
} from '../../services/brandSeoService';
import {
  buildNewsletterCsv,
  LANDING_PAGE_TEMPLATES,
  type LandingPage,
  type LandingPageFaqItem,
  type NewsletterSubscriber,
} from '../../types/brandSeoAnalytics';
import type { Product } from '../../types/product';
import { formatOrderDate } from '../../utils/format';
import {
  AdminCollapsible,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminLandingPagesProps {
  landingPages: LandingPage[];
  products: Product[];
  subscribers: NewsletterSubscriber[];
  onToast: (payload: AdminToastPayload) => void;
}

function makeBlankDraft(): Omit<LandingPage, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    slug: '',
    published: false,
    audienceTagBn: '',
    audienceTagEn: '',
    heroTitleBn: '',
    heroTitleEn: '',
    heroSubtitleBn: '',
    heroSubtitleEn: '',
    problemTitleBn: 'প্রতিদিনের সমস্যা',
    problemTitleEn: 'The Challenge',
    problemTextBn: '',
    problemTextEn: '',
    solutionTitleBn: 'আমাদের সমাধান',
    solutionTitleEn: 'Our Solution',
    solutionTextBn: '',
    solutionTextEn: '',
    linkedProductSlug: '',
    ctaLabelBn: 'লাইভ ডেমো বুক করুন',
    ctaLabelEn: 'Book a Live Demo',
    faqs: [],
    seoDescriptionBn: '',
    seoDescriptionEn: '',
    sortOrder: 0,
  };
}

export function AdminLandingPages({
  landingPages,
  products,
  subscribers,
  onToast,
}: AdminLandingPagesProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<LandingPage, 'id' | 'createdAt' | 'updatedAt'>>(
    () => makeBlankDraft()
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<LandingPage | null>(null);
  const [deleteSubTarget, setDeleteSubTarget] = useState<NewsletterSubscriber | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const openNewBlank = () => {
    setEditingSlug(null);
    setDraft({
      ...makeBlankDraft(),
      sortOrder: landingPages.length,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openFromTemplate = (templateKey: (typeof LANDING_PAGE_TEMPLATES)[number]['key']) => {
    const tpl = LANDING_PAGE_TEMPLATES.find((item) => item.key === templateKey);
    if (!tpl) return;
    setEditingSlug(null);
    setDraft({
      ...tpl.draft,
      faqs: tpl.draft.faqs.map((f, idx) => ({ ...f, id: `faq-${Date.now()}-${idx}` })),
      sortOrder: landingPages.length,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (page: LandingPage) => {
    setEditingSlug(page.slug);
    setDraft({
      slug: page.slug,
      published: page.published,
      audienceTagBn: page.audienceTagBn,
      audienceTagEn: page.audienceTagEn,
      heroTitleBn: page.heroTitleBn,
      heroTitleEn: page.heroTitleEn,
      heroSubtitleBn: page.heroSubtitleBn,
      heroSubtitleEn: page.heroSubtitleEn,
      problemTitleBn: page.problemTitleBn,
      problemTitleEn: page.problemTitleEn,
      problemTextBn: page.problemTextBn,
      problemTextEn: page.problemTextEn,
      solutionTitleBn: page.solutionTitleBn,
      solutionTitleEn: page.solutionTitleEn,
      solutionTextBn: page.solutionTextBn,
      solutionTextEn: page.solutionTextEn,
      linkedProductSlug: page.linkedProductSlug ?? '',
      ctaLabelBn: page.ctaLabelBn,
      ctaLabelEn: page.ctaLabelEn,
      faqs: page.faqs.map((f) => ({ ...f })),
      seoDescriptionBn: page.seoDescriptionBn ?? '',
      seoDescriptionEn: page.seoDescriptionEn ?? '',
      sortOrder: page.sortOrder,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const cleanSlug = normalizeLandingSlug(draft.slug || draft.heroTitleEn || draft.heroTitleBn);
    if (!cleanSlug) {
      setFormError('ইংরেজি অক্ষর ও হাইফেন দিয়ে সঠিক URL স্লাগ লিখুন (যেমন ecommerce-automation)।');
      return;
    }
    if (!draft.heroTitleBn.trim() && !draft.heroTitleEn.trim()) {
      setFormError('অন্তত হিরো শিরোনাম (বাংলা বা ইংরেজি) লিখুন।');
      return;
    }

    setSaving(true);
    try {
      await saveLandingPage({
        ...draft,
        id: editingSlug ?? cleanSlug,
        slug: editingSlug ?? cleanSlug,
      });
      setModalOpen(false);
      onToast('ল্যান্ডিং পেজ সংরক্ষণ হয়েছে');
    } catch {
      setFormError('ল্যান্ডিং পেজ সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (page: LandingPage, next: boolean) => {
    try {
      await toggleLandingPagePublished(page.slug, next);
      onToast(next ? 'ল্যান্ডিং পেজ পাবলিশ হয়েছে' : 'ড্রাফট করা হয়েছে');
    } catch {
      onToast('স্ট্যাটাস পরিবর্তন করা যায়নি');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteLandingPage(deleteTarget.slug);
      setDeleteTarget(null);
      onToast('ল্যান্ডিং পেজ মুছে ফেলা হয়েছে');
    } catch {
      onToast('মুছে ফেলা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteSubscriber = async () => {
    if (!deleteSubTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteNewsletterSubscriber(deleteSubTarget.id);
      setDeleteSubTarget(null);
      onToast('সাবস্ক্রাইবার অপসারণ হয়েছে');
    } catch {
      onToast('অপসারণ করা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportNewsletterCsv = () => {
    if (subscribers.length === 0) return;
    const csv = buildNewsletterCsv(subscribers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xadik-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('নিউজলেটার CSV ডাউনলোড হয়েছে');
  };

  const addFaqItem = () => {
    const newItem: LandingPageFaqItem = {
      id: `faq-${Date.now()}`,
      questionBn: '',
      questionEn: '',
      answerBn: '',
      answerEn: '',
    };
    setDraft((prev) => ({ ...prev, faqs: [...prev.faqs, newItem] }));
  };

  const updateFaqItem = (idx: number, patch: Partial<LandingPageFaqItem>) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeFaqItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            SEO ল্যান্ডিং পেজ (/lp/*)
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            প্রতিটি টার্গেট ইন্ডাস্ট্রির জন্য আলাদা ল্যান্ডিং পেজ তৈরি ও পাবলিশ করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={openNewBlank}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] px-4 py-2 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.22)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন পেজ</span>
        </button>
      </div>

      {/* Starter Templates Quick-Picker (populates Draft Modal ONLY — never auto-publishes) */}
      <AdminCollapsible
        title="স্টার্টার টেমপ্লেট (এক ক্লিকে ড্রাফট খুলুন)"
        subtitle="ক্লিক করলে শুধু ফর্মে ড্রাফট হিসেবে ওপেন হবে — সেভ ও পাবলিশ না করা পর্যন্ত লাইভ হবে না"
        badge="৪টি টেমপ্লেট"
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LANDING_PAGE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => openFromTemplate(tpl.key)}
              className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-white/[0.08] bg-[#0B0F14]/85 p-3.5 text-left transition-colors hover:border-[#2DD4BF]/50"
            >
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#F4F1EA]">{tpl.labelBn}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#9AA7B0]">{tpl.hintBn}</p>
              </div>
            </button>
          ))}
        </div>
      </AdminCollapsible>

      {/* Landing Pages List */}
      {landingPages.length === 0 ? (
        <AdminEmptyState
          icon={Globe}
          title="কোনো SEO ল্যান্ডিং পেজ নেই"
          description="উপরের স্টার্টার টেমপ্লেট অথবা “নতুন পেজ” বাটন থেকে প্রথম ল্যান্ডিং পেজ তৈরি করুন।"
          actionLabel="নতুন পেজ তৈরি করুন"
          onAction={openNewBlank}
        />
      ) : (
        <div className="space-y-2.5">
          {landingPages.map((page) => (
            <div
              key={page.slug}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-white/[0.06] bg-[#12181F] p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      page.published
                        ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                        : 'border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0]'
                    }`}
                  >
                    {page.published ? 'পাবলিশড' : 'ড্রাফট'}
                  </span>
                  <span className="font-mono text-[12px] text-[#9AA7B0]">/lp/{page.slug}</span>
                  {page.audienceTagBn && (
                    <span className="rounded-full border border-[#E9A426]/30 bg-[#E9A426]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                      {page.audienceTagBn}
                    </span>
                  )}
                </div>
                <p className="font-display mt-1.5 truncate text-[15.5px] font-bold text-[#F4F1EA]">
                  {page.heroTitleBn || page.heroTitleEn}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={page.published}
                  onChange={(next) => void handleTogglePublished(page, next)}
                  label={`${page.slug} পাবলিশ টগল`}
                />
                {page.published && (
                  <a
                    href={`/lp/${page.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="লাইভ পেজ দেখুন"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(page)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>এডিট</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(page)}
                  aria-label="মুছুন"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#F87171]/25 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Newsletter Subscribers (Collapsed by Default) */}
      <AdminCollapsible
        title="ব্লগ নিউজলেটার সাবস্ক্রাইবার"
        subtitle="ডাবল-অপ্ট-ইন সম্মতিসহ সংরক্ষিত ইমেইল তালিকা ও CSV এক্সপোর্ট"
        badge={`${subscribers.length} জন`}
        defaultOpen={false}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-[#9AA7B0]">
              মোট {subscribers.length}টি সাবস্ক্রিপশন (ডুপ্লিকেট ইমেইল স্বয়ংক্রিয়ভাবে আটকানো হয়)
            </p>
            <button
              type="button"
              disabled={subscribers.length === 0}
              onClick={handleExportNewsletterCsv}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3.5 py-1.5 text-[12.5px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSV এক্সপোর্ট</span>
            </button>
          </div>

          {subscribers.length === 0 ? (
            <AdminEmptyState
              icon={Mail}
              title="এখনো কোনো নিউজলেটার সাবস্ক্রাইবার নেই"
              description="ভিজিটররা /blog পাতায় সম্মতিসহ ইমেইল সাবমিট করলে এখানে দেখাবে।"
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
              {subscribers.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-[#F4F1EA]">{sub.email}</p>
                    <p className="mt-0.5 text-[11.5px] text-[#9AA7B0]">
                      {sub.sourcePath} · {sub.lang.toUpperCase()}
                      {sub.createdAt ? ` · ${formatOrderDate(sub.createdAt)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteSubTarget(sub)}
                    aria-label="সাবস্ক্রাইবার মুছুন"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#F87171]/25 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminCollapsible>

      {/* Landing Page Editor Modal */}
      <AdminModal
        open={modalOpen}
        title={editingSlug ? `এডিট: /lp/${editingSlug}` : 'নতুন SEO ল্যান্ডিং পেজ'}
        subtitle="পাবলিশ টগল অন করলে তবেই সাইটে দৃশ্যমান হবে"
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        maxWidthClass="max-w-[700px]"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] px-4 py-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="lp-slug" className={adminLabelClass}>
                URL স্লাগ (/lp/…) *
              </label>
              <input
                id="lp-slug"
                type="text"
                required
                disabled={Boolean(editingSlug)}
                value={draft.slug}
                onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
                placeholder="ecommerce-automation"
                className={adminInputClass}
              />
            </div>

            <div className="flex items-center gap-2.5 pt-5">
              <span className="text-[13px] font-semibold text-[#F4F1EA]">পাবলিশড</span>
              <ToggleSwitch
                checked={draft.published}
                onChange={(next) => setDraft((p) => ({ ...p, published: next }))}
                label="ল্যান্ডিং পেজ পাবলিশ স্ট্যাটাস"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lp-aud-bn" className={adminLabelClass}>
                অডিয়েন্স ট্যাগ (বাংলা)
              </label>
              <input
                id="lp-aud-bn"
                type="text"
                value={draft.audienceTagBn}
                onChange={(e) => setDraft((p) => ({ ...p, audienceTagBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="lp-aud-en" className={adminLabelClass}>
                Audience Tag (EN)
              </label>
              <input
                id="lp-aud-en"
                type="text"
                value={draft.audienceTagEn}
                onChange={(e) => setDraft((p) => ({ ...p, audienceTagEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lp-title-bn" className={adminLabelClass}>
                হিরো শিরোনাম (বাংলা) *
              </label>
              <input
                id="lp-title-bn"
                type="text"
                value={draft.heroTitleBn}
                onChange={(e) => setDraft((p) => ({ ...p, heroTitleBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="lp-title-en" className={adminLabelClass}>
                Hero Title (EN)
              </label>
              <input
                id="lp-title-en"
                type="text"
                value={draft.heroTitleEn}
                onChange={(e) => setDraft((p) => ({ ...p, heroTitleEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lp-sub-bn" className={adminLabelClass}>
                সাবটাইটেল (বাংলা)
              </label>
              <textarea
                id="lp-sub-bn"
                rows={2}
                value={draft.heroSubtitleBn}
                onChange={(e) => setDraft((p) => ({ ...p, heroSubtitleBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="lp-sub-en" className={adminLabelClass}>
                Subtitle (EN)
              </label>
              <textarea
                id="lp-sub-en"
                rows={2}
                value={draft.heroSubtitleEn}
                onChange={(e) => setDraft((p) => ({ ...p, heroSubtitleEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lp-prob-bn" className={adminLabelClass}>
                সমস্যার বর্ণনা (বাংলা)
              </label>
              <textarea
                id="lp-prob-bn"
                rows={3}
                value={draft.problemTextBn}
                onChange={(e) => setDraft((p) => ({ ...p, problemTextBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="lp-sol-bn" className={adminLabelClass}>
                সমাধানের বর্ণনা (বাংলা)
              </label>
              <textarea
                id="lp-sol-bn"
                rows={3}
                value={draft.solutionTextBn}
                onChange={(e) => setDraft((p) => ({ ...p, solutionTextBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lp-prod" className={adminLabelClass}>
                সংশ্লিষ্ট স্টোর প্রোডাক্ট (ঐচ্ছিক)
              </label>
              <select
                id="lp-prod"
                value={draft.linkedProductSlug ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, linkedProductSlug: e.target.value }))}
                className={adminInputClass}
              >
                <option value="">কোনো প্রোডাক্ট যুক্ত নয়</option>
                {activeProducts.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lp-cta-bn" className={adminLabelClass}>
                CTA বাটন টেক্সট (বাংলা)
              </label>
              <input
                id="lp-cta-bn"
                type="text"
                value={draft.ctaLabelBn}
                onChange={(e) => setDraft((p) => ({ ...p, ctaLabelBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          {/* FAQ Editor */}
          <div className="space-y-2.5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#F4F1EA]">
                <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                <span>FAQ প্রশ্নোত্তর ({draft.faqs.length})</span>
              </span>
              <button
                type="button"
                onClick={addFaqItem}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3 py-1 text-[12px] font-bold text-[#2DD4BF]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>প্রশ্ন যোগ</span>
              </button>
            </div>

            {draft.faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="space-y-2 rounded-[12px] border border-white/[0.08] bg-[#12181F] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-[#9AA7B0]">FAQ #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeFaqItem(idx)}
                    className="text-[12px] font-semibold text-[#F87171] hover:underline"
                  >
                    সরান
                  </button>
                </div>
                <input
                  type="text"
                  value={faq.questionBn}
                  onChange={(e) => updateFaqItem(idx, { questionBn: e.target.value })}
                  placeholder="প্রশ্ন (বাংলা)"
                  className={adminInputClass}
                />
                <textarea
                  rows={2}
                  value={faq.answerBn}
                  onChange={(e) => updateFaqItem(idx, { answerBn: e.target.value })}
                  placeholder="উত্তর (বাংলা)"
                  className={adminInputClass}
                />
              </div>
            ))}
          </div>

          {formError && (
            <p role="alert" className="text-[13px] font-medium text-[#F87171]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>সেভ করুন</span>
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ল্যান্ডিং পেজ মুছবেন?"
        description={`/lp/${deleteTarget?.slug ?? ''} স্থায়ীভাবে মুছে ফেলা হবে।`}
        confirmLabel="মুছুন"
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteSubTarget)}
        title="সাবস্ক্রাইবার অপসারণ?"
        description={`${deleteSubTarget?.email ?? ''} তালিকা থেকে সরানো হবে।`}
        confirmLabel="সরান"
        danger
        busy={deleting}
        onConfirm={() => void handleDeleteSubscriber()}
        onCancel={() => setDeleteSubTarget(null)}
      />
    </div>
  );
}
