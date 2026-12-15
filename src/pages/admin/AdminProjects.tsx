import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ProjectMedia, ProjectStatusBadge } from '../../components/ProjectVisual';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  getProjectFreshBySlug,
  saveProject,
  toggleProjectActive,
} from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import type { PortfolioProject, ProjectMetric, ProjectStatus } from '../../types/project';
import { adminInputClass, adminLabelClass, ToggleSwitch } from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminProjectsProps {
  projects: PortfolioProject[];
  mediaItems: MediaItem[];
  onToast: (message: string) => void;
}

interface ProjectFormState {
  slug: string;
  name: string;
  taglineBn: string;
  taglineEn: string;
  descriptionBn: string;
  descriptionEn: string;
  featuresBnText: string;
  featuresEnText: string;
  techText: string;
  liveUrl: string;
  status: ProjectStatus;
  imageUrl: string;
  galleryImages: string[];
  resultsBnText: string;
  resultsEnText: string;
  problemBn: string;
  problemEn: string;
  solutionBn: string;
  solutionEn: string;
  resultBn: string;
  resultEn: string;
  client: string;
  timeline: string;
  role: string;
  metrics: ProjectMetric[];
  category: string;
  sortOrder: string;
  active: boolean;
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function emptyProjectForm(): ProjectFormState {
  return {
    slug: '',
    name: '',
    taglineBn: '',
    taglineEn: '',
    descriptionBn: '',
    descriptionEn: '',
    featuresBnText: '',
    featuresEnText: '',
    techText: '',
    liveUrl: '',
    status: 'live',
    imageUrl: '',
    galleryImages: [],
    resultsBnText: '',
    resultsEnText: '',
    problemBn: '',
    problemEn: '',
    solutionBn: '',
    solutionEn: '',
    resultBn: '',
    resultEn: '',
    client: '',
    timeline: '',
    role: '',
    metrics: [],
    category: '',
    sortOrder: '10',
    active: true,
  };
}

function projectToForm(p: PortfolioProject): ProjectFormState {
  return {
    slug: p.slug,
    name: p.name,
    taglineBn: p.taglineBn,
    taglineEn: p.taglineEn,
    descriptionBn: p.descriptionBn,
    descriptionEn: p.descriptionEn,
    featuresBnText: p.featuresBn.join('\n'),
    featuresEnText: p.featuresEn.join('\n'),
    techText: p.tech.join(', '),
    liveUrl: p.liveUrl,
    status: p.status,
    imageUrl: p.imageUrl,
    galleryImages: [...(p.galleryImages ?? [])],
    resultsBnText: (p.resultsBn ?? []).join('\n'),
    resultsEnText: (p.resultsEn ?? []).join('\n'),
    problemBn: p.problemBn ?? '',
    problemEn: p.problemEn ?? '',
    solutionBn: p.solutionBn ?? '',
    solutionEn: p.solutionEn ?? '',
    resultBn: p.resultBn ?? '',
    resultEn: p.resultEn ?? '',
    client: p.client ?? '',
    timeline: p.timeline ?? '',
    role: p.role ?? '',
    metrics: (p.metrics ?? []).map((m) => ({ label: m.label, value: m.value })),
    category: p.category ?? '',
    sortOrder: String(p.sortOrder),
    active: p.active,
  };
}

export function AdminProjects({ projects, mediaItems, onToast }: AdminProjectsProps) {
  const [mode, setMode] = useState<'list' | 'new' | 'edit'>('list');
  const [form, setForm] = useState<ProjectFormState>(emptyProjectForm);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [mediaTarget, setMediaTarget] = useState<'main' | 'gallery' | null>(null);

  const openNew = () => {
    setForm(emptyProjectForm());
    setNewGalleryUrl('');
    setErrorMsg(null);
    setMode('new');
  };

  const openEdit = async (project: PortfolioProject) => {
    setErrorMsg(null);
    setNewGalleryUrl('');
    setForm(projectToForm(project));
    setMode('edit');
    setLoadingFresh(true);
    try {
      const fresh = await getProjectFreshBySlug(project.slug);
      if (fresh) {
        setForm(projectToForm(fresh));
      }
    } catch {
      // Keep snapshot value
    } finally {
      setLoadingFresh(false);
    }
  };

  const handleToggleActive = async (project: PortfolioProject, nextActive: boolean) => {
    setTogglingSlug(project.slug);
    try {
      await toggleProjectActive(project.slug, nextActive);
      onToast(nextActive ? 'প্রজেক্ট চালু করা হয়েছে' : 'প্রজেক্ট লুকানো হয়েছে');
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    setForm((prev) => {
      if (prev.galleryImages.length >= 8) return prev;
      return { ...prev, galleryImages: [...prev.galleryImages, trimmed] };
    });
    setNewGalleryUrl('');
  };

  const moveGalleryImage = (idx: number, direction: -1 | 1) => {
    setForm((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.galleryImages.length) return prev;
      const next = [...prev.galleryImages];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, galleryImages: next };
    });
  };

  const removeGalleryImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
    }));
  };

  const handleAddMetric = () => {
    setForm((prev) => {
      if (prev.metrics.length >= 6) return prev;
      return { ...prev, metrics: [...prev.metrics, { value: '', label: '' }] };
    });
  };

  const handleMetricChange = (idx: number, field: 'value' | 'label', val: string) => {
    setForm((prev) => {
      const next = [...prev.metrics];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, metrics: next };
    });
  };

  const handleRemoveMetric = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      metrics: prev.metrics.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const cleanSlug = toSlug(form.slug);
    if (!form.name.trim() || !cleanSlug) {
      setErrorMsg('প্রজেক্টের নাম এবং সঠিক স্লাগ দিন।');
      return;
    }
    if (
      !form.taglineBn.trim() ||
      !form.taglineEn.trim() ||
      !form.descriptionBn.trim() ||
      !form.descriptionEn.trim()
    ) {
      setErrorMsg('বাংলা ও ইংরেজি ট্যাগলাইন এবং বিবরণ পূরণ করুন।');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    const isNew = mode === 'new';

    try {
      const freshSaved = await saveProject(
        {
          slug: cleanSlug,
          name: form.name,
          taglineBn: form.taglineBn,
          taglineEn: form.taglineEn,
          descriptionBn: form.descriptionBn,
          descriptionEn: form.descriptionEn,
          featuresBn: form.featuresBnText.split('\n'),
          featuresEn: form.featuresEnText.split('\n'),
          tech: form.techText.split(','),
          liveUrl: form.liveUrl,
          status: form.status,
          imageUrl: form.imageUrl,
          galleryImages: form.galleryImages,
          resultsBn: form.resultsBnText.split('\n'),
          resultsEn: form.resultsEnText.split('\n'),
          problemBn: form.problemBn,
          problemEn: form.problemEn,
          solutionBn: form.solutionBn,
          solutionEn: form.solutionEn,
          resultBn: form.resultBn,
          resultEn: form.resultEn,
          client: form.client,
          timeline: form.timeline,
          role: form.role,
          metrics: form.metrics,
          category: form.category,
          sortOrder: Number(form.sortOrder || 0),
          active: form.active,
        },
        isNew
      );
      setForm(projectToForm(freshSaved));
      setMode('edit');
      onToast('সেভ হয়েছে');
    } catch (error) {
      if (error instanceof Error && error.message === 'SLUG_ALREADY_EXISTS') {
        setErrorMsg('এই স্লাগ দিয়ে ইতিমধ্যে একটি প্রজেক্ট আছে।');
      } else {
        setErrorMsg('সেভ করা যায়নি — তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।');
      }
    } finally {
      setSaving(false);
    }
  };

  if (mode !== 'list') {
    const isNew = mode === 'new';
    const safePreview =
      sanitizeExternalUrl(form.imageUrl) || sanitizeExternalUrl(form.galleryImages[0]);

    return (
      <div className="space-y-6 pb-28 min-[900px]:pb-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMode('list')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব প্রজেক্ট</span>
          </button>
          {loadingFresh && (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#9AA7B0]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
              <span>রিফ্রেশ হচ্ছে…</span>
            </span>
          )}
        </div>

        <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
          {isNew ? 'নতুন প্রজেক্ট' : `প্রজেক্ট এডিট: ${form.name}`}
        </h1>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Core Info */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">মূল তথ্য</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="proj-name" className={adminLabelClass}>
                  প্রজেক্টের নাম *
                </label>
                <input
                  id="proj-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: isNew && !prev.slug ? toSlug(nextName) : prev.slug,
                    }));
                  }}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-slug" className={adminLabelClass}>
                  স্লাগ * {isNew ? '' : '(লক করা)'}
                </label>
                <input
                  id="proj-slug"
                  type="text"
                  required
                  disabled={!isNew}
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-status" className={adminLabelClass}>
                  স্ট্যাটাস
                </label>
                <select
                  id="proj-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, status: e.target.value as ProjectStatus }))
                  }
                  className={adminInputClass}
                >
                  <option value="live">Live (লাইভ)</option>
                  <option value="coming-soon">Coming Soon (শীঘ্রই আসছে)</option>
                  <option value="android">Android App</option>
                </select>
              </div>

              <div>
                <label htmlFor="proj-live-url" className={adminLabelClass}>
                  লাইভ URL (ঐচ্ছিক)
                </label>
                <input
                  id="proj-live-url"
                  type="url"
                  value={form.liveUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, liveUrl: e.target.value }))}
                  placeholder="https://..."
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-tech" className={adminLabelClass}>
                  টেকনোলজি (কমা দিয়ে আলাদা)
                </label>
                <input
                  id="proj-tech"
                  type="text"
                  value={form.techText}
                  onChange={(e) => setForm((prev) => ({ ...prev, techText: e.target.value }))}
                  placeholder="React, Firestore, Cloudflare Workers"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-sort" className={adminLabelClass}>
                  সর্ট অর্ডার
                </label>
                <input
                  id="proj-sort"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="proj-tag-bn" className={adminLabelClass}>
                  ট্যাগলাইন (বাংলা) *
                </label>
                <input
                  id="proj-tag-bn"
                  type="text"
                  required
                  value={form.taglineBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, taglineBn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-tag-en" className={adminLabelClass}>
                  Tagline (English) *
                </label>
                <input
                  id="proj-tag-en"
                  type="text"
                  required
                  value={form.taglineEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, taglineEn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-desc-bn" className={adminLabelClass}>
                  বিবরণ (বাংলা) *
                </label>
                <textarea
                  id="proj-desc-bn"
                  rows={4}
                  required
                  value={form.descriptionBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, descriptionBn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-desc-en" className={adminLabelClass}>
                  Description (English) *
                </label>
                <textarea
                  id="proj-desc-en"
                  rows={4}
                  required
                  value={form.descriptionEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, descriptionEn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-feat-bn" className={adminLabelClass}>
                  ফিচার — বাংলা (প্রতি লাইনে একটি)
                </label>
                <textarea
                  id="proj-feat-bn"
                  rows={4}
                  value={form.featuresBnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featuresBnText: e.target.value }))
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-feat-en" className={adminLabelClass}>
                  Features — English (one per line)
                </label>
                <textarea
                  id="proj-feat-en"
                  rows={4}
                  value={form.featuresEnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featuresEnText: e.target.value }))
                  }
                  className={adminInputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-category" className={adminLabelClass}>
                  ক্যাটাগরি (ঐচ্ছিক — সম্পর্কিত প্রজেক্ট মেলানোর জন্য)
                </label>
                <input
                  id="proj-category"
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="যেমন: business-automation, garments, mobile-app"
                  className={adminInputClass}
                />
              </div>
            </div>
          </div>

          {/* Case Study Depth Section (Optional — Empty = Hidden on Public Page) */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                কেস স্টাডি (ঐচ্ছিক — খালি রাখলে পাবলিক পেজে দেখাবে না)
              </h2>
              <span className="text-[12px] text-[#9AA7B0]">সমস্যা → সমাধান → ফলাফল</span>
            </div>

            {/* Client / Timeline / Role */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="proj-client" className={adminLabelClass}>
                  ক্লায়েন্ট / ইন্ডাস্ট্রি
                </label>
                <input
                  id="proj-client"
                  type="text"
                  value={form.client}
                  onChange={(e) => setForm((prev) => ({ ...prev, client: e.target.value }))}
                  placeholder="যেমন: ই-কমার্স / নিজের প্রোডাক্ট"
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-timeline" className={adminLabelClass}>
                  সময়কাল (Timeline)
                </label>
                <input
                  id="proj-timeline"
                  type="text"
                  value={form.timeline}
                  onChange={(e) => setForm((prev) => ({ ...prev, timeline: e.target.value }))}
                  placeholder="যেমন: ৩ সপ্তাহ / ২০২৬"
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-role" className={adminLabelClass}>
                  আমার ভূমিকা (Role)
                </label>
                <input
                  id="proj-role"
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  placeholder="যেমন: Full-stack, UI & AI"
                  className={adminInputClass}
                />
              </div>
            </div>

            {/* Problem -> Solution -> Result (BN + EN) */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-5 sm:grid-cols-2">
              <div>
                <label htmlFor="proj-problem-bn" className={adminLabelClass}>
                  ০১. সমস্যা (বাংলা)
                </label>
                <textarea
                  id="proj-problem-bn"
                  rows={3}
                  value={form.problemBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, problemBn: e.target.value }))}
                  placeholder="আগে কী সমস্যা ছিল..."
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-problem-en" className={adminLabelClass}>
                  01. Problem (English)
                </label>
                <textarea
                  id="proj-problem-en"
                  rows={3}
                  value={form.problemEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, problemEn: e.target.value }))}
                  placeholder="What problem existed before..."
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-solution-bn" className={adminLabelClass}>
                  ০২. সমাধান (বাংলা)
                </label>
                <textarea
                  id="proj-solution-bn"
                  rows={3}
                  value={form.solutionBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, solutionBn: e.target.value }))}
                  placeholder="কীভাবে সমাধান বানানো হয়েছে..."
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-solution-en" className={adminLabelClass}>
                  02. Solution (English)
                </label>
                <textarea
                  id="proj-solution-en"
                  rows={3}
                  value={form.solutionEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, solutionEn: e.target.value }))}
                  placeholder="How the solution was built..."
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-result-bn" className={adminLabelClass}>
                  ০৩. ফলাফল (বাংলা)
                </label>
                <textarea
                  id="proj-result-bn"
                  rows={3}
                  value={form.resultBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, resultBn: e.target.value }))}
                  placeholder="বাস্তব ফলাফল বা ইমপ্যাক্ট..."
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-result-en" className={adminLabelClass}>
                  03. Result (English)
                </label>
                <textarea
                  id="proj-result-en"
                  rows={3}
                  value={form.resultEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, resultEn: e.target.value }))}
                  placeholder="Real outcome or impact..."
                  className={adminInputClass}
                />
              </div>
            </div>

            {/* Real Metrics Pairs (Value + Label) */}
            <div className="mt-5 border-t border-white/[0.06] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] font-semibold text-[#F4F1EA]">
                    বড় মেট্রিক সংখ্যা (ঐচ্ছিক, সর্বোচ্চ ৬টি)
                  </p>
                  <p className="text-[12px] text-[#9AA7B0]">
                    শুধু আসল সংখ্যা দিন — খালি রাখলে কিছুই দেখাবে না
                  </p>
                </div>
                <button
                  type="button"
                  disabled={form.metrics.length >= 6}
                  onClick={handleAddMetric}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-[12px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>মেট্রিক যোগ করুন</span>
                </button>
              </div>

              {form.metrics.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {form.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2.5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-3 sm:grid-cols-[140px_1fr_auto]"
                    >
                      <input
                        type="text"
                        value={metric.value}
                        onChange={(e) => handleMetricChange(idx, 'value', e.target.value)}
                        placeholder="মান (যেমন: 3x)"
                        className={`${adminInputClass} font-mono`}
                      />
                      <input
                        type="text"
                        value={metric.label}
                        onChange={(e) => handleMetricChange(idx, 'label', e.target.value)}
                        placeholder="লেবেল (যেমন: দ্রুত অর্ডার কনফার্মেশন)"
                        className={adminInputClass}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMetric(idx)}
                        aria-label="মেট্রিক সরান"
                        className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] px-3 text-[#9AA7B0] hover:border-[#F87171]/50 hover:text-[#F87171]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Backward-compatible quick result highlights */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-5 sm:grid-cols-2">
              <div>
                <label htmlFor="proj-results-bn" className={adminLabelClass}>
                  সংক্ষিপ্ত ফলাফল লাইন — বাংলা (ঐচ্ছিক, সর্বোচ্চ ৩টি)
                </label>
                <textarea
                  id="proj-results-bn"
                  rows={2}
                  value={form.resultsBnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, resultsBnText: e.target.value }))
                  }
                  placeholder="যেমন: অর্ডার অটো-কনফার্ম চালু আছে"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="proj-results-en" className={adminLabelClass}>
                  Short Result Highlights — English (optional, up to 3)
                </label>
                <textarea
                  id="proj-results-en"
                  rows={2}
                  value={form.resultsEnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, resultsEnText: e.target.value }))
                  }
                  placeholder="e.g. Auto order confirmation live"
                  className={adminInputClass}
                />
              </div>
            </div>
          </div>

          {/* Main Image & Multi-Image Gallery Editor */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              ছবি ও স্ক্রিনশট গ্যালারি
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px]">
              <div className="space-y-4">
                <div>
                  <label htmlFor="proj-img" className={adminLabelClass}>
                    মূল কভার ছবির URL (খালি থাকলে প্রথম গ্যালারি ছবি, না থাকলে মনোগ্রাম দেখাবে)
                  </label>
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      id="proj-img"
                      type="url"
                      value={form.imageUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                      placeholder="https://..."
                      className={`${adminInputClass} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => setMediaTarget('main')}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:border-[#2DD4BF]/60"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মিডিয়া থেকে বেছে নিন</span>
                    </button>
                  </div>
                </div>

                {/* Gallery List with Reorder + Preview */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#F4F1EA]">
                      গ্যালারি স্ক্রিনশট ({form.galleryImages.length}/8)
                    </p>
                    <button
                      type="button"
                      disabled={form.galleryImages.length >= 8}
                      onClick={() => setMediaTarget('gallery')}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-2.5 py-1 text-[12px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/60 disabled:opacity-40"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মিডিয়া থেকে যোগ করুন</span>
                    </button>
                  </div>

                  {/* Add Gallery URL input */}
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="url"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddGalleryUrl();
                        }
                      }}
                      placeholder="https://... (স্ক্রিনশট URL পেস্ট করে যোগ করুন)"
                      disabled={form.galleryImages.length >= 8}
                      className={`${adminInputClass} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      disabled={form.galleryImages.length >= 8 || !newGalleryUrl.trim()}
                      onClick={handleAddGalleryUrl}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-2 text-[12.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>যোগ করুন</span>
                    </button>
                  </div>

                  {/* Gallery Items List */}
                  {form.galleryImages.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {form.galleryImages.map((url, idx) => {
                        const safeThumb = sanitizeExternalUrl(url);
                        return (
                          <li
                            key={`${url}-${idx}`}
                            className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/80 p-2.5 sm:flex-nowrap"
                          >
                            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#12181F]">
                              {safeThumb ? (
                                <img
                                  src={safeThumb}
                                  alt={`Gallery ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[11px] text-[#9AA7B0]">
                                  #{idx + 1}
                                </div>
                              )}
                            </div>
                            <input
                              type="url"
                              value={url}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.galleryImages];
                                  next[idx] = val;
                                  return { ...prev, galleryImages: next };
                                });
                              }}
                              className={`${adminInputClass} min-w-0 flex-1 py-2 text-[13px]`}
                            />
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveGalleryImage(idx, -1)}
                                aria-label="উপরে তুলুন"
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.galleryImages.length - 1}
                                onClick={() => moveGalleryImage(idx, 1)}
                                aria-label="নিচে নামান"
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeGalleryImage(idx)}
                                aria-label="ছবি সরান"
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#F87171]/50 hover:text-[#F87171]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.active}
                    onChange={(next) => setForm((prev) => ({ ...prev, active: next }))}
                    label="পোর্টফোলিওতে দেখান"
                  />
                  <span>পোর্টফোলিওতে চালু (Active)</span>
                </label>
              </div>

              <div>
                <p className="mb-1.5 text-[12px] text-[#9AA7B0]">কার্ড প্রিভিউ</p>
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0B0F14]">
                  <ProjectMedia name={form.name || 'P'} imageUrl={safePreview || ''} />
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#F87171]"
            >
              {errorMsg}
            </p>
          )}

          <div className="fixed right-0 bottom-[64px] left-0 z-30 border-t border-white/[0.08] bg-[#12181F]/95 px-4 py-3 backdrop-blur-md min-[900px]:static min-[900px]:border-0 min-[900px]:bg-transparent min-[900px]:p-0">
            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-6 py-2.5 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] disabled:opacity-70 min-[900px]:w-auto"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>সেভ হচ্ছে…</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>সেভ করুন</span>
                </>
              )}
            </button>
          </div>
        </form>

        <MediaPickerModal
          open={mediaTarget !== null}
          items={mediaItems}
          onSelect={(pickedUrl) => {
            if (mediaTarget === 'main') {
              setForm((prev) => ({ ...prev, imageUrl: pickedUrl }));
            } else if (mediaTarget === 'gallery') {
              setForm((prev) => {
                if (prev.galleryImages.length >= 8) return prev;
                return { ...prev, galleryImages: [...prev.galleryImages, pickedUrl] };
              });
            }
          }}
          onClose={() => setMediaTarget(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">প্রজেক্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            পোর্টফোলিও প্রজেক্টের কেস স্টাডি, গ্যালারি ছবি, মেট্রিক্স ও স্ট্যাটাস আপডেট করুন
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন প্রজেক্ট</span>
        </button>
      </div>

      <div className="space-y-3">
        {projects.map((project) => {
          const thumbUrl = project.imageUrl?.trim() || project.galleryImages?.[0]?.trim() || '';
          return (
            <div
              key={project.slug}
              className="flex flex-col gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0B0F14]">
                  <ProjectMedia name={project.name} imageUrl={thumbUrl} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                      {project.name}
                    </h2>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <p className="mt-1 truncate text-[12px] text-[#9AA7B0]">
                    /{project.slug} · অর্ডার #{project.sortOrder}
                    {project.galleryImages && project.galleryImages.length > 0
                      ? ` · ${project.galleryImages.length} ছবি`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 sm:justify-end sm:border-0 sm:pt-0">
                <div className="flex items-center gap-2">
                  <ToggleSwitch
                    checked={project.active}
                    disabled={togglingSlug === project.slug}
                    onChange={(next) => void handleToggleActive(project, next)}
                    label={`${project.name} চালু/বন্ধ`}
                  />
                  <span className="text-[12px] text-[#9AA7B0]">
                    {project.active ? 'চালু' : 'বন্ধ'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void openEdit(project)}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>এডিট</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
