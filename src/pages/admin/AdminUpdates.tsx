import {
  Compass,
  ExternalLink,
  Pencil,
  Plus,
  Sparkles,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  deleteChangelogEntry,
  deleteRoadmapItem,
  saveChangelogEntry,
  saveRoadmapItem,
} from '../../services/updatesService';
import type { Product } from '../../types/product';
import type {
  ChangelogEntry,
  ChangelogType,
  RoadmapColumn,
  RoadmapItem,
} from '../../types/proofAndUpdates';
import { DEFAULT_OWN_SERVICES } from '../../types/status';
import {
  AdminEmptyState,
  AdminModal,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
} from './adminUi';

interface AdminUpdatesProps {
  changelog: ChangelogEntry[];
  roadmap: RoadmapItem[];
  products: Product[];
  onToast: (message: string) => void;
}

type UpdatesSubTab = 'changelog' | 'roadmap';

const TYPE_LABELS: Record<ChangelogType, string> = {
  new: 'নতুন',
  improvement: 'উন্নতি',
  fix: 'ফিক্স',
};

const COLUMN_LABELS: Record<RoadmapColumn, string> = {
  'in-progress': 'এখন চলছে',
  soon: 'শীঘ্রই',
  considering: 'ভাবনায়',
};

export function AdminUpdates({ changelog, roadmap, products, onToast }: AdminUpdatesProps) {
  const [subTab, setSubTab] = useState<UpdatesSubTab>('changelog');

  // Changelog Modal State
  const [clModalOpen, setClModalOpen] = useState(false);
  const [editingCl, setEditingCl] = useState<ChangelogEntry | null>(null);
  const [clForm, setClForm] = useState({
    productSlug: 'payverify-bd',
    date: new Date().toISOString().slice(0, 10),
    type: 'new' as ChangelogType,
    titleBn: '',
    titleEn: '',
    linesBnText: '',
    linesEnText: '',
  });
  const [savingCl, setSavingCl] = useState(false);
  const [deletingCl, setDeletingCl] = useState<ChangelogEntry | null>(null);

  // Roadmap Modal State
  const [rmModalOpen, setRmModalOpen] = useState(false);
  const [editingRm, setEditingRm] = useState<RoadmapItem | null>(null);
  const [rmForm, setRmForm] = useState({
    productSlug: 'payverify-bd',
    titleBn: '',
    titleEn: '',
    descriptionBn: '',
    descriptionEn: '',
    column: 'in-progress' as RoadmapColumn,
  });
  const [savingRm, setSavingRm] = useState(false);
  const [deletingRm, setDeletingRm] = useState<RoadmapItem | null>(null);

  const productOptions = useMemo(() => {
    const map = new Map<string, string>();
    map.set('all', 'XADIK (সাধারণ)');
    for (const svc of DEFAULT_OWN_SERVICES) {
      map.set(svc.id, svc.name);
    }
    for (const p of products) {
      if (p.slug) map.set(p.slug, p.name);
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [products]);

  const getProductName = (slug: string) =>
    productOptions.find((o) => o.slug === slug)?.name || 'XADIK';

  const openCreateCl = () => {
    setEditingCl(null);
    setClForm({
      productSlug: 'payverify-bd',
      date: new Date().toISOString().slice(0, 10),
      type: 'new',
      titleBn: '',
      titleEn: '',
      linesBnText: '',
      linesEnText: '',
    });
    setClModalOpen(true);
  };

  const openEditCl = (entry: ChangelogEntry) => {
    setEditingCl(entry);
    setClForm({
      productSlug: entry.productSlug,
      date: entry.date,
      type: entry.type,
      titleBn: entry.titleBn,
      titleEn: entry.titleEn,
      linesBnText: entry.linesBn.join('\n'),
      linesEnText: entry.linesEn.join('\n'),
    });
    setClModalOpen(true);
  };

  const handleSaveCl = async (e: FormEvent) => {
    e.preventDefault();
    if (savingCl || !clForm.titleBn.trim()) return;
    setSavingCl(true);
    try {
      await saveChangelogEntry(
        {
          productSlug: clForm.productSlug,
          productName: getProductName(clForm.productSlug),
          date: clForm.date,
          type: clForm.type,
          titleBn: clForm.titleBn,
          titleEn: clForm.titleEn,
          linesBn: clForm.linesBnText.split('\n').filter((l) => l.trim().length > 0),
          linesEn: clForm.linesEnText.split('\n').filter((l) => l.trim().length > 0),
        },
        editingCl?.id
      );
      onToast(editingCl ? 'চেঞ্জলগ আপডেট হয়েছে' : 'নতুন চেঞ্জলগ যুক্ত হয়েছে');
      setClModalOpen(false);
    } catch {
      onToast('চেঞ্জলগ সেভ করা যায়নি');
    } finally {
      setSavingCl(false);
    }
  };

  const openCreateRm = () => {
    setEditingRm(null);
    setRmForm({
      productSlug: 'payverify-bd',
      titleBn: '',
      titleEn: '',
      descriptionBn: '',
      descriptionEn: '',
      column: 'soon',
    });
    setRmModalOpen(true);
  };

  const openEditRm = (item: RoadmapItem) => {
    setEditingRm(item);
    setRmForm({
      productSlug: item.productSlug,
      titleBn: item.titleBn,
      titleEn: item.titleEn,
      descriptionBn: item.descriptionBn,
      descriptionEn: item.descriptionEn,
      column: item.column,
    });
    setRmModalOpen(true);
  };

  const handleSaveRm = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRm || !rmForm.titleBn.trim()) return;
    setSavingRm(true);
    try {
      await saveRoadmapItem(
        {
          productSlug: rmForm.productSlug,
          productName: getProductName(rmForm.productSlug),
          titleBn: rmForm.titleBn,
          titleEn: rmForm.titleEn,
          descriptionBn: rmForm.descriptionBn,
          descriptionEn: rmForm.descriptionEn,
          column: rmForm.column,
          sortOrder: editingRm ? editingRm.sortOrder : roadmap.length + 1,
        },
        editingRm?.id
      );
      onToast(editingRm ? 'রোডম্যাপ আপডেট হয়েছে' : 'নতুন রোডম্যাপ আইটেম যুক্ত হয়েছে');
      setRmModalOpen(false);
    } catch {
      onToast('রোডম্যাপ সেভ করা যায়নি');
    } finally {
      setSavingRm(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#F4F1EA]">
            আপডেট ও পাবলিক রোডম্যাপ
          </h2>
          <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
            /changelog পেজের প্রোডাক্ট আপডেট, রোডম্যাপ কলাম ও ভিজিটর ভোট পরিচালনা করুন
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/changelog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>/changelog দেখুন</span>
          </a>
          <button
            type="button"
            onClick={subTab === 'changelog' ? openCreateCl : openCreateRm}
            className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 py-2 text-[13px] font-bold text-[#0B0F14]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{subTab === 'changelog' ? 'নতুন আপডেট' : 'নতুন রোডম্যাপ'}</span>
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-[14px] border border-white/[0.08] bg-[#12181F] p-1">
        <button
          type="button"
          onClick={() => setSubTab('changelog')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'changelog'
              ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
              : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>চেঞ্জলগ ({changelog.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('roadmap')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'roadmap'
              ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
              : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>পাবলিক রোডম্যাপ ({roadmap.length})</span>
        </button>
      </div>

      {/* Changelog List */}
      {subTab === 'changelog' && (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          {changelog.length === 0 ? (
            <AdminEmptyState
              icon={Sparkles}
              title="এখনো কোনো চেঞ্জলগ এন্ট্রি নেই"
              description="নতুন ফিচার, উন্নতি বা ফিক্স যুক্ত করলে /changelog ও প্রোডাক্ট পেজ থেকে দেখা যাবে।"
              actionLabel="প্রথম আপডেট যুক্ত করুন"
              onAction={openCreateCl}
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/60">
              {changelog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-[#9AA7B0]">{entry.date}</span>
                      <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#F4F1EA]">
                        {entry.productName}
                      </span>
                      <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        {TYPE_LABELS[entry.type]}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-[15px] font-bold text-[#F4F1EA]">
                      {entry.titleBn}
                    </p>
                    {entry.linesBn.length > 0 && (
                      <p className="mt-1 truncate text-[12.5px] text-[#9AA7B0]">
                        {entry.linesBn[0]} {entry.linesBn.length > 1 ? `(+${entry.linesBn.length - 1})` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditCl(entry)}
                      aria-label="সম্পাদনা"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCl(entry)}
                      aria-label="মুছুন"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Roadmap List */}
      {subTab === 'roadmap' && (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          {roadmap.length === 0 ? (
            <AdminEmptyState
              icon={Compass}
              title="এখনো কোনো রোডম্যাপ আইটেম নেই"
              description="এখন চলছে, শীঘ্রই বা ভাবনায় — রোডম্যাপ আইটেম যোগ করুন যাতে ভিজিটররা ভোট দিতে পারেন।"
              actionLabel="প্রথম রোডম্যাপ আইটেম যুক্ত করুন"
              onAction={openCreateRm}
            />
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/60">
              {roadmap.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#F4F1EA]">
                        {item.productName}
                      </span>
                      <span className="rounded-full border border-[#E9A426]/30 bg-[#E9A426]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                        {COLUMN_LABELS[item.column]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#2DD4BF]">
                        <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                        <span>{item.votes} ভোট</span>
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-[15px] font-bold text-[#F4F1EA]">
                      {item.titleBn}
                    </p>
                    {item.descriptionBn && (
                      <p className="mt-1 text-[12.5px] text-[#9AA7B0]">{item.descriptionBn}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRm(item)}
                      aria-label="সম্পাদনা"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingRm(item)}
                      aria-label="মুছুন"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Changelog Modal */}
      <AdminModal
        open={clModalOpen}
        onClose={() => setClModalOpen(false)}
        title={editingCl ? 'চেঞ্জলগ সম্পাদনা' : 'নতুন প্রোডাক্ট আপডেট'}
        subtitle="/changelog টাইমলাইনে সরাসরি প্রকাশিত হবে"
      >
        <form onSubmit={handleSaveCl} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className={adminLabelClass}>প্রোডাক্ট</label>
              <select
                value={clForm.productSlug}
                onChange={(e) => setClForm((p) => ({ ...p, productSlug: e.target.value }))}
                className={adminInputClass}
              >
                {productOptions.map((opt) => (
                  <option key={opt.slug} value={opt.slug}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={adminLabelClass}>তারিখ</label>
              <input
                type="date"
                required
                value={clForm.date}
                onChange={(e) => setClForm((p) => ({ ...p, date: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminLabelClass}>ধরন</label>
              <select
                value={clForm.type}
                onChange={(e) =>
                  setClForm((p) => ({ ...p, type: e.target.value as ChangelogType }))
                }
                className={adminInputClass}
              >
                <option value="new">নতুন</option>
                <option value="improvement">উন্নতি</option>
                <option value="fix">ফিক্স</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={adminLabelClass}>শিরোনাম (বাংলা) *</label>
              <input
                type="text"
                required
                value={clForm.titleBn}
                onChange={(e) => setClForm((p) => ({ ...p, titleBn: e.target.value }))}
                placeholder="যেমন: অটোমেটিক Webhook রিট্রাই যোগ করা হয়েছে"
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminLabelClass}>Title (English — ঐচ্ছিক)</label>
              <input
                type="text"
                value={clForm.titleEn}
                onChange={(e) => setClForm((p) => ({ ...p, titleEn: e.target.value }))}
                placeholder="Optional English title"
                className={adminInputClass}
              />
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>বিস্তারিত পয়েন্ট (বাংলা — প্রতি লাইনে ১টি)</label>
            <textarea
              rows={4}
              value={clForm.linesBnText}
              onChange={(e) => setClForm((p) => ({ ...p, linesBnText: e.target.value }))}
              placeholder={'যেমন:\nbKash ও Nagad TrxID মিলানোর গতি ২ গুণ বেড়েছে\nনতুন ড্যাশবোর্ড অ্যালার্ট যোগ করা হয়েছে'}
              className={adminInputClass}
            />
          </div>

          <div>
            <label className={adminLabelClass}>Bullet Lines (English — ঐচ্ছিক, প্রতি লাইনে ১টি)</label>
            <textarea
              rows={3}
              value={clForm.linesEnText}
              onChange={(e) => setClForm((p) => ({ ...p, linesEnText: e.target.value }))}
              placeholder="Optional English bullet points"
              className={adminInputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setClModalOpen(false)}
              className="min-h-[42px] cursor-pointer rounded-[12px] border border-white/[0.1] px-4 py-2 text-[13.5px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingCl || !clForm.titleBn.trim()}
              className="bg-gradient-accent min-h-[42px] cursor-pointer rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-50"
            >
              {savingCl ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Roadmap Modal */}
      <AdminModal
        open={rmModalOpen}
        onClose={() => setRmModalOpen(false)}
        title={editingRm ? 'রোডম্যাপ আইটেম সম্পাদনা' : 'নতুন রোডম্যাপ আইটেম'}
        subtitle="/changelog রোডম্যাপ বোর্ডে ভিজিটররা ভোট দিতে পারবেন"
      >
        <form onSubmit={handleSaveRm} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={adminLabelClass}>প্রোডাক্ট</label>
              <select
                value={rmForm.productSlug}
                onChange={(e) => setRmForm((p) => ({ ...p, productSlug: e.target.value }))}
                className={adminInputClass}
              >
                {productOptions.map((opt) => (
                  <option key={opt.slug} value={opt.slug}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={adminLabelClass}>কলাম</label>
              <select
                value={rmForm.column}
                onChange={(e) =>
                  setRmForm((p) => ({ ...p, column: e.target.value as RoadmapColumn }))
                }
                className={adminInputClass}
              >
                <option value="in-progress">এখন চলছে</option>
                <option value="soon">শীঘ্রই</option>
                <option value="considering">ভাবনায়</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={adminLabelClass}>ফিচারের নাম (বাংলা) *</label>
              <input
                type="text"
                required
                value={rmForm.titleBn}
                onChange={(e) => setRmForm((p) => ({ ...p, titleBn: e.target.value }))}
                placeholder="যেমন: WhatsApp-এ অটো অর্ডার কনফার্মেশন"
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminLabelClass}>Feature Title (English — ঐচ্ছিক)</label>
              <input
                type="text"
                value={rmForm.titleEn}
                onChange={(e) => setRmForm((p) => ({ ...p, titleEn: e.target.value }))}
                placeholder="Optional English title"
                className={adminInputClass}
              />
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>সংক্ষিপ্ত বিবরণ (বাংলা)</label>
            <textarea
              rows={2}
              value={rmForm.descriptionBn}
              onChange={(e) => setRmForm((p) => ({ ...p, descriptionBn: e.target.value }))}
              placeholder="ফিচারটি কীভাবে সাহায্য করবে (ঐচ্ছিক)"
              className={adminInputClass}
            />
          </div>

          <div>
            <label className={adminLabelClass}>Short Description (English — ঐচ্ছিক)</label>
            <textarea
              rows={2}
              value={rmForm.descriptionEn}
              onChange={(e) => setRmForm((p) => ({ ...p, descriptionEn: e.target.value }))}
              className={adminInputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRmModalOpen(false)}
              className="min-h-[42px] cursor-pointer rounded-[12px] border border-white/[0.1] px-4 py-2 text-[13.5px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingRm || !rmForm.titleBn.trim()}
              className="bg-gradient-accent min-h-[42px] cursor-pointer rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-50"
            >
              {savingRm ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deletingCl)}
        onCancel={() => setDeletingCl(null)}
        onConfirm={async () => {
          if (!deletingCl) return;
          try {
            await deleteChangelogEntry(deletingCl.id);
            onToast('চেঞ্জলগ মুছে ফেলা হয়েছে');
          } catch {
            onToast('মুছে ফেলা যায়নি');
          } finally {
            setDeletingCl(null);
          }
        }}
        title="চেঞ্জলগ মুছে ফেলবেন?"
        description="এটি /changelog টাইমলাইন থেকে স্থায়ীভাবে মুছে যাবে।"
        confirmLabel="হ্যাঁ, মুছুন"
        danger
      />

      <ConfirmDialog
        open={Boolean(deletingRm)}
        onCancel={() => setDeletingRm(null)}
        onConfirm={async () => {
          if (!deletingRm) return;
          try {
            await deleteRoadmapItem(deletingRm.id);
            onToast('রোডম্যাপ আইটেম মুছে ফেলা হয়েছে');
          } catch {
            onToast('মুছে ফেলা যায়নি');
          } finally {
            setDeletingRm(null);
          }
        }}
        title="রোডম্যাপ আইটেম মুছে ফেলবেন?"
        description="আইটেমটি এবং এর ভোট সংখ্যা স্থায়ীভাবে মুছে যাবে।"
        confirmLabel="হ্যাঁ, মুছুন"
        danger
      />
    </div>
  );
}
