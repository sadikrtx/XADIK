import {
  ArrowDown,
  ArrowUp,
  Compass,
  GripVertical,
  History,
  Palette,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { getSiteSettingsFresh, saveSiteSettings } from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import {
  reorderItemsByIndex,
  type CurrentFocusConfig,
  type StoryTimelineEntry,
  type StoryValueCard,
} from '../../types/brandSeoAnalytics';
import type { SiteSettings } from '../../types/settings';
import {
  AdminEmptyState,
  AdminModal,
  ConfirmDialog,
  SettingsAccordion,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminStoryProps {
  settings: SiteSettings;
  mediaItems: MediaItem[];
  onToast: (payload: AdminToastPayload) => void;
}

function emptyTimelineDraft(): StoryTimelineEntry {
  return {
    id: `story-${Date.now().toString(36)}`,
    year: '',
    titleBn: '',
    titleEn: '',
    textBn: '',
    textEn: '',
    photoUrl: '',
  };
}

function emptyValueDraft(): StoryValueCard {
  return {
    id: `val-${Date.now().toString(36)}`,
    titleBn: '',
    titleEn: '',
    textBn: '',
    textEn: '',
  };
}

export function AdminStory({ settings, mediaItems, onToast }: AdminStoryProps) {
  const [timeline, setTimeline] = useState<StoryTimelineEntry[]>(settings.storyTimeline ?? []);
  const [values, setValues] = useState<StoryValueCard[]>(settings.storyValues ?? []);
  const [currentFocus, setCurrentFocus] = useState<CurrentFocusConfig>(
    settings.currentFocus ?? {
      enabled: false,
      titleBn: '',
      titleEn: '',
      textBn: '',
      textEn: '',
      linkUrl: '',
      linkLabelBn: '',
      linkLabelEn: '',
      updatedLabel: '',
    }
  );
  const [mediaKitBioBn, setMediaKitBioBn] = useState(settings.mediaKitBio?.bn ?? '');
  const [mediaKitBioEn, setMediaKitBioEn] = useState(settings.mediaKitBio?.en ?? '');

  // Collapsible defaults: strictly closed
  const [openSection, setOpenSection] = useState<string | null>(null);

  // Timeline modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<StoryTimelineEntry>(emptyTimelineDraft);
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(null);

  // Value modal state
  const [valueModalOpen, setValueModalOpen] = useState(false);
  const [editingValueIndex, setEditingValueIndex] = useState<number | null>(null);
  const [valueDraft, setValueDraft] = useState<StoryValueCard>(emptyValueDraft);

  useEffect(() => {
    setTimeline(settings.storyTimeline ?? []);
    setValues(settings.storyValues ?? []);
    setCurrentFocus(
      settings.currentFocus ?? {
        enabled: false,
        titleBn: '',
        titleEn: '',
        textBn: '',
        textEn: '',
        linkUrl: '',
        linkLabelBn: '',
        linkLabelEn: '',
        updatedLabel: '',
      }
    );
    setMediaKitBioBn(settings.mediaKitBio?.bn ?? '');
    setMediaKitBioEn(settings.mediaKitBio?.en ?? '');
  }, [settings]);

  const persistStoryPatch = async (patch: Partial<SiteSettings>, message: string) => {
    setSaving(true);
    try {
      const fresh = await getSiteSettingsFresh();
      await saveSiteSettings({
        ...fresh,
        ...patch,
      });
      onToast(message);
    } catch {
      onToast('সংরক্ষণ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSaving(false);
    }
  };

  const openCreateTimeline = () => {
    setEditingIndex(null);
    setDraft(emptyTimelineDraft());
    setModalOpen(true);
  };

  const openEditTimeline = (idx: number) => {
    setEditingIndex(idx);
    setDraft({ ...timeline[idx] });
    setModalOpen(true);
  };

  const handleSaveTimelineItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.year.trim() || !draft.titleBn.trim() || !draft.textBn.trim()) {
      onToast('বছর, শিরোনাম এবং গল্পের বিবরণ দিন');
      return;
    }
    const cleanEntry: StoryTimelineEntry = {
      id: draft.id || `story-${Date.now().toString(36)}`,
      year: draft.year.trim(),
      titleBn: draft.titleBn.trim(),
      titleEn: draft.titleEn.trim() || draft.titleBn.trim(),
      textBn: draft.textBn.trim(),
      textEn: draft.textEn.trim() || draft.textBn.trim(),
      ...(draft.photoUrl?.trim() ? { photoUrl: draft.photoUrl.trim() } : {}),
    };

    const nextList =
      editingIndex !== null
        ? timeline.map((item, idx) => (idx === editingIndex ? cleanEntry : item))
        : [...timeline, cleanEntry];

    setTimeline(nextList);
    setModalOpen(false);
    await persistStoryPatch({ storyTimeline: nextList }, 'গল্পের অধ্যায় সেভ হয়েছে');
  };

  const handleMoveTimeline = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= timeline.length) return;
    const reordered = reorderItemsByIndex(timeline, fromIdx, toIdx);
    setTimeline(reordered);
    await persistStoryPatch({ storyTimeline: reordered }, 'ক্রম আপডেট হয়েছে');
  };

  const handleConfirmDeleteTimeline = async () => {
    if (deleteTargetIndex === null) return;
    const nextList = timeline.filter((_, idx) => idx !== deleteTargetIndex);
    setDeleteTargetIndex(null);
    setTimeline(nextList);
    await persistStoryPatch({ storyTimeline: nextList }, 'গল্পের অধ্যায় মুছে ফেলা হয়েছে');
  };

  const openCreateValue = () => {
    setEditingValueIndex(null);
    setValueDraft(emptyValueDraft());
    setValueModalOpen(true);
  };

  const openEditValue = (idx: number) => {
    setEditingValueIndex(idx);
    setValueDraft({ ...values[idx] });
    setValueModalOpen(true);
  };

  const handleSaveValueItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!valueDraft.titleBn.trim() || !valueDraft.textBn.trim()) {
      onToast('ভ্যালুর শিরোনাম ও বিবরণ লিখুন');
      return;
    }
    const cleanVal: StoryValueCard = {
      id: valueDraft.id || `val-${Date.now().toString(36)}`,
      titleBn: valueDraft.titleBn.trim(),
      titleEn: valueDraft.titleEn.trim() || valueDraft.titleBn.trim(),
      textBn: valueDraft.textBn.trim(),
      textEn: valueDraft.textEn.trim() || valueDraft.textBn.trim(),
    };
    const nextVals =
      editingValueIndex !== null
        ? values.map((v, i) => (i === editingValueIndex ? cleanVal : v))
        : [...values, cleanVal].slice(0, 6);
    setValues(nextVals);
    setValueModalOpen(false);
    await persistStoryPatch({ storyValues: nextVals }, 'ভ্যালু কার্ড সেভ হয়েছে');
  };

  const handleDeleteValue = async (idx: number) => {
    const nextVals = values.filter((_, i) => i !== idx);
    setValues(nextVals);
    await persistStoryPatch({ storyValues: nextVals }, 'ভ্যালু কার্ড মুছে ফেলা হয়েছে');
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA] sm:text-[24px]">
            আমার গল্প ও মিডিয়া কিট
          </h1>
          <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
            খালি থাকলে পাবলিক সাইটে কোনো সেকশন দেখাবে না — শুধু আপনার লেখা গল্পই দেখানো হবে।
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateTimeline}
          disabled={timeline.length >= 20}
          className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন অধ্যায় যোগ করুন</span>
        </button>
      </div>

      {/* Primary List-First Timeline Section */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              গল্পের টাইমলাইন ({timeline.length})
            </h2>
          </div>
          <span className="text-[12px] text-[#9AA7B0]">ড্র্যাগ বা তীর চিহ্ন দিয়ে ক্রম বদলান</span>
        </div>

        {timeline.length === 0 ? (
          <AdminEmptyState
            icon={History}
            title="কোনো গল্পের অধ্যায় যোগ করা হয়নি"
            description="উপরের বাটন থেকে গার্মেন্টস ফ্লোর থেকে প্রোডাক্ট বিল্ডার হওয়ার বাস্তব অধ্যায় যোগ করুন।"
          />
        ) : (
          <div className="space-y-2.5">
            {timeline.map((item, idx) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    void handleMoveTimeline(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center justify-between gap-3 rounded-[14px] border bg-[#0B0F14]/80 p-3.5 transition-colors ${
                  dragIndex === idx ? 'border-[#2DD4BF]/60' : 'border-white/[0.06]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="cursor-grab text-[#9AA7B0]/70 hover:text-[#2DD4BF]"
                    title="ড্র্যাগ করে সাজান"
                  >
                    <GripVertical className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="shrink-0 rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-0.5 font-mono text-[12px] font-bold text-[#E9A426]">
                    {item.year}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#F4F1EA]">{item.titleBn}</p>
                    <p className="truncate text-[12px] text-[#9AA7B0]">{item.textBn}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => void handleMoveTimeline(idx, idx - 1)}
                    aria-label="উপরে নিন"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === timeline.length - 1 || saving}
                    onClick={() => void handleMoveTimeline(idx, idx + 1)}
                    aria-label="নিচে নিন"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditTimeline(idx)}
                    aria-label="এডিট করুন"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetIndex(idx)}
                    aria-label="মুছে ফেলুন"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[#F87171]/25 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collapsed Accordion: Values Cards */}
      <SettingsAccordion
        icon={Sparkles}
        title="কাজের মূলনীতি ও ভ্যালুজ"
        subtitle="About পেজে ৩–৪টি কার্ড হিসেবে দেখাবে (খালি থাকলে লুকানো)"
        badge={`${values.length}/6`}
        open={openSection === 'values'}
        onToggle={() => setOpenSection((prev) => (prev === 'values' ? null : 'values'))}
      >
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={values.length >= 6}
              onClick={openCreateValue}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 text-[12.5px] font-bold text-[#2DD4BF] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>নতুন ভ্যালু কার্ড</span>
            </button>
          </div>
          {values.length === 0 ? (
            <p className="text-[13px] text-[#9AA7B0]">কোনো ভ্যালু কার্ড যোগ করা হয়নি।</p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {values.map((val, idx) => (
                <div
                  key={val.id}
                  className="flex items-start justify-between gap-2 rounded-[12px] border border-white/[0.06] bg-[#0B0F14] p-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#F4F1EA]">{val.titleBn}</p>
                    <p className="mt-1 line-clamp-2 text-[12px] text-[#9AA7B0]">{val.textBn}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => openEditValue(idx)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] text-[#9AA7B0] hover:text-[#2DD4BF]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteValue(idx)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#F87171]/25 text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SettingsAccordion>

      {/* Collapsed Accordion: Current Focus */}
      <SettingsAccordion
        icon={Compass}
        title="এখন যা বানাচ্ছি (Current Focus)"
        subtitle="About পেজের উপরে বর্তমান ফোকাস কার্ড"
        badge={currentFocus.enabled ? 'চালু' : 'বন্ধ'}
        open={openSection === 'focus'}
        onToggle={() => setOpenSection((prev) => (prev === 'focus' ? null : 'focus'))}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-[12px] border border-white/[0.06] bg-[#0B0F14] px-3.5 py-2.5">
            <span className="text-[13.5px] font-medium text-[#F4F1EA]">
              /about পেজে বর্তমান ফোকাস কার্ড দেখান
            </span>
            <ToggleSwitch
              checked={currentFocus.enabled}
              onChange={(next) => setCurrentFocus((p) => ({ ...p, enabled: next }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                শিরোনাম (বাংলা)
              </label>
              <input
                type="text"
                value={currentFocus.titleBn}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, titleBn: e.target.value }))}
                placeholder="যেমন: XADIK AI v2 বাংলা ভয়েস এজেন্ট"
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                Title (English)
              </label>
              <input
                type="text"
                value={currentFocus.titleEn}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, titleEn: e.target.value }))}
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                বিবরণ (বাংলা)
              </label>
              <textarea
                rows={3}
                value={currentFocus.textBn}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, textBn: e.target.value }))}
                className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                Description (English)
              </label>
              <textarea
                rows={3}
                value={currentFocus.textEn}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, textEn: e.target.value }))}
                className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                আপডেট লেবেল (যেমন: ডিসেম্বর ২০২৬)
              </label>
              <input
                type="text"
                value={currentFocus.updatedLabel ?? ''}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, updatedLabel: e.target.value }))}
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
                লিংক URL (ঐচ্ছিক, যেমন /product/xadik-ai)
              </label>
              <input
                type="text"
                value={currentFocus.linkUrl ?? ''}
                onChange={(e) => setCurrentFocus((p) => ({ ...p, linkUrl: e.target.value }))}
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void persistStoryPatch({ currentFocus }, 'বর্তমান ফোকাস সেভ হয়েছে')
            }
            className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>ফোকাস সেভ করুন</span>
          </button>
        </div>
      </SettingsAccordion>

      {/* Collapsed Accordion: Media Kit 1-line Bio */}
      <SettingsAccordion
        icon={Palette}
        title="প্রেস ও মিডিয়া কিট বায়ো"
        subtitle="মিডিয়া কিটে ১-লাইনের কপিযোগ্য বায়ো (খালি থাকলে দেখাবে না)"
        badge={mediaKitBioBn.trim() ? 'যুক্ত' : 'খালি'}
        open={openSection === 'mediakit'}
        onToggle={() => setOpenSection((prev) => (prev === 'mediakit' ? null : 'mediakit'))}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              ১-লাইন বায়ো (বাংলা)
            </label>
            <input
              type="text"
              value={mediaKitBioBn}
              onChange={(e) => setMediaKitBioBn(e.target.value)}
              placeholder="যেমন: সাদিক বাংলাদেশের SMB-এর জন্য AI এজেন্ট ও পেমেন্ট অটোমেশন তৈরি করেন।"
              className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              One-line Bio (English)
            </label>
            <input
              type="text"
              value={mediaKitBioEn}
              onChange={(e) => setMediaKitBioEn(e.target.value)}
              className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void persistStoryPatch(
                { mediaKitBio: { bn: mediaKitBioBn.trim(), en: mediaKitBioEn.trim() } },
                'মিডিয়া কিট বায়ো সেভ হয়েছে'
              )
            }
            className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>বায়ো সেভ করুন</span>
          </button>
        </div>
      </SettingsAccordion>

      {/* Timeline Entry Popup Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingIndex !== null ? 'অধ্যায় এডিট করুন' : 'নতুন অধ্যায় যোগ করুন'}
        maxWidthClass="max-w-[600px]"
      >
        <form onSubmit={(e) => void handleSaveTimelineItem(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#F4F1EA]">
                বছর / সময় *
              </label>
              <input
                type="text"
                value={draft.year}
                onChange={(e) => setDraft((d) => ({ ...d, year: e.target.value }))}
                placeholder="যেমন: ২০১৯ বা ২০২৪"
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-[#F4F1EA]">
                শিরোনাম (বাংলা) *
              </label>
              <input
                type="text"
                value={draft.titleBn}
                onChange={(e) => setDraft((d) => ({ ...d, titleBn: e.target.value }))}
                placeholder="গার্মেন্টস ফ্লোর থেকে প্রথম কোডিং"
                className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              Title (English)
            </label>
            <input
              type="text"
              value={draft.titleEn}
              onChange={(e) => setDraft((d) => ({ ...d, titleEn: e.target.value }))}
              className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#F4F1EA]">
              গল্পের বিবরণ (বাংলা) *
            </label>
            <textarea
              rows={3}
              value={draft.textBn}
              onChange={(e) => setDraft((d) => ({ ...d, textBn: e.target.value }))}
              className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              Story Details (English)
            </label>
            <textarea
              rows={2}
              value={draft.textEn}
              onChange={(e) => setDraft((d) => ({ ...d, textEn: e.target.value }))}
              className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              ছবি URL (ঐচ্ছিক)
            </label>
            <input
              type="url"
              value={draft.photoUrl ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, photoUrl: e.target.value }))}
              placeholder="https://..."
              className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[13.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
            {mediaItems.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {mediaItems.slice(0, 6).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, photoUrl: m.url }))}
                    className="rounded-lg border border-white/[0.08] bg-[#0B0F14] px-2 py-1 text-[11px] text-[#9AA7B0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    {m.name.slice(0, 18)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] cursor-pointer rounded-[12px] border border-white/[0.1] px-4 text-[13px] font-semibold text-[#9AA7B0]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-accent min-h-[40px] cursor-pointer rounded-[12px] px-5 text-[13px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              সেভ করুন
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Value Card Popup Modal */}
      <AdminModal
        open={valueModalOpen}
        onClose={() => setValueModalOpen(false)}
        title={editingValueIndex !== null ? 'ভ্যালু এডিট' : 'নতুন ভ্যালু কার্ড'}
        maxWidthClass="max-w-[520px]"
      >
        <form onSubmit={(e) => void handleSaveValueItem(e)} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#F4F1EA]">
              শিরোনাম (বাংলা) *
            </label>
            <input
              type="text"
              value={valueDraft.titleBn}
              onChange={(e) => setValueDraft((d) => ({ ...d, titleBn: e.target.value }))}
              className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              Title (English)
            </label>
            <input
              type="text"
              value={valueDraft.titleEn}
              onChange={(e) => setValueDraft((d) => ({ ...d, titleEn: e.target.value }))}
              className="min-h-[40px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#F4F1EA]">
              বিবরণ (বাংলা) *
            </label>
            <textarea
              rows={3}
              value={valueDraft.textBn}
              onChange={(e) => setValueDraft((d) => ({ ...d, textBn: e.target.value }))}
              className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[#9AA7B0]">
              Description (English)
            </label>
            <textarea
              rows={2}
              value={valueDraft.textEn}
              onChange={(e) => setValueDraft((d) => ({ ...d, textEn: e.target.value }))}
              className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setValueModalOpen(false)}
              className="min-h-[40px] cursor-pointer rounded-[12px] border border-white/[0.1] px-4 text-[13px] font-semibold text-[#9AA7B0]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="bg-gradient-accent min-h-[40px] cursor-pointer rounded-[12px] px-5 text-[13px] font-bold text-[#0B0F14]"
            >
              সেভ করুন
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={deleteTargetIndex !== null}
        title="গল্পের অধ্যায় মুছে ফেলবেন?"
        description="এই অধ্যায়টি টাইমলাইন থেকে স্থায়ীভাবে মুছে যাবে।"
        confirmLabel="মুছে ফেলুন"
        cancelLabel="বাতিল"
        danger
        onCancel={() => setDeleteTargetIndex(null)}
        onConfirm={() => void handleConfirmDeleteTimeline()}
      />
    </div>
  );
}
