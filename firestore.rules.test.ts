/**
 * Security Rules Verification Spec ("Dirty Dozen" Payloads)
 *
 * All 12 adversarial payloads below MUST return PERMISSION_DENIED under firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const VALID_PROJECT_PAYLOAD = {
  slug: 'payverify-bd',
  name: 'PayVerify BD',
  taglineBn: 'bKash/Nagad পেমেন্ট অটো-ভেরিফাই — SMS মিললেই অর্ডার কনফার্ম',
  taglineEn: 'Auto-verified bKash/Nagad payments — the order confirms the moment the SMS matches',
  descriptionBn: 'মার্চেন্টদের জন্য পেমেন্ট অটোমেশন সিস্টেম।',
  descriptionEn: 'A payment automation system for merchants.',
  featuresBn: ['SMS দিয়ে অটো-ভেরিফাই'],
  featuresEn: ['Auto-verification via SMS'],
  tech: ['React', 'Cloudflare Workers', 'Firestore', 'Android'],
  liveUrl: 'https://pay-verify-bd.web.app',
  status: 'live',
  imageUrl: '',
  sortOrder: 1,
  active: true,
};

const VALID_CONTACT_MESSAGE = {
  name: 'Tariq Hasan',
  phone: '+8801887713212',
  message: 'I would like to build a payment automation web app for my shop.',
  status: 'unread',
  createdAt: '__SERVER_TIMESTAMP__',
};

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Project Create',
    operation: 'create',
    path: 'projects/payverify-bd',
    auth: { uid: 'admin-1', email: 'muktasadik8@gmail.com', email_verified: true },
    payload: { ...VALID_PROJECT_PAYLOAD, featuredHack: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Contact Message Create',
    operation: 'create',
    path: 'messages/msg_001',
    auth: null,
    payload: { ...VALID_CONTACT_MESSAGE, priority: 'vip' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unauthenticated Overwrite of Existing Project',
    operation: 'update',
    path: 'projects/payverify-bd',
    auth: null,
    payload: { ...VALID_PROJECT_PAYLOAD, taglineEn: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unauthenticated Arbitrary Project Creation',
    operation: 'create',
    path: 'projects/fake-spam-project',
    auth: null,
    payload: { ...VALID_PROJECT_PAYLOAD, slug: 'fake-spam-project', name: 'Spam' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unauthenticated Seed Poisoning on Project Create',
    operation: 'create',
    path: 'projects/payverify-bd',
    auth: null,
    payload: { ...VALID_PROJECT_PAYLOAD, liveUrl: 'https://evil.example/phish' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Public Scraping of Inactive Projects',
    operation: 'list',
    path: 'projects',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Slug Mutation on Admin Update',
    operation: 'update',
    path: 'projects/payverify-bd',
    auth: { uid: 'admin-1', email: 'muktasadik8@gmail.com', email_verified: true },
    payload: { ...VALID_PROJECT_PAYLOAD, slug: 'renamed-slug' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid Project Status Enum',
    operation: 'update',
    path: 'projects/payverify-bd',
    auth: { uid: 'admin-1', email: 'muktasadik8@gmail.com', email_verified: true },
    payload: { ...VALID_PROJECT_PAYLOAD, status: 'archived' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unbounded Tech Array (> 12 tags)',
    operation: 'update',
    path: 'projects/payverify-bd',
    auth: { uid: 'admin-1', email: 'muktasadik8@gmail.com', email_verified: true },
    payload: { ...VALID_PROJECT_PAYLOAD, tech: Array.from({ length: 20 }, (_, i) => `Tech${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Public Read of Contact Messages (PII Leak)',
    operation: 'list',
    path: 'messages',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Email Spoofing (Unverified Admin Email)',
    operation: 'update',
    path: 'projects/payverify-bd',
    auth: { uid: 'spoof-1', email: 'muktasadik8@gmail.com', email_verified: false },
    payload: VALID_PROJECT_PAYLOAD,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Privilege Escalation via /admins self-write',
    operation: 'create',
    path: 'admins/attacker-uid',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
