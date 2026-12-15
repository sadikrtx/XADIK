import {
  EmailAuthProvider,
  fetchSignInMethodsForEmail,
  getMultiFactorResolver,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  multiFactor,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  TotpMultiFactorGenerator,
  updatePassword,
  type AuthCredential,
  type MultiFactorError,
  type MultiFactorInfo,
  type MultiFactorResolver,
  type TotpSecret,
  type User,
} from 'firebase/auth';
import QRCode from 'qrcode';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth } from '../firebase';
import type { TranslationDictionary } from '../i18n/translations';

export type AdminSignInOutcome =
  | { status: 'signed-in'; user: User }
  | { status: 'mfa-required'; resolver: MultiFactorResolver; pendingCredential?: AuthCredential }
  | {
      status: 'link-required';
      email: string;
      existingMethods: string[];
      pendingCredential: AuthCredential;
    };

export type MfaAvailability = 'checking' | 'available' | 'unavailable' | 'unknown';
export type EmailProviderAvailability = 'checking' | 'available' | 'unavailable' | 'unknown';

export function getFirebaseAuthErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return '';
}

export function getFirebaseAuthErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '';
}

export function isMfaUnavailableError(error: unknown): boolean {
  const code = getFirebaseAuthErrorCode(error);
  const msg = getFirebaseAuthErrorMessage(error).toLowerCase();
  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/unsupported-first-factor' ||
    code === 'auth/unverified-email' ||
    code === 'auth/admin-restricted-operation'
  ) {
    return true;
  }
  return (
    msg.includes('operation_not_allowed') ||
    msg.includes('totp mfa is not enabled') ||
    msg.includes('mfa is not enabled') ||
    msg.includes('identity platform') ||
    msg.includes('unsupported_mfa')
  );
}

export function mapAdminAuthError(
  error: unknown,
  copy: TranslationDictionary['adminAuth']['errors']
): string {
  const code = getFirebaseAuthErrorCode(error);
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return copy.wrongCredential;
    case 'auth/invalid-email':
      return copy.emailInvalid;
    case 'auth/too-many-requests':
      return copy.tooManyRequests;
    case 'auth/network-request-failed':
      return copy.networkError;
    case 'auth/operation-not-allowed':
      return copy.emailProviderDisabled;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return copy.popupClosed;
    case 'auth/popup-blocked':
      return copy.popupBlocked;
    case 'auth/invalid-verification-code':
    case 'auth/code-expired':
    case 'auth/missing-verification-code':
      return copy.mfaInvalidCode;
    default:
      return copy.genericLoginFailed;
  }
}

export function getLinkedProvidersStatus(user: User | null): {
  hasGoogle: boolean;
  hasPassword: boolean;
} {
  const providers = user?.providerData ?? [];
  return {
    hasGoogle: providers.some((p) => p.providerId === 'google.com'),
    hasPassword: providers.some((p) => p.providerId === 'password'),
  };
}

export function getEnrolledTotpFactors(user: User | null): MultiFactorInfo[] {
  if (!user) return [];
  try {
    return multiFactor(user).enrolledFactors.filter(
      (f) => f.factorId === TotpMultiFactorGenerator.FACTOR_ID
    );
  } catch {
    return [];
  }
}

export function hasEnrolledTotp(user: User | null): boolean {
  return getEnrolledTotpFactors(user).length > 0;
}

export async function signInWithEmailAdmin(
  email: string,
  password: string
): Promise<AdminSignInOutcome> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { status: 'signed-in', user: cred.user };
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    if (code === 'auth/multi-factor-auth-required') {
      const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
      return { status: 'mfa-required', resolver };
    }
    throw error;
  }
}

export async function signInWithGoogleAdminOutcome(): Promise<AdminSignInOutcome> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    return { status: 'signed-in', user: cred.user };
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    if (code === 'auth/multi-factor-auth-required') {
      const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
      return { status: 'mfa-required', resolver };
    }
    if (code === 'auth/account-exists-with-different-credential') {
      const pendingCredential = GoogleAuthProvider.credentialFromError(error as never);
      const rawEmail =
        error &&
        typeof error === 'object' &&
        'customData' in error &&
        error.customData &&
        typeof error.customData === 'object' &&
        'email' in error.customData &&
        typeof error.customData.email === 'string'
          ? error.customData.email
          : '';
      const existingMethods = rawEmail
        ? await fetchSignInMethodsForEmail(auth, rawEmail).catch(() => [])
        : [];
      if (rawEmail && pendingCredential) {
        return {
          status: 'link-required',
          email: rawEmail,
          existingMethods,
          pendingCredential,
        };
      }
    }
    throw error;
  }
}

export async function completeGoogleLinkWithPassword(
  email: string,
  password: string,
  pendingCredential: AuthCredential
): Promise<AdminSignInOutcome> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    try {
      await linkWithCredential(cred.user, pendingCredential);
    } catch (linkError) {
      if (getFirebaseAuthErrorCode(linkError) !== 'auth/provider-already-linked') {
        throw linkError;
      }
    }
    await cred.user.reload();
    return { status: 'signed-in', user: cred.user };
  } catch (error) {
    if (getFirebaseAuthErrorCode(error) === 'auth/multi-factor-auth-required') {
      const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
      return { status: 'mfa-required', resolver, pendingCredential };
    }
    throw error;
  }
}

export async function resolveAdminMfaSignIn(
  resolver: MultiFactorResolver,
  otpCode: string,
  pendingCredential?: AuthCredential
): Promise<User> {
  const hint =
    resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID) ??
    resolver.hints[0];
  if (!hint) {
    throw new Error('MISSING_MFA_HINT');
  }

  const assertion = TotpMultiFactorGenerator.assertionForSignIn(hint.uid, otpCode.trim());
  const userCred = await resolver.resolveSignIn(assertion);

  if (pendingCredential) {
    try {
      await linkWithCredential(userCred.user, pendingCredential);
    } catch (linkError) {
      if (getFirebaseAuthErrorCode(linkError) !== 'auth/provider-already-linked') {
        throw linkError;
      }
    }
  }

  await userCred.user.reload();
  return userCred.user;
}

export async function sendAdminPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    // Never reveal whether an email exists on the project
    if (code === 'auth/user-not-found') {
      return;
    }
    throw error;
  }
}

export async function sendAdminVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

/**
 * Safely checks whether Email/Password sign-in is enabled in Firebase Console
 * using a reserved RFC 2606 `.invalid` probe email (never touches `auth.currentUser`).
 */
export async function probeEmailPasswordEnabled(): Promise<EmailProviderAvailability> {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'probe-check@example.invalid',
          password: 'ProbePassword123!',
          returnSecureToken: false,
        }),
      }
    );
    const data = (await res.json()) as { error?: { message?: string } };
    const msg = (data?.error?.message || '').toUpperCase();
    if (msg.includes('OPERATION_NOT_ALLOWED')) {
      return 'unavailable';
    }
    return 'available';
  } catch {
    return 'unknown';
  }
}

export async function probeTotpMfaAvailable(user: User): Promise<MfaAvailability> {
  if (hasEnrolledTotp(user)) {
    return 'available';
  }
  try {
    const session = await multiFactor(user).getSession();
    await TotpMultiFactorGenerator.generateSecret(session);
    return 'available';
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    if (code === 'auth/requires-recent-login') {
      return 'available';
    }
    if (isMfaUnavailableError(error)) {
      return 'unavailable';
    }
    return 'unknown';
  }
}

export async function saveOrUpdateAdminPassword(user: User, newPassword: string): Promise<void> {
  const { hasPassword } = getLinkedProvidersStatus(user);
  if (!hasPassword) {
    const email = user.email;
    if (!email) {
      throw new Error('MISSING_USER_EMAIL');
    }
    const cred = EmailAuthProvider.credential(email, newPassword);
    try {
      await linkWithCredential(user, cred);
    } catch (error) {
      if (getFirebaseAuthErrorCode(error) === 'auth/provider-already-linked') {
        await updatePassword(user, newPassword);
      } else {
        throw error;
      }
    }
  } else {
    await updatePassword(user, newPassword);
  }
  await user.reload();
}

export async function linkGoogleToCurrentAdmin(user: User): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await linkWithPopup(user, provider);
  await user.reload();
}

export async function reauthenticateAdminWithGoogle(
  user: User
): Promise<{ status: 'ok' } | { status: 'mfa-required'; resolver: MultiFactorResolver }> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await reauthenticateWithPopup(user, provider);
    await user.reload();
    return { status: 'ok' };
  } catch (error) {
    if (getFirebaseAuthErrorCode(error) === 'auth/multi-factor-auth-required') {
      return {
        status: 'mfa-required',
        resolver: getMultiFactorResolver(auth, error as MultiFactorError),
      };
    }
    throw error;
  }
}

export async function reauthenticateAdminWithPassword(
  user: User,
  currentPassword: string
): Promise<{ status: 'ok' } | { status: 'mfa-required'; resolver: MultiFactorResolver }> {
  if (!user.email) {
    throw new Error('MISSING_USER_EMAIL');
  }
  const cred = EmailAuthProvider.credential(user.email, currentPassword);
  try {
    await reauthenticateWithCredential(user, cred);
    await user.reload();
    return { status: 'ok' };
  } catch (error) {
    if (getFirebaseAuthErrorCode(error) === 'auth/multi-factor-auth-required') {
      return {
        status: 'mfa-required',
        resolver: getMultiFactorResolver(auth, error as MultiFactorError),
      };
    }
    throw error;
  }
}

export interface TotpEnrollmentStart {
  secret: TotpSecret;
  qrDataUrl: string;
}

export async function startAdminTotpEnrollment(user: User): Promise<TotpEnrollmentStart> {
  const session = await multiFactor(user).getSession();
  const secret = await TotpMultiFactorGenerator.generateSecret(session);
  const otpauthUrl = secret.generateQrCodeUrl(user.email || 'admin', 'XADIK Admin');
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 220,
    margin: 2,
    color: {
      dark: '#0B0F14',
      light: '#F4F1EA',
    },
  });
  return { secret, qrDataUrl };
}

export async function finalizeAdminTotpEnrollment(
  user: User,
  secret: TotpSecret,
  otpCode: string
): Promise<void> {
  const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, otpCode.trim());
  await multiFactor(user).enroll(assertion, 'XADIK Authenticator');
  await user.reload();
}

export async function disableAdminTotpFactor(user: User, factor: MultiFactorInfo): Promise<void> {
  await multiFactor(user).unenroll(factor);
  await user.reload();
}
