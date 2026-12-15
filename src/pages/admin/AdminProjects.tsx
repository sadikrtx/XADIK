import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  FolderKanban,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ProjectMedia, ProjectStatusBadge } from '../../components/ProjectVisual';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  getProjectFreshBySlug,
  reorderProjects,
  saveProject,
  toggleProjectActive,
  toggleProjectFeatured,
} from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import type { PortfolioProject, ProjectMetric, ProjectStatus } from '../../types/project';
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

interface AdminProjectsProps {
  projects: PortfolioProject[];
  mediaItems: MediaItem[];
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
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
  featured: boolean;
}

type ProjectFilter = 'all' | ProjectStatus | 'featured';
const PAGE_SIZE = 10;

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
    featured: false,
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
    featured: Boolean(p.featured),
  };
}

export function AdminProjects({
  projects,
  mediaItems,
  onDirtyChange,
  onToast,
}: AdminProjectsProps) {
  const [mode, setMode] = useState<'list' | 'new' | 'edit'>('list');
  const [form, setForm] = useState<ProjectFormState>(emptyProjectForm);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(emptyProjectForm())
  );
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [mediaTarget, setMediaTarget] = useState<'main' | 'gallery' | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  // List search, filter, pagination, drag reorder
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const [page, setPage] = useState(1);
  const [draggingSlug, setDraggingSlug] = useState<string | null>(null);

  const isDirty = mode !== 'list' && JSON.stringify(form) !== savedSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, filter]);

  const openNew = () => {
    const fresh = emptyProjectForm();
    setForm(fresh);
    setSavedSnapshot(JSON.stringify(fresh));
    setNewGalleryUrl('');
    setErrorMsg(null);
    setMode('new');
  };

  const openEdit = async (project: PortfolioProject) => {
    setErrorMsg(null);
    setNewGalleryUrl('');
    const initial = projectToForm(project);
    setForm(initial);
    setSavedSnapshot(JSON.stringify(initial));
    setMode('edit');
    setLoadingFresh(true);
    try {
      const fresh = await getProjectFreshBySlug(project.slug);
      if (fresh) {
        const mapped = projectToForm(fresh);
        setForm(mapped);
        setSavedSnapshot(JSON.stringify(mapped));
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
      onToast({
        message: nextActive ? `"${project.name}" চালু করা হয়েছে` : `"${project.name}" লুকানো হয়েছে`,
        undoLabel: 'আনডু',
        onUndo: () => {
          void toggleProjectActive(project.slug, !nextActive);
        },
      });
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleToggleFeatured = async (project: PortfolioProject) => {
    const next = !project.featured;
    setTogglingSlug(project.slug);
    try {
      await toggleProjectFeatured(project.slug, next);
      onToast(next ? `"${project.name}" ফিচার্ড করা হয়েছে` : `"${project.name}" ফিচার্ড থেকে সরানো হয়েছে`);
    } catch {
      onToast('ফিচার্ড আপডেট করা যায়নি');
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleDropReorder = async (targetSlug: string) => {
    if (!draggingSlug || draggingSlug === targetSlug) {
      setDraggingSlug(null);
      return;
    }
    const ordered = [...projects];
    const fromIdx = ordered.findIndex((p) => p.slug === draggingSlug);
    const toIdx = ordered.findIndex((p) => p.slug === targetSlug);
    setDraggingSlug(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    try {
      await reorderProjects(ordered.map((p) => p.slug));
      onToast('প্রজেক্টের ক্রম আপডেট হয়েছে');
    } catch {
      onToast('ক্রম আপডেট করা যায়নি');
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
          featured: form.featured,
        },
        isNew
      );
      const mapped = projectToForm(freshSaved);
      setForm(mapped);
      setSavedSnapshot(JSON.stringify(mapped));
      setMode('edit');
      onToast('প্রজেক্ট সংরক্ষণ হয়েছে');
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

  // Editor View
  if (mode !== 'list') {
    const isNew = mode === 'new';
    const safePreview =
      sanitizeExternalUrl(form.imageUrl) || sanitizeExternalUrl(form.galleryImages[0]);
    const cleanSlug = toSlug(form.slug);
    const invalidReason = !form.name.trim()
      ? 'প্রজেক্টের নাম লিখুন'
      : !cleanSlug
        ? 'সঠিক URL স্লাগ লিখুন'
        : !form.taglineBn.trim() || !form.taglineEn.trim()
          ? 'বাংলা ও ইংরেজি ট্যাগলাইন পূরণ করুন'
          : !form.descriptionBn.trim() || !form.descriptionEn.trim()
            ? 'বাংলা ও ইংরেজি বিবরণ পূরণ করুন'
            : null;

    return (
      <div className="space-y-5 pb-20 min-[900px]:pb-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (isDirty) setLeaveConfirmOpen(true);
              else setMode('list');
            }}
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

        <form onSubmit={handleSave} className="space-y-5">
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
                <label htmlFor="proj-category" className={adminLabelClass}>
                  ক্যাটাগরি (ঐচ্ছিক)
                </label>
                <input
                  id="proj-category"
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="যেমন: business-automation, mobile-app"
                  className={adminInputClass}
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
                  rows={3}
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
                  rows={3}
                  value={form.featuresEnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featuresEnText: e.target.value }))
                  }
                  className={adminInputClass}
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.active}
                    onChange={(next) => setForm((prev) => ({ ...prev, active: next }))}
                    label="পোর্টফোলিওতে দেখান"
                  />
                  <span>পোর্টফোলিওতে চালু</span>
                </label>
                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.featured}
                    onChange={(next) => setForm((prev) => ({ ...prev, featured: next }))}
                    label="ফিচার্ড প্রজেক্ট"
                  />
                  <span>ফিচার্ড</span>
                </label>
              </div>
            </div>
          </div>

          {/* Case Study — COLLAPSED BY DEFAULT */}
          <AdminCollapsible
            storageKey="xadik_admin_project_casestudy"
            defaultOpen={false}
            title="কেস স্টাডি (ঐচ্ছিক)"
            subtitle="সমস্যা → সমাধান → ফলাফল ও মেট্রিক্স — খালি রাখলে পাবলিক পেজে দেখাবে না"
            badge={
              form.problemBn.trim() || form.solutionBn.trim() || form.metrics.length > 0
                ? 'তথ্য যুক্ত আছে'
                : 'ঐচ্ছিক'
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                  className={adminInputClass}
                />
              </div>
            </div>

            <div className="mt-5 border-t border-white/[0.06] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#F4F1EA]">
                  বড় মেট্রিক সংখ্যা (সর্বোচ্চ ৬টি)
                </p>
                <button
                  type="button"
                  disabled={form.metrics.length >= 6}
                  onClick={handleAddMetric}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1 text-[12px] font-semibold text-[#2DD4BF] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>মেট্রিক যোগ</span>
                </button>
              </div>

              {form.metrics.length > 0 && (
                <div className="mt-3 space-y-2">
                  {form.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/70 p-2.5 sm:grid-cols-[130px_1fr_auto]"
                    >
                      <input
                        type="text"
                        value={metric.value}
                        onChange={(e) => handleMetricChange(idx, 'value', e.target.value)}
                        placeholder="মান (3x)"
                        className={`${adminInputClass} font-mono`}
                      />
                      <input
                        type="text"
                        value={metric.label}
                        onChange={(e) => handleMetricChange(idx, 'label', e.target.value)}
                        placeholder="লেবেল"
                        className={adminInputClass}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMetric(idx)}
                        aria-label="মেট্রিক সরান"
                        className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] px-3 text-[#9AA7B0] hover:text-[#F87171]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-5 sm:grid-cols-2">
              <div>
                <label htmlFor="proj-results-bn" className={adminLabelClass}>
                  সংক্ষিপ্ত ফলাফল — বাংলা (সর্বোচ্চ ৩টি)
                </label>
                <textarea
                  id="proj-results-bn"
                  rows={2}
                  value={form.resultsBnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, resultsBnText: e.target.value }))
                  }
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="proj-results-en" className={adminLabelClass}>
                  Short Results — English (up to 3)
                </label>
                <textarea
                  id="proj-results-en"
                  rows={2}
                  value={form.resultsEnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, resultsEnText: e.target.value }))
                  }
                  className={adminInputClass}
                />
              </div>
            </div>
          </AdminCollapsible>

          {/* Main Image & Gallery */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              ছবি ও স্ক্রিনশট গ্যালারি
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px]">
              <div className="space-y-4">
                <div>
                  <label htmlFor="proj-img" className={adminLabelClass}>
                    মূল কভার ছবির URL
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
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF]"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মিডিয়া</span>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#F4F1EA]">
                      গ্যালারি স্ক্রিনশট ({form.galleryImages.length}/8)
                    </p>
                    <button
                      type="button"
                      disabled={form.galleryImages.length >= 8}
                      onClick={() => setMediaTarget('gallery')}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.12] bg-[#0B0F14] px-2.5 py-1 text-[12px] font-semibold text-[#2DD4BF] disabled:opacity-40"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>মিডিয়া থেকে যোগ</span>
                    </button>
                  </div>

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
                      placeholder="https://... স্ক্রিনশট URL"
                      disabled={form.galleryImages.length >= 8}
                      className={`${adminInputClass} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      disabled={form.galleryImages.length >= 8 || !newGalleryUrl.trim()}
                      onClick={handleAddGalleryUrl}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-2 text-[12px] font-semibold text-[#2DD4BF] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>যোগ</span>
                    </button>
                  </div>

                  {form.galleryImages.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {form.galleryImages.map((url, idx) => {
                        const safeThumb = sanitizeExternalUrl(url);
                        return (
                          <li
                            key={`${url}-${idx}`}
                            className="flex flex-wrap items-center gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/80 p-2 sm:flex-nowrap"
                          >
                            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-[8px] border border-white/[0.08] bg-[#12181F]">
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
                                aria-label="উপরে"
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.galleryImages.length - 1}
                                onClick={() => moveGalleryImage(idx, 1)}
                                aria-label="নিচে"
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeGalleryImage(idx)}
                                aria-label="সরান"
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F87171]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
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

          <AdminDirtyBar
            dirty={isDirty || isNew}
            saving={saving}
            disabled={Boolean(invalidReason)}
            disabledHint={invalidReason ?? undefined}
            submitLabel={isNew ? 'প্রজেক্ট তৈরি করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
            onReset={
              isDirty
                ? () => {
                    setForm(JSON.parse(savedSnapshot) as ProjectFormState);
                    setErrorMsg(null);
                  }
                : undefined
            }
          />
        </form>

        <ConfirmDialog
          open={leaveConfirmOpen}
          title="অসংরক্ষিত পরিবর্তন বাতিল করবেন?"
          description="প্রজেক্টের কিছু পরিবর্তন এখনো সংরক্ষণ করা হয়নি।"
          confirmLabel="ফিরে যান"
          cancelLabel="থাকুন"
          danger
          onCancel={() => setLeaveConfirmOpen(false)}
          onConfirm={() => {
            setLeaveConfirmOpen(false);
            setMode('list');
            onDirtyChange?.(false);
          }}
        />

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

  // List View
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'featured' && !p.featured) return false;
      if (filter !== 'all' && filter !== 'featured' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.taglineBn.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const canDrag = !searchQuery.trim() && filter === 'all' && totalPages === 1;

  const chips: Array<{ id: ProjectFilter; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: projects.length },
    { id: 'live', label: 'লাইভ', count: projects.filter((p) => p.status === 'live').length },
    {
      id: 'coming-soon',
      label: 'শীঘ্রই',
      count: projects.filter((p) => p.status === 'coming-soon').length,
    },
    {
      id: 'android',
      label: 'অ্যান্ড্রয়েড',
      count: projects.filter((p) => p.status === 'android').length,
    },
    {
      id: 'featured',
      label: 'ফিচার্ড',
      count: projects.filter((p) => Boolean(p.featured)).length,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">প্রজেক্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            ড্র্যাগ করে ক্রম সাজান, ফিচার্ড পিন করুন ও কেস স্টাডি আপডেট করুন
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

      {/* Filter chips + Search */}
      <div className="space-y-3">
        <div className="admin-no-scrollbar flex items-center gap-2 overflow-x-auto">
          {chips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                    active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-white/[0.06] text-[#9AA7B0]'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="প্রজেক্টের নাম বা স্লাগ খুঁজুন…"
            className={`${adminInputClass} pl-10`}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={FolderKanban}
          title="কোনো প্রজেক্ট পাওয়া যায়নি"
          description="সার্চ বা ফিল্টার বদলে দেখুন অথবা নতুন প্রজেক্ট যোগ করুন।"
          actionLabel={projects.length === 0 ? 'নতুন প্রজেক্ট' : undefined}
          onAction={projects.length === 0 ? openNew : undefined}
        />
      ) : (
        <div className="space-y-2.5">
          {paged.map((project) => {
            const thumbUrl =
              project.imageUrl?.trim() || project.galleryImages?.[0]?.trim() || '';
            const safeLive = sanitizeExternalUrl(project.liveUrl);

            return (
              <div
                key={project.slug}
                draggable={canDrag}
                onDragStart={() => setDraggingSlug(project.slug)}
                onDragOver={(e) => {
                  if (canDrag) e.preventDefault();
                }}
                onDrop={() => {
                  if (canDrag) void handleDropReorder(project.slug);
                }}
                className={`flex flex-col gap-3.5 rounded-[18px] border bg-[#12181F] p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  draggingSlug === project.slug
                    ? 'border-[#2DD4BF]/60 opacity-70'
                    : 'border-white/[0.06]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {canDrag && (
                    <span
                      title="ড্র্যাগ করে ক্রম সাজান"
                      className="hidden cursor-grab text-[#9AA7B0]/50 hover:text-[#F4F1EA] sm:inline-flex"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#0B0F14]">
                    <ProjectMedia name={project.name} imageUrl={thumbUrl} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                        {project.name}
                      </h2>
                      <ProjectStatusBadge status={project.status} />
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[#9AA7B0]">
                      /{project.slug}
                      {project.galleryImages && project.galleryImages.length > 0
                        ? ` · ${project.galleryImages.length} ছবি`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2.5 border-t border-white/[0.06] pt-3 sm:justify-end sm:border-0 sm:pt-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={togglingSlug === project.slug}
                      onClick={() => void handleToggleFeatured(project)}
                      aria-label={project.featured ? 'ফিচার্ড সরান' : 'ফিচার্ড করুন'}
                      title={project.featured ? 'ফিচার্ড' : 'ফিচার্ড করুন'}
                      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border transition-colors ${
                        project.featured
                          ? 'border-[#E9A426]/45 bg-[#E9A426]/15 text-[#E9A426]'
                          : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#E9A426]'
                      }`}
                    >
                      <Star
                        className="h-4 w-4"
                        fill={project.featured ? 'currentColor' : 'none'}
                      />
                    </button>

                    {safeLive && (
                      <a
                        href={safeLive}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="লাইভ প্রিভিউ"
                        title="লাইভ দেখুন"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}

                    <ToggleSwitch
                      checked={project.active}
                      disabled={togglingSlug === project.slug}
                      onChange={(next) => void handleToggleActive(project, next)}
                      label={`${project.name} চালু/বন্ধ`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void openEdit(project)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>এডিট</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-1 text-[13px] text-[#9AA7B0]">
          <span className="tabular-nums">
            পৃষ্ঠা {safePage} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.10] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] disabled:opacity-40"
            >
              আগের
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.10] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] disabled:opacity-40"
            >
              পরের
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
