import {
  ArrowLeft,
  CheckCheck,
  Inbox,
  LifeBuoy,
  MailOpen,
  Phone,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  deleteMessage,
  markAllMessagesRead,
  setMessageStatus,
  type AdminMessage,
} from '../../services/adminService';
import {
  markCustomerTicketRead,
  replyAdminSupportTicket,
  updateSupportTicketStatusAdmin,
} from '../../services/portalService';
import {
  buildSupportWhatsAppUrl,
  sanitizePortalUrl,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../types/portal';
import { formatOrderDate, normalizeOrderPhone } from '../../utils/format';
import {
  AdminCopyChip,
  AdminEmptyState,
  adminInputClass,
  ConfirmDialog,
  type AdminToastPayload,
} from './adminUi';

interface AdminMessagesProps {
  messages: AdminMessage[];
  supportTickets?: SupportTicket[];
  whatsappUrl?: string;
  selectedMessageId: string | null;
  onSelectMessage: (id: string | null) => void;
  onToast: (payload: AdminToastPayload) => void;
}

type MessageFilter = 'all' | 'unread' | 'support' | 'ai-chat' | 'quote' | 'demo' | 'read';

type InboxEntry =
  | { kind: 'message'; key: string; sortMs: number; unread: boolean; msg: AdminMessage }
  | { kind: 'support'; key: string; sortMs: number; unread: boolean; ticket: SupportTicket };

function ticketStatusPill(status: SupportTicketStatus) {
  if (status === 'answered') {
    return (
      <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#2DD4BF]">
        উত্তর পেয়েছেন
      </span>
    );
  }
  if (status === 'closed') {
    return (
      <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-semibold text-[#9AA7B0]">
        বন্ধ
      </span>
    );
  }
  return (
    <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#E9A426]">
      খোলা
    </span>
  );
}

function buildMessageWhatsAppUrl(msg: AdminMessage): string {
  const clean = normalizeOrderPhone(msg.phone);
  const digits = /^01[3-9][0-9]{8}$/.test(clean)
    ? `88${clean}`
    : msg.phone.replace(/\D/g, '');
  if (!digits) return '';
  const body =
    msg.type === 'demo'
      ? `আসসালামু আলাইকুম ${msg.name}, XADIK-এ আপনার ফ্রি ডেমো রিকোয়েস্ট (${msg.demoProduct || 'প্রোডাক্ট'}) পেয়েছি। কখন কথা বলতে সুবিধা হবে জানাবেন।`
      : msg.type === 'quote'
        ? `আসসালামু আলাইকুম ${msg.name}, XADIK ওয়েবসাইটে আপনার প্রজেক্ট কোট রিকোয়েস্টটি পেয়েছি। বিস্তারিত নিয়ে কথা বলতে চাই।`
        : msg.type === 'ai-chat'
          ? `আসসালামু আলাইকুম ${msg.name}, XADIK AI চ্যাটে আপনার বার্তাটি পেয়েছি। কীভাবে সাহায্য করতে পারি?`
          : `আসসালামু আলাইকুম ${msg.name}, XADIK ওয়েবসাইটে আপনার মেসেজটি পেয়েছি।`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

function MessageTypeBadge({ type, compact = false }: { type: AdminMessage['type']; compact?: boolean }) {
  const sizeClass = compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]';
  if (type === 'ai-chat') {
    return (
      <span
        className={`rounded-full border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 font-bold text-[#2DD4BF] ${sizeClass}`}
      >
        AI চ্যাট
      </span>
    );
  }
  if (type === 'quote') {
    return (
      <span
        className={`rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 font-bold text-[#22D3EE] ${sizeClass}`}
      >
        কোট
      </span>
    );
  }
  if (type === 'demo') {
    return (
      <span
        className={`rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 font-bold text-[#E9A426] ${sizeClass}`}
      >
        ডেমো
      </span>
    );
  }
  return null;
}

export function AdminMessages({
  messages,
  supportTickets = [],
  whatsappUrl = '',
  selectedMessageId,
  onSelectMessage,
  onToast,
}: AdminMessagesProps) {
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [ticketReplyDraft, setTicketReplyDraft] = useState('');
  const [sendingTicketReply, setSendingTicketReply] = useState(false);

  const unreadIds = useMemo(
    () => messages.filter((m) => m.status === 'unread').map((m) => m.id),
    [messages]
  );
  const unreadTicketIds = useMemo(
    () => supportTickets.filter((t) => t.unreadByAdmin).map((t) => t.id),
    [supportTickets]
  );
  const totalUnreadCount = unreadIds.length + unreadTicketIds.length;
  const aiChatCount = useMemo(
    () => messages.filter((m) => m.type === 'ai-chat').length,
    [messages]
  );
  const quoteCount = useMemo(
    () => messages.filter((m) => m.type === 'quote').length,
    [messages]
  );
  const demoCount = useMemo(
    () => messages.filter((m) => m.type === 'demo').length,
    [messages]
  );
  const readCount =
    messages.length - unreadIds.length + (supportTickets.length - unreadTicketIds.length);

  const combinedEntries = useMemo<InboxEntry[]>(() => {
    const items: InboxEntry[] = [
      ...messages.map((msg) => ({
        kind: 'message' as const,
        key: msg.id,
        sortMs: msg.createdAt?.getTime() ?? 0,
        unread: msg.status === 'unread',
        msg,
      })),
      ...supportTickets.map((ticket) => ({
        kind: 'support' as const,
        key: `support-${ticket.id}`,
        sortMs: ticket.updatedAt?.getTime() ?? ticket.createdAt?.getTime() ?? 0,
        unread: ticket.unreadByAdmin,
        ticket,
      })),
    ];
    items.sort((a, b) => b.sortMs - a.sortMs);
    return items;
  }, [messages, supportTickets]);

  const filtered = useMemo(() => {
    if (filter === 'unread') return combinedEntries.filter((e) => e.unread);
    if (filter === 'read') return combinedEntries.filter((e) => !e.unread);
    if (filter === 'support') return combinedEntries.filter((e) => e.kind === 'support');
    if (filter === 'ai-chat') {
      return combinedEntries.filter((e) => e.kind === 'message' && e.msg.type === 'ai-chat');
    }
    if (filter === 'quote') {
      return combinedEntries.filter((e) => e.kind === 'message' && e.msg.type === 'quote');
    }
    if (filter === 'demo') {
      return combinedEntries.filter((e) => e.kind === 'message' && e.msg.type === 'demo');
    }
    return combinedEntries;
  }, [combinedEntries, filter]);

  const selectedEntry = useMemo(() => {
    if (!selectedMessageId) return null;
    return combinedEntries.find((e) => e.key === selectedMessageId) ?? null;
  }, [combinedEntries, selectedMessageId]);

  useEffect(() => {
    setTicketReplyDraft('');
  }, [selectedMessageId]);

  useEffect(() => {
    if (selectedEntry?.kind === 'support' && selectedEntry.ticket.unreadByAdmin) {
      void markCustomerTicketRead(selectedEntry.ticket.id, 'admin');
    }
  }, [selectedEntry]);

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
    if (totalUnreadCount === 0 || busy) return;
    setBusy(true);
    try {
      if (unreadIds.length > 0) {
        await markAllMessagesRead(unreadIds);
      }
      if (unreadTicketIds.length > 0) {
        await Promise.all(
          unreadTicketIds.map((tid) => markCustomerTicketRead(tid, 'admin'))
        );
      }
      onToast(`${totalUnreadCount}টি বার্তা পঠিত হিসেবে মার্ক হয়েছে`);
    } catch {
      onToast('সব বার্তা আপডেট করা যায়নি');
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

  const handleSendTicketReply = async (ticket: SupportTicket) => {
    const clean = ticketReplyDraft.trim();
    if (!clean || sendingTicketReply) return;
    setSendingTicketReply(true);
    try {
      await replyAdminSupportTicket(ticket, 'XADIK সাপোর্ট', clean, 'answered');
      setTicketReplyDraft('');
      onToast('টিকেট উত্তর পাঠানো হয়েছে');
    } catch {
      onToast('উত্তর পাঠানো যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSendingTicketReply(false);
    }
  };

  const handleTicketStatusChange = async (
    ticket: SupportTicket,
    nextStatus: SupportTicketStatus
  ) => {
    setBusy(true);
    try {
      await updateSupportTicketStatusAdmin(ticket.id, nextStatus);
      onToast('টিকেটের অবস্থা আপডেট হয়েছে');
    } catch {
      onToast('অবস্থা আপডেট করা যায়নি');
    } finally {
      setBusy(false);
    }
  };

  const chips: Array<{ id: MessageFilter; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: combinedEntries.length },
    { id: 'unread', label: 'অপঠিত', count: totalUnreadCount },
    { id: 'support', label: 'সাপোর্ট', count: supportTickets.length },
    { id: 'ai-chat', label: 'AI চ্যাট', count: aiChatCount },
    { id: 'quote', label: 'কোট', count: quoteCount },
    { id: 'demo', label: 'ডেমো', count: demoCount },
    { id: 'read', label: 'পঠিত', count: readCount },
  ];

  const renderSupportDetailPane = (ticket: SupportTicket) => {
    const safeShot = sanitizePortalUrl(ticket.screenshotUrl);
    const waHref = buildSupportWhatsAppUrl(whatsappUrl, {
      subject: ticket.subject,
      productName: ticket.productName,
      orderId: ticket.orderId,
    });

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
              <span className="inline-flex items-center gap-1 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#22D3EE]">
                <LifeBuoy className="h-3 w-3" aria-hidden="true" />
                <span>সাপোর্ট</span>
              </span>
              {ticketStatusPill(ticket.status)}
              <span className="font-mono text-[11.5px] text-[#9AA7B0]">#{ticket.id}</span>
            </div>
            <h2 className="font-display mt-2 text-[19px] font-bold text-[#F4F1EA]">
              {ticket.subject}
            </h2>
            <p className="mt-1 text-[13px] text-[#9AA7B0]">
              {ticket.customerName || 'ক্রেতা'}
              {ticket.customerEmail ? ` · ${ticket.customerEmail}` : ''}
              {ticket.productName ? ` · ${ticket.productName}` : ''}
              {ticket.orderId ? ` · অর্ডার ${ticket.orderId}` : ''}
            </p>
            <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
              {formatOrderDate(ticket.updatedAt || ticket.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ticket.customerPhone && (
              <>
                <a
                  href={`tel:${ticket.customerPhone.replace(/\s+/g, '')}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#2DD4BF] tabular-nums hover:border-[#2DD4BF]/50"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ticket.customerPhone}</span>
                </a>
                <AdminCopyChip
                  value={ticket.customerPhone}
                  onCopied={() => onToast('নম্বর কপি হয়েছে')}
                />
              </>
            )}

            <select
              aria-label="টিকেটের অবস্থা"
              disabled={busy}
              value={ticket.status}
              onChange={(e) =>
                void handleTicketStatusChange(ticket, e.target.value as SupportTicketStatus)
              }
              className="min-h-[36px] cursor-pointer rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
            >
              <option value="open">খোলা</option>
              <option value="answered">উত্তর পেয়েছেন</option>
              <option value="closed">বন্ধ</option>
            </select>
          </div>
        </div>

        {safeShot && (
          <div className="mt-4">
            <a
              href={safeShot}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2DD4BF] hover:underline"
            >
              সংযুক্ত স্ক্রিনশট দেখুন ↗
            </a>
          </div>
        )}

        {/* Thread history */}
        <div className="admin-no-scrollbar mt-5 max-h-[320px] space-y-2.5 overflow-y-auto rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4">
          {ticket.messages.length === 0 ? (
            <p className="text-[13.5px] whitespace-pre-wrap text-[#F4F1EA]">
              {ticket.description}
            </p>
          ) : (
            ticket.messages.map((reply) => {
              const isAdmin = reply.senderRole === 'admin';
              return (
                <div
                  key={reply.id}
                  className={`rounded-[14px] border p-3.5 ${
                    isAdmin
                      ? 'ml-4 border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.07]'
                      : 'mr-4 border-white/[0.06] bg-[#12181F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className={isAdmin ? 'font-bold text-[#2DD4BF]' : 'font-bold text-[#F4F1EA]'}>
                      {reply.senderName || (isAdmin ? 'XADIK সাপোর্ট' : 'ক্রেতা')}
                    </span>
                    {reply.createdAtIso && (
                      <span className="text-[#9AA7B0] tabular-nums">
                        {formatOrderDate(new Date(reply.createdAtIso))}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-[#F4F1EA]">
                    {reply.message}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Admin reply input */}
        <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
          <textarea
            rows={3}
            value={ticketReplyDraft}
            onChange={(e) => setTicketReplyDraft(e.target.value)}
            placeholder="ক্রেতার পোর্টালে সরাসরি উত্তর লিখুন…"
            className={adminInputClass}
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!ticketReplyDraft.trim() || sendingTicketReply}
              onClick={() => void handleSendTicketReply(ticket)}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] px-4 py-2 text-[13.5px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{sendingTicketReply ? 'পাঠানো হচ্ছে…' : 'উত্তর পাঠান'}</span>
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp-এ নিন</span>
            </a>
          </div>
        </div>
      </div>
    );
  };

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
              <MessageTypeBadge type={msg.type} />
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
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">মেসেজ ও সাপোর্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            যোগাযোগ ফর্ম, পোর্টাল সাপোর্ট টিকেট, AI চ্যাট, কোট বিল্ডার ও ডেমো রিকোয়েস্ট ইনবক্স
          </p>
        </div>

        {totalUnreadCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleMarkAllRead()}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>সব পঠিত করুন ({totalUnreadCount})</span>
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
          title={
            combinedEntries.length === 0 ? 'এখনো কোনো মেসেজ বা টিকেট আসেনি' : 'এই ফিল্টারে কোনো বার্তা নেই'
          }
          description="ভিজিটররা যোগাযোগ/ডেমো ফর্ম বা কাস্টমার পোর্টাল সাপোর্ট টিকেট পাঠালে এখানে দেখাবে।"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Left Message List (hidden on mobile when a message is selected) */}
          <div
            className={`admin-no-scrollbar space-y-2.5 lg:col-span-5 lg:max-h-[72vh] lg:overflow-y-auto lg:pr-1 ${
              selectedEntry ? 'hidden lg:block' : 'block'
            }`}
          >
            {filtered.map((entry) => {
              const isActive = selectedEntry?.key === entry.key;

              if (entry.kind === 'support') {
                const ticket = entry.ticket;
                const lastReply =
                  ticket.messages.length > 0
                    ? ticket.messages[ticket.messages.length - 1].message
                    : ticket.description;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => onSelectMessage(entry.key)}
                    className={`block w-full cursor-pointer rounded-[16px] border p-4 text-left transition-colors ${
                      isActive
                        ? 'border-[#2DD4BF] bg-[#2DD4BF]/[0.08]'
                        : entry.unread
                          ? 'border-[#2DD4BF]/35 bg-[#12181F] hover:border-[#2DD4BF]/60'
                          : 'border-white/[0.06] bg-[#12181F] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {entry.unread && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#2DD4BF]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate font-display text-[14.5px] font-bold text-[#F4F1EA]">
                          {ticket.subject}
                        </span>
                        <span className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-2 py-0.5 text-[10px] font-bold text-[#22D3EE]">
                          সাপোর্ট
                        </span>
                        {ticketStatusPill(ticket.status)}
                      </div>
                      <span className="shrink-0 text-[11px] text-[#9AA7B0] tabular-nums">
                        {formatOrderDate(ticket.updatedAt || ticket.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-[12px] text-[#9AA7B0]">
                      {ticket.customerName || 'ক্রেতা'}
                      {ticket.productName ? ` · ${ticket.productName}` : ''}
                    </p>

                    {lastReply && (
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                        {lastReply}
                      </p>
                    )}
                  </button>
                );
              }

              const msg = entry.msg;
              const isUnread = entry.unread;
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => onSelectMessage(entry.key)}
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
                      <MessageTypeBadge type={msg.type} compact />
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
              selectedEntry ? 'block' : 'hidden lg:block'
            }`}
          >
            {selectedEntry ? (
              selectedEntry.kind === 'support' ? (
                renderSupportDetailPane(selectedEntry.ticket)
              ) : (
                renderDetailPane(selectedEntry.msg)
              )
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[20px] border border-white/[0.06] bg-[#12181F]/65 p-8 text-center">
                <Inbox className="h-8 w-8 text-[#9AA7B0]/60" aria-hidden="true" />
                <p className="mt-3 font-display text-[15px] font-bold text-[#F4F1EA]">
                  বিস্তারিত দেখতে একটি বার্তা বা টিকেট বেছে নিন
                </p>
                <p className="mt-1 text-[13px] text-[#9AA7B0]">
                  বাম পাশের তালিকা থেকে যেকোনো মেসেজ বা সাপোর্ট টিকেটে ক্লিক করলে সম্পূর্ণ বার্তা ও রিপ্লাই অপশন দেখাবে।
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
