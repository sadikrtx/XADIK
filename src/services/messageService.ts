import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

const MESSAGES_COLLECTION = 'messages';
const BD_MOBILE_PATTERN = /^(\+?880|0)1[3-9][0-9]{8}$/;

export interface ContactMessageInput {
  name: string;
  phone: string;
  message: string;
}

/**
 * Normalizes a Bangladesh mobile number by removing spaces, hyphens, and parentheses.
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, or +8801XXXXXXXXX.
 */
export function normalizeBdMobile(raw: string): string {
  return raw.trim().replace(/[\s\-()]/g, '');
}

export function isValidBdMobile(raw: string): boolean {
  const normalized = normalizeBdMobile(raw);
  return BD_MOBILE_PATTERN.test(normalized);
}

/**
 * Saves one contact inquiry to Firestore `messages` with status "unread" and serverTimestamp().
 * Throws a structured FirestoreErrorInfo error on failure (never reports fake success).
 */
export async function submitContactMessage(input: ContactMessageInput): Promise<string> {
  const sanitizedName = input.name.trim().slice(0, 120);
  const sanitizedPhone = normalizeBdMobile(input.phone).slice(0, 20);
  const sanitizedMessage = input.message.trim().slice(0, 2000);

  if (!sanitizedName || !BD_MOBILE_PATTERN.test(sanitizedPhone) || sanitizedMessage.length < 10) {
    throw new Error('Invalid contact message payload.');
  }

  try {
    const docRef = await addDoc(collection(db, MESSAGES_COLLECTION), {
      name: sanitizedName,
      phone: sanitizedPhone,
      message: sanitizedMessage,
      status: 'unread',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, MESSAGES_COLLECTION);
  }
}
