import {
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Package,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  bulkAddLicenseKeys,
  deleteLicenseKey,
  subscribeToLicenseKeys,
} from '../../services/adminService';
import type { AlertSettings } from '../../types/adminGrowth';
import type { Order } from '../../types/order';
import type { LicenseKeyDoc, Product } from '../../types/product';
import { formatOrderDate, formatTaka, normalizeOrderPhone } from '../../utils/format';
import {
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  copyAdminText,
  DeliveryTypeLabel,
  OrderStatusPill,
  type AdminToastPayload,
} from './adminUi';

interface AdminLicensesDeliveryProps {
  products: Product[];
  orders: Order[];
  licenseStockMap: Record<string, number>;
  alertSettings: AlertSettings;
  onOpenOrder: (orderId: string) => void;
  onToast: (payload: AdminToastPayload) => void;
}

function maskKey(key: string): string {
  if (key.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, key.length - 4))}${key.slice(-4)}`;
}

function buildResendWhatsAppUrl(order: Order): string {
  const clean = normalizeOrderPhone(order.buyerPhone);
  const target = /^01[3-9][0-9]{8}$/.test(clean)
    ? `88${clean}`
    : order.buyerPhone.replace(/\D/g, '');
  if (!target) return '';
  const body = order.deliveryInfo.trim()
    ? `আসসালামু আলাইকুম ${order.buyerName}, আপনার XADIK অর্ডার (${order.orderId} — ${order.productName}) এর ডেলিভারি তথ্য:\n\n${order.deliveryInfo.trim()}`
    : `আসসালামু আলাইকুম ${order.buyerName}, আপনার XADIK অর্ডার (${order.orderId} — ${order.productName}) সম্পর্কে আপডেট জানাতে মেসেজ করছি।`;
  return `https://wa.me/${target}?text=${encodeURIComponent(body)}`;
}

export function AdminLicensesDelivery({
  products,
  orders,
  licenseStockMap,
  alertSettings,
  onOpenOrder,
  onToast,
}: AdminLicensesDeliveryProps) {
  const [subTab, setSubTab] = useState<'keys' | 'log'>('keys');
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [keys, setKeys] = useState<LicenseKeyDoc[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [addModalProduct, setAddModalProduct] = useState<Product | null>(null);
  const [bulkInput, setBulkInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleteKeyTarget, setDeleteKeyTarget] = useState<{
    productId: string;
    item: LicenseKeyDoc;
  } | null>(null);

  const licenseProducts = useMemo(
    () => products.filter((p) => p.deliveryType === 'license'),
    [products]
  );

  const deliveryOrders = useMemo(
    () => orders.filter((o) => o.status === 'delivered' || o.status === 'paid'),
    [orders]
  );

  useEffect(() => {
    if (!activeProductId) {
      setKeys([]);
      return;
    }
    const unsub = subscribeToLicenseKeys(activeProductId, setKeys);
    return () => unsub();
  }, [activeProductId]);

  const handleBulkAdd = async () => {
    if (!addModalProduct || adding) return;
    const lines = bulkInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setAdding(true);
    try {
      const added = await bulkAddLicenseKeys(addModalProduct.id, lines);
      setBulkInput('');
      setAddModalProduct(null);
      onToast(`${added}টি লাইসেন্স কী যোগ হয়েছে`);
    } catch {
      onToast('লাইসেন্স কী যোগ করা যায়নি');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteKey = async () => {
    if (!deleteKeyTarget) return;
    try {
      await deleteLicenseKey(deleteKeyTarget.productId, deleteKeyTarget.item.id);
      setDeleteKeyTarget(null);
      onToast('লাইসেন্স কী মুছে ফেলা হয়েছে');
    } catch {
      onToast('লাইসেন্স কী মুছে ফেলা যায়নি');
    }
  };

  const selectedProduct = activeProductId
    ? licenseProducts.find((p) => p.id === activeProductId) ?? null
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            লাইসেন্স ও ডেলিভারি
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            লাইসেন্স কী স্টক পরিচালনা ও পেইড/ডেলিভার্ড অর্ডারের পুনরায় ডেলিভারি লগ
          </p>
        </div>

        <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#12181F] p-1">
          <button
            type="button"
            onClick={() => setSubTab('keys')}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              subTab === 'keys'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লাইসেন্স স্টক ({licenseProducts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('log')}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              subTab === 'log'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ডেলিভারি লগ ({deliveryOrders.length})</span>
          </button>
        </div>
      </div>

      {subTab === 'keys' ? (
        licenseProducts.length === 0 ? (
          <AdminEmptyState
            icon={KeyRound}
            title="কোনো লাইসেন্স-কী প্রোডাক্ট নেই"
            description="প্রোডাক্ট ট্যাব থেকে কোনো প্রোডাক্টের ডেলিভারি টাইপ 'License Key' সিলেক্ট করলে এখানে স্টক দেখাবে।"
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: License products stock cards */}
            <div className="space-y-3 lg:col-span-5">
              {licenseProducts.map((product) => {
                const unused = licenseStockMap[product.id] ?? 0;
                const isLow = unused <= alertSettings.lowKeyThreshold;
                const isOpen = activeProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className={`rounded-[18px] border p-4 transition-colors ${
                      isOpen
                        ? 'border-[#2DD4BF]/45 bg-[#12181F]'
                        : 'border-white/[0.06] bg-[#12181F]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveProductId((prev) => (prev === product.id ? null : product.id))
                        }
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2">
                          <h2 className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
                            {product.name}
                          </h2>
                          {isLow && (
                            <AlertTriangle
                              className="h-4 w-4 shrink-0 text-[#E9A426]"
                              aria-label="স্টক কম"
                            />
                          )}
                        </div>
                        <p className="mt-1 text-[12px] text-[#9AA7B0] tabular-nums">
                          দাম: {formatTaka(product.price)} · বিক্রি: {product.salesCount}
                        </p>
                      </button>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold tabular-nums ${
                          isLow
                            ? 'border border-[#E9A426]/40 bg-[#E9A426]/14 text-[#E9A426]'
                            : 'border border-[#2DD4BF]/30 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                        }`}
                      >
                        {unused} বাকি
                      </span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAddModalProduct(product);
                          setBulkInput('');
                        }}
                        className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-bold text-[#0B0F14]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>কী যোগ করুন</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveProductId((prev) => (prev === product.id ? null : product.id))
                        }
                        className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF]"
                      >
                        {isOpen ? 'তালিকা লুকান' : 'সব কী দেখুন'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Selected product key pool viewer */}
            <div className="lg:col-span-7">
              {selectedProduct ? (
                <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
                    <div>
                      <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                        {selectedProduct.name} — কী পুল
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                        অব্যবহৃত {keys.filter((k) => !k.usedBy).length} · ব্যবহৃত{' '}
                        {keys.filter((k) => Boolean(k.usedBy)).length}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddModalProduct(selectedProduct);
                        setBulkInput('');
                      }}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3 py-1.5 text-[12px] font-semibold text-[#2DD4BF]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>আরও যোগ</span>
                    </button>
                  </div>

                  {keys.length === 0 ? (
                    <div className="mt-4">
                      <AdminEmptyState
                        icon={KeyRound}
                        title="এই প্রোডাক্টে এখনো কোনো কী নেই"
                        actionLabel="কী যোগ করুন"
                        onAction={() => {
                          setAddModalProduct(selectedProduct);
                          setBulkInput('');
                        }}
                      />
                    </div>
                  ) : (
                    <div className="mt-4 divide-y divide-white/[0.06] rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
                      {keys.map((item) => {
                        const revealed = Boolean(revealedIds[item.id]);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                aria-label={revealed ? 'লুকান' : 'দেখুন'}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF]"
                              >
                                {revealed ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <code className="break-all font-mono text-[13px] text-[#F4F1EA]">
                                {revealed ? item.key : maskKey(item.key)}
                              </code>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  if (await copyAdminText(item.key)) {
                                    onToast('লাইসেন্স কী কপি হয়েছে');
                                  }
                                }}
                                aria-label="কপি"
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF]"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              {item.usedBy ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenOrder(item.usedBy!)}
                                  className="cursor-pointer rounded-full border border-white/[0.10] bg-[#12181F] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
                                >
                                  ব্যবহৃত · {item.usedBy}
                                </button>
                              ) : (
                                <>
                                  <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                                    অব্যবহৃত
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteKeyTarget({
                                        productId: selectedProduct.id,
                                        item,
                                      })
                                    }
                                    aria-label="কী মুছুন"
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[#9AA7B0] hover:text-[#F87171]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <AdminEmptyState
                  icon={Package}
                  title="বাম দিক থেকে একটি প্রোডাক্ট বেছে নিন"
                  description="কোনো লাইসেন্স-কী প্রোডাক্টে ক্লিক করলে তার অব্যবহৃত ও ব্যবহৃত কীগুলোর তালিকা দেখাবে।"
                />
              )}
            </div>
          </div>
        )
      ) : deliveryOrders.length === 0 ? (
        <AdminEmptyState
          icon={Send}
          title="এখনো কোনো ডেলিভারি লগ নেই"
          description="পেইড বা ডেলিভার্ড অর্ডার এলে এখান থেকে এক ক্লিকে পুনরায় ডেলিভারি তথ্য পাঠাতে পারবেন।"
        />
      ) : (
        <div className="space-y-2.5">
          {deliveryOrders.map((order) => {
            const waUrl = buildResendWhatsAppUrl(order);
            return (
              <div
                key={order.orderId}
                className="flex flex-col gap-3 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order.orderId)}
                      className="font-display cursor-pointer text-[14px] font-bold text-[#F4F1EA] tabular-nums hover:text-[#2DD4BF]"
                    >
                      {order.orderId}
                    </button>
                    <OrderStatusPill status={order.status} />
                    <DeliveryTypeLabel type={order.deliveryType} />
                  </div>
                  <p className="mt-1 text-[13px] font-medium text-[#F4F1EA]/90">
                    {order.productName} · {order.buyerName} ({order.buyerPhone})
                  </p>
                  {order.deliveryInfo ? (
                    <p className="mt-1 line-clamp-1 font-mono text-[12px] text-[#9AA7B0]">
                      {order.deliveryInfo}
                    </p>
                  ) : (
                    <p className="mt-1 text-[12px] text-[#E9A426]">ডেলিভারি তথ্য এখনো যুক্ত হয়নি</p>
                  )}
                  <p className="mt-0.5 text-[11px] text-[#9AA7B0] tabular-nums">
                    ডেলিভারি: {formatOrderDate(order.deliveredAt ?? order.paidAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {order.deliveryInfo && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (await copyAdminText(order.deliveryInfo)) {
                          onToast('ডেলিভারি তথ্য কপি হয়েছে');
                        }
                      }}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>কপি</span>
                    </button>
                  )}
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gradient-accent inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-[12px] font-bold text-[#0B0F14]"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      <span>পুনরায় পাঠান</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bulk Add Keys Modal */}
      <AdminModal
        open={Boolean(addModalProduct)}
        title={`লাইসেন্স কী যোগ — ${addModalProduct?.name ?? ''}`}
        subtitle="প্রতি লাইনে একটি করে কী পেস্ট করুন"
        onClose={() => setAddModalProduct(null)}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="modal-bulk-keys" className={adminLabelClass}>
              লাইসেন্স কী তালিকা *
            </label>
            <textarea
              id="modal-bulk-keys"
              rows={6}
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder={'XXXX-YYYY-ZZZZ-1111\nXXXX-YYYY-ZZZZ-2222'}
              className={`${adminInputClass} font-mono text-[13px]`}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddModalProduct(null)}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 text-[13px] font-semibold text-[#9AA7B0]"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={adding || !bulkInput.trim()}
              onClick={() => void handleBulkAdd()}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[12px] px-5 text-[13px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>কী যোগ করুন</span>
            </button>
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteKeyTarget)}
        title="লাইসেন্স কী মুছবেন?"
        description="এই অব্যবহৃত লাইসেন্স কীটি পুল থেকে স্থায়ীভাবে মুছে ফেলা হবে।"
        confirmLabel="মুছুন"
        danger
        onConfirm={() => void handleDeleteKey()}
        onCancel={() => setDeleteKeyTarget(null)}
      />
    </div>
  );
}
