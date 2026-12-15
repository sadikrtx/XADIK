import type { MultiFactorResolver, TotpSecret, User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { auth } from '../../firebase';
import {
  disableAdminTotpFactor,
  finalizeAdminTotpEnrollment,
  getEnrolledTotpFactors,
  getFirebaseAuthErrorCode,
  getLinkedProvidersStatus,
  isMfaUnavailableError,
  linkGoogleToCurrentAdmin,
  mapAdminAuthError,
  probeEmailPasswordEnabled,
  probeTotpMfaAvailable,
  reauthenticateAdminWithGoogle,
  reauthenticateAdminWithPassword,
  resolveAdminMfaSignIn,
  saveOrUpdateAdminPassword,
  startAdminTotpEnrollment,
  type EmailProviderAvailability,
  type MfaAvailability,
} from '../../services/adminAuthService';
import { AdminCopyChip, ToggleSwitch } from './adminUi';

interface AdminSecurityCardProps {
  user: User | null;
  securityRevision: number;
  onSecurityUpdated: () => Promise<void>;
  onToast: (message: string) => void;
}

type ModalKind = 'none' | 'password' | 'tfa-enable' | 'tfa-disable';
type ReauthTargetAction = 'password' | 'tfa-enable' | 'tfa-disable';

const modalInputClass =
  'min-h-[44px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3.5 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 disabled:cursor-not-allowed disabled:opacity-60';

function evaluatePasswordStrength(pw: string): 'weak' | 'medium' | 'strong' {
  if (pw.length < 8) return 'weak';
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^a-zA-Z0-9]/.test(pw)) score += 1;
  if (score >= 3) return 'strong';
  if (score >= 1) return 'medium';
  return 'weak';
}

export function AdminSecurityCard({
  user,
  securityRevision,
  onSecurityUpdated,
  onToast,
}: AdminSecurityCardProps) {
  const { t } = useLanguage();
  const copy = t.adminAuth.securityCard;
  const errCopy = t.adminAuth.errors;

  const activeUser = auth.currentUser ?? user;
  // Re-evaluated cleanly whenever securityRevision bumps
  void securityRevision;
  const { hasGoogle, hasPassword } = getLinkedProvidersStatus(activeUser);
  const enrolledTotpFactors = getEnrolledTotpFactors(activeUser);
  const tfaEnabled = enrolledTotpFactors.length > 0;

  const [emailProviderAvailability, setEmailProviderAvailability] =
    useState<EmailProviderAvailability>('checking');
  const [mfaAvailability, setMfaAvailability] = useState<MfaAvailability>(
    tfaEnabled ? 'available' : 'checking'
  );
  const [linkingGoogle, setLinkingGoogle] = useState(false);

  // Modal state
  const [modalKind, setModalKind] = useState<ModalKind>('none');
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Password modal fields (preserved across recent-login re-authentication)
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Re-authentication sub-state inside modal
  const [reauthAction, setReauthAction] = useState<ReauthTargetAction | null>(null);
  const [reauthPassword, setReauthPassword] = useState('');
  const [showReauthPassword, setShowReauthPassword] = useState(false);
  const [reauthMfaResolver, setReauthMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [reauthMfaCode, setReauthMfaCode] = useState('');

  // TOTP Enrollment state (held strictly in memory during active modal; never persisted)
  const [totpSecret, setTotpSecret] = useState<TotpSecret | null>(null);
  const [totpQrDataUrl, setTotpQrDataUrl] = useState<string | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');

  useEffect(() => {
    let active = true;
    void probeEmailPasswordEnabled().then((res) => {
      if (active) setEmailProviderAvailability(res);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeUser) return;
    if (tfaEnabled) {
      setMfaAvailability('available');
      return;
    }
    let active = true;
    setMfaAvailability('checking');
    void probeTotpMfaAvailable(activeUser).then((res) => {
      if (active) setMfaAvailability(res);
    });
    return () => {
      active = false;
    };
  }, [activeUser, tfaEnabled]);

  useEffect(() => {
    if (modalKind === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modalBusy) {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalKind, modalBusy]);

  const closeModal = () => {
    setModalKind('none');
    setModalBusy(false);
    setModalError(null);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setReauthAction(null);
    setReauthPassword('');
    setShowReauthPassword(false);
    setReauthMfaResolver(null);
    setReauthMfaCode('');
    setTotpSecret(null);
    setTotpQrDataUrl(null);
    setTotpVerifyCode('');
  };

  const openPasswordModal = () => {
    setModalError(null);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setReauthAction(null);
    setReauthPassword('');
    setReauthMfaResolver(null);
    setReauthMfaCode('');
    setModalKind('password');
  };

  const executePasswordSave = async (u: User) => {
    const hadPassword = getLinkedProvidersStatus(u).hasPassword;
    await saveOrUpdateAdminPassword(u, newPassword);
    await onSecurityUpdated();
    setEmailProviderAvailability('available');
    closeModal();
    onToast(hadPassword ? copy.passwordChangedToast : copy.passwordSavedToast);
  };

  const executeStartTotp = async (u: User) => {
    const { secret, qrDataUrl } = await startAdminTotpEnrollment(u);
    setTotpSecret(secret);
    setTotpQrDataUrl(qrDataUrl);
    setTotpVerifyCode('');
    setReauthAction(null);
  };

  const executeDisableTotp = async (u: User) => {
    const factors = getEnrolledTotpFactors(u);
    if (factors.length === 0) {
      closeModal();
      return;
    }
    await disableAdminTotpFactor(u, factors[0]);
    await onSecurityUpdated();
    closeModal();
    onToast(copy.tfaDisabledToast);
  };

  const runAfterReauth = async (u: User, action: ReauthTargetAction) => {
    if (action === 'password') {
      await executePasswordSave(u);
      return;
    }
    if (action === 'tfa-enable') {
      await executeStartTotp(u);
      return;
    }
    await executeDisableTotp(u);
  };

  const handlePasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeUser || modalBusy) return;
    setModalError(null);

    if (newPassword.length < 8) {
      setModalError(copy.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setModalError(copy.passwordsMismatch);
      return;
    }

    setModalBusy(true);
    try {
      await executePasswordSave(activeUser);
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      if (code === 'auth/requires-recent-login') {
        setReauthAction('password');
      } else if (code === 'auth/operation-not-allowed') {
        setEmailProviderAvailability('unavailable');
        setModalError(errCopy.emailProviderDisabled);
      } else {
        setModalError(mapAdminAuthError(error, errCopy));
      }
    } finally {
      setModalBusy(false);
    }
  };

  const handleLinkGoogleClick = async () => {
    if (!activeUser || linkingGoogle) return;
    setLinkingGoogle(true);
    try {
      await linkGoogleToCurrentAdmin(activeUser);
      await onSecurityUpdated();
      onToast(copy.googleLinkedToast);
    } catch (error) {
      onToast(mapAdminAuthError(error, errCopy));
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleTfaToggle = async () => {
    if (!activeUser || modalBusy) return;
    if (tfaEnabled) {
      // Turning OFF: ALWAYS requires fresh re-authentication first
      setModalError(null);
      setReauthPassword('');
      setReauthMfaResolver(null);
      setReauthMfaCode('');
      setReauthAction('tfa-disable');
      setModalKind('tfa-disable');
      return;
    }

    if (mfaAvailability === 'unavailable' || mfaAvailability === 'checking') {
      return;
    }

    setModalError(null);
    setTotpSecret(null);
    setTotpQrDataUrl(null);
    setTotpVerifyCode('');
    setReauthAction(null);
    setReauthPassword('');
    setReauthMfaResolver(null);
    setReauthMfaCode('');
    setModalKind('tfa-enable');
    setModalBusy(true);
    try {
      await executeStartTotp(activeUser);
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      if (code === 'auth/requires-recent-login') {
        setReauthAction('tfa-enable');
      } else if (isMfaUnavailableError(error)) {
        setMfaAvailability('unavailable');
        closeModal();
        onToast(copy.tfaUnavailableNote);
      } else {
        setModalError(mapAdminAuthError(error, errCopy));
      }
    } finally {
      setModalBusy(false);
    }
  };

  const handleReauthGoogle = async () => {
    if (!activeUser || !reauthAction || modalBusy) return;
    setModalBusy(true);
    setModalError(null);
    try {
      const res = await reauthenticateAdminWithGoogle(activeUser);
      if (res.status === 'mfa-required') {
        setReauthMfaResolver(res.resolver);
        return;
      }
      await runAfterReauth(activeUser, reauthAction);
    } catch (error) {
      if (isMfaUnavailableError(error) && reauthAction === 'tfa-enable') {
        setMfaAvailability('unavailable');
        closeModal();
        onToast(copy.tfaUnavailableNote);
      } else {
        setModalError(mapAdminAuthError(error, errCopy));
      }
    } finally {
      setModalBusy(false);
    }
  };

  const handleReauthPasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeUser || !reauthAction || modalBusy) return;
    if (!reauthPassword) {
      setModalError(errCopy.passwordRequired);
      return;
    }
    setModalBusy(true);
    setModalError(null);
    try {
      const res = await reauthenticateAdminWithPassword(activeUser, reauthPassword);
      if (res.status === 'mfa-required') {
        setReauthMfaResolver(res.resolver);
        return;
      }
      await runAfterReauth(activeUser, reauthAction);
    } catch (error) {
      if (isMfaUnavailableError(error) && reauthAction === 'tfa-enable') {
        setMfaAvailability('unavailable');
        closeModal();
        onToast(copy.tfaUnavailableNote);
      } else {
        setModalError(mapAdminAuthError(error, errCopy));
      }
    } finally {
      setModalBusy(false);
    }
  };

  const handleReauthMfaSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reauthMfaResolver || !reauthAction || modalBusy) return;
    const clean = reauthMfaCode.trim();
    if (clean.length !== 6) {
      setModalError(errCopy.mfaCodeRequired);
      return;
    }
    setModalBusy(true);
    setModalError(null);
    try {
      const verifiedUser = await resolveAdminMfaSignIn(reauthMfaResolver, clean);
      setReauthMfaResolver(null);
      setReauthMfaCode('');
      await runAfterReauth(verifiedUser, reauthAction);
    } catch (error) {
      setModalError(mapAdminAuthError(error, errCopy));
    } finally {
      setModalBusy(false);
    }
  };

  const handleTotpConfirmSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeUser || !totpSecret || modalBusy) return;
    const clean = totpVerifyCode.trim();
    if (clean.length !== 6) {
      setModalError(errCopy.mfaCodeRequired);
      return;
    }
    setModalBusy(true);
    setModalError(null);
    try {
      await finalizeAdminTotpEnrollment(activeUser, totpSecret, clean);
      await onSecurityUpdated();
      closeModal();
      onToast(copy.tfaActivatedToast);
    } catch (error) {
      setModalError(mapAdminAuthError(error, errCopy));
    } finally {
      setModalBusy(false);
    }
  };

  const strength = evaluatePasswordStrength(newPassword);
  const strengthLabel =
    strength === 'strong'
      ? copy.strengthStrong
      : strength === 'medium'
        ? copy.strengthMedium
        : copy.strengthWeak;
  const strengthColor =
    strength === 'strong'
      ? 'bg-[#2DD4BF] text-[#2DD4BF]'
      : strength === 'medium'
        ? 'bg-[#E9A426] text-[#E9A426]'
        : 'bg-[#F87171] text-[#F87171]';

  const tfaControlDisabled =
    !tfaEnabled && (mfaAvailability === 'unavailable' || mfaAvailability === 'checking');

  return (
    <>
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">{copy.title}</h2>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">{copy.subtitle}</p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-white/[0.06]">
          {/* Account email */}
          <div className="flex flex-wrap items-center justify-between gap-2 py-3.5 first:pt-1">
            <span className="text-[13px] font-medium text-[#9AA7B0]">{copy.accountLabel}</span>
            <span className="break-all font-mono text-[13px] font-semibold text-[#F4F1EA]">
              {activeUser?.email || '—'}
            </span>
          </div>

          {/* Google linked status */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-semibold text-[#F4F1EA]">{copy.googleLabel}</span>
              <span
                className={`text-[13px] font-semibold ${
                  hasGoogle ? 'text-[#2DD4BF]' : 'text-[#9AA7B0]'
                }`}
              >
                {hasGoogle ? copy.connectedBadge : copy.notConnectedBadge}
              </span>
            </div>

            {!hasGoogle && (
              <button
                type="button"
                disabled={linkingGoogle}
                onClick={() => void handleLinkGoogleClick()}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-60"
              >
                {linkingGoogle && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{linkingGoogle ? copy.linkingGoogleButton : copy.linkGoogleButton}</span>
              </button>
            )}
          </div>

          {/* Password linked/set status */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[14px] font-semibold text-[#F4F1EA]">
                  {copy.passwordLabel}
                </span>
                <span
                  className={`text-[13px] font-semibold ${
                    hasPassword ? 'text-[#2DD4BF]' : 'text-[#9AA7B0]'
                  }`}
                >
                  {hasPassword ? copy.passwordSetBadge : copy.passwordNotSetBadge}
                </span>
              </div>
              {emailProviderAvailability === 'unavailable' && (
                <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-[#E9A426]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.emailProviderDisabledNote}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={openPasswordModal}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <KeyRound className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>{hasPassword ? copy.changePasswordButton : copy.setPasswordButton}</span>
            </button>
          </div>

          {/* Native Firebase TOTP 2FA */}
          <div className="flex flex-col gap-3 py-3.5 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[14px] font-semibold text-[#F4F1EA]">{copy.tfaTitle}</span>
                <span
                  className={`text-[12px] font-semibold ${
                    tfaEnabled ? 'text-[#2DD4BF]' : 'text-[#9AA7B0]'
                  }`}
                >
                  {tfaEnabled ? copy.tfaOnBadge : copy.tfaOffBadge}
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9AA7B0]">{copy.tfaSubtitle}</p>

              {!tfaEnabled && mfaAvailability === 'checking' && (
                <p className="mt-1.5 text-[12px] text-[#9AA7B0]">{copy.tfaCheckingNote}</p>
              )}

              {!tfaEnabled && mfaAvailability === 'unavailable' && (
                <p className="mt-2 flex items-start gap-1.5 rounded-[12px] border border-[#E9A426]/30 bg-[#E9A426]/10 px-3 py-2 text-[12px] leading-relaxed text-[#E9A426]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.tfaUnavailableNote}</span>
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
              <ToggleSwitch
                checked={tfaEnabled}
                disabled={tfaControlDisabled}
                label={copy.tfaTitle}
                onChange={() => void handleTfaToggle()}
              />
              <button
                type="button"
                disabled={tfaControlDisabled}
                onClick={() => void handleTfaToggle()}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {tfaEnabled ? copy.tfaDisableButton : copy.tfaEnableButton}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 border-t border-white/[0.06] pt-3 text-[12px] leading-relaxed text-[#9AA7B0]">
          {copy.sessionReauthNotice}
        </p>
      </section>

      {/* Security Modal (Set/Change Password, Re-authentication, TOTP Setup/Disable) */}
      {modalKind !== 'none' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0F14]/82 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!modalBusy) closeModal();
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-[20px] border border-white/[0.08] bg-[#12181F] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.7)]"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {reauthAction !== null
                  ? reauthMfaResolver
                    ? t.adminAuth.mfaTitle
                    : modalKind === 'tfa-disable'
                      ? copy.tfaDisableTitle
                      : copy.reauthTitle
                  : modalKind === 'password'
                    ? hasPassword
                      ? copy.passwordModalChangeTitle
                      : copy.passwordModalSetTitle
                    : modalKind === 'tfa-enable'
                      ? copy.tfaSetupTitle
                      : copy.tfaDisableTitle}
              </h3>

              <button
                type="button"
                disabled={modalBusy}
                onClick={closeModal}
                aria-label={copy.reauthCancelButton}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] hover:text-[#F4F1EA] disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Step A: Re-authentication MFA verification (when reauth triggered 2FA challenge) */}
            {reauthAction !== null && reauthMfaResolver && (
              <form onSubmit={handleReauthMfaSubmit} className="mt-4 space-y-4">
                <p className="text-[13px] leading-relaxed text-[#9AA7B0]">
                  {t.adminAuth.mfaSubtitle}
                </p>
                <div>
                  <label
                    htmlFor="reauth-mfa-code"
                    className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                  >
                    {t.adminAuth.mfaCodeLabel}
                  </label>
                  <input
                    id="reauth-mfa-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    disabled={modalBusy}
                    value={reauthMfaCode}
                    onChange={(e) => {
                      setReauthMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setModalError(null);
                    }}
                    placeholder="000000"
                    className={`${modalInputClass} text-center font-mono tracking-[0.3em] tabular-nums`}
                  />
                </div>

                {modalError && (
                  <p role="alert" className="text-[13px] text-[#F87171]">
                    {modalError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={modalBusy}
                    onClick={closeModal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.12] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA]"
                  >
                    {copy.reauthCancelButton}
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:opacity-65"
                  >
                    {modalBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{t.adminAuth.mfaVerifyButton}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Step B: Recent-login Re-authentication (Google or Current Password) */}
            {reauthAction !== null && !reauthMfaResolver && (
              <div className="mt-4 space-y-4">
                <p className="text-[13px] leading-relaxed text-[#9AA7B0]">
                  {modalKind === 'tfa-disable' ? copy.tfaDisableSubtitle : copy.reauthSubtitle}
                </p>

                {hasGoogle && (
                  <button
                    type="button"
                    disabled={modalBusy}
                    onClick={() => void handleReauthGoogle()}
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-4 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-65"
                  >
                    {modalBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{copy.reauthGoogleButton}</span>
                  </button>
                )}

                {hasPassword && (
                  <form onSubmit={handleReauthPasswordSubmit} className="space-y-3">
                    <div>
                      <label
                        htmlFor="reauth-current-pw"
                        className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                      >
                        {copy.reauthCurrentPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          id="reauth-current-pw"
                          type={showReauthPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          disabled={modalBusy}
                          value={reauthPassword}
                          onChange={(e) => {
                            setReauthPassword(e.target.value);
                            setModalError(null);
                          }}
                          className={`${modalInputClass} pr-12`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowReauthPassword((p) => !p)}
                          aria-label={
                            showReauthPassword
                              ? t.adminAuth.hidePasswordAria
                              : t.adminAuth.showPasswordAria
                          }
                          className="absolute top-1/2 right-1 inline-flex h-[42px] w-[42px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] hover:text-[#F4F1EA]"
                        >
                          {showReauthPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={modalBusy}
                      className={`inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-bold disabled:opacity-65 ${
                        modalKind === 'tfa-disable'
                          ? 'bg-[#F87171] text-[#0B0F14]'
                          : 'bg-gradient-accent text-[#0B0F14]'
                      }`}
                    >
                      {modalBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>
                        {modalKind === 'tfa-disable'
                          ? copy.tfaDisableConfirmButton
                          : copy.reauthCurrentPasswordButton}
                      </span>
                    </button>
                  </form>
                )}

                {modalError && (
                  <p role="alert" className="text-[13px] text-[#F87171]">
                    {modalError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={modalBusy}
                  onClick={closeModal}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.12] px-4 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
                >
                  {copy.reauthCancelButton}
                </button>
              </div>
            )}

            {/* Step C: Set / Change Password form */}
            {modalKind === 'password' && reauthAction === null && (
              <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="admin-new-pw"
                    className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                  >
                    {copy.newPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-new-pw"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      disabled={modalBusy}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setModalError(null);
                      }}
                      className={`${modalInputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      aria-label={
                        showNewPassword
                          ? t.adminAuth.hidePasswordAria
                          : t.adminAuth.showPasswordAria
                      }
                      className="absolute top-1/2 right-1 inline-flex h-[42px] w-[42px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] hover:text-[#F4F1EA]"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {newPassword.length > 0 ? (
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className={`h-full transition-all duration-200 ${strengthColor.split(' ')[0]} ${
                            strength === 'strong'
                              ? 'w-full'
                              : strength === 'medium'
                                ? 'w-2/3'
                                : 'w-1/3'
                          }`}
                        />
                      </div>
                      <span className={`text-[12px] font-semibold ${strengthColor.split(' ')[1]}`}>
                        {strengthLabel}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[12px] text-[#9AA7B0]">{copy.minLengthHint}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-confirm-pw"
                    className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                  >
                    {copy.confirmPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-confirm-pw"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      disabled={modalBusy}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setModalError(null);
                      }}
                      className={`${modalInputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={
                        showConfirmPassword
                          ? t.adminAuth.hidePasswordAria
                          : t.adminAuth.showPasswordAria
                      }
                      className="absolute top-1/2 right-1 inline-flex h-[42px] w-[42px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] hover:text-[#F4F1EA]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {modalError && (
                  <p role="alert" className="text-[13px] text-[#F87171]">
                    {modalError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={modalBusy}
                    onClick={closeModal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.12] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA]"
                  >
                    {copy.reauthCancelButton}
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:opacity-65"
                  >
                    {modalBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{modalBusy ? copy.savingPasswordButton : copy.savePasswordButton}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Step D: Native TOTP Enrollment Setup */}
            {modalKind === 'tfa-enable' && reauthAction === null && (
              <div className="mt-4 space-y-4">
                {!totpSecret || !totpQrDataUrl ? (
                  <div className="flex flex-col items-center gap-3 py-6 text-center">
                    {modalBusy ? (
                      <>
                        <Loader2
                          className="h-6 w-6 animate-spin text-[#2DD4BF]"
                          aria-hidden="true"
                        />
                        <p className="text-[13px] text-[#9AA7B0]">{copy.tfaCheckingNote}</p>
                      </>
                    ) : (
                      <>
                        <ShieldOff className="h-7 w-7 text-[#F87171]" aria-hidden="true" />
                        {modalError && (
                          <p role="alert" className="text-[13px] text-[#F87171]">
                            {modalError}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleTotpConfirmSubmit} className="space-y-4">
                    <p className="text-[13px] leading-relaxed text-[#9AA7B0]">
                      {copy.tfaSetupSubtitle}
                    </p>

                    <div className="flex justify-center">
                      <div className="inline-block rounded-[16px] bg-[#F4F1EA] p-3">
                        <img
                          src={totpQrDataUrl}
                          alt="2FA Authenticator QR Code"
                          className="h-[180px] w-[180px]"
                        />
                      </div>
                    </div>

                    <div className="rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] text-[#9AA7B0]">{copy.tfaSecretLabel}</span>
                        <AdminCopyChip
                          value={totpSecret.secretKey}
                          label={copy.copySecretButton}
                          onCopied={() => onToast(copy.secretCopiedToast)}
                        />
                      </div>
                      <p className="mt-1.5 break-all font-mono text-[13px] font-semibold tracking-wider text-[#2DD4BF]">
                        {totpSecret.secretKey}
                      </p>
                    </div>

                    <div>
                      <p className="mb-2 text-[13px] text-[#9AA7B0]">{copy.tfaScanHint}</p>
                      <label
                        htmlFor="tfa-setup-code"
                        className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                      >
                        {copy.tfaConfirmLabel}
                      </label>
                      <input
                        id="tfa-setup-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        disabled={modalBusy}
                        value={totpVerifyCode}
                        onChange={(e) => {
                          setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                          setModalError(null);
                        }}
                        placeholder="000000"
                        className={`${modalInputClass} text-center font-mono tracking-[0.3em] tabular-nums`}
                      />
                    </div>

                    {modalError && (
                      <p role="alert" className="text-[13px] text-[#F87171]">
                        {modalError}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={modalBusy}
                        onClick={closeModal}
                        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.12] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA]"
                      >
                        {copy.reauthCancelButton}
                      </button>
                      <button
                        type="submit"
                        disabled={modalBusy}
                        className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:opacity-65"
                      >
                        {modalBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>{copy.tfaActivatingButton}</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{copy.tfaActivateButton}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
