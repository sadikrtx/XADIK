import { History, Lock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdminAuditEntry } from '../../types/brandSeoAnalytics';
import { formatOrderDate } from '../../utils/format';
import { AdminEmptyState, adminInputClass } from './adminUi';

interface AdminAuditLogProps {
  logs: AdminAuditEntry[];
}

const TARGET_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'সব' },
  { id: 'settings', label: 'সেটিংস' },
  { id: 'order', label: 'অর্ডার' },
  { id: 'product', label: 'প্রোডাক্ট' },
  { id: 'project', label: 'প্রজেক্ট' },
  { id: 'landingPage', label: 'ল্যান্ডিং পেজ' },
  { id: 'newsletterSubscriber', label: 'নিউজলেটার' },
];

export function AdminAuditLog({ logs }: AdminAuditLogProps) {
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (targetFilter !== 'all' && entry.targetType !== targetFilter) return false;
      if (!q) return true;
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.targetId.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q)
      );
    });
  }, [logs, search, targetFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            অ্যাডমিন অডিট লগ
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            অর্ডার স্ট্যাটাস, প্রোডাক্ট, সেটিংস ও ল্যান্ডিং পেজের অপরিবর্তনীয় ইতিহাস
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold text-[#9AA7B0]">
          <Lock className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          <span>Immutable ({logs.length})</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="admin-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {TARGET_FILTERS.map((chip) => {
            const active = targetFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setTargetFilter(chip.id)}
                className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3.5 py-1 text-[12.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ইমেইল, অর্ডার বা অ্যাকশন খুঁজুন…"
            className={`${adminInputClass} pl-10`}
          />
        </div>
      </div>

      {/* Log entries */}
      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={History}
          title={logs.length === 0 ? 'এখনো কোনো অডিট লগ নেই' : 'ফিল্টারের সাথে কোনো লগ মেলেনি'}
          description={
            logs.length === 0
              ? 'অ্যাডমিন প্যানেল থেকে সেটিংস, অর্ডার, প্রোডাক্ট বা ল্যান্ডিং পেজে পরিবর্তন করলে তা এখানে স্বয়ংক্রিয়ভাবে রেকর্ড হবে।'
              : 'অন্য সার্চ শব্দ বা ক্যাটাগরি নির্বাচন করে দেখুন।'
          }
        />
      ) : (
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#2DD4BF]">
                    {entry.action}
                  </span>
                  {entry.targetId && (
                    <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-0.5 font-mono text-[11px] text-[#9AA7B0]">
                      {entry.targetType}: {entry.targetId}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[13.5px] font-medium text-[#F4F1EA]">{entry.summary}</p>
              </div>

              <div className="shrink-0 text-left sm:text-right">
                <p className="text-[12px] font-medium text-[#9AA7B0]">{entry.actorEmail}</p>
                <p className="mt-0.5 text-[11.5px] text-[#9AA7B0]/75 tabular-nums">
                  {entry.createdAt ? formatOrderDate(entry.createdAt) : '—'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
