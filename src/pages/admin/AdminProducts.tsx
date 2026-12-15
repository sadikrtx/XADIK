import {
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ProjectMedia } from '../../components/ProjectVisual';
import { sanitizeExternalUrl } from '../../components/SocialIcons';
import {
  bulkAddLicenseKeys,
  deleteLicenseKey,
  deleteProduct,
  duplicateProduct,
  getProductFreshById,
  saveProduct,
  subscribeToLicenseKeys,
  toggleProductActive,
} from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import {
  getProductCategoryLabel,
  PRODUCT_CATEGORIES,
  type DeliveryType,
  type LicenseKeyDoc,
  type Product,
} from '../../types/product';
import { formatTaka } from '../../utils/format';
import {
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  DeliveryTypeLabel,
  ToggleSwitch,
} from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminProductsProps {
  products: Product[];
  mediaItems: MediaItem[];
  initialEditProductId?: string | null;
  onConsumeInitialEdit?: () => void;
  onToast: (message: string) => void;
}

interface ProductFormState {
  id: string;
  name: string;
  slug: string;
  taglineBn: string;
  taglineEn: string;
  descriptionBn: string;
  descriptionEn: string;
  featuresBnText: string;
  featuresEnText: string;
  category: string;
  price: string;
  oldPrice: string;
  deliveryType: DeliveryType;
  images: string[];
  deliveryFileUrl: string;
  featured: boolean;
  sortOrder: string;
  active: boolean;
  salesCount: number;
  planName: string;
  duration: string;
  accountType: string;
  deliveryMethod: string;
  warranty: string;
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function emptyProductForm(): ProductFormState {
  return {
    id: '',
    name: '',
    slug: '',
    taglineBn: '',
    taglineEn: '',
    descriptionBn: '',
    descriptionEn: '',
    featuresBnText: '',
    featuresEnText: '',
    category: 'ai-tools',
    price: '0',
    oldPrice: '0',
    deliveryType: 'download',
    images: [''],
    deliveryFileUrl: '',
    featured: false,
    sortOrder: '10',
    active: false,
    salesCount: 0,
    planName: '',
    duration: '',
    accountType: '',
    deliveryMethod: '',
    warranty: '',
  };
}

function productToForm(p: Product): ProductFormState {
  const imgs = p.images.length > 0 ? [...p.images] : p.imageUrl ? [p.imageUrl] : [''];
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    taglineBn: p.taglineBn,
    taglineEn: p.taglineEn,
    descriptionBn: p.descriptionBn,
    descriptionEn: p.descriptionEn,
    featuresBnText: p.featuresBn.join('\n'),
    featuresEnText: p.featuresEn.join('\n'),
    category: p.category || 'ai-tools',
    price: String(p.price),
    oldPrice: String(p.oldPrice),
    deliveryType: p.deliveryType,
    images: imgs,
    deliveryFileUrl: p.deliveryFileUrl,
    featured: p.featured,
    sortOrder: String(p.sortOrder),
    active: p.active,
    salesCount: p.salesCount,
    planName: p.planName ?? '',
    duration: p.duration ?? '',
    accountType: p.accountType ?? '',
    deliveryMethod: p.deliveryMethod ?? '',
    warranty: p.warranty ?? '',
  };
}

function maskLicenseKey(key: string): string {
  if (key.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, key.length - 4))}${key.slice(-4)}`;
}

export function AdminProducts({
  products,
  mediaItems,
  initialEditProductId,
  onConsumeInitialEdit,
  onToast,
}: AdminProductsProps) {
  const [editingMode, setEditingMode] = useState<'list' | 'new' | 'edit'>('list');
  const [form, setForm] = useState<ProductFormState>(emptyProductForm);
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [pickerImageIndex, setPickerImageIndex] = useState<number | null>(null);

  // Double-confirm delete flow (step 1 -> step 2)
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);

  // License keys state (only for saved product when deliveryType === 'license')
  const [licenseKeys, setLicenseKeys] = useState<LicenseKeyDoc[]>([]);
  const [bulkKeysInput, setBulkKeysInput] = useState('');
  const [addingKeys, setAddingKeys] = useState(false);
  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({});
  const [deleteKeyTarget, setDeleteKeyTarget] = useState<LicenseKeyDoc | null>(null);

  const activeProductId = editingMode === 'edit' ? form.id : '';

  useEffect(() => {
    if (!activeProductId || form.deliveryType !== 'license') {
      setLicenseKeys([]);
      return;
    }
    const unsub = subscribeToLicenseKeys(activeProductId, (keys) => {
      setLicenseKeys(keys);
    });
    return () => unsub();
  }, [activeProductId, form.deliveryType]);

  const openNewProduct = () => {
    setForm(emptyProductForm());
    setErrorMsg(null);
    setDeleteStep(0);
    setBulkKeysInput('');
    setRevealedKeyIds({});
    setEditingMode('new');
  };

  const openEditProduct = async (product: Product) => {
    setErrorMsg(null);
    setDeleteStep(0);
    setBulkKeysInput('');
    setRevealedKeyIds({});
    setForm(productToForm(product));
    setEditingMode('edit');
    setLoadingFresh(true);
    try {
      const fresh = await getProductFreshById(product.id);
      if (fresh) {
        setForm(productToForm(fresh));
      }
    } catch {
      // Keep snapshot value if fresh read fails transiently
    } finally {
      setLoadingFresh(false);
    }
  };

  useEffect(() => {
    if (!initialEditProductId) return;
    const match = products.find((p) => p.id === initialEditProductId);
    if (match) {
      void openEditProduct(match);
      onConsumeInitialEdit?.();
    }
  }, [initialEditProductId, products]);

  const handleDuplicate = async (product: Product) => {
    if (duplicatingId) return;
    setDuplicatingId(product.id);
    try {
      const created = await duplicateProduct(
        product,
        products.map((p) => p.slug)
      );
      onToast(`"${created.name}" ডুপ্লিকেট হয়েছে (বন্ধ অবস্থায়)`);
    } catch {
      onToast('প্রোডাক্ট ডুপ্লিকেট করা যায়নি');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleToggleActive = async (product: Product, nextActive: boolean) => {
    setTogglingId(product.id);
    try {
      await toggleProductActive(product.id, nextActive);
      onToast(nextActive ? 'প্রোডাক্ট চালু করা হয়েছে' : 'প্রোডাক্ট বন্ধ করা হয়েছে');
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const cleanName = form.name.trim();
    const cleanSlug = toSlug(form.slug);
    if (!cleanName) {
      setErrorMsg('প্রোডাক্টের নাম দিন।');
      return;
    }
    if (!cleanSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      setErrorMsg('সঠিক স্লাগ দিন (শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন)।');
      return;
    }

    const priceNum = Number(form.price);
    const oldPriceNum = Number(form.oldPrice || 0);
    const sortOrderNum = Number(form.sortOrder || 0);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setErrorMsg('সঠিক দাম লিখুন (0 বা তার বেশি)।');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    const isNew = editingMode === 'new';

    try {
      const freshSaved = await saveProduct(
        {
          id: isNew ? cleanSlug : form.id,
          slug: cleanSlug,
          name: cleanName,
          taglineBn: form.taglineBn,
          taglineEn: form.taglineEn,
          descriptionBn: form.descriptionBn,
          descriptionEn: form.descriptionEn,
          featuresBn: form.featuresBnText.split('\n'),
          featuresEn: form.featuresEnText.split('\n'),
          category: form.category,
          price: priceNum,
          oldPrice: Number.isFinite(oldPriceNum) && oldPriceNum >= 0 ? oldPriceNum : 0,
          images: form.images,
          deliveryType: form.deliveryType,
          deliveryFileUrl: form.deliveryFileUrl,
          featured: form.featured,
          sortOrder: Number.isFinite(sortOrderNum) && sortOrderNum >= 0 ? sortOrderNum : 0,
          active: form.active,
          salesCount: form.salesCount,
          planName: form.planName,
          duration: form.duration,
          accountType: form.accountType,
          deliveryMethod: form.deliveryMethod,
          warranty: form.warranty,
        },
        isNew
      );

      // Reload fresh values directly from Firestore into the form
      setForm(productToForm(freshSaved));
      setEditingMode('edit');
      onToast('সেভ হয়েছে');
    } catch (error) {
      if (error instanceof Error && error.message === 'SLUG_ALREADY_EXISTS') {
        setErrorMsg('এই স্লাগ দিয়ে ইতিমধ্যে একটি প্রোডাক্ট আছে। অন্য স্লাগ দিন।');
      } else {
        setErrorMsg('সেভ করা যায়নি — তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAddKeys = async () => {
    if (!activeProductId || addingKeys) return;
    const lines = bulkKeysInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setAddingKeys(true);
    try {
      const added = await bulkAddLicenseKeys(activeProductId, lines);
      setBulkKeysInput('');
      onToast(`${added}টি লাইসেন্স কী যোগ হয়েছে`);
    } catch {
      onToast('লাইসেন্স কী যোগ করা যায়নি');
    } finally {
      setAddingKeys(false);
    }
  };

  const handleConfirmDeleteKey = async () => {
    if (!activeProductId || !deleteKeyTarget) return;
    try {
      await deleteLicenseKey(activeProductId, deleteKeyTarget.id);
      setDeleteKeyTarget(null);
      onToast('লাইসেন্স কী মুছে ফেলা হয়েছে');
    } catch {
      onToast('লাইসেন্স কী মুছে ফেলা যায়নি');
    }
  };

  const handleFinalDeleteProduct = async () => {
    if (!form.id || deleting) return;
    setDeleting(true);
    try {
      await deleteProduct(form.id);
      setDeleteStep(0);
      setEditingMode('list');
      onToast('প্রোডাক্ট মুছে ফেলা হয়েছে');
    } catch {
      onToast('প্রোডাক্ট মুছে ফেলা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  // Full-Page Create / Edit Product View
  if (editingMode !== 'list') {
    const isNew = editingMode === 'new';
    const previewUrl = sanitizeExternalUrl(form.images.find((u) => u.trim().length > 0) || '');
    const unusedKeysCount = licenseKeys.filter((k) => !k.usedBy).length;
    const usedKeysCount = licenseKeys.filter((k) => Boolean(k.usedBy)).length;

    return (
      <div className="space-y-6 pb-28 min-[900px]:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setEditingMode('list')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব প্রোডাক্ট</span>
          </button>
          {loadingFresh && (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#9AA7B0]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
              <span>রিফ্রেশ হচ্ছে…</span>
            </span>
          )}
        </div>

        <div>
          <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
            {isNew ? 'নতুন প্রোডাক্ট' : `প্রোডাক্ট এডিট: ${form.name}`}
          </h1>
          <p className="mt-1 text-[13px] text-[#9AA7B0]">
            {isNew
              ? 'নতুন প্রোডাক্ট ডিফল্টভাবে বন্ধ (Inactive) অবস্থায় তৈরি হয়।'
              : 'সেভ করার পর সরাসরি Firestore থেকে নতুন ডেটা রিলোড হবে।'}
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Basic Info */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">মূল তথ্য</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className={adminLabelClass}>
                  প্রোডাক্টের নাম *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: isNew && !prev.slug ? toSlug(nextName) : prev.slug,
                    }));
                  }}
                  placeholder="যেমন: XADIK AI Starter Kit"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-slug" className={adminLabelClass}>
                  স্লাগ (URL) * {isNew ? '' : '(লক করা)'}
                </label>
                <input
                  id="prod-slug"
                  type="text"
                  required
                  disabled={!isNew}
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                  placeholder="xadik-ai-starter-kit"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-category" className={adminLabelClass}>
                  ক্যাটাগরি
                </label>
                <select
                  id="prod-category"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className={adminInputClass}
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.labelBn} ({cat.labelEn})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prod-delivery-type" className={adminLabelClass}>
                  ডেলিভারি টাইপ
                </label>
                <select
                  id="prod-delivery-type"
                  value={form.deliveryType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      deliveryType: e.target.value as DeliveryType,
                    }))
                  }
                  className={adminInputClass}
                >
                  <option value="download">Download (ফাইল লিংক)</option>
                  <option value="license">License Key (অটো কী পুল)</option>
                  <option value="account">Account (অটো অ্যাক্টিভেশন)</option>
                  <option value="manual">Manual (ম্যানুয়াল ডেলিভারি)</option>
                </select>
              </div>

              <div>
                <label htmlFor="prod-price" className={adminLabelClass}>
                  দাম (৳) — 0 হলে &quot;দাম সেট হয়নি&quot; দেখাবে
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.price}
                  onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="prod-old-price" className={adminLabelClass}>
                  পুরোনো দাম (৳, ঐচ্ছিক)
                </label>
                <input
                  id="prod-old-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.oldPrice}
                  onChange={(e) => setForm((prev) => ({ ...prev, oldPrice: e.target.value }))}
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="prod-sort" className={adminLabelClass}>
                  সর্ট অর্ডার (Sort Order)
                </label>
                <input
                  id="prod-sort"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                  className={`${adminInputClass} tabular-nums`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-5">
                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.active}
                    onChange={(next) => setForm((prev) => ({ ...prev, active: next }))}
                    label="চালু (Active)"
                  />
                  <span>স্টোরে চালু (Active)</span>
                </label>

                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.featured}
                    onChange={(next) => setForm((prev) => ({ ...prev, featured: next }))}
                    label="ফিচার্ড"
                  />
                  <span>ফিচার্ড</span>
                </label>
              </div>
            </div>

            {form.deliveryType === 'download' && (
              <div className="mt-4">
                <label htmlFor="prod-delivery-url" className={adminLabelClass}>
                  ডাউনলোড ফাইল URL (deliveryFileUrl)
                </label>
                <input
                  id="prod-delivery-url"
                  type="url"
                  value={form.deliveryFileUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, deliveryFileUrl: e.target.value }))
                  }
                  placeholder="https://drive.google.com/..."
                  className={adminInputClass}
                />
              </div>
            )}
          </div>

          {/* Optional Subscription / Manual Specs */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              সাবস্ক্রিপশন ও ডেলিভারি বিবরণ (ঐচ্ছিক)
            </h2>
            <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
              শুধু যেসব তথ্য প্রযোজ্য সেগুলো দিন — খালি ঘরগুলো পাবলিক পেজে দেখানো হবে না।
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-plan-name" className={adminLabelClass}>
                  প্ল্যানের নাম (Plan Name)
                </label>
                <input
                  id="prod-plan-name"
                  type="text"
                  maxLength={160}
                  value={form.planName}
                  onChange={(e) => setForm((prev) => ({ ...prev, planName: e.target.value }))}
                  placeholder="যেমন: Pro / Plus"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-duration" className={adminLabelClass}>
                  মেয়াদ (Duration)
                </label>
                <input
                  id="prod-duration"
                  type="text"
                  maxLength={160}
                  value={form.duration}
                  onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
                  placeholder="যেমন: ১ মাস / ১ বছর"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-account-type" className={adminLabelClass}>
                  অ্যাকাউন্টের ধরন (Account Type)
                </label>
                <input
                  id="prod-account-type"
                  type="text"
                  maxLength={160}
                  value={form.accountType}
                  onChange={(e) => setForm((prev) => ({ ...prev, accountType: e.target.value }))}
                  placeholder="যেমন: নিজের ইমেইল / শেয়ার্ড"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-delivery-method" className={adminLabelClass}>
                  ডেলিভারি পদ্ধতি (Delivery Method)
                </label>
                <input
                  id="prod-delivery-method"
                  type="text"
                  maxLength={160}
                  value={form.deliveryMethod}
                  onChange={(e) => setForm((prev) => ({ ...prev, deliveryMethod: e.target.value }))}
                  placeholder="যেমন: WhatsApp / ইমেইল অ্যাক্টিভেশন"
                  className={adminInputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-warranty" className={adminLabelClass}>
                  ওয়ারেন্টি ও সাপোর্ট (Warranty)
                </label>
                <input
                  id="prod-warranty"
                  type="text"
                  maxLength={160}
                  value={form.warranty}
                  onChange={(e) => setForm((prev) => ({ ...prev, warranty: e.target.value }))}
                  placeholder="যেমন: পুরো মেয়াদ জুড়ে সাপোর্ট"
                  className={adminInputClass}
                />
              </div>
            </div>
          </div>

          {/* Bilingual Copy */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              বিবরণ ও ফিচার (বাংলা / ইংরেজি)
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-tag-bn" className={adminLabelClass}>
                  ট্যাগলাইন (বাংলা)
                </label>
                <input
                  id="prod-tag-bn"
                  type="text"
                  value={form.taglineBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, taglineBn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="prod-tag-en" className={adminLabelClass}>
                  Tagline (English)
                </label>
                <input
                  id="prod-tag-en"
                  type="text"
                  value={form.taglineEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, taglineEn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-desc-bn" className={adminLabelClass}>
                  বিস্তারিত বিবরণ (বাংলা)
                </label>
                <textarea
                  id="prod-desc-bn"
                  rows={4}
                  value={form.descriptionBn}
                  onChange={(e) => setForm((prev) => ({ ...prev, descriptionBn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="prod-desc-en" className={adminLabelClass}>
                  Description (English)
                </label>
                <textarea
                  id="prod-desc-en"
                  rows={4}
                  value={form.descriptionEn}
                  onChange={(e) => setForm((prev) => ({ ...prev, descriptionEn: e.target.value }))}
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="prod-feat-bn" className={adminLabelClass}>
                  ফিচার তালিকা — বাংলা (প্রতি লাইনে একটি)
                </label>
                <textarea
                  id="prod-feat-bn"
                  rows={4}
                  value={form.featuresBnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featuresBnText: e.target.value }))
                  }
                  placeholder={'অটো সেটআপ গাইড\nলাইফটাইম আপডেট'}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="prod-feat-en" className={adminLabelClass}>
                  Features — English (one per line)
                </label>
                <textarea
                  id="prod-feat-en"
                  rows={4}
                  value={form.featuresEnText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featuresEnText: e.target.value }))
                  }
                  placeholder={'Auto setup guide\nLifetime updates'}
                  className={adminInputClass}
                />
              </div>
            </div>
          </div>

          {/* Images list + live preview of first image */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                প্রোডাক্টের ছবি (URL)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) =>
                    prev.images.length < 10 ? { ...prev, images: [...prev.images, ''] } : prev
                  )
                }
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>ছবি যোগ</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-[1fr_200px]">
              <div className="space-y-2.5">
                {form.images.map((url, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => {
                          const next = [...prev.images];
                          next[idx] = val;
                          return { ...prev, images: next };
                        });
                      }}
                      placeholder={`ছবির URL #${idx + 1} (https://...)`}
                      className={`${adminInputClass} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => setPickerImageIndex(idx)}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:border-[#2DD4BF]/60"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মিডিয়া থেকে বেছে নিন</span>
                    </button>
                    {form.images.length > 1 && (
                      <button
                        type="button"
                        aria-label="ছবি সরান"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.10] bg-[#0B0F14] text-[#9AA7B0] hover:border-[#F87171]/40 hover:text-[#F87171]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <p className="mb-1.5 text-[12px] text-[#9AA7B0]">প্রথম ছবির প্রিভিউ</p>
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0B0F14]">
                  <ProjectMedia name={form.name || 'X'} imageUrl={previewUrl || ''} />
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#F87171]">
              {errorMsg}
            </p>
          )}

          {/* Save & Delete Bar (sticky bottom on mobile) */}
          <div className="fixed right-0 bottom-[64px] left-0 z-30 flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#12181F]/95 px-4 py-3 backdrop-blur-md min-[900px]:static min-[900px]:border-0 min-[900px]:bg-transparent min-[900px]:p-0">
            {!isNew ? (
              <button
                type="button"
                onClick={() => setDeleteStep(1)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2 text-[14px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>মুছুন</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-accent inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-6 py-2.5 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] disabled:opacity-70 min-[900px]:flex-none"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>সেভ হচ্ছে…</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>সেভ করুন</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* License Keys Section (shown when deliveryType === 'license' on saved product) */}
        {form.deliveryType === 'license' && (
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
                <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                  লাইসেন্স কী পুল
                </h2>
              </div>
              {!isNew && (
                <div className="flex items-center gap-2 text-[12px] font-semibold tabular-nums">
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-1 text-[#2DD4BF]">
                    অব্যবহৃত: {unusedKeysCount}
                  </span>
                  <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-1 text-[#9AA7B0]">
                    ব্যবহৃত: {usedKeysCount}
                  </span>
                </div>
              )}
            </div>

            {isNew ? (
              <p className="mt-3 text-[13px] text-[#9AA7B0]">
                লাইসেন্স কী যোগ করতে প্রথমে প্রোডাক্টটি সেভ করুন।
              </p>
            ) : (
              <>
                <div className="mt-4">
                  <label htmlFor="bulk-license-keys" className={adminLabelClass}>
                    একসাথে কী যোগ করুন (এক লাইনে একটা)
                  </label>
                  <textarea
                    id="bulk-license-keys"
                    rows={4}
                    value={bulkKeysInput}
                    onChange={(e) => setBulkKeysInput(e.target.value)}
                    placeholder={'XXXX-YYYY-ZZZZ-1111\nXXXX-YYYY-ZZZZ-2222'}
                    className={`${adminInputClass} font-mono text-[13px]`}
                  />
                  <button
                    type="button"
                    disabled={addingKeys || !bulkKeysInput.trim()}
                    onClick={() => void handleBulkAddKeys()}
                    className="bg-gradient-accent mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {addingKeys ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>যোগ করুন</span>
                  </button>
                </div>

                {/* Masked Key List */}
                <div className="mt-5 divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
                  {licenseKeys.length === 0 ? (
                    <p className="p-4 text-[13px] text-[#9AA7B0]">এখনো কোনো লাইসেন্স কী নেই।</p>
                  ) : (
                    licenseKeys.map((item) => {
                      const revealed = Boolean(revealedKeyIds[item.id]);
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedKeyIds((prev) => ({
                                  ...prev,
                                  [item.id]: !prev[item.id],
                                }))
                              }
                              aria-label={revealed ? 'লুকান' : 'দেখুন'}
                              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF]"
                            >
                              {revealed ? (
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <code className="break-all font-mono text-[13px] text-[#F4F1EA]">
                              {revealed ? item.key : maskLicenseKey(item.key)}
                            </code>
                          </div>

                          <div className="flex items-center gap-2">
                            {item.usedBy ? (
                              <span className="rounded-full border border-white/[0.10] bg-[#12181F] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0] tabular-nums">
                                ব্যবহৃত · {item.usedBy}
                              </span>
                            ) : (
                              <>
                                <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                                  অব্যবহৃত
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setDeleteKeyTarget(item)}
                                  aria-label="কী মুছুন"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9AA7B0] hover:text-[#F87171]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {/* Double-confirm Product Delete Dialogs */}
        <ConfirmDialog
          open={deleteStep === 1}
          title="প্রোডাক্ট মুছে ফেলবেন?"
          description={`"${form.name}" প্রোডাক্টটি মুছে ফেলতে চাইলে নিশ্চিত করুন। পরের ধাপে চূড়ান্ত কনফার্ম করতে হবে।`}
          confirmLabel="হ্যাঁ, এগিয়ে যান"
          danger
          onConfirm={() => setDeleteStep(2)}
          onCancel={() => setDeleteStep(0)}
        />
        <ConfirmDialog
          open={deleteStep === 2}
          title="চূড়ান্ত নিশ্চিতকরণ"
          description={`সত্যিই "${form.name}" (${form.slug}) স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।`}
          confirmLabel="স্থায়ীভাবে মুছুন"
          danger
          busy={deleting}
          onConfirm={() => void handleFinalDeleteProduct()}
          onCancel={() => setDeleteStep(0)}
        />

        <ConfirmDialog
          open={Boolean(deleteKeyTarget)}
          title="লাইসেন্স কী মুছবেন?"
          description="এই অব্যবহৃত লাইসেন্স কীটি পুল থেকে মুছে ফেলা হবে।"
          confirmLabel="মুছুন"
          danger
          onConfirm={() => void handleConfirmDeleteKey()}
          onCancel={() => setDeleteKeyTarget(null)}
        />

        <MediaPickerModal
          open={pickerImageIndex !== null}
          items={mediaItems}
          onSelect={(pickedUrl) => {
            if (pickerImageIndex === null) return;
            setForm((prev) => {
              const next = [...prev.images];
              next[pickerImageIndex] = pickedUrl;
              return { ...prev, images: next };
            });
          }}
          onClose={() => setPickerImageIndex(null)}
        />
      </div>
    );
  }

  // Products List View
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">প্রোডাক্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            ডিজিটাল প্রোডাক্ট, দাম, ডেলিভারি ও লাইসেন্স কী পরিচালনা করুন
          </p>
        </div>

        <button
          type="button"
          onClick={openNewProduct}
          className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন প্রোডাক্ট</span>
        </button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 text-center">
          <p className="text-[14px] text-[#9AA7B0]">এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0B0F14]">
                  <ProjectMedia name={product.name} imageUrl={product.imageUrl} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                      {product.name}
                    </h2>
                    <DeliveryTypeLabel type={product.deliveryType} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#9AA7B0]">
                    <span>{getProductCategoryLabel(product.category, 'bn')}</span>
                    <span className="tabular-nums">বিক্রি: {product.salesCount}</span>
                    {product.price > 0 ? (
                      <span className="font-display font-bold text-[#E9A426] tabular-nums">
                        {formatTaka(product.price)}
                      </span>
                    ) : (
                      <span className="rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2 py-0.5 font-semibold text-[#E9A426]">
                        দাম সেট হয়নি
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 sm:justify-end sm:border-0 sm:pt-0">
                <div className="flex items-center gap-2">
                  <ToggleSwitch
                    checked={product.active}
                    disabled={togglingId === product.id}
                    onChange={(next) => void handleToggleActive(product, next)}
                    label={`${product.name} চালু/বন্ধ`}
                  />
                  <span className="text-[12px] text-[#9AA7B0]">
                    {product.active ? 'চালু' : 'বন্ধ'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={duplicatingId === product.id}
                    onClick={() => void handleDuplicate(product)}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ডুপ্লিকেট</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void openEditProduct(product)}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>এডিট</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
