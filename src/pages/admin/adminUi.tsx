import { AlertTriangle, Check, ChevronDown, Copy, RotateCcw, Save, X } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import type { OrderStatus } from '../../types/order';

export type AdminTabId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'licenses'
  | 'customers'
  | 'coupons'
  | 'campaigns'
  | 'analytics'
  | 'projects'
  | 'blog'
  | 'questions'
  | 'media'
  | 'reviews'
  | 'messages'
  | 'alerts'
  | 'status'
  | 'proof-wall'
  | 'updates'
  | 'story'
  | 'landing-pages'
  | 'audit-log'
  | 'site-settings'
  | 'payverify-settings';

export type AdminToastPayload =
  | string
  | {
      message: string;
      variant?: 'success' | 'error';
      undoLabel?: string;
      onUndo?: () => void;
    };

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
  if (status === 'refunded') {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E9A426]/50 bg-[#E9A426]/14 px-2.5 py-1 text-[11px] font-semibold leading-none text-[#E9A426]">
        রিফান্ডেড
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
        checked ? 'border-[#2DD4BF] bg-[#2DD4BF]' : 'border-white/[0.14] bg-[#0B0F14]'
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0F14]/80 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!busy) onCancel();
      }}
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
            disabled={busy}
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

interface AdminEmptyStateProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: AdminEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-white/[0.06] bg-[#12181F]/65 px-5 py-8 text-center">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0]">
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 font-display text-[15px] font-bold text-[#F4F1EA]">{title}</p>
      {description && (
        <p className="mt-1 max-w-[380px] text-[13px] leading-relaxed text-[#9AA7B0]">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[12px] bg-gradient-accent px-4 py-2 text-[13px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface AdminModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: ReactNode;
}

export function AdminModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-[560px]',
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[95] flex items-end justify-center bg-[#0B0F14]/82 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-[22px] border border-white/[0.08] bg-[#12181F] shadow-[0_28px_80px_rgba(0,0,0,0.72)] sm:rounded-[20px]`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-[#9AA7B0]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="admin-no-scrollbar flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

interface AdminCollapsibleProps {
  title: string;
  subtitle?: string;
  badge?: string;
  storageKey?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (next: boolean) => void;
  children: ReactNode;
}

export function AdminCollapsible({
  title,
  subtitle,
  badge,
  storageKey,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  children,
}: AdminCollapsibleProps) {
  const [internalOpen, setInternalOpen] = useState<boolean>(() => {
    if (!storageKey) return defaultOpen;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // Ignore storage errors
    }
    return defaultOpen;
  });

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    if (storageKey) {
      try {
        window.sessionStorage.setItem(storageKey, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
    onToggle?.(next);
  };

  return (
    <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F]">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.02] sm:px-5"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[15px] font-bold text-[#F4F1EA]">{title}</span>
            {badge && (
              <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2 py-0.5 text-[11px] font-medium text-[#9AA7B0] tabular-nums">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-[12px] text-[#9AA7B0]">{subtitle}</p>}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9AA7B0] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#2DD4BF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="border-t border-white/[0.06] px-4 pt-4 pb-5 sm:px-5">{children}</div>
      )}
    </div>
  );
}

interface SettingsAccordionProps {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function SettingsAccordion({
  icon: Icon,
  title,
  subtitle,
  badge,
  open,
  onToggle,
  children,
}: SettingsAccordionProps) {
  return (
    <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
      >
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">{title}</h2>
              {badge && (
                <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0] tabular-nums">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="mt-0.5 text-[12px] text-[#9AA7B0]">{subtitle}</p>}
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9AA7B0] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#2DD4BF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && <div className="border-t border-white/[0.06] px-5 pt-4 pb-5">{children}</div>}
    </section>
  );
}

interface AdminDirtyBarProps {
  dirty: boolean;
  saving?: boolean;
  disabled?: boolean;
  disabledHint?: string;
  submitLabel?: string;
  onReset?: () => void;
  onSubmit?: () => void;
  isFormSubmit?: boolean;
}

export function AdminDirtyBar({
  dirty,
  saving = false,
  disabled = false,
  disabledHint,
  submitLabel = 'পরিবর্তন সংরক্ষণ করুন',
  onReset,
  onSubmit,
  isFormSubmit = true,
}: AdminDirtyBarProps) {
  if (!dirty) return null;

  return (
    <div className="admin-print-hidden sticky bottom-[72px] z-30 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#2DD4BF]/35 bg-[#0D1218]/95 px-4 py-3 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-md min-[900px]:bottom-4">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#F4F1EA]">অসংরক্ষিত পরিবর্তন আছে</p>
        {disabled && disabledHint ? (
          <p className="mt-0.5 text-[12px] text-[#E9A426]">{disabledHint}</p>
        ) : (
          <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
            সংরক্ষণ না করলে পরিবর্তন হারিয়ে যেতে পারে
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onReset && (
          <button
            type="button"
            disabled={saving}
            onClick={onReset}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-transparent px-3.5 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>রিসেট</span>
          </button>
        )}
        <button
          type={isFormSubmit ? 'submit' : 'button'}
          disabled={saving || disabled}
          onClick={isFormSubmit ? undefined : onSubmit}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] bg-gradient-accent px-4 py-2 text-[13px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : submitLabel}</span>
        </button>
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

export function AdminToast({
  toast,
  onDismiss,
}: {
  toast: {
    message: string;
    variant?: 'success' | 'error';
    undoLabel?: string;
    onUndo?: () => void;
  } | null;
  onDismiss?: () => void;
}) {
  if (!toast) return null;
  const isError = toast.variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`admin-print-hidden fixed bottom-[76px] left-1/2 z-[110] flex w-[min(calc(100vw-32px),420px)] -translate-x-1/2 items-center justify-between gap-3 rounded-[16px] border bg-[#12181F] px-4 py-3 text-[13px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.6)] min-[900px]:right-6 min-[900px]:bottom-6 min-[900px]:left-auto min-[900px]:w-auto min-[900px]:max-w-[440px] min-[900px]:translate-x-0 ${
        isError ? 'border-[#F87171]/45' : 'border-[rgba(45,212,191,0.35)]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
            isError
              ? 'bg-[#F87171]/16 text-[#F87171]'
              : 'bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]'
          }`}
        >
          {isError ? (
            <AlertTriangle className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          )}
        </span>
        <span>{toast.message}</span>
      </div>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.();
            onDismiss?.();
          }}
          className="shrink-0 cursor-pointer rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-2.5 py-1 text-[12px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
        >
          {toast.undoLabel || 'আনডু'}
        </button>
      )}
    </div>
  );
}

export const adminInputClass =
  'min-h-[44px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3.5 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[14px]';

export const adminLabelClass = 'mb-1.5 block text-[13px] font-medium text-[#F4F1EA]';
