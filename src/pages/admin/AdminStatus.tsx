import {
  Activity,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createStatusIncident,
  deleteStatusIncident,
  saveServiceMonitorConfigs,
  triggerWorkerHealthCheck,
  updateStatusIncident,
} from '../../services/statusService';
import type { PayVerifySettings } from '../../types/payverify';
import { formatRelativeTimeLocalized } from '../../types/proofAndUpdates';
import type { ServiceStatusRecord, StatusIncident } from '../../types/status';
import {
  AdminCollapsible,
  AdminEmptyState,
  AdminModal,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  ToggleSwitch,
} from './adminUi';

interface AdminStatusProps {
  services: ServiceStatusRecord[];
  incidents: StatusIncident[];
  payverify: PayVerifySettings;
  onToast: (message: string) => void;
}

interface UrlDraftRow {
  id: string;
  name: string;
  liveUrl: string;
  healthUrl: string;
  sortOrder: number;
}

interface IncidentFormState {
  productId: string;
  date: string;
  noteBn: string;
  noteEn: string;
  resolved: boolean;
}

const EMPTY_INCIDENT: IncidentFormState = {
  productId: 'payverify-bd',
  date: new Date().toISOString().slice(0, 10),
  noteBn: '',
  noteEn: '',
  resolved: false,
};

function getStatusDotAndLabel(status: ServiceStatusRecord['status']) {
  switch (status) {
    case 'up':
      return { dot: 'bg-emerald-400', label: 'চালু', pill: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300' };
    case 'slow':
      return { dot: 'bg-amber-400', label: 'ধীর', pill: 'border-amber-400/25 bg-amber-400/10 text-amber-300' };
    case 'down':
      return { dot: 'bg-rose-400', label: 'বন্ধ', pill: 'border-rose-400/25 bg-rose-400/10 text-rose-300' };
    default:
      return { dot: 'bg-[#9AA7B0]/55', label: 'পরীক্ষা শুরু হয়নি', pill: 'border-white/[0.08] bg-white/[0.03] text-[#9AA7B0]' };
  }
}

export function AdminStatus({ services, incidents, payverify, onToast }: AdminStatusProps) {
  const [urlDrafts, setUrlDrafts] = useState<UrlDraftRow[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [savingUrls, setSavingUrls] = useState(false);
  const [runningCheck, setRunningCheck] = useState(false);

  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<StatusIncident | null>(null);
  const [incidentForm, setIncidentForm] = useState<IncidentFormState>(EMPTY_INCIDENT);
  const [savingIncident, setSavingIncident] = useState(false);
  const [deletingIncident, setDeletingIncident] = useState<StatusIncident | null>(null);

  useEffect(() => {
    const rows = services.map((s) => ({
      id: s.id,
      name: s.name,
      liveUrl: s.liveUrl,
      healthUrl: s.healthUrl,
      sortOrder: s.sortOrder,
    }));
    setUrlDrafts(rows);
    setSavedSnapshot(JSON.stringify(rows));
  }, [services]);

  const urlsDirty = useMemo(
    () => JSON.stringify(urlDrafts) !== savedSnapshot,
    [urlDrafts, savedSnapshot]
  );

  const configuredHealthCount = services.filter((s) => s.healthUrl.trim().length > 0).length;

  const handleSaveUrls = async (e: FormEvent) => {
    e.preventDefault();
    if (!urlsDirty || savingUrls) return;
    setSavingUrls(true);
    try {
      const byId = new Map(services.map((s) => [s.id, s]));
      await saveServiceMonitorConfigs(
        urlDrafts.map((row) => ({
          ...row,
          existing: byId.get(row.id),
        }))
      );
      setSavedSnapshot(JSON.stringify(urlDrafts));
      onToast('হেলথ চেক URL সেভ হয়েছে');
    } catch {
      onToast('সেভ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSavingUrls(false);
    }
  };

  const handleTriggerHealthCheck = async () => {
    if (runningCheck) return;
    setRunningCheck(true);
    const res = await triggerWorkerHealthCheck(payverify.deliveryWorkerUrl);
    setRunningCheck(false);
    if (res.ok) {
      onToast(`সার্ভার হেলথ চেক সম্পন্ন (${res.checked ?? 0}টি সার্ভিস)`);
    } else {
      onToast(res.error || 'হেলথ চেক রান করা যায়নি');
    }
  };

  const openCreateIncident = () => {
    setEditingIncident(null);
    setIncidentForm({
      ...EMPTY_INCIDENT,
      date: new Date().toISOString().slice(0, 10),
    });
    setIncidentModalOpen(true);
  };

  const openEditIncident = (item: StatusIncident) => {
    setEditingIncident(item);
    setIncidentForm({
      productId: item.productId,
      date: item.date,
      noteBn: item.noteBn,
      noteEn: item.noteEn,
      resolved: item.resolved,
    });
    setIncidentModalOpen(true);
  };

  const handleSaveIncident = async (e: FormEvent) => {
    e.preventDefault();
    if (savingIncident || !incidentForm.noteBn.trim()) return;
    setSavingIncident(true);
    try {
      const matched = services.find((s) => s.id === incidentForm.productId);
      const productName = matched ? matched.name : 'সব সার্ভিস';
      if (editingIncident) {
        await updateStatusIncident(editingIncident.id, {
          ...incidentForm,
          productName,
        });
        onToast('ইনসিডেন্ট আপডেট হয়েছে');
      } else {
        await createStatusIncident({
          ...incidentForm,
          productName,
        });
        onToast('নতুন ইনসিডেন্ট যুক্ত হয়েছে');
      }
      setIncidentModalOpen(false);
    } catch {
      onToast('ইনসিডেন্ট সেভ করা যায়নি');
    } finally {
      setSavingIncident(false);
    }
  };

  const handleToggleResolved = async (item: StatusIncident) => {
    try {
      await updateStatusIncident(item.id, { resolved: !item.resolved });
      onToast(!item.resolved ? 'সমাধান হিসেবে চিহ্নিত হয়েছে' : 'চলমান হিসেবে চিহ্নিত হয়েছে');
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    }
  };

  const handleConfirmDeleteIncident = async () => {
    if (!deletingIncident) return;
    try {
      await deleteStatusIncident(deletingIncident.id);
      onToast('ইনসিডেন্ট মুছে ফেলা হয়েছে');
    } catch {
      onToast('মুছে ফেলা যায়নি');
    } finally {
      setDeletingIncident(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#F4F1EA]">
            সিস্টেম স্ট্যাটাস ও আপটাইম
          </h2>
          <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
            ৭টি নিজস্ব প্রোডাক্টের সার্ভার হেলথ চেক ও ইনসিডেন্ট হিস্ট্রি পরিচালনা করুন
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/status"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>/status দেখুন</span>
          </a>
          {payverify.deliveryWorkerUrl.trim() && (
            <button
              type="button"
              onClick={() => void handleTriggerHealthCheck()}
              disabled={runningCheck}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2 text-[13px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${runningCheck ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{runningCheck ? 'চেক হচ্ছে...' : 'এখনই চেক করুন'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Services Summary List */}
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
        {services.map((svc) => {
          const meta = getStatusDotAndLabel(svc.status);
          return (
            <div
              key={svc.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
                <div className="min-w-0">
                  <p className="font-display text-[14.5px] font-bold text-[#F4F1EA]">{svc.name}</p>
                  <p className="truncate text-[12px] text-[#9AA7B0]">
                    {svc.healthUrl
                      ? svc.healthUrl
                      : 'হেলথ URL সেট করা নেই (নিচের সেকশনে যুক্ত করুন)'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[12px] tabular-nums text-[#9AA7B0]">
                  {svc.uptime30d !== null && svc.totalChecks30d > 0
                    ? `${svc.uptime30d}% (${svc.totalChecks30d} চেক)`
                    : svc.lastCheckedAt
                      ? formatRelativeTimeLocalized(svc.lastCheckedAt, 'bn')
                      : 'পরীক্ষা শুরু হয়নি'}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${meta.pill}`}
                >
                  {meta.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsed by default: Health Check URLs Editor */}
      <AdminCollapsible
        title="হেলথ চেক URL সেটিংস (৭টি প্রোডাক্ট)"
        subtitle="Cloudflare Worker Cron এই HTTPS URL গুলো পিং করে রিয়েল আপটাইম সংরক্ষণ করে"
        badge={`${configuredHealthCount}/7 সেট`}
        defaultOpen={false}
      >
        <form onSubmit={handleSaveUrls} className="space-y-4">
          <div className="space-y-3">
            {urlDrafts.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-1 gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-3.5 sm:grid-cols-2"
              >
                <p className="font-display text-[13.5px] font-bold text-[#F4F1EA] sm:col-span-2">
                  {row.name}
                </p>
                <div>
                  <label className={adminLabelClass}>লাইভ ওয়েবসাইট URL</label>
                  <input
                    type="url"
                    value={row.liveUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUrlDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, liveUrl: val } : item))
                      );
                    }}
                    placeholder="https://example.com"
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>হেলথ চেক HTTPS URL</label>
                  <input
                    type="url"
                    value={row.healthUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUrlDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, healthUrl: val } : item))
                      );
                    }}
                    placeholder="https://example.com/health"
                    className={adminInputClass}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
            <p className="text-[12px] text-[#9AA7B0]">
              Cloudflare Worker-এ ৫ মিনিটের Cron Trigger (`*/5 * * * *`) যুক্ত থাকলে স্বয়ংক্রিয়ভাবে চেক চলবে।
            </p>
            <button
              type="submit"
              disabled={!urlsDirty || savingUrls}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] px-4 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{savingUrls ? 'সেভ হচ্ছে...' : 'URL সেভ করুন'}</span>
            </button>
          </div>
        </form>
      </AdminCollapsible>

      {/* Incident History List-First Section */}
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4.5 w-4.5 text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              ইনসিডেন্ট হিস্ট্রি ({incidents.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={openCreateIncident}
            className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 py-2 text-[13px] font-bold text-[#0B0F14]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>নতুন ইনসিডেন্ট</span>
          </button>
        </div>

        {incidents.length === 0 ? (
          <div className="mt-4">
            <AdminEmptyState
              icon={CheckCircle2}
              title="কোনো ইনসিডেন্ট নেই"
              description="ডাউনটাইম বা রক্ষণাবেক্ষণ হলে এখান থেকে যুক্ত করলে /status পেজে দেখাবে।"
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/60">
            {incidents.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] text-[#9AA7B0]">{item.date}</span>
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#F4F1EA]">
                      {item.productName}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.resolved
                          ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                          : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      }`}
                    >
                      {item.resolved ? 'সমাধান হয়েছে' : 'চলমান'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#F4F1EA]/90">
                    {item.noteBn}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleResolved(item)}
                    className="min-h-[36px] cursor-pointer rounded-[10px] border border-white/[0.1] bg-[#12181F] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    {item.resolved ? 'পুনরায় খুলুন' : 'সমাধান চিহ্নিত করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditIncident(item)}
                    aria-label="সম্পাদনা"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingIncident(item)}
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

      {/* Add/Edit Incident Popup Modal */}
      <AdminModal
        open={incidentModalOpen}
        onClose={() => setIncidentModalOpen(false)}
        title={editingIncident ? 'ইনসিডেন্ট সম্পাদনা' : 'নতুন ইনসিডেন্ট যুক্ত করুন'}
        subtitle="/status পেজের ইনসিডেন্ট হিস্ট্রিতে সরাসরি দেখাবে"
      >
        <form onSubmit={handleSaveIncident} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={adminLabelClass}>প্রোডাক্ট</label>
              <select
                value={incidentForm.productId}
                onChange={(e) => setIncidentForm((p) => ({ ...p, productId: e.target.value }))}
                className={adminInputClass}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                <option value="all">সব সার্ভিস</option>
              </select>
            </div>
            <div>
              <label className={adminLabelClass}>তারিখ</label>
              <input
                type="date"
                required
                value={incidentForm.date}
                onChange={(e) => setIncidentForm((p) => ({ ...p, date: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>বিবরণ (বাংলা) *</label>
            <textarea
              required
              rows={3}
              value={incidentForm.noteBn}
              onChange={(e) => setIncidentForm((p) => ({ ...p, noteBn: e.target.value }))}
              placeholder="যেমন: সার্ভার মেইনটেন্যান্সের জন্য ১৫ মিনিট ধীর ছিল — এখন সম্পূর্ণ ঠিক আছে।"
              className={adminInputClass}
            />
          </div>

          <div>
            <label className={adminLabelClass}>Note (English — ঐচ্ছিক)</label>
            <textarea
              rows={2}
              value={incidentForm.noteEn}
              onChange={(e) => setIncidentForm((p) => ({ ...p, noteEn: e.target.value }))}
              placeholder="Optional English summary"
              className={adminInputClass}
            />
          </div>

          <div className="flex items-center justify-between rounded-[12px] border border-white/[0.08] bg-[#0B0F14]/75 px-3.5 py-3">
            <span className="text-[13.5px] font-semibold text-[#F4F1EA]">সমাধান হয়ে গেছে</span>
            <ToggleSwitch
              checked={incidentForm.resolved}
              onChange={(next) => setIncidentForm((p) => ({ ...p, resolved: next }))}
              label="সমাধান হয়ে গেছে"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIncidentModalOpen(false)}
              className="min-h-[42px] cursor-pointer rounded-[12px] border border-white/[0.1] px-4 py-2 text-[13.5px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingIncident || !incidentForm.noteBn.trim()}
              className="bg-gradient-accent min-h-[42px] cursor-pointer rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-50"
            >
              {savingIncident ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deletingIncident)}
        onCancel={() => setDeletingIncident(null)}
        onConfirm={() => void handleConfirmDeleteIncident()}
        title="ইনসিডেন্ট মুছে ফেলবেন?"
        description="এটি /status পেজের ইনসিডেন্ট হিস্ট্রি থেকে স্থায়ীভাবে মুছে যাবে।"
        confirmLabel="হ্যাঁ, মুছুন"
        danger
      />
    </div>
  );
}
