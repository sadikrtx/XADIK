import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check, Clock, Copy, ExternalLink, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  claimSessionTrxId,
  fetchSessionStatus,
  getHostedPayUrl,
} from '../services/payverifyApi';
import {
  getPaymentMethodLabel,
  type PaymentMethod,
  type PayVerifySession,
} from '../types/order';
import { formatCountdown, formatPaisaAsTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const POLL_INTERVAL_MS = 5000;

export type PanelStatus = 'pending' | 'confirming' | 'expired' | 'failed';

interface EmbeddedPaymentPanelProps {
  orderId: string;
  session: PayVerifySession;
  payBaseUrl: string;
  payWebUrl: string;
  onPaymentConfirmed: (info: { method: PaymentMethod; trxId: string }) => Promise<void>;
  onPayAgain: () => Promise<void>;
  isRetryingSession: boolean;
  onCopied: () => void;
}

function getRemainingSeconds(expiresAt: string): number {
  if (!expiresAt) return 0;
  const targetMs = new Date(expiresAt).getTime();
  if (Number.isNaN(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
}

async function copyTextSafe(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to temporary textarea below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function EmbeddedPaymentPanel({
  orderId,
  session,
  payBaseUrl,
  payWebUrl,
  onPaymentConfirmed,
  onPayAgain,
  isRetryingSession,
  onCopied,
}: EmbeddedPaymentPanelProps) {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const [panelStatus, setPanelStatus] = useState<PanelStatus>('pending');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getRemainingSeconds(session.expiresAt)
  );
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [trxIdInput, setTrxIdInput] = useState('');
  const [trxClaimState, setTrxClaimState] = useState<'idle' | 'submitting' | 'claimed' | 'error'>(
    'idle'
  );
  const [justCopiedNumber, setJustCopiedNumber] = useState(false);

  const confirmedOnceRef = useRef(false);
  const onPaymentConfirmedRef = useRef(onPaymentConfirmed);
  onPaymentConfirmedRef.current = onPaymentConfirmed;

  const methodLabel = getPaymentMethodLabel(session.method);
  const hostedPayUrl = getHostedPayUrl(payWebUrl, session.sessionId);

  // Reset panel state whenever a fresh sessionId is provided (e.g., Pay Again)
  useEffect(() => {
    confirmedOnceRef.current = false;
    setConsecutiveErrors(0);
    setTrxIdInput('');
    setTrxClaimState('idle');

    const initialRemaining = getRemainingSeconds(session.expiresAt);
    setRemainingSeconds(initialRemaining);
    if (session.expiresAt && initialRemaining <= 0) {
      setPanelStatus('expired');
    } else {
      setPanelStatus('pending');
    }
  }, [session.sessionId, session.expiresAt]);

  // Live 1-second countdown to expiresAt; at 0 treat as expired
  useEffect(() => {
    if (panelStatus !== 'pending' || !session.expiresAt) return;

    const tick = () => {
      const next = getRemainingSeconds(session.expiresAt);
      setRemainingSeconds(next);
      if (next <= 0) {
        setPanelStatus('expired');
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [panelStatus, session.expiresAt]);

  // Poll GET {payBaseUrl}/session/{sessionId}/status immediately & every 5s
  useEffect(() => {
    if (panelStatus !== 'pending') return;

    let cancelled = false;
    let timeoutId: number | null = null;
    let activeController: AbortController | null = null;

    const runPoll = async () => {
      if (cancelled) return;

      activeController = new AbortController();
      try {
        const result = await fetchSessionStatus(
          payBaseUrl,
          session.sessionId,
          activeController.signal
        );

        if (cancelled) return;
        setConsecutiveErrors(0);

        if (result.status === 'paid' || result.status === 'confirmed') {
          if (!confirmedOnceRef.current) {
            confirmedOnceRef.current = true;
            setPanelStatus('confirming');
            await onPaymentConfirmedRef.current({
              method: session.method,
              trxId: result.trxId?.trim() || trxIdInput.trim(),
            });
          }
          return;
        }

        if (result.status === 'expired') {
          setPanelStatus('expired');
          return;
        }

        if (result.status === 'failed') {
          setPanelStatus('failed');
          return;
        }
      } catch (error) {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setConsecutiveErrors((prev) => prev + 1);
      }

      if (!cancelled) {
        timeoutId = window.setTimeout(() => {
          void runPoll();
        }, POLL_INTERVAL_MS);
      }
    };

    void runPoll();

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      if (activeController) {
        activeController.abort();
      }
    };
  }, [panelStatus, payBaseUrl, session.sessionId, session.method]);

  const handleCopyNumber = async () => {
    const ok = await copyTextSafe(session.number);
    if (ok) {
      setJustCopiedNumber(true);
      onCopied();
      window.setTimeout(() => setJustCopiedNumber(false), 1800);
    }
  };

  const handleTrxSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTrx = trxIdInput.trim();
    if (!cleanTrx || trxClaimState === 'submitting') return;

    setTrxClaimState('submitting');
    try {
      const ok = await claimSessionTrxId(payBaseUrl, session.sessionId, cleanTrx);
      // A claim NEVER confirms payment by itself — status polling continues unchanged
      setTrxClaimState(ok ? 'claimed' : 'error');
    } catch {
      setTrxClaimState('error');
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE_CURVE }}
      className="space-y-4"
    >
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-7">
        {/* Title + Order Reference */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[20px] font-bold leading-snug text-[#F4F1EA]">
            {t.checkout.panel.titleTemplate.replace('{method}', methodLabel)}
          </h2>
          <span className="text-[13px] font-medium text-[#9AA7B0] tabular-nums">
            {t.checkout.panel.orderRefLabel}:{' '}
            <span className="font-semibold text-[#F4F1EA]">{orderId}</span>
          </span>
        </div>

        {/* Pay-to Number Block */}
        <div className="mt-6 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4">
          <p className="text-[13px] font-medium text-[#9AA7B0]">
            {t.checkout.panel.sendMoneyLabel}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="font-display text-[22px] font-extrabold tracking-tight text-[#F4F1EA] tabular-nums sm:text-[26px]">
              {session.number}
            </span>
            <button
              type="button"
              onClick={handleCopyNumber}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#12181F] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {justCopiedNumber ? (
                <Check className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{t.checkout.panel.copyButton}</span>
            </button>
          </div>
        </div>

        {/* Payable Amount Block */}
        <div className="mt-4 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[14px] font-medium text-[#9AA7B0]">
              {t.checkout.panel.amountLabel}
            </span>
            <span className="font-display text-[24px] font-extrabold text-[#E9A426] tabular-nums">
              {formatPaisaAsTaka(session.payablePaisa)}
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#9AA7B0]">
            {t.checkout.panel.amountNote}
          </p>
        </div>

        {/* Numbered Steps */}
        <ol className="mt-6 space-y-2.5 text-[14px] leading-relaxed text-[#9AA7B0]">
          <li className="flex items-start gap-2.5">
            <span className="font-display mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[12px] font-bold text-[#F4F1EA] tabular-nums">
              1
            </span>
            <span>{t.checkout.panel.step1Template.replace('{method}', methodLabel)}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-display mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[12px] font-bold text-[#F4F1EA] tabular-nums">
              2
            </span>
            <span>{t.checkout.panel.step2}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-display mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[12px] font-bold text-[#F4F1EA] tabular-nums">
              3
            </span>
            <span>{t.checkout.panel.step3}</span>
          </li>
        </ol>

        {/* Optional TrxID Claim Row */}
        {panelStatus === 'pending' && (
          <form onSubmit={handleTrxSubmit} className="mt-6">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={trxIdInput}
                onChange={(e) => {
                  setTrxIdInput(e.target.value);
                  if (trxClaimState !== 'idle') setTrxClaimState('idle');
                }}
                placeholder={t.checkout.panel.trxPlaceholder}
                maxLength={100}
                aria-label="TrxID"
                className="min-h-[44px] w-full flex-1 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px]"
              />
              <button
                type="submit"
                disabled={!trxIdInput.trim() || trxClaimState === 'submitting'}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {trxClaimState === 'submitting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.checkout.panel.trxSubmittingButton}</span>
                  </>
                ) : (
                  <span>{t.checkout.panel.trxSubmitButton}</span>
                )}
              </button>
            </div>
            {trxClaimState === 'claimed' && (
              <p role="status" className="mt-2 text-[13px] font-medium text-[#2DD4BF]">
                {t.checkout.panel.trxReceivedNote}
              </p>
            )}
            {trxClaimState === 'error' && (
              <p role="status" className="mt-2 text-[13px] text-[#9AA7B0]">
                {t.checkout.panel.trxErrorNote}
              </p>
            )}
          </form>
        )}

        {/* Live Status Area */}
        <div className="mt-6 border-t border-white/[0.06] pt-5">
          {panelStatus === 'pending' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.06] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#2DD4BF]"
                  />
                  <span className="text-[14px] font-medium text-[#F4F1EA]">
                    {t.checkout.panel.waitingStatus}
                  </span>
                </div>
                {session.expiresAt && (
                  <div className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-[#2DD4BF] tabular-nums">
                    <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{formatCountdown(remainingSeconds)}</span>
                  </div>
                )}
              </div>

              {consecutiveErrors >= 3 && (
                <p role="status" className="text-[13px] text-[#9AA7B0]">
                  {t.checkout.panel.pollTroubleNote}
                </p>
              )}
            </div>
          )}

          {panelStatus === 'confirming' && (
            <div className="flex items-center gap-3 rounded-[14px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-3.5 text-[14px] font-medium text-[#2DD4BF]">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              <span>{t.checkout.panel.confirmingStatus}</span>
            </div>
          )}

          {panelStatus === 'expired' && (
            <div className="space-y-4 rounded-[14px] border border-[#E9A426]/30 bg-[#E9A426]/10 p-4">
              <div className="flex items-center gap-2.5 text-[15px] font-semibold text-[#E9A426]">
                <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.checkout.panel.expiredNote}</span>
              </div>
              <button
                type="button"
                onClick={() => void onPayAgain()}
                disabled={isRetryingSession}
                className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[14px] px-5 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-75"
              >
                {isRetryingSession ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.checkout.panel.creatingNewSession}</span>
                  </>
                ) : (
                  <span>{t.checkout.panel.payAgainButton}</span>
                )}
              </button>
            </div>
          )}

          {panelStatus === 'failed' && (
            <div className="space-y-4 rounded-[14px] border border-[#F87171]/30 bg-[#F87171]/10 p-4">
              <div className="flex items-center gap-2.5 text-[15px] font-semibold text-[#F87171]">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.checkout.panel.failedNote}</span>
              </div>
              <button
                type="button"
                onClick={() => void onPayAgain()}
                disabled={isRetryingSession}
                className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[14px] px-5 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-75"
              >
                {isRetryingSession ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.checkout.panel.creatingNewSession}</span>
                  </>
                ) : (
                  <span>{t.checkout.panel.payAgainButton}</span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quiet Hosted Payment Fallback Link */}
      {hostedPayUrl && (
        <div className="text-center">
          <a
            href={hostedPayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-[13px] text-[#9AA7B0] underline decoration-white/25 underline-offset-4 transition-colors duration-200 hover:text-[#2DD4BF] hover:decoration-[#2DD4BF]"
          >
            <span>{t.checkout.panel.openHostedLink}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </motion.div>
  );
}
