import { ArrowLeft, CheckCheck, MailOpen, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteMessage, setMessageStatus, type AdminMessage } from '../../services/adminService';
import { formatOrderDate } from '../../utils/format';
import { AdminCopyChip, ConfirmDialog } from './adminUi';

interface AdminMessagesProps {
  messages: AdminMessage[];
  selectedMessageId: string | null;
  onSelectMessage: (id: string | null) => void;
  onToast: (message: string) => void;
}

export function AdminMessages({
  messages,
  selectedMessageId,
  onSelectMessage,
  onToast,
}: AdminMessagesProps) {
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selected = selectedMessageId
    ? messages.find((m) => m.id === selectedMessageId) ?? null
    : null;

  const handleToggleStatus = async (msg: AdminMessage) => {
    setBusy(true);
    try {
      const next = msg.status === 'unread' ? 'read' : 'unread';
      await setMessageStatus(msg.id, next);
      onToast(next === 'read' ? 'পড়া হয়েছে মার্ক করা হয়েছে' : 'আনরিড করা হয়েছে');
    } catch {
      onToast('আপডেট করা যায়নি — আবার চেষ্টা করুন');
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

  // Detail View
  if (selected) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onSelectMessage(null)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>সব মেসেজ</span>
        </button>

        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                  {selected.name}
                </h1>
                {selected.type === 'demo' && (
                  <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                    ডেমো
                  </span>
                )}
                {selected.status === 'unread' ? (
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                    অপঠিত
                  </span>
                ) : (
                  <span className="rounded-full border border-white/[0.08] px-2.5 py-0.5 text-[11px] text-[#9AA7B0]">
                    পঠিত
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-[#9AA7B0] tabular-nums">
                {formatOrderDate(selected.createdAt)}
              </p>
              {selected.type === 'demo' && (selected.demoProduct || selected.preferredTime) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px]">
                  {selected.demoProduct && (
                    <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 font-medium text-[#2DD4BF]">
                      প্রোডাক্ট: {selected.demoProduct}
                    </span>
                  )}
                  {selected.preferredTime && (
                    <span className="rounded-full border border-white/[0.1] bg-[#0B0F14] px-2.5 py-0.5 font-medium text-[#F4F1EA]">
                      পছন্দের সময়: {selected.preferredTime}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${selected.phone.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#2DD4BF] tabular-nums hover:border-[#2DD4BF]/50"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{selected.phone}</span>
              </a>
              <AdminCopyChip
                value={selected.phone}
                onCopied={() => onToast('নম্বর কপি হয়েছে')}
              />
            </div>
          </div>

          <div className="mt-5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-4 text-[15px] leading-relaxed whitespace-pre-wrap text-[#F4F1EA]">
            {selected.message || (selected.type === 'demo' ? 'কোনো অতিরিক্ত নোট দেওয়া হয়নি।' : '')}
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleStatus(selected)}
              className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-[14px] font-bold text-[#0B0F14] disabled:opacity-60 sm:w-auto"
            >
              {selected.status === 'unread' ? (
                <>
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  <span>পড়া হয়েছে মার্ক করুন</span>
                </>
              ) : (
                <>
                  <MailOpen className="h-4 w-4" aria-hidden="true" />
                  <span>আনরিড করুন</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmDeleteId(selected.id)}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2 text-[14px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-60 sm:w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>মুছুন</span>
            </button>
          </div>
        </div>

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">মেসেজ</h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          যোগাযোগ ফর্ম ও ফ্রি ডেমো রিকোয়েস্ট থেকে আসা মেসেজ
        </p>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 text-center text-[14px] text-[#9AA7B0]">
          এখনো কোনো মেসেজ আসেনি।
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => {
            const isUnread = msg.status === 'unread';
            return (
              <button
                key={msg.id}
                type="button"
                onClick={() => onSelectMessage(msg.id)}
                className={`block w-full cursor-pointer rounded-[20px] border p-5 text-left transition-colors ${
                  isUnread
                    ? 'border-[#2DD4BF]/40 bg-[#12181F] shadow-[0_0_0_1px_rgba(45,212,191,0.12)] hover:border-[#2DD4BF]/65'
                    : 'border-white/[0.06] bg-[#12181F] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnread && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2DD4BF]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-display text-[15px] font-bold text-[#F4F1EA]">
                      {msg.name}
                    </span>
                    {msg.type === 'demo' && (
                      <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/15 px-2 py-0.5 text-[11px] font-bold text-[#E9A426]">
                        ডেমো
                      </span>
                    )}
                    <span className="text-[13px] text-[#9AA7B0] tabular-nums">{msg.phone}</span>
                  </div>
                  <span className="text-[12px] text-[#9AA7B0] tabular-nums">
                    {formatOrderDate(msg.createdAt)}
                  </span>
                </div>
                {msg.type === 'demo' && (msg.demoProduct || msg.preferredTime) && (
                  <p className="mt-1.5 text-[12.5px] font-medium text-[#2DD4BF]">
                    {[msg.demoProduct, msg.preferredTime].filter(Boolean).join(' • ')}
                  </p>
                )}
                {msg.message && (
                  <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[#9AA7B0]">
                    {msg.message}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
