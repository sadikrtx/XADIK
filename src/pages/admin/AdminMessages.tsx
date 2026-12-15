import {
  ArrowLeft,
  CheckCheck,
  Inbox,
  MailOpen,
  Phone,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  deleteMessage,
  markAllMessagesRead,
  setMessageStatus,
  type AdminMessage,
} from '../../services/adminService';
import { formatOrderDate, normalizeOrderPhone } from '../../utils/format';
import {
  AdminCopyChip,
  AdminEmptyState,
  ConfirmDialog,
  type AdminToastPayload,
} from './adminUi';

interface AdminMessagesProps {
  messages: AdminMessage[];
  selectedMessageId: string | null;
  onSelectMessage: (id: string | null) => void;
  onToast: (payload: AdminToastPayload) => void;
}

type MessageFilter = 'all' | 'unread' | 'demo' | 'read';

function buildMessageWhatsAppUrl(msg: AdminMessage): string {
  const clean = normalizeOrderPhone(msg.phone);
  const digits = /^01[3-9][0-9]{8}$/.test(clean)
    ? `88${clean}`
    : msg.phone.replace(/\D/g, '');
  if (!digits) return '';
  const body =
    msg.type === 'demo'
      ? `আসসালামু আলাইকুম ${msg.name}, XADIK-এ আপনার ফ্রি ডেমো রিকোয়েস্ট (${msg.demoProduct || 'প্রোডাক্ট'}) পেয়েছি। কখন কথা বলতে সুবিধা হবে জানাবেন।`
      : `আসসালামু আলাইকুম ${msg.name}, XADIK ওয়েবসাইটে আপনার মেসেজটি পেয়েছি।`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

export function AdminMessages({
  messages,
  selectedMessageId,
  onSelectMessage,
  onToast,
}: AdminMessagesProps) {
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const unreadIds = useMemo(
    () => messages.filter((m) => m.status === 'unread').map((m) => m.id),
    [messages]
  );
  const demoCount = useMemo(
    () => messages.filter((m) => m.type === 'demo').length,
    [messages]
  );
  const readCount = messages.length - unreadIds.length;

  const filtered = useMemo(() => {
    if (filter === 'unread') return messages.filter((m) => m.status === 'unread');
    if (filter === 'read') return messages.filter((m) => m.status === 'read');
    if (filter === 'demo') return messages.filter((m) => m.type === 'demo');
    return messages;
  }, [messages, filter]);

  const selected = useMemo(() => {
    if (!selectedMessageId) return null;
    return messages.find((m) => m.id === selectedMessageId) ?? null;
  }, [messages, selectedMessageId]);

  const handleToggleStatus = async (msg: AdminMessage) => {
    const prev = msg.status;
    const next = prev === 'unread' ? 'read' : 'unread';
    setBusy(true);
    try {
      await setMessageStatus(msg.id, next);
      onToast({
        message: next === 'read' ? 'পঠিত হিসেবে মার্ক হয়েছে' : 'অপঠিত করা হয়েছে',
        undoLabel: 'আনডু',
        onUndo: () => {
          void setMessageStatus(msg.id, prev);
        },
      });
    } catch {
      onToast('আপডেট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadIds.length === 0 || busy) return;
    setBusy(true);
    try {
      await markAllMessagesRead(unreadIds);
      onToast(`${unreadIds.length}টি মেসেজ পঠিত হিসেবে মার্ক হয়েছে`);
    } catch {
      onToast('সব মেসেজ আপডেট করা যায়নি');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    setBusy(true);
    try {
      await deleteMessage(confirmDeleteId);
      if (selectedMessageId === confirmDeleteId) {
        onSelectMessage(null);
      }
      setConfirmDeleteId(null);
      onToast('মেসেজ মুছে ফেলা হয়েছে');
    } catch {
      onToast('মুছে ফেলা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusy(false);
    }
  };

  const chips: Array<{ id: MessageFilter; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: messages.length },
    { id: 'unread', label: 'অপঠিত', count: unreadIds.length },
    { id: 'demo', label: 'ডেমো', count: demoCount },
    { id: 'read', label: 'পঠিত', count: readCount },
  ];

  const renderDetailPane = (msg: AdminMessage) => {
    const waUrl = buildMessageWhatsAppUrl(msg);
    return (
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="mb-4 lg:hidden">
          <button
            type="button"
            onClick={() => onSelectMessage(null)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব মেসেজ</span>
          </button>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">{msg.name}</h2>
              {msg.type === 'demo' && (
                <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                  ডেমো
                </span>
              )}
              {msg.status === 'unread' ? (
                <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                  অপঠিত
                </span>
              ) : (
                <span className="rounded-full border border-white/[0.08] px-2.5 py-0.5 text-[11px] text-[#9AA7B0]">
                  পঠিত
                </span>
              )}
            </div>
            <p className="mt-1 text-[12.5px] text-[#9AA7B0] tabular-nums">
              {formatOrderDate(msg.createdAt)}
            </p>
            {msg.type === 'demo' && (msg.demoProduct || msg.preferredTime) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px]">
                {msg.demoProduct && (
                  <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 font-medium text-[#2DD4BF]">
                    প্রোডাক্ট: {msg.demoProduct}
                  </span>
                )}
                {msg.preferredTime && (
                  <span className="rounded-full border border-white/[0.1] bg-[#0B0F14] px-2.5 py-0.5 font-medium text-[#F4F1EA]">
                    পছন্দের সময়: {msg.preferredTime}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`tel:${msg.phone.replace(/\s+/g, '')}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#2DD4BF] tabular-nums hover:border-[#2DD4BF]/50"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{msg.phone}</span>
            </a>
            <AdminCopyChip value={msg.phone} onCopied={() => onToast('নম্বর কপি হয়েছে')} />
          </div>
        </div>

        <div className="mt-5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4 text-[14.5px] leading-relaxed whitespace-pre-wrap text-[#F4F1EA]">
          {msg.message || (msg.type === 'demo' ? 'কোনো অতিরিক্ত নোট দেওয়া হয়নি।' : '')}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-4">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-accent inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 py-2 text-[13.5px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp রিপ্লাই</span>
            </a>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleStatus(msg)}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-60"
          >
            {msg.status === 'unread' ? (
              <>
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                <span>পঠিত মার্ক করুন</span>
              </>
            ) : (
              <>
                <MailOpen className="h-4 w-4" aria-hidden="true" />
                <span>অপঠিত করুন</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmDeleteId(msg.id)}
            className="ml-auto inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2 text-[13.5px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>মুছুন</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">মেসেজ</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            যোগাযোগ ফর্ম ও ফ্রি ডেমো রিকোয়েস্ট থেকে আসা ইনবক্স
          </p>
        </div>

        {unreadIds.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleMarkAllRead()}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>সব পঠিত করুন ({unreadIds.length})</span>
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="admin-no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {chips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-white/[0.08] text-[#F4F1EA]'
                }`}
              >
                {chip.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={Inbox}
          title={messages.length === 0 ? 'এখনো কোনো মেসেজ আসেনি' : 'এই ফিল্টারে কোনো মেসেজ নেই'}
          description="ভিজিটররা যোগাযোগ বা ডেমো ফর্ম পূরণ করলে এখানে দেখাবে।"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Left Message List (hidden on mobile when a message is selected) */}
          <div
            className={`admin-no-scrollbar space-y-2.5 lg:col-span-5 lg:max-h-[72vh] lg:overflow-y-auto lg:pr-1 ${
              selected ? 'hidden lg:block' : 'block'
            }`}
          >
            {filtered.map((msg) => {
              const isUnread = msg.status === 'unread';
              const isActive = selected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onSelectMessage(msg.id)}
                  className={`block w-full cursor-pointer rounded-[16px] border p-4 text-left transition-colors ${
                    isActive
                      ? 'border-[#2DD4BF] bg-[#2DD4BF]/[0.08]'
                      : isUnread
                        ? 'border-[#2DD4BF]/35 bg-[#12181F] hover:border-[#2DD4BF]/60'
                        : 'border-white/[0.06] bg-[#12181F] hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {isUnread && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[#2DD4BF]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate font-display text-[14.5px] font-bold text-[#F4F1EA]">
                        {msg.name}
                      </span>
                      {msg.type === 'demo' && (
                        <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 px-2 py-0.5 text-[10px] font-bold text-[#E9A426]">
                          ডেমো
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-[#9AA7B0] tabular-nums">
                      {formatOrderDate(msg.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-[12px] text-[#9AA7B0] tabular-nums">{msg.phone}</p>

                  {msg.type === 'demo' && (msg.demoProduct || msg.preferredTime) && (
                    <p className="mt-1 truncate text-[12px] font-medium text-[#2DD4BF]">
                      {[msg.demoProduct, msg.preferredTime].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  {msg.message && (
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                      {msg.message}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Detail Pane */}
          <div
            className={`lg:sticky lg:top-4 lg:col-span-7 ${
              selected ? 'block' : 'hidden lg:block'
            }`}
          >
            {selected ? (
              renderDetailPane(selected)
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[20px] border border-white/[0.06] bg-[#12181F]/65 p-8 text-center">
                <Inbox className="h-8 w-8 text-[#9AA7B0]/60" aria-hidden="true" />
                <p className="mt-3 font-display text-[15px] font-bold text-[#F4F1EA]">
                  বিস্তারিত দেখতে একটি মেসেজ বেছে নিন
                </p>
                <p className="mt-1 text-[13px] text-[#9AA7B0]">
                  বাম পাশের তালিকা থেকে যেকোনো মেসেজে ক্লিক করলে এখানে সম্পূর্ণ বার্তা ও দ্রুত রিপ্লাই অপশন দেখাবে।
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="মেসেজ মুছে ফেলবেন?"
        description="এই মেসেজটি স্থায়ীভাবে মুছে ফেলা হবে।"
        confirmLabel="মুছুন"
        danger
        busy={busy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
