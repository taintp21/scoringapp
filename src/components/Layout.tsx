import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Award,
  Bell,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileEdit,
  FolderKanban,
  IdCard,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { useAppData } from '../context/AppDataContext';
import { SubjectSearchBox } from './SubjectSearchBox';
import type { RoleType, RouteId } from '../types/emulation';

interface LayoutProps {
  title: string;
  subtitle?: string;
  showMonthSelector?: boolean;
  showSearch?: boolean;
  searchPlaceholder?: string;
  backAction?: {
    label: string;
    onClick: () => void;
  };
  headerActions?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

interface NavItem {
  id: RouteId | 'settings';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchRoutes: RouteId[];
  adminOnly?: boolean;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, matchRoutes: ['dashboard'] },
  { id: 'scoring', label: 'Chấm điểm thi đua', icon: FileEdit, matchRoutes: ['scoring'] },
  {
    id: 'classification',
    label: 'Xếp loại nhiệm vụ',
    icon: Award,
    matchRoutes: ['classification', 'report'],
  },
];

const MANAGEMENT_NAV_ITEMS: NavItem[] = [
  {
    id: 'personnel',
    label: 'Quản lý đối tượng',
    icon: IdCard,
    matchRoutes: ['personnel', 'personnel-detail', 'subject-detail', 'subjects'],
  },
  { id: 'criteria', label: 'Quản lý tiêu chí', icon: ListChecks, matchRoutes: ['criteria'] },
  { id: 'users', label: 'Quản lý tài khoản', icon: UserCog, matchRoutes: ['users'] },
];

const SYSTEM_NAV_ITEMS: NavItem[] = [
  {
    id: 'system-log',
    label: 'Nhật ký hệ thống',
    icon: ScrollText,
    matchRoutes: ['system-log'],
    adminOnly: true,
  },
  { id: 'settings', label: 'Cài đặt', icon: Settings, matchRoutes: ['settings'], adminOnly: true },
];

export function Layout({
  title,
  subtitle,
  showMonthSelector = false,
  showSearch = false,
  searchPlaceholder = 'Tìm đối tượng, tổ, đơn vị...',
  backAction,
  headerActions,
  maxWidthClass = 'max-w-[1360px]',
  children,
}: LayoutProps) {
  const {
    role,
    isAdmin,
    isAccountAdmin,
    setRole,
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    currentUserInitials,
    currentRoute,
    activeNavSection,
    navigate,
    logout,
    selectedMonth,
    setSelectedMonth,
    notifications,
    markAllNotificationsRead,
    toast,
    theme,
    toggleTheme,
  } = useAppData();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('td_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const isInManagementRoute = [
    'personnel',
    'personnel-detail',
    'subject-detail',
    'subjects',
    'criteria',
    'users',
  ].includes(currentRoute);
  const [managementOpen, setManagementOpen] = useState<boolean>(() => isInManagementRoute);
  const [notifOpen, setNotifOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isInManagementRoute) {
      setManagementOpen(true);
    }
  }, [isInManagementRoute]);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('td_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const updateScrollTopVisibility = () => {
      const docHeight = document.documentElement.scrollHeight;
      const viewHeight = window.innerHeight;
      const isLongPage = docHeight > viewHeight + 360;
      setShowScrollTop(isLongPage && window.scrollY > 280);
    };

    updateScrollTopVisibility();
    window.addEventListener('scroll', updateScrollTopVisibility, { passive: true });
    window.addEventListener('resize', updateScrollTopVisibility, { passive: true });

    const observer = new ResizeObserver(updateScrollTopVisibility);
    observer.observe(document.documentElement);

    return () => {
      window.removeEventListener('scroll', updateScrollTopVisibility);
      window.removeEventListener('resize', updateScrollTopVisibility);
      observer.disconnect();
    };
  }, [currentRoute]);

  const scrollToTopAnimated = () => {
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    if (startY <= 0) return;
    const duration = Math.min(480, Math.max(240, startY * 0.3));
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      window.scrollTo(0, Math.round(startY * (1 - eased)));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  };

  const handleNavClick = (id: RouteId | 'settings') => {
    setMobileNavOpen(false);
    navigate(id, { clearHistory: true });
  };

  const renderNavButton = (
    item: NavItem,
    isCollapsed: boolean,
    instanceId: 'desktop' | 'mobile',
    isSubItem = false,
  ) => {
    const Icon = item.icon;
    const isActive = item.matchRoutes.includes(currentRoute);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        title={isCollapsed ? item.label : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`relative overflow-hidden flex items-center rounded-lg font-label leading-5 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          isCollapsed
            ? isSubItem
              ? 'w-10 h-10 justify-center px-0'
              : 'w-11 h-10 justify-center px-0'
            : isSubItem
              ? 'w-full gap-2.5 px-3 py-2 text-[13px]'
              : 'w-full gap-3 px-3 py-2 text-[13.5px]'
        } ${
          isActive
            ? 'text-primary font-semibold'
            : 'text-on-surface-variant font-medium hover:bg-surface-container-low hover:text-on-surface'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId={`sidebar-active-indicator-${instanceId}`}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="absolute inset-0 rounded-lg bg-primary/10"
          />
        )}
        <Icon
          className={`relative z-10 ${isSubItem ? 'w-4 h-4' : 'w-[18px] h-[18px]'} shrink-0 ${
            isActive ? 'text-primary' : 'text-on-surface-variant'
          }`}
        />
        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.span
              key="label"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative z-10 truncate"
            >
              {item.label}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    );
  };

  const renderSidebarContent = (isCollapsed: boolean, instanceId: 'desktop' | 'mobile') => {
    const visibleSystemItems = SYSTEM_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
    return (
      <div className="h-full flex flex-col bg-surface-container-lowest overflow-x-hidden">
        <div
          className={`h-16 shrink-0 flex items-center border-b border-outline-variant ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <AnimatePresence initial={false}>
            {!isCollapsed && (
              <motion.button
                key="brand-logo"
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onClick={() => handleNavClick('dashboard')}
                className="flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg"
              >
                <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-[17px] h-[17px]" />
                </div>
                <span className="font-title text-[15px] leading-5 font-bold tracking-tight text-on-surface truncate whitespace-nowrap">
                  Thi đua Tháng
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={isCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            aria-label={isCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors shrink-0"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            ) : (
              <PanelLeftClose className="w-[18px] h-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <LayoutGroup id={`sidebar-nav-${instanceId}`}>
          <nav
            aria-label="Điều hướng chính"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 flex flex-col justify-between gap-6"
          >
            <div className={`flex flex-col gap-1 ${isCollapsed ? 'items-center' : ''}`}>
              {!isCollapsed && (
                <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                  Nghiệp vụ chính
                </p>
              )}
              {PRIMARY_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) =>
                renderNavButton(item, isCollapsed, instanceId),
              )}

              <div className={`flex flex-col mt-2 ${isCollapsed ? 'items-center' : ''}`}>
                <button
                  type="button"
                  onClick={() => setManagementOpen((prev) => !prev)}
                  aria-expanded={managementOpen}
                  title={isCollapsed ? 'Quản lý (Đối tượng, Tiêu chí, Tài khoản)' : undefined}
                  aria-label="Quản lý"
                  className={`relative overflow-hidden flex items-center rounded-lg font-label text-[13.5px] leading-5 font-medium transition-colors duration-150 whitespace-nowrap ${
                    isCollapsed
                      ? 'w-11 h-10 justify-center px-0'
                      : 'w-full justify-between gap-2 px-3 py-2'
                  } ${
                    isInManagementRoute && !managementOpen
                      ? 'text-primary font-semibold'
                      : isInManagementRoute
                        ? 'text-primary font-semibold hover:bg-surface-container-low'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  {isInManagementRoute && !managementOpen && (
                    <motion.span
                      layoutId={`sidebar-active-indicator-${instanceId}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-primary/10"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <FolderKanban className="w-[18px] h-[18px] shrink-0" />
                    {!isCollapsed && <span className="truncate">Quản lý danh mục</span>}
                  </span>
                  {!isCollapsed && (
                    <ChevronDown
                      className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-200 ${
                        managementOpen ? 'rotate-180' : ''
                      }`}
                    />
                  )}
                </button>

                <AnimatePresence initial={false}>
                  {managementOpen && (
                    <motion.div
                      key="management-submenu"
                      initial={{ height: 0, opacity: 0, y: -4 }}
                      animate={{ height: 'auto', opacity: 1, y: 0 }}
                      exit={{ height: 0, opacity: 0, y: -4 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div
                        className={
                          isCollapsed
                            ? 'mt-1 p-1 rounded-lg bg-surface-container-low/80 border border-outline-variant flex flex-col items-center gap-1'
                            : 'mt-1 ml-3.5 pl-2.5 border-l border-outline-variant flex flex-col gap-0.5'
                        }
                      >
                        {MANAGEMENT_NAV_ITEMS.map((item) =>
                          renderNavButton(item, isCollapsed, instanceId, true),
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {visibleSystemItems.length > 0 && (
              <div
                className={`pt-4 border-t border-outline-variant flex flex-col gap-1 ${
                  isCollapsed ? 'items-center' : ''
                }`}
              >
                {!isCollapsed && (
                  <p className="px-3 pb-1.5 font-label text-[11px] font-semibold text-on-surface-variant/70 whitespace-nowrap">
                    Hệ thống
                  </p>
                )}
                {visibleSystemItems.map((item) => renderNavButton(item, isCollapsed, instanceId))}
              </div>
            )}
          </nav>
        </LayoutGroup>

        {isAccountAdmin && (
          <div
            className={`shrink-0 p-3 border-t border-outline-variant bg-surface-container-low/50 ${
              isCollapsed ? 'flex justify-center' : ''
            }`}
          >
            {isCollapsed ? (
              <button
                type="button"
                onClick={() => setRole(role === 'reviewer' ? 'officer' : 'reviewer')}
                title={`Chế độ hiển thị: ${currentUserRoleLabel} (Nhấn để chuyển)`}
                aria-label={`Chế độ hiển thị vai trò: ${currentUserRoleLabel}`}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors"
              >
                <UserCog className="w-[18px] h-[18px] text-primary" />
              </button>
            ) : (
              <div>
                <label
                  htmlFor="role-switcher"
                  className="block font-label text-[11.5px] leading-4 font-medium text-on-surface-variant mb-1.5"
                >
                  Chế độ hiển thị vai trò
                </label>
                <select
                  id="role-switcher"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleType)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-[13px] py-2 px-2.5 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
                >
                  <option value="reviewer">Quản lý hệ thống</option>
                  <option value="officer">Người chấm</option>
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface font-body antialiased">
      {/* Desktop Left Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 72 : 256 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:block shrink-0 min-h-screen border-r border-outline-variant sticky top-0 h-screen overflow-y-auto overflow-x-hidden no-print"
      >
        {renderSidebarContent(sidebarCollapsed, 'desktop')}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-50 lg:hidden flex bg-scrim/40 backdrop-blur-[2px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileNavOpen(false);
            }}
          >
            <motion.aside
              key="mobile-drawer-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="w-64 h-full border-r border-outline-variant shadow-xl"
            >
              {renderSidebarContent(false, 'mobile')}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 sticky top-0 z-20 bg-surface-container-lowest/85 backdrop-blur-md border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở điều hướng"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {backAction && (
              <button
                type="button"
                onClick={backAction.onClick}
                aria-label={backAction.label}
                title={backAction.label}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low shrink-0 transition-colors"
              >
                <ArrowLeft className="w-[18px] h-[18px]" />
              </button>
            )}

            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="font-headline text-[16px] sm:text-[18px] leading-6 font-semibold tracking-tight text-on-surface truncate">
                {title}
              </h1>
              {subtitle && (
                <span className="hidden md:inline text-[13px] text-on-surface-variant truncate">
                  · {subtitle}
                </span>
              )}
            </div>

            {showMonthSelector && (
              <>
                <span className="text-outline-variant hidden sm:inline">/</span>
                <select
                  aria-label="Chọn tháng thi đua"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="hidden sm:block rounded-lg border border-outline-variant bg-surface-container-low text-on-surface font-label text-[13px] font-medium py-1.5 px-3 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  {AVAILABLE_MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {headerActions}

            {showSearch && (
              <div className="w-56 xl:w-64 hidden md:block">
                <SubjectSearchBox placeholder={searchPlaceholder} dropdownAlign="right" />
              </div>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label="Thông báo"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex items-center justify-center gap-1 h-9 px-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    key="notif-dropdown"
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute -right-14 sm:right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg p-4 z-30"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                      <p className="font-title text-[14px] font-semibold text-on-surface">
                        Thông báo gần đây
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="font-label text-[12px] font-medium text-primary hover:underline"
                        >
                          Đánh dấu đã đọc
                        </button>
                      )}
                    </div>
                    <ul className="divide-y divide-outline-variant max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={n.id} className="py-3">
                          <p
                            className={`font-body text-[13px] leading-snug ${
                              n.read ? 'text-on-surface-variant' : 'text-on-surface font-medium'
                            }`}
                          >
                            {n.message}
                          </p>
                          <p className="font-mono text-[11.5px] text-outline mt-1 tabular-nums">
                            {n.time}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile + Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 pl-2 sm:pl-3 border-l border-outline-variant">
              <button
                type="button"
                onClick={() => navigate('profile')}
                title="Hồ sơ cá nhân"
                aria-label="Hồ sơ cá nhân"
                className={`flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-colors text-left ${
                  currentRoute === 'profile'
                    ? 'bg-primary/10 text-primary'
                    : 'hover:bg-surface-container-low'
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-title text-[12px] font-bold shrink-0 overflow-hidden">
                  {currentUser?.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUserName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentUserInitials
                  )}
                </div>
                <div className="hidden sm:block">
                  <p className="font-label text-[13px] font-semibold text-on-surface leading-tight whitespace-nowrap">
                    {currentUserName}
                  </p>
                  <p className="font-body text-[11.5px] text-on-surface-variant whitespace-nowrap">
                    {currentUserRoleLabel}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={logout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-error transition-colors"
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className={`flex-1 px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6 ${maxWidthClass} w-full mx-auto`}>
          {children}
        </main>
      </div>

      {/* Scroll to Top */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 no-print">
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              key="scroll-to-top"
              type="button"
              onClick={scrollToTopAnimated}
              aria-label="Cuộn lên đầu trang"
              title="Lên đầu trang"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant bg-surface-container-lowest/95 backdrop-blur-md text-on-surface hover:text-primary hover:border-primary/40 shadow-md transition-colors"
            >
              <ArrowUp className="w-4 h-4 shrink-0 text-primary" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg font-body text-[13.5px] flex items-center gap-2.5 sm:max-w-md no-print border border-outline-variant/20"
        >
          <CheckCircle2
            className={`w-[18px] h-[18px] shrink-0 ${
              toast.tone === 'error' ? 'text-error' : 'text-inverse-primary'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
