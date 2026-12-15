import { CheckCircle2, HelpCircle, MessageSquarePlus, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  submitProductQuestion,
  subscribeToAnsweredQuestions,
} from '../services/questionsService';
import type { ProductQuestion } from '../types/question';

interface ProductQaSectionProps {
  productSlug: string;
}

function formatQaDate(date: Date | null, lang: 'bn' | 'en'): string {
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function ProductQaSection({ productSlug }: ProductQaSectionProps) {
  const { lang, t } = useLanguage();

  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  useEffect(() => {
    const unsub = subscribeToAnsweredQuestions(productSlug, (items) => {
      setQuestions(items);
    });
    return () => unsub();
  }, [productSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccessToast('');

    const cleanName = name.trim();
    const cleanQuestion = questionText.trim();

    if (!cleanName) {
      setFormError(t.productQa.errors.nameRequired);
      return;
    }
    if (!cleanQuestion) {
      setFormError(t.productQa.errors.questionRequired);
      return;
    }

    setSubmitting(true);
    try {
      await submitProductQuestion({
        productSlug,
        name: cleanName,
        phone: phone.trim(),
        question: cleanQuestion,
      });
      setName('');
      setPhone('');
      setQuestionText('');
      setSuccessToast(t.productQa.successToast);
    } catch {
      setFormError(t.productQa.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-12 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
              {t.productQa.title}
            </h2>
          </div>
          <p className="mt-1.5 text-[14px] text-[#9AA7B0]">{t.productQa.subtitle}</p>
        </div>
      </div>

      {/* Answered Q&A List or Honest 1-Line Empty State */}
      <div className="mt-6">
        {questions.length === 0 ? (
          <p className="text-[14.5px] text-[#9AA7B0]">{t.productQa.emptyNote}</p>
        ) : (
          <div className="space-y-4">
            {questions.map((item) => (
              <div
                key={item.id}
                className="rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/70 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#9AA7B0]">
                  <span className="font-semibold text-[#F4F1EA]">{item.name}</span>
                  {(item.answeredAt ?? item.createdAt) && (
                    <span>{formatQaDate(item.answeredAt ?? item.createdAt, lang)}</span>
                  )}
                </div>
                <p className="mt-2 text-[15px] font-medium leading-relaxed text-[#F4F1EA]">
                  {item.question}
                </p>

                <div className="mt-3 rounded-[12px] border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] p-3.5">
                  <span className="inline-flex items-center rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                    {t.productQa.answerBadge}
                  </span>
                  <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-[#F4F1EA]/90">
                    {item.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ask a Question Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-7 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/60 p-4 sm:p-6"
        noValidate
      >
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
          <h3 className="font-display text-[16px] font-bold text-[#F4F1EA]">
            {t.productQa.formTitle}
          </h3>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`qa-name-${productSlug}`}
              className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
            >
              {t.productQa.nameLabel} <span className="text-[#F87171]">*</span>
            </label>
            <input
              id={`qa-name-${productSlug}`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.productQa.namePlaceholder}
              maxLength={100}
              required
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/65 focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`qa-phone-${productSlug}`}
              className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
            >
              {t.productQa.phoneLabel}
            </label>
            <input
              id={`qa-phone-${productSlug}`}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.productQa.phonePlaceholder}
              maxLength={40}
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/65 focus:border-[#2DD4BF] focus:outline-none"
            />
            <p className="mt-1 text-[11.5px] text-[#9AA7B0]">{t.productQa.phonePrivateHint}</p>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor={`qa-text-${productSlug}`}
            className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
          >
            {t.productQa.questionLabel} <span className="text-[#F87171]">*</span>
          </label>
          <textarea
            id={`qa-text-${productSlug}`}
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder={t.productQa.questionPlaceholder}
            maxLength={1000}
            required
            className="w-full rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/65 focus:border-[#2DD4BF] focus:outline-none"
          />
        </div>

        {formError && (
          <p className="mt-3 text-[13.5px] font-medium text-[#F87171]" role="alert">
            {formError}
          </p>
        )}

        {successToast && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-[12px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-2.5 text-[13.5px] font-medium text-[#2DD4BF]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successToast}</span>
          </div>
        )}

        <div className="mt-4">
          <button
            type="submit"
            disabled={submitting}
            className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-semibold text-[#0B0F14] transition-opacity duration-200 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? t.productQa.submittingButton : t.productQa.submitButton}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
