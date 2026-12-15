import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  KeyRound,
  LayoutGrid,
  List,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ProjectMedia, sanitizeProjectImageUrl } from '../../components/ProjectVisual';
import {
  classifyProductSaveError,
  normalizeProductImageUrlInput,
  toProductSlug,
  validateAndBuildProductPayload,
  type ProductFieldErrorKey,
  type ProductStepFieldErrors,
} from '../../utils/productValidation';
import {
  bulkAddLicenseKeys,
  deleteLicenseKey,
  deleteProduct,
  duplicateProduct,
  getProductFreshById,
  reorderProducts,
  saveProduct,
  subscribeToLicenseKeys,
  toggleProductActive,
  updateProductPrice,
} from '../../services/adminService';
import type { MediaItem } from '../../types/adminGrowth';
import {
  EXAMPLE_ONBOARDING_STEPS,
  normalizeOnboardingSteps,
  type OnboardingStep,
} from '../../types/portal';
import {
  getProductCategoryLabel,
  PRODUCT_CATEGORIES,
  type DeliveryType,
  type LicenseKeyDoc,
  type Product,
} from '../../types/product';
import { formatTaka } from '../../utils/format';
import {
  AdminCollapsible,
  AdminDirtyBar,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  DeliveryTypeLabel,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';
import { MediaPickerModal } from './MediaPickerModal';

interface AdminProductsProps {
  products: Product[];
  mediaItems: MediaItem[];
  licenseStockMap?: Record<string, number>;
  initialEditProductId?: string | null;
  initialOpenCreate?: boolean;
  onConsumeInitialEdit?: () => void;
  onConsumeInitialCreate?: () => void;
  onOpenLicenses?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onToast: (payload: AdminToastPayload) => void;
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
  demoUrl: string;
  demoPosterUrl: string;
  onboardingSteps: OnboardingStep[];
}

type ProductStatusFilter = 'all' | 'priced' | 'unpriced' | 'active' | 'inactive';

const PAGE_SIZE = 10;

const toSlug = toProductSlug;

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
    demoUrl: '',
    demoPosterUrl: '',
    onboardingSteps: [],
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
    demoUrl: p.demoUrl ?? '',
    demoPosterUrl: p.demoPosterUrl ?? '',
    onboardingSteps: normalizeOnboardingSteps(p.onboardingSteps),
  };
}

function maskLicenseKey(key: string): string {
  if (key.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, key.length - 4))}${key.slice(-4)}`;
}

export function AdminProducts({
  products,
  mediaItems,
  licenseStockMap = {},
  initialEditProductId,
  initialOpenCreate,
  onConsumeInitialEdit,
  onConsumeInitialCreate,
  onOpenLicenses,
  onDirtyChange,
  onToast,
}: AdminProductsProps) {
  const [editingMode, setEditingMode] = useState<'list' | 'new' | 'edit'>('list');
  const [form, setForm] = useState<ProductFormState>(emptyProductForm);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(emptyProductForm())
  );
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProductFieldErrorKey, string>>>({});
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({});
  const [stepErrors, setStepErrors] = useState<Record<number, ProductStepFieldErrors>>({});
  const [specsOpen, setSpecsOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<
    { kind: 'gallery'; idx: number } | { kind: 'demoPoster' } | null
  >(null);

  // List controls: view mode, search, filters, pagination, inline price edit, bulk select, drag
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceValue, setInlinePriceValue] = useState('');
  const [savingInlinePrice, setSavingInlinePrice] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Double-confirm delete flow (step 1 -> step 2)
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  // License keys state (only for saved product when deliveryType === 'license')
  const [licenseKeys, setLicenseKeys] = useState<LicenseKeyDoc[]>([]);
  const [bulkKeysInput, setBulkKeysInput] = useState('');
  const [addingKeys, setAddingKeys] = useState(false);
  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({});
  const [deleteKeyTarget, setDeleteKeyTarget] = useState<LicenseKeyDoc | null>(null);

  const activeProductId = editingMode === 'edit' ? form.id : '';
  const isDirty = editingMode !== 'list' && JSON.stringify(form) !== savedSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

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

  const clearFieldError = (key: ProductFieldErrorKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (errorMsg) setErrorMsg(null);
  };

  const hasFormSubSpecs = (f: ProductFormState) =>
    Boolean(
      f.planName.trim() ||
        f.duration.trim() ||
        f.accountType.trim() ||
        f.deliveryMethod.trim() ||
        f.warranty.trim()
    );

  const openNewProduct = () => {
    const fresh = emptyProductForm();
    setForm(fresh);
    setSavedSnapshot(JSON.stringify(fresh));
    setErrorMsg(null);
    setFieldErrors({});
    setImageErrors({});
    setStepErrors({});
    setSpecsOpen(false);
    setDemoOpen(false);
    setOnboardingOpen(false);
    setDeleteStep(0);
    setBulkKeysInput('');
    setRevealedKeyIds({});
    setEditingMode('new');
  };

  const openEditProduct = async (product: Product) => {
    setErrorMsg(null);
    setFieldErrors({});
    setImageErrors({});
    setStepErrors({});
    setDeleteStep(0);
    setBulkKeysInput('');
    setRevealedKeyIds({});
    const initial = productToForm(product);
    setForm(initial);
    setSavedSnapshot(JSON.stringify(initial));
    setSpecsOpen(hasFormSubSpecs(initial));
    setDemoOpen(false);
    setOnboardingOpen(false);
    setEditingMode('edit');
    setLoadingFresh(true);
    try {
      const fresh = await getProductFreshById(product.id);
      if (fresh) {
        const mapped = productToForm(fresh);
        setForm(mapped);
        setSavedSnapshot(JSON.stringify(mapped));
        setSpecsOpen(hasFormSubSpecs(mapped));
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

  useEffect(() => {
    if (!initialOpenCreate) return;
    openNewProduct();
    onConsumeInitialCreate?.();
  }, [initialOpenCreate]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, categoryFilter]);

  const handleDuplicate = async (product: Product) => {
    if (duplicatingId) return;
    setDuplicatingId(product.id);
    try {
      const created = await duplicateProduct(
        product,
        products.map((p) => p.slug)
      );
      onToast(`"${created.name}" ডুপ্লিকেট হয়েছে (খসড়া অবস্থায়)`);
    } catch {
      onToast('প্রোডাক্ট ডুপ্লিকেট করা যায়নি');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleToggleActive = async (product: Product, nextActive: boolean) => {
    // Strictly block enabling while price is 0
    if (nextActive && (!Number.isFinite(product.price) || product.price <= 0)) {
      onToast('দাম ০ টাকা থাকলে প্রোডাক্ট চালু করা যাবে না — আগে দাম সেট করুন');
      return;
    }

    setTogglingId(product.id);
    try {
      await toggleProductActive(product.id, nextActive);
      onToast({
        message: nextActive ? `"${product.name}" চালু করা হয়েছে` : `"${product.name}" বন্ধ করা হয়েছে`,
        undoLabel: 'আনডু',
        onUndo: () => {
          void toggleProductActive(product.id, !nextActive);
        },
      });
    } catch {
      onToast('স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveInlinePrice = async (product: Product) => {
    const parsed = Number(inlinePriceValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      onToast('সঠিক দাম লিখুন (0 বা তার বেশি)');
      return;
    }
    setSavingInlinePrice(true);
    try {
      await updateProductPrice(product.id, Math.round(parsed));
      // If price was set to 0 on an active product, automatically set inactive to uphold the rule
      if (Math.round(parsed) <= 0 && product.active) {
        await toggleProductActive(product.id, false);
        onToast('দাম ০ হওয়ায় প্রোডাক্টটি খসড়া (বন্ধ) করা হয়েছে');
      } else {
        onToast(`দাম ${formatTaka(Math.round(parsed))} সেভ হয়েছে`);
      }
      setInlinePriceId(null);
    } catch {
      onToast('দাম আপডেট করা যায়নি');
    } finally {
      setSavingInlinePrice(false);
    }
  };

  const handleBulkToggle = async (nextActive: boolean) => {
    if (selectedIds.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    let updated = 0;
    let skippedZero = 0;
    try {
      for (const id of selectedIds) {
        const prod = products.find((p) => p.id === id);
        if (!prod) continue;
        if (nextActive && prod.price <= 0) {
          skippedZero += 1;
          continue;
        }
        if (prod.active !== nextActive) {
          await toggleProductActive(prod.id, nextActive);
          updated += 1;
        }
      }
      setSelectedIds([]);
      if (skippedZero > 0) {
        onToast(
          `${updated}টি আপডেট হয়েছে · ${skippedZero}টি দাম ০ থাকায় চালু করা হয়নি`
        );
      } else {
        onToast(`${updated}টি প্রোডাক্ট ${nextActive ? 'চালু' : 'বন্ধ'} হয়েছে`);
      }
    } catch {
      onToast('বাল্ক আপডেট সম্পন্ন করা যায়নি');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDropReorder = async (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      return;
    }
    const ordered = [...products];
    const fromIdx = ordered.findIndex((p) => p.id === draggingId);
    const toIdx = ordered.findIndex((p) => p.id === targetId);
    setDraggingId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    try {
      await reorderProducts(ordered.map((p) => p.id));
      onToast('প্রোডাক্টের ক্রম আপডেট হয়েছে');
    } catch {
      onToast('ক্রম আপডেট করা যায়নি');
    }
  };

  const focusProductField = (field: ProductFieldErrorKey) => {
    const idMap: Partial<Record<ProductFieldErrorKey, string>> = {
      name: 'prod-name',
      slug: 'prod-slug',
      price: 'prod-price',
      oldPrice: 'prod-old-price',
      sortOrder: 'prod-sort-order',
      deliveryFileUrl: 'prod-delivery-url',
      planName: 'prod-plan-name',
      duration: 'prod-duration',
      accountType: 'prod-account-type',
      deliveryMethod: 'prod-delivery-method',
      warranty: 'prod-warranty',
      taglineBn: 'prod-tag-bn',
      taglineEn: 'prod-tag-en',
      descriptionBn: 'prod-desc-bn',
      descriptionEn: 'prod-desc-en',
      featuresBn: 'prod-feat-bn',
      featuresEn: 'prod-feat-en',
      images: 'prod-image-0',
      demoUrl: 'prod-demo-url',
      demoPosterUrl: 'prod-demo-poster',
      onboardingSteps: 'prod-onboarding-section',
    };
    const targetId = idMap[field];
    if (!targetId) return;
    window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if ('focus' in el && typeof el.focus === 'function') {
          el.focus({ preventScroll: true });
        }
      }
    });
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const isNew = editingMode === 'new';
    const validation = validateAndBuildProductPayload(form, isNew);

    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setImageErrors(validation.imageErrors);
      setStepErrors(validation.stepErrors);
      setErrorMsg(validation.summaryMessage);
      if (validation.openSections.specs) setSpecsOpen(true);
      if (validation.openSections.demo) setDemoOpen(true);
      if (validation.openSections.onboarding) setOnboardingOpen(true);
      onToast({ message: validation.summaryMessage, variant: 'error' });
      focusProductField(validation.firstErrorField);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setFieldErrors({});
    setImageErrors({});
    setStepErrors({});

    try {
      const freshSaved = await saveProduct(validation.payload, isNew);

      const mapped = productToForm(freshSaved);
      setForm(mapped);
      setSavedSnapshot(JSON.stringify(mapped));
      setEditingMode('edit');
      onToast('প্রোডাক্ট সংরক্ষণ হয়েছে');
    } catch (error) {
      const classified = classifyProductSaveError(error);
      if (classified.kind === 'slug_exists') {
        setFieldErrors({ slug: classified.messageBn });
        focusProductField('slug');
      }
      setErrorMsg(classified.messageBn);
      onToast({ message: classified.messageBn, variant: 'error' });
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
      onDirtyChange?.(false);
      onToast('প্রোডাক্ট মুছে ফেলা হয়েছে');
    } catch {
      onToast('প্রোডাক্ট মুছে ফেলা যায়নি');
    } finally {
      setDeleting(false);
    }
  };

  // Counts for list filter chips
  const filterCounts = useMemo(() => {
    return {
      all: products.length,
      priced: products.filter((p) => p.price > 0).length,
      unpriced: products.filter((p) => p.price <= 0).length,
      active: products.filter((p) => p.active).length,
      inactive: products.filter((p) => !p.active).length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'priced' && p.price <= 0) return false;
      if (statusFilter === 'unpriced' && p.price > 0) return false;
      if (statusFilter === 'active' && !p.active) return false;
      if (statusFilter === 'inactive' && p.active) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.taglineBn.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const canDragReorder =
    viewMode === 'table' &&
    !searchQuery.trim() &&
    statusFilter === 'all' &&
    categoryFilter === 'all' &&
    totalPages === 1;

  // Full-Page Create / Edit Product View
  if (editingMode !== 'list') {
    const isNew = editingMode === 'new';
    const firstRawImage = form.images.find((u) => u.trim().length > 0) || '';
    const previewUrl = sanitizeProjectImageUrl(normalizeProductImageUrlInput(firstRawImage).value);
    const demoPosterPreviewUrl = sanitizeProjectImageUrl(
      normalizeProductImageUrlInput(form.demoPosterUrl).value
    );
    const unusedKeysCount = licenseKeys.filter((k) => !k.usedBy).length;
    const usedKeysCount = licenseKeys.filter((k) => Boolean(k.usedBy)).length;
    const priceNum = Number(form.price || 0);
    const hasSubSpecs = hasFormSubSpecs(form);
    const invalidReason =
      form.active && (!Number.isFinite(priceNum) || priceNum <= 0)
        ? 'দাম ০ হলে চালু করা যাবে না'
        : null;

    return (
      <div className="space-y-5 pb-20 min-[900px]:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (isDirty) {
                setLeaveConfirmOpen(true);
              } else {
                setEditingMode('list');
              }
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব প্রোডাক্ট</span>
          </button>
          <div className="flex items-center gap-2.5">
            {loadingFresh && (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#9AA7B0]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
                <span>রিফ্রেশ হচ্ছে…</span>
              </span>
            )}
            {!isNew && (
              <button
                type="button"
                onClick={() => setDeleteStep(1)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-3 py-1.5 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>মুছুন</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA]">
              {isNew ? 'নতুন প্রোডাক্ট' : `প্রোডাক্ট এডিট: ${form.name}`}
            </h1>
            {priceNum <= 0 && (
              <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/14 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                খসড়া · দাম ০
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[#9AA7B0]">
            {isNew
              ? 'নতুন প্রোডাক্ট ডিফল্টভাবে খসড়া (বন্ধ) অবস্থায় তৈরি হয় — দাম সেট করে চালু করুন।'
              : 'পরিবর্তন করলে নিচে সংরক্ষণ বার দেখাবে।'}
          </p>
        </div>

        <form onSubmit={handleSave} noValidate className="space-y-5">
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
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    clearFieldError('name');
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: isNew && !prev.slug ? toSlug(nextName) : prev.slug,
                    }));
                  }}
                  placeholder="যেমন: XADIK AI Starter Kit"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={`${adminInputClass} ${
                    fieldErrors.name ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.name && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="prod-slug" className={adminLabelClass}>
                  স্লাগ (URL) * {isNew ? '' : '(লক করা)'}
                </label>
                <input
                  id="prod-slug"
                  type="text"
                  disabled={!isNew}
                  value={form.slug}
                  onChange={(e) => {
                    clearFieldError('slug');
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="xadik-ai-starter-kit"
                  aria-invalid={Boolean(fieldErrors.slug)}
                  className={`${adminInputClass} ${
                    fieldErrors.slug ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.slug && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">{fieldErrors.slug}</p>
                )}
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
                  দাম (৳) — ০ হলে খসড়া থাকবে
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.price}
                  onChange={(e) => {
                    const nextPrice = e.target.value;
                    const parsed = Number(nextPrice || 0);
                    clearFieldError('price');
                    setForm((prev) => ({
                      ...prev,
                      price: nextPrice,
                      active: Number.isFinite(parsed) && parsed <= 0 ? false : prev.active,
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.price)}
                  className={`${adminInputClass} tabular-nums ${
                    fieldErrors.price ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.price && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.price}
                  </p>
                )}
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
                  onChange={(e) => {
                    clearFieldError('oldPrice');
                    setForm((prev) => ({ ...prev, oldPrice: e.target.value }));
                  }}
                  placeholder="0"
                  aria-invalid={Boolean(fieldErrors.oldPrice)}
                  className={`${adminInputClass} tabular-nums ${
                    fieldErrors.oldPrice ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.oldPrice ? (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.oldPrice}
                  </p>
                ) : (
                  <p className="mt-1 text-[11.5px] text-[#9AA7B0]">
                    ০ বা খালি রাখলে পুরোনো দাম দেখাবে না
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                <label className="inline-flex items-center gap-3 text-[14px] text-[#F4F1EA]">
                  <ToggleSwitch
                    checked={form.active}
                    disabled={priceNum <= 0}
                    onChange={(next) => {
                      if (next && priceNum <= 0) {
                        onToast({
                          message: 'দাম ০ টাকা থাকলে প্রোডাক্ট চালু করা যাবে না — আগে দাম সেট করুন।',
                          variant: 'error',
                        });
                        return;
                      }
                      clearFieldError('price');
                      setForm((prev) => ({ ...prev, active: next }));
                    }}
                    label="চালু (Active)"
                  />
                  <span>
                    স্টোরে চালু (Active)
                    {priceNum <= 0 && (
                      <span className="ml-2 text-[12px] text-[#E9A426]">(আগে দাম দিন)</span>
                    )}
                  </span>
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
                  type="text"
                  inputMode="url"
                  value={form.deliveryFileUrl}
                  onChange={(e) => {
                    clearFieldError('deliveryFileUrl');
                    setForm((prev) => ({ ...prev, deliveryFileUrl: e.target.value }));
                  }}
                  placeholder="https://drive.google.com/..."
                  aria-invalid={Boolean(fieldErrors.deliveryFileUrl)}
                  className={`${adminInputClass} ${
                    fieldErrors.deliveryFileUrl ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.deliveryFileUrl && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.deliveryFileUrl}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Optional Subscription / Manual Specs — COLLAPSED BY DEFAULT WHEN EMPTY */}
          <AdminCollapsible
            open={specsOpen}
            onToggle={setSpecsOpen}
            title="সাবস্ক্রিপশন ও ডেলিভারি বিবরণ (ঐচ্ছিক)"
            subtitle="প্ল্যান, মেয়াদ, অ্যাকাউন্ট ধরন ও ওয়ারেন্টি — খালি ঘর পাবলিক পেজে দেখাবে না"
            badge={hasSubSpecs ? 'পূরণ করা আছে' : 'ঐচ্ছিক'}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-plan-name" className={adminLabelClass}>
                  প্ল্যানের নাম (Plan Name)
                </label>
                <input
                  id="prod-plan-name"
                  type="text"
                  value={form.planName}
                  onChange={(e) => {
                    clearFieldError('planName');
                    setForm((prev) => ({ ...prev, planName: e.target.value }));
                  }}
                  placeholder="যেমন: Pro / Plus"
                  aria-invalid={Boolean(fieldErrors.planName)}
                  className={`${adminInputClass} ${
                    fieldErrors.planName ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.planName && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.planName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-duration" className={adminLabelClass}>
                  মেয়াদ (Duration)
                </label>
                <input
                  id="prod-duration"
                  type="text"
                  value={form.duration}
                  onChange={(e) => {
                    clearFieldError('duration');
                    setForm((prev) => ({ ...prev, duration: e.target.value }));
                  }}
                  placeholder="যেমন: ১ মাস / ১ বছর"
                  aria-invalid={Boolean(fieldErrors.duration)}
                  className={`${adminInputClass} ${
                    fieldErrors.duration ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.duration && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.duration}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-account-type" className={adminLabelClass}>
                  অ্যাকাউন্টের ধরন (Account Type)
                </label>
                <input
                  id="prod-account-type"
                  type="text"
                  value={form.accountType}
                  onChange={(e) => {
                    clearFieldError('accountType');
                    setForm((prev) => ({ ...prev, accountType: e.target.value }));
                  }}
                  placeholder="যেমন: নিজের ইমেইল / শেয়ার্ড"
                  aria-invalid={Boolean(fieldErrors.accountType)}
                  className={`${adminInputClass} ${
                    fieldErrors.accountType ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.accountType && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.accountType}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-delivery-method" className={adminLabelClass}>
                  ডেলিভারি পদ্ধতি (Delivery Method)
                </label>
                <input
                  id="prod-delivery-method"
                  type="text"
                  value={form.deliveryMethod}
                  onChange={(e) => {
                    clearFieldError('deliveryMethod');
                    setForm((prev) => ({ ...prev, deliveryMethod: e.target.value }));
                  }}
                  placeholder="যেমন: WhatsApp / ইমেইল অ্যাক্টিভেশন"
                  aria-invalid={Boolean(fieldErrors.deliveryMethod)}
                  className={`${adminInputClass} ${
                    fieldErrors.deliveryMethod ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.deliveryMethod && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.deliveryMethod}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-warranty" className={adminLabelClass}>
                  ওয়ারেন্টি ও সাপোর্ট (Warranty)
                </label>
                <input
                  id="prod-warranty"
                  type="text"
                  value={form.warranty}
                  onChange={(e) => {
                    clearFieldError('warranty');
                    setForm((prev) => ({ ...prev, warranty: e.target.value }));
                  }}
                  placeholder="যেমন: পুরো মেয়াদ জুড়ে সাপোর্ট"
                  aria-invalid={Boolean(fieldErrors.warranty)}
                  className={`${adminInputClass} ${
                    fieldErrors.warranty ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.warranty && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.warranty}
                  </p>
                )}
              </div>
            </div>
          </AdminCollapsible>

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
                  onChange={(e) => {
                    clearFieldError('taglineBn');
                    setForm((prev) => ({ ...prev, taglineBn: e.target.value }));
                  }}
                  aria-invalid={Boolean(fieldErrors.taglineBn)}
                  className={`${adminInputClass} ${
                    fieldErrors.taglineBn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.taglineBn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.taglineBn}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="prod-tag-en" className={adminLabelClass}>
                  Tagline (English)
                </label>
                <input
                  id="prod-tag-en"
                  type="text"
                  value={form.taglineEn}
                  onChange={(e) => {
                    clearFieldError('taglineEn');
                    setForm((prev) => ({ ...prev, taglineEn: e.target.value }));
                  }}
                  aria-invalid={Boolean(fieldErrors.taglineEn)}
                  className={`${adminInputClass} ${
                    fieldErrors.taglineEn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.taglineEn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.taglineEn}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-desc-bn" className={adminLabelClass}>
                  বিস্তারিত বিবরণ (বাংলা)
                </label>
                <textarea
                  id="prod-desc-bn"
                  rows={4}
                  value={form.descriptionBn}
                  onChange={(e) => {
                    clearFieldError('descriptionBn');
                    setForm((prev) => ({ ...prev, descriptionBn: e.target.value }));
                  }}
                  aria-invalid={Boolean(fieldErrors.descriptionBn)}
                  className={`${adminInputClass} ${
                    fieldErrors.descriptionBn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.descriptionBn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.descriptionBn}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="prod-desc-en" className={adminLabelClass}>
                  Description (English)
                </label>
                <textarea
                  id="prod-desc-en"
                  rows={4}
                  value={form.descriptionEn}
                  onChange={(e) => {
                    clearFieldError('descriptionEn');
                    setForm((prev) => ({ ...prev, descriptionEn: e.target.value }));
                  }}
                  aria-invalid={Boolean(fieldErrors.descriptionEn)}
                  className={`${adminInputClass} ${
                    fieldErrors.descriptionEn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.descriptionEn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.descriptionEn}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-feat-bn" className={adminLabelClass}>
                  ফিচার তালিকা — বাংলা (প্রতি লাইনে একটি)
                </label>
                <textarea
                  id="prod-feat-bn"
                  rows={4}
                  value={form.featuresBnText}
                  onChange={(e) => {
                    clearFieldError('featuresBn');
                    setForm((prev) => ({ ...prev, featuresBnText: e.target.value }));
                  }}
                  placeholder={'অটো সেটআপ গাইড\nলাইফটাইম আপডেট'}
                  aria-invalid={Boolean(fieldErrors.featuresBn)}
                  className={`${adminInputClass} ${
                    fieldErrors.featuresBn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.featuresBn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.featuresBn}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="prod-feat-en" className={adminLabelClass}>
                  Features — English (one per line)
                </label>
                <textarea
                  id="prod-feat-en"
                  rows={4}
                  value={form.featuresEnText}
                  onChange={(e) => {
                    clearFieldError('featuresEn');
                    setForm((prev) => ({ ...prev, featuresEnText: e.target.value }));
                  }}
                  placeholder={'Auto setup guide\nLifetime updates'}
                  aria-invalid={Boolean(fieldErrors.featuresEn)}
                  className={`${adminInputClass} ${
                    fieldErrors.featuresEn ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.featuresEn && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.featuresEn}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Images list + live preview of first image */}
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                  প্রোডাক্টের ছবি (URL)
                </h2>
                <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                  ঐচ্ছিক — খালি রাখলে সুন্দর মনোগ্রাম কার্ড দেখাবে, অথবা https://... বা /favicon.svg দিন
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) =>
                    prev.images.length < 10 ? { ...prev, images: [...prev.images, ''] } : prev
                  )
                }
                className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#2DD4BF] hover:border-[#2DD4BF]/50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>ছবি যোগ</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-[1fr_200px]">
              <div className="space-y-2.5">
                {form.images.map((url, idx) => {
                  const rowErr = imageErrors[idx];
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                        <input
                          id={idx === 0 ? 'prod-image-0' : `prod-image-${idx}`}
                          type="text"
                          inputMode="url"
                          value={url}
                          onChange={(e) => {
                            const val = e.target.value;
                            clearFieldError('images');
                            setImageErrors((prev) => {
                              if (!prev[idx]) return prev;
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            });
                            setForm((prev) => {
                              const next = [...prev.images];
                              next[idx] = val;
                              return { ...prev, images: next };
                            });
                          }}
                          placeholder={`ছবির URL #${idx + 1} (https://... বা /favicon.svg)`}
                          aria-invalid={Boolean(rowErr)}
                          className={`${adminInputClass} min-w-0 flex-1 ${
                            rowErr ? 'border-[#F87171] focus:border-[#F87171]' : ''
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ kind: 'gallery', idx })}
                          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:border-[#2DD4BF]/60"
                        >
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>মিডিয়া</span>
                        </button>
                        {form.images.length > 1 && (
                          <button
                            type="button"
                            aria-label="ছবি সরান"
                            onClick={() => {
                              clearFieldError('images');
                              setImageErrors({});
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }));
                            }}
                            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.10] bg-[#0B0F14] text-[#9AA7B0] hover:border-[#F87171]/40 hover:text-[#F87171]"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      {rowErr && (
                        <p className="text-[12px] font-medium text-[#F87171]">{rowErr}</p>
                      )}
                    </div>
                  );
                })}
                {fieldErrors.images && Object.keys(imageErrors).length === 0 && (
                  <p className="text-[12px] font-medium text-[#F87171]">{fieldErrors.images}</p>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[12px] text-[#9AA7B0]">প্রথম ছবির প্রিভিউ</p>
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0B0F14]">
                  <ProjectMedia name={form.name || 'X'} imageUrl={previewUrl || ''} />
                </div>
              </div>
            </div>
          </div>

          {/* Live Demo Phone Frame Settings — COLLAPSED BY DEFAULT */}
          <AdminCollapsible
            open={demoOpen}
            onToggle={setDemoOpen}
            title="লাইভ ডেমো সেটিংস (ঐচ্ছিক)"
            subtitle="ফোন ফ্রেমের ভেতর লাইভ ডেমো URL ও পোস্টার ছবি — খালি রাখলে পোস্টার + ডেমো বুক বাটন দেখাবে"
            badge={form.demoUrl.trim() ? 'ডেমো যুক্ত' : 'খালি'}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prod-demo-url" className={adminLabelClass}>
                  ডেমো URL (https://...)
                </label>
                <input
                  id="prod-demo-url"
                  type="text"
                  inputMode="url"
                  value={form.demoUrl}
                  onChange={(e) => {
                    clearFieldError('demoUrl');
                    setForm((prev) => ({ ...prev, demoUrl: e.target.value }));
                  }}
                  placeholder="https://pay-verify-bd.web.app"
                  aria-invalid={Boolean(fieldErrors.demoUrl)}
                  className={`${adminInputClass} ${
                    fieldErrors.demoUrl ? 'border-[#F87171] focus:border-[#F87171]' : ''
                  }`}
                />
                {fieldErrors.demoUrl ? (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.demoUrl}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                    পাবলিক ভিজিটর “ডেমো চালু করুন” ট্যাপ করলেই কেবল এই URL লোড হবে।
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-demo-poster" className={adminLabelClass}>
                  ডেমো পোস্টার ছবি (ঐচ্ছিক — খালি রাখলে প্রোডাক্টের প্রথম ছবি দেখাবে)
                </label>
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    id="prod-demo-poster"
                    type="text"
                    inputMode="url"
                    value={form.demoPosterUrl}
                    onChange={(e) => {
                      clearFieldError('demoPosterUrl');
                      setForm((prev) => ({ ...prev, demoPosterUrl: e.target.value }));
                    }}
                    placeholder="https://.../demo-poster.png অথবা /og-image.png"
                    aria-invalid={Boolean(fieldErrors.demoPosterUrl)}
                    className={`${adminInputClass} min-w-0 flex-1 ${
                      fieldErrors.demoPosterUrl ? 'border-[#F87171] focus:border-[#F87171]' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setPickerTarget({ kind: 'demoPoster' })}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-2 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:border-[#2DD4BF]/60"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মিডিয়া</span>
                  </button>
                </div>
                {fieldErrors.demoPosterUrl && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                    {fieldErrors.demoPosterUrl}
                  </p>
                )}
                {demoPosterPreviewUrl && (
                  <div className="mt-2.5 h-24 w-16 overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#0B0F14]">
                    <img
                      src={demoPosterPreviewUrl}
                      alt="ডেমো পোস্টার প্রিভিউ"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </AdminCollapsible>

          {/* Onboarding Steps — COLLAPSED BY DEFAULT */}
          <div id="prod-onboarding-section">
            <AdminCollapsible
              open={onboardingOpen}
              onToggle={setOnboardingOpen}
              title="অনবোর্ডিং ধাপ (ঐচ্ছিক)"
              subtitle="অর্ডার ডেলিভারির পর কাস্টমার পোর্টালে দেখানো সেটআপ চেকলিস্ট, গাইড লিংক ও ভিডিও"
              badge={
                form.onboardingSteps.length > 0
                  ? `${form.onboardingSteps.length}টি ধাপ`
                  : 'খালি'
              }
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearFieldError('onboardingSteps');
                      setForm((prev) => {
                        if (prev.onboardingSteps.length >= 12) return prev;
                        const nextIdx = prev.onboardingSteps.length + 1;
                        return {
                          ...prev,
                          onboardingSteps: [
                            ...prev.onboardingSteps,
                            {
                              id: `step-${Date.now().toString(36)}-${nextIdx}`,
                              titleBn: '',
                              titleEn: '',
                            },
                          ],
                        };
                      });
                    }}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-1.5 text-[13px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>নতুন ধাপ যোগ</span>
                  </button>

                  {form.onboardingSteps.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearFieldError('onboardingSteps');
                        setForm((prev) => ({
                          ...prev,
                          onboardingSteps: EXAMPLE_ONBOARDING_STEPS.map((s) => ({ ...s })),
                        }));
                      }}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                    >
                      <span>উদাহরণ ধাপ লোড করুন (পরিবর্তনযোগ্য)</span>
                    </button>
                  )}
                </div>

                {form.onboardingSteps.length === 0 ? (
                  <p className="rounded-[12px] border border-white/[0.06] bg-[#0B0F14] px-4 py-3 text-[13px] text-[#9AA7B0]">
                    কোনো অনবোর্ডিং ধাপ নেই — খালি রাখলে কাস্টমার পোর্টালে সাধারণ অ্যাক্সেস কার্ড দেখাবে।
                  </p>
                ) : (
                  <div className="space-y-3">
                    {form.onboardingSteps.map((step, idx) => {
                      const sErr = stepErrors[idx];
                      return (
                        <div
                          key={step.id}
                          className="rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-3.5"
                        >
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-[#2DD4BF]">
                              ধাপ #{idx + 1}
                              {step.isExample && (
                                <span className="ml-2 rounded-full bg-[#E9A426]/15 px-2 py-0.5 text-[10px] text-[#E9A426]">
                                  উদাহরণ — এডিট করুন
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    if (idx <= 0) return prev;
                                    const [moved] = list.splice(idx, 1);
                                    list.splice(idx - 1, 0, moved);
                                    return { ...prev, onboardingSteps: list };
                                  })
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-white/[0.1] px-2 text-[11px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA] disabled:opacity-35"
                              >
                                উপরে
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.onboardingSteps.length - 1}
                                onClick={() =>
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    if (idx >= list.length - 1) return prev;
                                    const [moved] = list.splice(idx, 1);
                                    list.splice(idx + 1, 0, moved);
                                    return { ...prev, onboardingSteps: list };
                                  })
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-white/[0.1] px-2 text-[11px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA] disabled:opacity-35"
                              >
                                নিচে
                              </button>
                              <button
                                type="button"
                                aria-label="ধাপ মুছুন"
                                onClick={() => {
                                  clearFieldError('onboardingSteps');
                                  setStepErrors({});
                                  setForm((prev) => ({
                                    ...prev,
                                    onboardingSteps: prev.onboardingSteps.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }));
                                }}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.1] text-[#9AA7B0] hover:border-[#F87171]/50 hover:text-[#F87171]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className={adminLabelClass}>ধাপের শিরোনাম (বাংলা) *</label>
                              <input
                                type="text"
                                value={step.titleBn}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  clearFieldError('onboardingSteps');
                                  setStepErrors((prev) => {
                                    if (!prev[idx]?.title) return prev;
                                    const next = { ...prev };
                                    next[idx] = { ...next[idx], title: undefined };
                                    return next;
                                  });
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    list[idx] = { ...list[idx], titleBn: val, isExample: false };
                                    return { ...prev, onboardingSteps: list };
                                  });
                                }}
                                placeholder="যেমন: ডোমেইন ও SSL যুক্ত করুন"
                                className={`${adminInputClass} ${
                                  sErr?.title ? 'border-[#F87171] focus:border-[#F87171]' : ''
                                }`}
                              />
                              {sErr?.title && (
                                <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                                  {sErr.title}
                                </p>
                              )}
                            </div>
                            <div>
                              <label className={adminLabelClass}>Step Title (English)</label>
                              <input
                                type="text"
                                value={step.titleEn}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  clearFieldError('onboardingSteps');
                                  setStepErrors((prev) => {
                                    if (!prev[idx]?.title) return prev;
                                    const next = { ...prev };
                                    next[idx] = { ...next[idx], title: undefined };
                                    return next;
                                  });
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    list[idx] = { ...list[idx], titleEn: val, isExample: false };
                                    return { ...prev, onboardingSteps: list };
                                  });
                                }}
                                placeholder="e.g. Connect domain & SSL"
                                className={adminInputClass}
                              />
                            </div>
                            <div>
                              <label className={adminLabelClass}>গাইড / অ্যাকশন লিংক (ঐচ্ছিক)</label>
                              <input
                                type="text"
                                inputMode="url"
                                value={step.linkUrl ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  clearFieldError('onboardingSteps');
                                  setStepErrors((prev) => {
                                    if (!prev[idx]?.linkUrl) return prev;
                                    const next = { ...prev };
                                    next[idx] = { ...next[idx], linkUrl: undefined };
                                    return next;
                                  });
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    list[idx] = { ...list[idx], linkUrl: val };
                                    return { ...prev, onboardingSteps: list };
                                  });
                                }}
                                placeholder="https://docs..."
                                className={`${adminInputClass} ${
                                  sErr?.linkUrl ? 'border-[#F87171] focus:border-[#F87171]' : ''
                                }`}
                              />
                              {sErr?.linkUrl && (
                                <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                                  {sErr.linkUrl}
                                </p>
                              )}
                            </div>
                            <div>
                              <label className={adminLabelClass}>ভিডিও টিউটোরিয়াল URL (ঐচ্ছিক)</label>
                              <input
                                type="text"
                                inputMode="url"
                                value={step.videoUrl ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  clearFieldError('onboardingSteps');
                                  setStepErrors((prev) => {
                                    if (!prev[idx]?.videoUrl) return prev;
                                    const next = { ...prev };
                                    next[idx] = { ...next[idx], videoUrl: undefined };
                                    return next;
                                  });
                                  setForm((prev) => {
                                    const list = [...prev.onboardingSteps];
                                    list[idx] = { ...list[idx], videoUrl: val };
                                    return { ...prev, onboardingSteps: list };
                                  });
                                }}
                                placeholder="https://youtube.com/..."
                                className={`${adminInputClass} ${
                                  sErr?.videoUrl ? 'border-[#F87171] focus:border-[#F87171]' : ''
                                }`}
                              />
                              {sErr?.videoUrl && (
                                <p className="mt-1.5 text-[12px] font-medium text-[#F87171]">
                                  {sErr.videoUrl}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </AdminCollapsible>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#F87171]"
            >
              {errorMsg}
            </p>
          )}

          {/* Sticky Dirty Save Bar — Appears ONLY when form has unsaved edits */}
          <AdminDirtyBar
            dirty={isDirty || isNew}
            saving={saving}
            disabled={Boolean(invalidReason)}
            disabledHint={invalidReason ?? undefined}
            submitLabel={isNew ? 'প্রোডাক্ট তৈরি করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
            onReset={
              isDirty
                ? () => {
                    setForm(JSON.parse(savedSnapshot) as ProductFormState);
                    setErrorMsg(null);
                    setFieldErrors({});
                    setImageErrors({});
                    setStepErrors({});
                  }
                : undefined
            }
          />
        </form>

        {/* License Keys Section (collapsed by default unless user expands) */}
        {form.deliveryType === 'license' && (
          <AdminCollapsible
            storageKey="xadik_admin_prod_keys"
            defaultOpen={false}
            title="লাইসেন্স কী পুল"
            subtitle="অটো-ডেলিভারি কী যোগ ও পরিচালনা করুন"
            badge={!isNew ? `অব্যবহৃত ${unusedKeysCount} · ব্যবহৃত ${usedKeysCount}` : 'আগে সেভ করুন'}
          >
            {isNew ? (
              <p className="text-[13px] text-[#9AA7B0]">
                লাইসেন্স কী যোগ করতে প্রথমে প্রোডাক্টটি সেভ করুন।
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="bulk-license-keys" className={adminLabelClass}>
                    একসাথে কী যোগ করুন (এক লাইনে একটা)
                  </label>
                  <textarea
                    id="bulk-license-keys"
                    rows={3}
                    value={bulkKeysInput}
                    onChange={(e) => setBulkKeysInput(e.target.value)}
                    placeholder={'XXXX-YYYY-ZZZZ-1111\nXXXX-YYYY-ZZZZ-2222'}
                    className={`${adminInputClass} font-mono text-[13px]`}
                  />
                  <button
                    type="button"
                    disabled={addingKeys || !bulkKeysInput.trim()}
                    onClick={() => void handleBulkAddKeys()}
                    className="bg-gradient-accent mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] px-5 py-2 text-[14px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingKeys ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>যোগ করুন</span>
                  </button>
                </div>

                <div className="mt-4 divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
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
          </AdminCollapsible>
        )}

        <ConfirmDialog
          open={leaveConfirmOpen}
          title="অসংরক্ষিত পরিবর্তন বাতিল করবেন?"
          description="প্রোডাক্টের কিছু পরিবর্তন এখনো সংরক্ষণ করা হয়নি।"
          confirmLabel="ফিরে যান"
          cancelLabel="থাকুন"
          danger
          onCancel={() => setLeaveConfirmOpen(false)}
          onConfirm={() => {
            setLeaveConfirmOpen(false);
            setEditingMode('list');
            onDirtyChange?.(false);
          }}
        />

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
          open={pickerTarget !== null}
          items={mediaItems}
          onSelect={(pickedUrl) => {
            if (!pickerTarget) return;
            if (pickerTarget.kind === 'demoPoster') {
              setForm((prev) => ({ ...prev, demoPosterUrl: pickedUrl }));
              return;
            }
            setForm((prev) => {
              const next = [...prev.images];
              next[pickerTarget.idx] = pickedUrl;
              return { ...prev, images: next };
            });
          }}
          onClose={() => setPickerTarget(null)}
        />
      </div>
    );
  }

  // Products List View (Search + Status/Category Filter + Table/Grid + Inline Price + Bulk + Drag-Reorder)
  const statusChips: Array<{ id: ProductStatusFilter; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: filterCounts.all },
    { id: 'priced', label: 'দাম সেট আছে', count: filterCounts.priced },
    { id: 'unpriced', label: 'দাম বাকি', count: filterCounts.unpriced },
    { id: 'active', label: 'চালু', count: filterCounts.active },
    { id: 'inactive', label: 'বন্ধ / খসড়া', count: filterCounts.inactive },
  ];

  const allOnPageSelected =
    pagedProducts.length > 0 && pagedProducts.every((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">প্রোডাক্ট</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            দাম দ্রুত এডিট করুন, ড্র্যাগ করে ক্রম সাজান এবং লাইসেন্স স্টক দেখুন
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#12181F] p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="তালিকা ভিউ"
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] transition-colors ${
                viewMode === 'table'
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="গ্রিড ভিউ"
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] transition-colors ${
                viewMode === 'grid'
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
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
      </div>

      {/* Filter Chips + Search + Category */}
      <div className="space-y-3">
        <div className="admin-no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap">
          {statusChips.map((chip) => {
            const active = statusFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setStatusFilter(chip.id)}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                    active
                      ? 'bg-[#0B0F14]/20 text-[#0B0F14]'
                      : chip.id === 'unpriced' && chip.count > 0
                        ? 'bg-[#E9A426]/20 text-[#E9A426]'
                        : 'bg-white/[0.06] text-[#9AA7B0]'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="প্রোডাক্টের নাম বা স্লাগ খুঁজুন…"
              className={`${adminInputClass} pl-10`}
            />
          </div>
          <select
            aria-label="ক্যাটাগরি ফিল্টার"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`${adminInputClass} sm:w-[210px]`}
          >
            <option value="all">সব ক্যাটাগরি</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.labelBn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Toolbar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2.5">
          <span className="text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
            {selectedIds.length}টি নির্বাচিত
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkToggle(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] bg-gradient-accent px-3 py-1.5 text-[12px] font-bold text-[#0B0F14] disabled:opacity-50"
            >
              চালু করুন
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkToggle(false)}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.15] bg-[#12181F] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] disabled:opacity-50"
            >
              বন্ধ করুন
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] px-2.5 text-[12px] text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <AdminEmptyState
          icon={Package}
          title={
            products.length === 0
              ? 'এখনো কোনো প্রোডাক্ট যোগ করা হয়নি'
              : 'এই ফিল্টারে কোনো প্রোডাক্ট নেই'
          }
          description={
            products.length === 0
              ? 'ডিজিটাল প্রোডাক্ট তৈরি করে দাম সেট করুন এবং স্টোরে প্রকাশ করুন।'
              : 'সার্চ বা ফিল্টার পরিবর্তন করে আবার দেখুন।'
          }
          actionLabel={products.length === 0 ? 'নতুন প্রোডাক্ট তৈরি করুন' : undefined}
          onAction={products.length === 0 ? openNewProduct : undefined}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagedProducts.map((product) => {
            const isDraft = product.price <= 0;
            const licenseCount =
              product.deliveryType === 'license' ? licenseStockMap[product.id] : undefined;
            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
                    <ProjectMedia name={product.name} imageUrl={product.imageUrl} />
                    {isDraft && (
                      <span className="absolute top-2.5 left-2.5 rounded-full border border-[#E9A426]/40 bg-[#0B0F14]/85 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                        খসড়া
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <h2 className="font-display line-clamp-1 text-[15px] font-bold text-[#F4F1EA]">
                      {product.name}
                    </h2>
                    <DeliveryTypeLabel type={product.deliveryType} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#9AA7B0]">
                    <span>{getProductCategoryLabel(product.category, 'bn')}</span>
                    <span className="tabular-nums">· বিক্রি {product.salesCount}</span>
                    {licenseCount !== undefined && (
                      <button
                        type="button"
                        onClick={() => onOpenLicenses?.()}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          licenseCount <= 3
                            ? 'bg-[#E9A426]/15 text-[#E9A426]'
                            : 'bg-[#2DD4BF]/12 text-[#2DD4BF]'
                        }`}
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>{licenseCount} কী</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  {product.price > 0 ? (
                    <span className="font-display text-[16px] font-extrabold text-[#E9A426] tabular-nums">
                      {formatTaka(product.price)}
                    </span>
                  ) : (
                    <span className="text-[12px] font-semibold text-[#E9A426]">দাম সেট হয়নি</span>
                  )}

                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={product.active}
                      disabled={togglingId === product.id}
                      onChange={(next) => void handleToggleActive(product, next)}
                      label={`${product.name} চালু/বন্ধ`}
                    />
                    <button
                      type="button"
                      onClick={() => void openEditProduct(product)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.10] bg-[#0B0F14] text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                      aria-label="এডিট"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Select-all header strip */}
          <div className="flex items-center justify-between px-2 text-[12px] text-[#9AA7B0]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allOnPageSelected}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedIds((prev) =>
                      Array.from(new Set([...prev, ...pagedProducts.map((p) => p.id)]))
                    );
                  } else {
                    const pageSet = new Set(pagedProducts.map((p) => p.id));
                    setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
                  }
                }}
                className="h-4 w-4 accent-[#2DD4BF]"
              />
              <span>এই পেজের সব নির্বাচন করুন</span>
            </label>
            {canDragReorder && (
              <span className="hidden sm:inline">ড্র্যাগ করে ক্রম সাজাতে পারবেন</span>
            )}
          </div>

          {pagedProducts.map((product) => {
            const isDraft = product.price <= 0;
            const isSelected = selectedIds.includes(product.id);
            const isEditingPrice = inlinePriceId === product.id;
            const licenseCount =
              product.deliveryType === 'license' ? licenseStockMap[product.id] : undefined;

            return (
              <div
                key={product.id}
                draggable={canDragReorder}
                onDragStart={() => setDraggingId(product.id)}
                onDragOver={(e) => {
                  if (canDragReorder) e.preventDefault();
                }}
                onDrop={() => {
                  if (canDragReorder) void handleDropReorder(product.id);
                }}
                className={`flex flex-col gap-3 rounded-[18px] border bg-[#12181F] p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  draggingId === product.id
                    ? 'border-[#2DD4BF]/60 opacity-70'
                    : isSelected
                      ? 'border-[#2DD4BF]/40'
                      : 'border-white/[0.06]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <input
                    type="checkbox"
                    aria-label={`${product.name} নির্বাচন`}
                    checked={isSelected}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, product.id]
                          : prev.filter((id) => id !== product.id)
                      )
                    }
                    className="h-4 w-4 shrink-0 accent-[#2DD4BF]"
                  />
                  {canDragReorder && (
                    <span
                      title="ড্র্যাগ করে সরান"
                      className="hidden cursor-grab text-[#9AA7B0]/50 hover:text-[#F4F1EA] sm:inline-flex"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                  <div className="h-12 w-14 shrink-0 overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#0B0F14]">
                    <ProjectMedia name={product.name} imageUrl={product.imageUrl} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                        {product.name}
                      </h2>
                      {isDraft && (
                        <span className="rounded-full border border-[#E9A426]/40 bg-[#E9A426]/14 px-2 py-0.5 text-[10px] font-bold text-[#E9A426]">
                          খসড়া
                        </span>
                      )}
                      <DeliveryTypeLabel type={product.deliveryType} />
                      {licenseCount !== undefined && (
                        <button
                          type="button"
                          onClick={() => onOpenLicenses?.()}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            licenseCount <= 3
                              ? 'border border-[#E9A426]/35 bg-[#E9A426]/14 text-[#E9A426]'
                              : 'border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                          }`}
                        >
                          <KeyRound className="h-3 w-3" aria-hidden="true" />
                          <span>{licenseCount} কী</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#9AA7B0]">
                      <span>{getProductCategoryLabel(product.category, 'bn')}</span>
                      <span className="tabular-nums">বিক্রি: {product.salesCount}</span>

                      {isEditingPrice ? (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={inlinePriceValue}
                            onChange={(e) => setInlinePriceValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveInlinePrice(product);
                              } else if (e.key === 'Escape') {
                                setInlinePriceId(null);
                              }
                            }}
                            autoFocus
                            className="h-7 w-24 rounded-[8px] border border-[#2DD4BF] bg-[#0B0F14] px-2 text-[12px] font-bold text-[#F4F1EA] tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingInlinePrice}
                            onClick={() => void handleSaveInlinePrice(product)}
                            aria-label="দাম সংরক্ষণ"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] bg-[#2DD4BF] text-[#0B0F14]"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setInlinePriceId(null)}
                            aria-label="বাতিল"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.10] text-[#9AA7B0]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setInlinePriceId(product.id);
                            setInlinePriceValue(String(product.price));
                          }}
                          title="দ্রুত দাম এডিট করুন"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-1.5 py-0.5 transition-colors hover:bg-white/[0.06]"
                        >
                          {product.price > 0 ? (
                            <span className="font-display font-bold text-[#E9A426] tabular-nums">
                              {formatTaka(product.price)}
                            </span>
                          ) : (
                            <span className="font-semibold text-[#E9A426]">দাম বসান (৳০)</span>
                          )}
                          <Pencil className="h-3 w-3 text-[#9AA7B0]" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2.5 border-t border-white/[0.06] pt-3 sm:justify-end sm:border-0 sm:pt-0">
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

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={duplicatingId === product.id}
                      onClick={() => void handleDuplicate(product)}
                      title="ডুপ্লিকেট"
                      aria-label="ডুপ্লিকেট"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:opacity-50"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void openEditProduct(product)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>এডিট</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-1 text-[13px] text-[#9AA7B0]">
          <span className="tabular-nums">
            পৃষ্ঠা {safePage} / {totalPages} (মোট {filteredProducts.length}টি)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.10] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] disabled:opacity-40"
            >
              আগের
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.10] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#F4F1EA] disabled:opacity-40"
            >
              পরের
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
