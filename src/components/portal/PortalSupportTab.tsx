import { ExternalLink, Loader2, MessageSquarePlus, Send, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { sanitizeExternalUrl, WhatsAppIcon } from '../SocialIcons';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import {
  createCustomerSupportTicket,
  markCustomerTicketRead,
  replyCustomerSupportTicket,
} from '../../services/portalService';
import type { Order } from '../../types/order';
import {
  buildSupportWhatsAppUrl,
  sanitizePortalUrl,
  type CustomerProfile,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../types/portal';
import type { Product } from '../../types/product';

interface PortalSupportTabProps {
  uid: string;
  userEmail: string;
  userName: string;
  profile: CustomerProfile | null;
  orders: Order[];
  products: Product[];
  tickets: SupportTicket[];
  onToast: (msg: string) => void;
}

function TicketStatusPill({ status, lang }: { status: SupportTicketStatus; lang: 'bn' | 'en' }) {
  const styles: Record<SupportTicketStatus, string> = {
    open: 'border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]',
    answered: 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-[#2DD4BF]',
    closed: 'border-white/[0.12] bg-white/[0.06] text-[#9AA7B0]',
  };
  const label =
    status === 'open'
      ? lang === 'bn'
        ? 'খোলা'
        : 'Open'
      : status === 'answered'
      ? lang === 'bn'
        ? 'উত্তর পেয়েছেন'
        : 'Answered'
      : lang === 'bn'
      ? 'বন্ধ'
      : 'Closed';

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {label}
    </span>
  );
}

export function PortalSupportTab({
  uid,
  userEmail,
  userName,
  profile,
  orders,
  products,
  tickets,
  onToast,
}: PortalSupportTabProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [productSlug, setProductSlug] = useState('general');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);

  useEffect(() => {
    if (tickets.length > 0 && !tickets.some((t) => t.id === selectedTicketId)) {
      setSelectedTicketId(tickets[0].id);
    }
  }, [tickets, selectedTicketId]);

  const activeTicket = tickets.find((t) => t.id === selectedTicketId) ?? tickets[0] ?? null;

  useEffect(() => {
    if (activeTicket && activeTicket.unreadByCustomer) {
      void markCustomerTicketRead(activeTicket.id, 'customer');
    }
  }, [activeTicket]);

  const productOptions = [
    ...Array.from(
      new Map(
        [
          ...orders.map((o) => ({ slug: o.productSlug || 'general', name: o.productName })),
          ...products.map((p) => ({ slug: p.slug, name: p.name })),
        ].map((item) => [item.slug, item])
      ).values()
    ),
  ];

  const handleCreateTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (creating) return;
    if (!subject.trim()) {
      setFormError(lang === 'bn' ? 'সমস্যার বিষয় লিখুন' : 'Please enter a subject');
      return;
    }

    const chosenProd = productOptions.find((p) => p.slug === productSlug);
    setCreating(true);
    setFormError(null);
    try {
      const id = await createCustomerSupportTicket({
        customerUid: uid,
        customerName: profile?.displayName || userName || 'Customer',
        customerEmail: profile?.email || userEmail,
        customerPhone: profile?.phone || orders[0]?.buyerPhone || '',
        productSlug: productSlug || 'general',
        productName: chosenProd?.name || (lang === 'bn' ? 'সাধারণ সহায়তা' : 'General Support'),
        orderId: orderIdInput.trim() || undefined,
        subject: subject.trim(),
        description: description.trim(),
        screenshotUrl: screenshotUrl.trim() || undefined,
      });
      setModalOpen(false);
      setSubject('');
      setDescription('');
      setScreenshotUrl('');
      setOrderIdInput('');
      setSelectedTicketId(id);
      onToast(lang === 'bn' ? 'সাপোর্ট টিকেট তৈরি হয়েছে' : 'Support ticket created');
    } catch {
      setFormError(
        lang === 'bn'
          ? 'টিকেট পাঠানো যায়নি — আবার চেষ্টা করুন।'
          : 'Could not submit ticket. Please try again.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTicket || sendingReply || !replyText.trim()) return;
    setSendingReply(true);
    try {
      await replyCustomerSupportTicket(
        activeTicket,
        profile?.displayName || userName || 'Customer',
        replyText
      );
      setReplyText('');
      onToast(lang === 'bn' ? 'রিপ্লাই পাঠানো হয়েছে' : 'Reply sent');
    } catch {
      onToast(lang === 'bn' ? 'রিপ্লাই পাঠানো যায়নি' : 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div>
          <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
            {lang === 'bn' ? 'কাস্টমার সাপোর্ট ডেস্ক' : 'Customer Support Desk'}
          </h2>
          <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'প্রোডাক্ট বা সেটআপ সংক্রান্ত যেকোনো সমস্যায় টিকেট খুলুন বা সরাসরি কথা বলুন।'
              : 'Open a support ticket or chat directly via WhatsApp for fast help.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold text-[#0B0F14]"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'নতুন টিকেট' : 'New Ticket'}</span>
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
          <p className="font-display text-[17px] font-bold text-[#F4F1EA]">
            {lang === 'bn' ? 'কোনো সাপোর্ট টিকেট নেই' : 'No support tickets yet'}
          </p>
          <p className="mx-auto mt-1.5 max-w-[420px] text-[13.5px] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'সেটআপ, অ্যাক্সেস বা রিনিউয়াল নিয়ে প্রশ্ন থাকলে উপরে "নতুন টিকেট" বাটনে ক্লিক করুন।'
              : 'Click "New Ticket" above whenever you need setup, access, or billing help.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Ticket List */}
          <div className="space-y-2.5 lg:col-span-5">
            {tickets.map((ticket) => {
              const active = ticket.id === activeTicket?.id;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className={`w-full cursor-pointer rounded-[16px] border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#2DD4BF]/50 bg-[#12181F]'
                      : 'border-white/[0.06] bg-[#12181F]/65 hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#2DD4BF]">
                      {ticket.productName || ticket.productSlug}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {ticket.unreadByCustomer && (
                        <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" aria-label="Unread reply" />
                      )}
                      <TicketStatusPill status={ticket.status} lang={lang} />
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[14.5px] font-semibold text-[#F4F1EA]">
                    {ticket.subject}
                  </p>
                  <p className="mt-1 text-[12px] text-[#9AA7B0]">
                    {ticket.updatedAt
                      ? ticket.updatedAt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')
                      : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Conversation Thread */}
          {activeTicket && (
            <div className="flex flex-col rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-[16.5px] font-bold text-[#F4F1EA]">
                      {activeTicket.subject}
                    </h3>
                    <TicketStatusPill status={activeTicket.status} lang={lang} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
                    {activeTicket.productName}
                    {activeTicket.orderId ? ` · #${activeTicket.orderId}` : ''}
                  </p>
                </div>

                <a
                  href={buildSupportWhatsAppUrl(whatsappBase, {
                    subject: activeTicket.subject,
                    productName: activeTicket.productName,
                    orderId: activeTicket.orderId,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[12.5px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/45"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {activeTicket.screenshotUrl && sanitizePortalUrl(activeTicket.screenshotUrl) && (
                <a
                  href={sanitizePortalUrl(activeTicket.screenshotUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#22D3EE] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{lang === 'bn' ? 'সংযুক্ত স্ক্রিনশট দেখুন' : 'View attached screenshot'}</span>
                </a>
              )}

              <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {activeTicket.messages.length === 0 && activeTicket.description && (
                  <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-3.5 text-[13.5px] text-[#F4F1EA]">
                    {activeTicket.description}
                  </div>
                )}

                {activeTicket.messages.map((msg) => {
                  const isAdminMsg = msg.senderRole === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`rounded-[14px] border p-3.5 ${
                        isAdminMsg
                          ? 'border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.07]'
                          : 'border-white/[0.06] bg-[#0B0F14]/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#9AA7B0]">
                        <span className={isAdminMsg ? 'font-semibold text-[#2DD4BF]' : 'font-semibold text-[#F4F1EA]'}>
                          {isAdminMsg ? 'XADIK Support' : msg.senderName || (lang === 'bn' ? 'আপনি' : 'You')}
                        </span>
                        {msg.createdAtIso && (
                          <span>
                            {new Date(msg.createdAtIso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#F4F1EA]">
                        {msg.message}
                      </p>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={(e) => void handleReplySubmit(e)} className="mt-4 flex gap-2 border-t border-white/[0.06] pt-4">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={lang === 'bn' ? 'আপনার উত্তর লিখুন...' : 'Write a reply...'}
                  className="min-h-[42px] flex-1 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingReply || !replyText.trim()}
                  className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] px-4 text-[13.5px] font-semibold text-[#0B0F14] disabled:opacity-55"
                >
                  {sendingReply ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>{lang === 'bn' ? 'পাঠান' : 'Send'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* New Ticket Popup Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-[520px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 text-[#F4F1EA] shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <h3 className="font-display text-[17px] font-bold">
                {lang === 'bn' ? 'নতুন সাপোর্ট টিকেট' : 'New Support Ticket'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateTicket(e)} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">
                    {lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}
                  </label>
                  <select
                    value={productSlug}
                    onChange={(e) => setProductSlug(e.target.value)}
                    className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[14px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                  >
                    <option value="general">
                      {lang === 'bn' ? 'সাধারণ সাপোর্ট' : 'General Support'}
                    </option>
                    {productOptions.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">
                    {lang === 'bn' ? 'অর্ডার আইডি (ঐচ্ছিক)' : 'Order ID (optional)'}
                  </label>
                  <input
                    type="text"
                    value={orderIdInput}
                    onChange={(e) => setOrderIdInput(e.target.value.toUpperCase())}
                    placeholder="XD-123456"
                    className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 font-mono text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn' ? 'সমস্যার বিষয়' : 'Subject'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: অ্যাক্সেস বা সেটআপ সংক্রান্ত সাহায্য দরকার'
                      : 'e.g. Need help activating my subscription'
                  }
                  className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn' ? 'বিস্তারিত বিবরণ' : 'Description'}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={lang === 'bn' ? 'কী সমস্যা হচ্ছে বিস্তারিত লিখুন...' : 'Describe the issue...'}
                  className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] p-3 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium">
                  {lang === 'bn' ? 'স্ক্রিনশট URL (ঐচ্ছিক)' : 'Screenshot URL (optional)'}
                </label>
                <input
                  type="url"
                  value={screenshotUrl}
                  onChange={(e) => setScreenshotUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>

              {formError && (
                <p className="rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/10 px-3 py-2 text-[12.5px] text-[#FCA5A5]">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={creating}
                className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold text-[#0B0F14] disabled:opacity-60"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{lang === 'bn' ? 'টিকেট পাঠান' : 'Submit Ticket'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
