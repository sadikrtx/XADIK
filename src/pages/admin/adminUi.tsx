import { AlertTriangle, Check, Copy, X } from 'lucide-react';
import type { OrderStatus } from '../../types/order';

export type AdminTabId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'customers'
  | 'coupons'
  | 'analytics'
  | 'projects'
  | 'blog'
  | 'questions'
  | 'media'
  | 'reviews'
  | 'messages'
  | 'alerts'
  | 'site-settings'
  | 'payverify-settings';

export async function copyAdminText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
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

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  if (status === 'delivered') {
    return (
      <span className="inline-flex items-center rounded-full bg-[#2DD4BF] px-2.5 py-1 text-[11px] font-bold leading-none text-[#0B0F14]">
        ডেলিভার্ড
      </span>
    );
  }
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center rounded-full border border-[#2DD4BF] bg-[#2DD4BF]/10 px-2.5 py-1 text-[11px] font-semibold leading-none text-[#2DD4BF]">
        পেইড (প্রসেসিং)
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center rounded-full border border-[#F87171]/40 bg-[#F87171]/12 px-2.5 py-1 text-[11px] font-semibold leading-none text-[#F87171]">
        ফেইলড
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-2.5 py-1 text-[11px] font-semibold leading-none text-[#E9A426]">
      পেন্ডিং
    </span>
  );
}

export function DeliveryTypeLabel({ type }: { type: string }) {
  const labels: Record<string, string> = {
    download: 'ডাউনলোড',
    license: 'লাইসেন্স কী',
    account: 'অ্যাকাউন্ট',
    manual: 'ম্যানুয়াল',
  };
  return (
    <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#9AA7B0]">
      {labels[type] ?? type}
    </span>
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export function ToggleSwitch({ checked, onChange, disabled = false, label }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? 'border-[#2DD4BF] bg-[#2DD4BF]'
          : 'border-white/[0.14] bg-[#0B0F14]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full transition-transform duration-200 ${
          checked ? 'translate-x-5 bg-[#0B0F14]' : 'translate-x-1 bg-[#9AA7B0]'
        }`}
      />
    </button>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'বাতিল',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0F14]/80 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                danger
                  ? 'bg-[#F87171]/15 text-[#F87171]'
                  : 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="font-display text-[17px] font-bold text-[#F4F1EA]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-[14px] leading-relaxed text-[#9AA7B0]">{description}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.12] bg-transparent px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] hover:border-white/[0.25] disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-[14px] px-5 py-2 text-[14px] font-bold transition-opacity disabled:opacity-60 ${
              danger
                ? 'bg-[#F87171] text-[#0B0F14] hover:opacity-90'
                : 'bg-gradient-accent text-[#0B0F14] hover:opacity-95'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminCopyChip({
  value,
  onCopied,
  label = 'কপি',
}: {
  value: string;
  onCopied: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyAdminText(value)) {
          onCopied();
        }
      }}
      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-2.5 py-1 text-[12px] font-medium text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
    >
      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function AdminToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[76px] left-1/2 z-[110] flex w-[min(calc(100vw-32px),340px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F] px-4 py-3 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.6)] min-[900px]:right-6 min-[900px]:bottom-6 min-[900px]:left-auto min-[900px]:w-auto min-[900px]:translate-x-0"
    >
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]">
        <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span>{message}</span>
    </div>
  );
}

export const adminInputClass =
  'min-h-[44px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3.5 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[14px]';

export const adminLabelClass = 'mb-1.5 block text-[13px] font-medium text-[#F4F1EA]';
