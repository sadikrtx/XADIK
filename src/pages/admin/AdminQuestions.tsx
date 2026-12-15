import { CheckCircle2, HelpCircle, Loader2, Phone, Send, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  answerProductQuestion,
  deleteProductQuestion,
  getQuestionPrivatePhone,
} from '../../services/questionsService';
import type { Product } from '../../types/product';
import type { ProductQuestion } from '../../types/question';
import { formatOrderDate, normalizeOrderPhone } from '../../utils/format';
import { adminInputClass, ConfirmDialog } from './adminUi';

interface AdminQuestionsProps {
  questions: ProductQuestion[];
  products: Product[];
  onToast: (message: string) => void;
}

type QuestionFilter = 'pending' | 'answered' | 'all';

function buildPrivateReplyWhatsAppUrl(phone: string, question: ProductQuestion, productName: string): string {
  const digits = normalizeOrderPhone(phone).replace(/\D/g, '');
  if (!digits) return '';
  const intl = digits.startsWith('880')
    ? digits
    : digits.startsWith('0')
      ? `88${digits}`
      : `880${digits}`;
  const text = `আসসালামু আলাইকুম ${question.name}, XADIK স্টোরে "${productName}" সম্পর্কে আপনার প্রশ্নের উত্তর দেওয়া হয়েছে।`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

function QuestionRowCard({
  question,
  productName,
  onAnswerSaved,
  onRequestDelete,
}: {
  question: ProductQuestion;
  productName: string;
  onAnswerSaved: (msg: string) => void;
  onRequestDelete: (q: ProductQuestion) => void;
}) {
  const [answerDraft, setAnswerDraft] = useState(question.answer || '');
  const [saving, setSaving] = useState(false);
  const [privatePhone, setPrivatePhone] = useState<string>('');
  const [loadingPhone, setLoadingPhone] = useState(false);

  useEffect(() => {
    setAnswerDraft(question.answer || '');
  }, [question.id, question.answer]);

  useEffect(() => {
    if (!question.hasPhone) {
      setPrivatePhone('');
      return;
    }
    let active = true;
    setLoadingPhone(true);
    void getQuestionPrivatePhone(question.id)
      .then((ph) => {
        if (active) setPrivatePhone(ph);
      })
      .finally(() => {
        if (active) setLoadingPhone(false);
      });
    return () => {
      active = false;
    };
  }, [question.id, question.hasPhone]);

  const handleSaveAnswer = async () => {
    if (saving || !answerDraft.trim()) return;
    setSaving(true);
    try {
      await answerProductQuestion(question.id, answerDraft);
      onAnswerSaved('উত্তর সেভ ও প্রকাশ করা হয়েছে');
    } catch {
      onAnswerSaved('উত্তর সেভ করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setSaving(false);
    }
  };

  const whatsappReplyUrl = privatePhone
    ? buildPrivateReplyWhatsAppUrl(privatePhone, question, productName)
    : '';

  return (
    <article className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
              {productName}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                question.status === 'answered'
                  ? 'bg-[#2DD4BF] text-[#0B0F14]'
                  : 'border border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]'
              }`}
            >
              {question.status === 'answered' && (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{question.status === 'answered' ? 'উত্তর দেওয়া হয়েছে' : 'অপেক্ষমান'}</span>
            </span>
          </div>

          <p className="mt-2 text-[14px] font-semibold text-[#F4F1EA]">
            {question.name}{' '}
            <span className="font-normal text-[12px] text-[#9AA7B0] tabular-nums">
              · {formatOrderDate(question.createdAt)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRequestDelete(question)}
          aria-label="প্রশ্ন ডিলিট করুন"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#F87171]/30 bg-[#F87171]/10 text-[#F87171] hover:bg-[#F87171]/20"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Customer Question */}
      <div className="mt-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] px-4 py-3 text-[14px] leading-relaxed text-[#F4F1EA]/95">
        {question.question}
      </div>

      {/* Private Phone (Admin-Only Subcollection, never exposed publicly) */}
      {question.hasPhone && (
        <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[12px] text-[#9AA7B0]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0B0F14] px-3 py-1">
            <Phone className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="tabular-nums">
              {loadingPhone ? 'নম্বর লোড হচ্ছে…' : privatePhone || 'ব্যক্তিগত নম্বর পাওয়া যায়নি'}
            </span>
          </span>
          {whatsappReplyUrl && (
            <a
              href={whatsappReplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3 py-1 font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span>WhatsApp-এ জানান</span>
            </a>
          )}
          <span className="text-[11px] text-[#9AA7B0]/70">(শুধু অ্যাডমিনের জন্য দৃশ্যমান)</span>
        </div>
      )}

      {/* Inline Answer Composer */}
      <div className="mt-4 space-y-2.5">
        <label htmlFor={`answer-${question.id}`} className="block text-[12px] font-medium text-[#9AA7B0]">
          আপনার উত্তর (সেভ করলে প্রোডাক্ট পেজে পাবলিক দেখাবে)
        </label>
        <textarea
          id={`answer-${question.id}`}
          rows={3}
          value={answerDraft}
          onChange={(e) => setAnswerDraft(e.target.value)}
          placeholder="স্পষ্ট ও সংক্ষিপ্ত উত্তর লিখুন…"
          className={adminInputClass}
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving || !answerDraft.trim()}
            onClick={() => void handleSaveAnswer()}
            className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] px-5 py-2 text-[13px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{question.status === 'answered' ? 'উত্তর আপডেট করুন' : 'উত্তর সেভ করুন'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function AdminQuestions({ questions, products, onToast }: AdminQuestionsProps) {
  const [filter, setFilter] = useState<QuestionFilter>('pending');
  const [deleteTarget, setDeleteTarget] = useState<ProductQuestion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const productNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      map.set(p.slug, p.name);
    }
    return map;
  }, [products]);

  const pendingCount = questions.filter((q) => q.status === 'pending').length;
  const answeredCount = questions.filter((q) => q.status === 'answered').length;

  const filtered = useMemo(() => {
    if (filter === 'all') return questions;
    return questions.filter((q) => q.status === filter);
  }, [questions, filter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProductQuestion(deleteTarget.id);
      onToast('প্রশ্ন ডিলিট হয়েছে');
      setDeleteTarget(null);
    } catch {
      onToast('ডিলিট করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setDeleting(false);
    }
  };

  const chips: Array<{ id: QuestionFilter; label: string; count: number }> = [
    { id: 'pending', label: 'অপেক্ষমান', count: pendingCount },
    { id: 'answered', label: 'উত্তর দেওয়া হয়েছে', count: answeredCount },
    { id: 'all', label: 'সব', count: questions.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
          প্রোডাক্ট প্রশ্ন ও উত্তর
        </h1>
        <p className="mt-1 text-[14px] text-[#9AA7B0]">
          ভিজিটরদের প্রশ্ন দেখে উত্তর দিন — উত্তর সেভ করলেই প্রোডাক্ট পেজে দেখাবে
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              {chip.count > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-white/[0.08] text-[#F4F1EA]'
                  }`}
                >
                  {chip.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-14 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
            <HelpCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-4 text-[18px] font-bold text-[#F4F1EA]">
            {filter === 'pending' ? 'কোনো অপেক্ষমান প্রশ্ন নেই' : 'কোনো প্রশ্ন পাওয়া যায়নি'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-[#9AA7B0]">
            কেউ কোনো প্রোডাক্ট পেজে প্রশ্ন করলে এখানে সাথে সাথে দেখা যাবে।
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => (
            <QuestionRowCard
              key={q.id}
              question={q}
              productName={productNameMap.get(q.productSlug) ?? q.productSlug}
              onAnswerSaved={onToast}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="প্রশ্নটি ডিলিট করবেন?"
        description="এই প্রশ্ন এবং এর উত্তর (থাকলে) স্থায়ীভাবে মুছে ফেলা হবে।"
        confirmLabel="ডিলিট করুন"
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
