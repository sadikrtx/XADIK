import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronRight,
  CreditCard,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandWordmark } from '../../components/BrandWordmark';
import type { AdminTabId } from './adminUi';

interface AdminNavItem {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  group: 'main' | 'content' | 'system';
}

interface AdminLayoutProps {
  activeTab: AdminTabId;
  onSelectTab: (tab: AdminTabId) => void;
  userEmail: string;
  onLogout: () => void;
  pendingOrdersCount: number;
  pendingReviewsCount: number;
  unreadMessagesCount: number;
  children: ReactNode;
}

const GROUP_LABELS: Record<'main' | 'content' | 'system', string> = {
  main: 'প্রধান',
  content: 'কনটেন্ট',
  system: 'সিস্টেম',
};

export function AdminLayout({
  activeTab,
  onSelectTab,
  userEmail,
  onLogout,
  pendingOrdersCount,
  pendingReviewsCount,
  unreadMessagesCount,
  children,
}: AdminLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: AdminNavItem[] = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', shortLabel: 'হোম', icon: LayoutDashboard, group: 'main' },
    {
      id: 'orders',
      label: 'অর্ডার',
      shortLabel: 'অর্ডার',
      icon: ShoppingBag,
      badge: pendingOrdersCount,
      group: 'main',
    },
    { id: 'products', label: 'প্রোডাক্ট', shortLabel: 'প্রোডাক্ট', icon: Package, group: 'main' },
    { id: 'projects', label: 'প্রজেক্ট', shortLabel: 'প্রজেক্ট', icon: FolderKanban, group: 'content' },
    {
      id: 'reviews',
      label: 'রিভিউ',
      shortLabel: 'রিভিউ',
      icon: MessageSquareQuote,
      badge: pendingReviewsCount,
      group: 'content',
    },
    {
      id: 'messages',
      label: 'মেসেজ',
      shortLabel: 'মেসেজ',
      icon: Mail,
      badge: unreadMessagesCount,
      group: 'content',
    },
    { id: 'site-settings', label: 'সাইট সেটিংস', shortLabel: 'সেটিংস', icon: Settings, group: 'system' },
    {
      id: 'payverify-settings',
      label: 'PayVerify সেটিংস',
      shortLabel: 'PayVerify',
      icon: CreditCard,
      group: 'system',
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const emailInitial = (userEmail.trim().charAt(0) || 'A').toUpperCase();
  const groups: Array<'main' | 'content' | 'system'> = ['main', 'content', 'system'];

  // Bottom bar primary 4 tabs + "মেনু" trigger
  const mobileQuickTabs: AdminTabId[] = ['dashboard', 'orders', 'products', 'messages'];
  const drawerHasNotification = pendingReviewsCount > 0;

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleSelect = (tab: AdminTabId) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#0B0F14] text-[#F4F1EA]">
      {/* Mobile Compact 56px Top Bar (< 900px) */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0D1218]/92 px-3.5 backdrop-blur-md min-[900px]:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="অ্যাডমিন মেনু খুলুন"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
            {activeNav.label}
          </p>
        </div>

        <Link
          to="/"
          aria-label="লাইভ ওয়েবসাইট দেখুন"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[70] min-[900px]:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="অ্যাডমিন মেনু"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 flex w-[min(300px,84vw)] flex-col border-r border-white/[0.08] bg-[#0D1218] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4">
                <div>
                  <BrandWordmark variant="footer" />
                  <p className="mt-1 text-[11px] font-medium text-[#2DD4BF]">অ্যাডমিন ওয়ার্কস্পেস</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="মেনু বন্ধ করুন"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="মোবাইল অ্যাডমিন মেনু" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                {groups.map((group) => (
                  <div key={group}>
                    <p className="px-3 text-[11px] font-semibold tracking-wider text-[#9AA7B0]/70 uppercase">
                      {GROUP_LABELS[group]}
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {navItems
                        .filter((item) => item.group === group)
                        .map((item) => {
                          const Icon = item.icon;
                          const active = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelect(item.id)}
                              className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-semibold transition-colors ${
                                active
                                  ? 'border border-[#2DD4BF]/25 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                                  : 'border border-transparent text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <Icon className="h-[18px] w-[18px] shrink-0" />
                                <span>{item.label}</span>
                              </span>
                              {item.badge && item.badge > 0 ? (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                    active
                                      ? 'bg-[#2DD4BF] text-[#0B0F14]'
                                      : 'bg-[#E9A426]/18 text-[#E9A426]'
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </nav>

              <div className="space-y-2.5 border-t border-white/[0.06] p-4">
                <div className="flex items-center gap-2.5 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3 py-2.5">
                  <span className="font-display inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[13px] font-bold text-[#2DD4BF]">
                    {emailInitial}
                  </span>
                  <span className="truncate text-[12px] text-[#9AA7B0]" title={userEmail}>
                    {userEmail}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>সাইট</span>
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#F87171]/25 bg-[#F87171]/10 px-3 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>লগআউট</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen">
        {/* Desktop 260px Executive Left Sidebar (>= 900px) */}
        <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0D1218] min-[900px]:flex">
          <div className="flex h-[68px] items-center justify-between border-b border-white/[0.06] px-5">
            <BrandWordmark variant="footer" />
            <span className="text-[11px] font-semibold text-[#2DD4BF]">Admin</span>
          </div>

          <nav aria-label="অ্যাডমিন সাইডবার" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
            {groups.map((group) => (
              <div key={group}>
                <p className="px-3 text-[11px] font-semibold tracking-wider text-[#9AA7B0]/65 uppercase">
                  {GROUP_LABELS[group]}
                </p>
                <div className="mt-1.5 space-y-1">
                  {navItems
                    .filter((item) => item.group === group)
                    .map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectTab(item.id)}
                          className={`flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-[14px] font-semibold transition-colors ${
                            active
                              ? 'border border-[#2DD4BF]/25 bg-[#2DD4BF]/12 text-[#2DD4BF] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                              : 'border border-transparent text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="h-[18px] w-[18px] shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {item.badge && item.badge > 0 ? (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                active
                                  ? 'bg-[#2DD4BF] text-[#0B0F14]'
                                  : 'bg-[#E9A426]/18 text-[#E9A426]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar Footer: Account & Logout */}
          <div className="border-t border-white/[0.06] p-4">
            <div className="flex items-center gap-2.5 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3 py-2.5">
              <span className="font-display inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[13px] font-bold text-[#2DD4BF]">
                {emailInitial}
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#F4F1EA]">ওনার অ্যাকাউন্ট</p>
                <p className="truncate text-[11px] text-[#9AA7B0]" title={userEmail}>
                  {userEmail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="mt-2.5 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-white/[0.08] bg-transparent px-3 py-2 text-[13px] font-semibold text-[#9AA7B0] transition-colors hover:border-[#F87171]/40 hover:bg-[#F87171]/10 hover:text-[#F87171]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>লগআউট</span>
            </button>
          </div>
        </aside>

        {/* Right Column: Desktop Top Workspace Bar + Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Desktop Sticky Workspace Bar (>= 900px) */}
          <header className="sticky top-0 z-30 hidden h-[68px] items-center justify-between gap-4 border-b border-white/[0.06] bg-[#0B0F14]/88 px-8 backdrop-blur-md min-[900px]:flex">
            <div className="flex items-center gap-2 text-[13px] text-[#9AA7B0]">
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                className="cursor-pointer font-medium transition-colors hover:text-[#F4F1EA]"
              >
                অ্যাডমিন
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
              <span className="font-display font-semibold text-[#F4F1EA]">{activeNav.label}</span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-1.5 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
              >
                <span>ওয়েবসাইট দেখুন</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="min-w-0 flex-1 px-4 pt-5 pb-24 min-[900px]:px-8 min-[900px]:py-7">
            <div className="mx-auto w-full max-w-[1100px]">{children}</div>
          </main>
        </div>
      </div>

      {/* Mobile Thumb-Zone Bottom Tab Bar (< 900px) */}
      <nav
        aria-label="মোবাইল কুইক মেনু"
        className="fixed inset-x-0 bottom-0 z-40 grid h-[64px] grid-cols-5 items-center border-t border-white/[0.08] bg-[#0D1218]/95 px-1 backdrop-blur-md min-[900px]:hidden"
      >
        {mobileQuickTabs.map((tabId) => {
          const item = navItems.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#2DD4BF]' : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 flex min-w-[16px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10px] leading-tight font-bold text-[#0B0F14] tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </span>
              <span className="text-[10px] font-semibold leading-none">{item.shortLabel}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-8 rounded-full bg-[#2DD4BF]"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
            !mobileQuickTabs.includes(activeTab) ? 'text-[#2DD4BF]' : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <span className="relative">
            <Menu className="h-5 w-5" />
            {drawerHasNotification && (
              <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#E9A426]" />
            )}
          </span>
          <span className="text-[10px] font-semibold leading-none">আরও</span>
        </button>
      </nav>
    </div>
  );
}
