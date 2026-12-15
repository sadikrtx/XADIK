import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeQuestion, type ProductQuestion } from '../types/question';

const QUESTIONS_COLLECTION = 'questions';

/**
 * Subscribes live to ANSWERED questions for a single product.
 * Phone numbers are stored exclusively in an admin-only subcollection and NEVER appear here.
 */
export function subscribeToAnsweredQuestions(
  productSlug: string,
  onUpdate: (questions: ProductQuestion[]) => void,
  onError?: () => void
): Unsubscribe {
  const cleanSlug = productSlug.trim().toLowerCase();
  if (!cleanSlug) {
    onUpdate([]);
    return () => {};
  }

  const q = query(
    collection(db, QUESTIONS_COLLECTION),
    where('productSlug', '==', cleanSlug),
    where('status', '==', 'answered')
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: ProductQuestion[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeQuestion(docSnap.id, docSnap.data());
        if (normalized && normalized.status === 'answered' && normalized.answer) {
          items.push(normalized);
        }
      });
      items.sort((a, b) => {
        const aMs = (a.answeredAt ?? a.createdAt)?.getTime() ?? 0;
        const bMs = (b.answeredAt ?? b.createdAt)?.getTime() ?? 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, QUESTIONS_COLLECTION);
      } catch {
        onUpdate([]);
        onError?.();
      }
    }
  );
}

export interface SubmitQuestionInput {
  productSlug: string;
  name: string;
  question: string;
  phone?: string;
}

/**
 * Saves a pending product question.
 * Optional phone is written ONLY to `questions/{id}/private/contact` (owner-only read)
 * so phone numbers can NEVER be exposed publicly on the wire or in public UI.
 */
export async function submitProductQuestion(input: SubmitQuestionInput): Promise<string> {
  const productSlug = input.productSlug.trim().toLowerCase().slice(0, 120);
  const name = input.name.trim().slice(0, 100);
  const question = input.question.trim().slice(0, 1000);
  const phone = (input.phone ?? '').trim().slice(0, 40);

  if (!productSlug || !name || !question) {
    throw new Error('INVALID_QUESTION_INPUT');
  }

  const questionRef = doc(collection(db, QUESTIONS_COLLECTION));
  const path = `${QUESTIONS_COLLECTION}/${questionRef.id}`;

  try {
    await setDoc(questionRef, {
      productSlug,
      name,
      hasPhone: phone.length > 0,
      question,
      answer: '',
      status: 'pending',
      createdAt: serverTimestamp(),
      answeredAt: null,
    });

    if (phone.length > 0) {
      try {
        await setDoc(doc(db, QUESTIONS_COLLECTION, questionRef.id, 'private', 'contact'), {
          phone,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal: the question itself was saved cleanly
      }
    }

    return questionRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Admin-only subscription to all questions (pending first, then newest first).
 */
export function subscribeToAllQuestions(
  onUpdate: (questions: ProductQuestion[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};

  return onSnapshot(
    collection(db, QUESTIONS_COLLECTION),
    (snap) => {
      const items: ProductQuestion[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeQuestion(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'pending' ? -1 : 1;
        }
        const aMs = a.createdAt?.getTime() ?? 0;
        const bMs = b.createdAt?.getTime() ?? 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, QUESTIONS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

/**
 * Admin-only lookup of a question's optional private phone number.
 */
export async function getQuestionPrivatePhone(questionId: string): Promise<string> {
  if (!auth.currentUser || !questionId.trim()) return '';
  try {
    const snap = await getDoc(doc(db, QUESTIONS_COLLECTION, questionId, 'private', 'contact'));
    if (!snap.exists()) return '';
    const data = snap.data() as Record<string, unknown>;
    return typeof data.phone === 'string' ? data.phone.trim() : '';
  } catch {
    return '';
  }
}

export async function answerProductQuestion(questionId: string, answer: string): Promise<void> {
  const cleanAnswer = answer.trim().slice(0, 2000);
  if (!cleanAnswer) {
    throw new Error('ANSWER_REQUIRED');
  }
  const path = `${QUESTIONS_COLLECTION}/${questionId}`;
  try {
    await updateDoc(doc(db, QUESTIONS_COLLECTION, questionId), {
      answer: cleanAnswer,
      status: 'answered',
      answeredAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductQuestion(questionId: string): Promise<void> {
  const path = `${QUESTIONS_COLLECTION}/${questionId}`;
  try {
    // Best-effort cleanup of optional private contact doc first
    try {
      await deleteDoc(doc(db, QUESTIONS_COLLECTION, questionId, 'private', 'contact'));
    } catch {
      // Ignore if private doc does not exist
    }
    await deleteDoc(doc(db, QUESTIONS_COLLECTION, questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
