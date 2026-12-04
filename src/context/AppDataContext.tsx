import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AVAILABLE_MONTHS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CRITERIA,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCORES,
  INITIAL_SUBJECTS,
  INITIAL_SYSTEM_LOGS,
  INITIAL_THRESHOLD_AUDITS,
  INITIAL_THRESHOLDS,
  INITIAL_USERS,
  ORG_UNITS,
} from '../data/initialData';
import { capitalizePersonName, capitalizeSentence } from '../utils/textFormat';
import {
  buildRuleFromTiers,
  describeThresholdChanges,
  formatThresholdSummary,
  getNormalizedTiers,
  toneToClassificationKey,
} from '../utils/thresholdUtils';
import type {
  AuditLogEntry,
  ClassificationResult,
  CriteriaScoreBreakdown,
  CriterionItem,
  NotificationItem,
  RoleType,
  RouteId,
  ScoreEntry,
  ScoreEvent,
  ScoringFormula,
  SubjectRecord,
  SystemLogCategory,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
  ThresholdRule,
} from '../types/emulation';

interface ToastState {
  message: string;
  tone: 'info' | 'success' | 'error';
  id: number;
}

interface NavigateOptions {
  subjectId?: string;
  scrollToId?: string;
  clearHistory?: boolean;
  navSection?: 'default' | 'settings' | 'thresholds';
}

interface NavigationEntry {
  route: RouteId;
  subjectId?: string;
  navSection?: 'default' | 'settings' | 'thresholds';
  scrollY?: number;
}

const ROUTE_LABELS: Record<RouteId, string> = {
  login: 'Đăng nhập',
  dashboard: 'Tổng quan',
  scoring: 'Chấm điểm thi đua',
  subjects: 'Đối tượng thi đua',
  'subject-detail': 'Chi tiết đối tượng',
  personnel: 'Quản lý đối tượng',
  'personnel-detail': 'Hồ sơ cá nhân',
  classification: 'Xếp loại nhiệm vụ',
  thresholds: 'Thiết lập ngưỡng',
  report: 'Báo cáo xếp loại',
  history: 'Lịch sử chấm điểm',
  criteria: 'Quản lý tiêu chí',
  users: 'Quản lý tài khoản',
  profile: 'Hồ sơ cá nhân',
  settings: 'Cài đặt',
  'system-log': 'Nhật ký hệ thống',
};

export function getRouteLabel(route: RouteId): string {
  return ROUTE_LABELS[route] || 'Tổng quan';
}

interface AppDataContextValue {
  isAuthenticated: boolean;
  role: RoleType;
  isAdmin: boolean;
  isAccountAdmin: boolean;
  currentUser: SystemUser | undefined;
  currentUserName: string;
  currentUserRoleLabel: string;
  currentUserInitials: string;
  currentRoute: RouteId;
  previousRoute: RouteId | null;
  activeNavSection: 'default' | 'settings' | 'thresholds';
  selectedSubjectId: string;
  selectedMonth: string;
  selectedMonthLabel: string;
  selectedMonthShort: string;
  globalSearch: string;
  subjects: SubjectRecord[];
  scores: ScoreEntry[];
  auditLogs: AuditLogEntry[];
  criteria: CriterionItem[];
  users: SystemUser[];
  orgUnits: string[];
  thresholds: ThresholdConfig;
  thresholdAudits: ThresholdAuditEntry[];
  formula: ScoringFormula;
  notifications: NotificationItem[];
  systemLogs: SystemLogEntry[];
  toast: ToastState | null;
  theme: 'light' | 'dark';

  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setRole: (role: RoleType) => void;
  setSelectedMonth: (month: string) => void;
  setGlobalSearch: (q: string) => void;
  navigate: (route: RouteId, options?: NavigateOptions) => void;
  goBack: (fallbackRoute?: RouteId) => void;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  markAllNotificationsRead: () => void;

  saveScoreRecord: (payload: {
    subjectId: string;
    period: string;
    criteria: CriteriaScoreBreakdown;
    selfCriteria?: CriteriaScoreBreakdown;
    criterionNotes?: Record<string, string>;
    article14Violation?: boolean;
    article14Items?: string[];
    events: ScoreEvent[];
    manualAdjust: number;
    reason: string;
    finalScore: number;
    status: 'Đã lưu' | 'Bản nháp';
  }) => { ok: boolean; error?: string };

  addSubject: (record: Omit<SubjectRecord, 'changes'>) => { ok: boolean; error?: string };
  updateSubject: (id: string, record: Partial<SubjectRecord>) => void;
  transferSubject: (id: string, dateVN: string, dest: string, reason: string) => void;
  archiveSubject: (id: string) => void;

  addCriterion: (item: Omit<CriterionItem, 'id'>) => void;
  updateCriterion: (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => void;
  deleteCriterion: (id: string) => void;
  toggleCriterion: (id: string) => void;
  resetDefaultCriteria: () => void;
  setFormula: (formula: ScoringFormula) => void;

  addUser: (user: Omit<SystemUser, 'id' | 'roleKey'>) => { ok: boolean; error?: string };
  updateUser: (
    id: string,
    updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>,
  ) => { ok: boolean; error?: string };
  toggleUserActive: (id: string) => void;
  updateCurrentProfile: (updates: {
    username: string;
    name: string;
    scope: string;
    avatarUrl?: string;
  }) => { ok: boolean; error?: string };

  addOrgUnit: (name: string) => { ok: boolean; error?: string };
  updateOrgUnit: (prevName: string, nextName: string) => { ok: boolean; error?: string };
  deleteOrgUnit: (name: string) => { ok: boolean; error?: string };

  updateThresholdRule: (scope: 'individual' | 'collective', rule: ThresholdRule) => void;
  classifyScore: (
    score: number,
    subjectType: 'Cá nhân' | 'Tập thể',
    article14Violation?: boolean,
  ) => ClassificationResult;
  computeFinalScore: (
    criteriaSum: number,
    bonus: number,
    penalty: number,
    manual: number,
  ) => number;
}

const STORAGE_KEY = 'td_app_state_v3';
const LEGACY_STORAGE_KEYS = ['td_app_state_v2', 'td_app_state_v1'] as const;
const THEME_STORAGE_KEY = 'td_theme';

const AppDataContext = createContext<AppDataContextValue | null>(null);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getNowTimestamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function getTodayVN(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

interface PersistedState {
  isAuthenticated?: boolean;
  role?: RoleType;
  loggedInUsername?: string;
  subjects?: SubjectRecord[];
  scores?: ScoreEntry[];
  auditLogs?: AuditLogEntry[];
  criteria?: CriterionItem[];
  users?: SystemUser[];
  orgUnits?: string[];
  thresholds?: ThresholdConfig;
  thresholdAudits?: ThresholdAuditEntry[];
  formula?: ScoringFormula;
  notifications?: NotificationItem[];
  systemLogs?: SystemLogEntry[];
  usersSampleSeeded?: boolean;
  defaultEventsCleared?: boolean;
  thresholdSamplesCleared?: boolean;
  fiveTierThresholdApplied?: boolean;
}

function loadPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
    const v2Raw = localStorage.getItem(LEGACY_STORAGE_KEYS[0]);
    if (v2Raw) {
      const legacy = JSON.parse(v2Raw) as PersistedState;
      return {
        isAuthenticated: legacy.isAuthenticated,
        role: legacy.role,
        loggedInUsername: legacy.loggedInUsername,
        criteria: legacy.criteria,
        thresholds: legacy.thresholds,
        thresholdAudits: legacy.thresholdAudits,
        formula: legacy.formula,
        users: legacy.users,
      };
    }
    const v1Raw = localStorage.getItem(LEGACY_STORAGE_KEYS[1]);
    if (v1Raw) {
      const legacy = JSON.parse(v1Raw) as PersistedState;
      return {
        isAuthenticated: legacy.isAuthenticated,
        role: legacy.role,
        loggedInUsername: legacy.loggedInUsername,
        users: legacy.users,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const persisted = useMemo(() => loadPersisted(), []);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    persisted.isAuthenticated ?? false,
  );
  const [role, setRoleState] = useState<RoleType>(persisted.role ?? 'reviewer');
  const [loggedInUsername, setLoggedInUsername] = useState<string>(
    persisted.loggedInUsername ?? 'hoang.nam',
  );
  const [currentRoute, setCurrentRoute] = useState<RouteId>(
    persisted.isAuthenticated ? 'dashboard' : 'login',
  );
  const [historyStack, setHistoryStack] = useState<NavigationEntry[]>([]);
  const pendingScrollRestoreRef = useRef<number | null>(null);
  const [activeNavSection, setActiveNavSection] = useState<'default' | 'settings' | 'thresholds'>(
    'default',
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-11');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const [subjects, setSubjects] = useState<SubjectRecord[]>(
    persisted.subjects ?? INITIAL_SUBJECTS,
  );
  const [scores, setScores] = useState<ScoreEntry[]>(() => {
    if (!persisted.scores) return INITIAL_SCORES;
    if (persisted.defaultEventsCleared) return persisted.scores;
    const seedEventIds = new Set([
      'ev-101',
      'ev-102',
      'ev-103',
      'ev-104',
      'ev-105',
      'ev-106',
      'ev-107',
      'ev-201',
    ]);
    return persisted.scores.map((sc) => {
      const hadSeed = sc.events.some((ev) => seedEventIds.has(ev.id));
      if (!hadSeed) return sc;
      const nextEvents = sc.events.filter((ev) => !seedEventIds.has(ev.id));
      const criteriaSum = Object.values(sc.criteria).reduce((acc, v) => acc + (v ?? 0), 0);
      const bonus = Math.min(
        5,
        nextEvents.filter((e) => e.points >= 0).reduce((acc, e) => acc + e.points, 0),
      );
      const penalty = nextEvents
        .filter((e) => e.points < 0)
        .reduce((acc, e) => acc + Math.abs(e.points), 0);
      const nextFinal = Math.max(
        0,
        Math.round((criteriaSum + bonus - penalty + sc.manualAdjust) * 10) / 10,
      );
      return {
        ...sc,
        events: nextEvents,
        finalScore: nextFinal,
      };
    });
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    persisted.auditLogs ?? INITIAL_AUDIT_LOGS,
  );
  const [criteria, setCriteria] = useState<CriterionItem[]>(
    persisted.criteria ?? INITIAL_CRITERIA,
  );
  const [users, setUsers] = useState<SystemUser[]>(() => {
    if (!persisted.users) return INITIAL_USERS;
    if (persisted.usersSampleSeeded) return persisted.users;
    const existingIds = new Set(persisted.users.map((u) => u.id));
    const existingUsernames = new Set(persisted.users.map((u) => u.username.toLowerCase()));
    const missingSamples = INITIAL_USERS.filter(
      (u) => !existingIds.has(u.id) && !existingUsernames.has(u.username.toLowerCase()),
    );
    return [...persisted.users, ...missingSamples];
  });
  const [orgUnits, setOrgUnits] = useState<string[]>(() => {
    if (Array.isArray(persisted.orgUnits) && persisted.orgUnits.length > 0) {
      return persisted.orgUnits;
    }
    return [...ORG_UNITS];
  });
  const [thresholds, setThresholds] = useState<ThresholdConfig>(() => {
    if (!persisted.thresholds || !persisted.fiveTierThresholdApplied) {
      return INITIAL_THRESHOLDS;
    }
    return persisted.thresholds;
  });
  const [thresholdAudits, setThresholdAudits] = useState<ThresholdAuditEntry[]>(() => {
    const base = persisted.thresholdAudits ?? INITIAL_THRESHOLD_AUDITS;
    if (persisted.thresholdSamplesCleared) return base;
    return base.filter((item) => item.id !== 'th-1');
  });
  const [formula, setFormulaState] = useState<ScoringFormula>(persisted.formula ?? 'standard');
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    persisted.notifications ?? INITIAL_NOTIFICATIONS,
  );
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>(
    persisted.systemLogs ?? INITIAL_SYSTEM_LOGS,
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: 'light' | 'dark') => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        isAuthenticated,
        role,
        loggedInUsername,
        subjects,
        scores,
        auditLogs,
        criteria,
        users,
        orgUnits,
        thresholds,
        thresholdAudits,
        formula,
        notifications,
        systemLogs,
        usersSampleSeeded: true,
        defaultEventsCleared: true,
        thresholdSamplesCleared: true,
        fiveTierThresholdApplied: true,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    isAuthenticated,
    role,
    loggedInUsername,
    subjects,
    scores,
    auditLogs,
    criteria,
    users,
    orgUnits,
    thresholds,
    thresholdAudits,
    formula,
    notifications,
    systemLogs,
  ]);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'success') => {
      const id = Date.now();
      setToast({ message, tone, id });
      window.setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 3200);
    },
    [],
  );

  const currentUser = useMemo(() => {
    return users.find((u) => u.username === loggedInUsername) ?? users[0];
  }, [users, loggedInUsername]);

  const currentUserName = useMemo(() => {
    if (currentUser) return currentUser.name;
    return role === 'officer' ? 'Nguyễn Minh An' : 'Trần Hoàng Nam';
  }, [currentUser, role]);

  const isAccountAdmin = currentUser?.roleKey === 'reviewer';
  const isAdmin = role === 'reviewer' && isAccountAdmin;
  const currentUserRoleLabel = isAdmin ? 'Quản lý hệ thống' : 'Người chấm';
  const currentUserInitials = useMemo(() => getInitials(currentUserName), [currentUserName]);

  useEffect(() => {
    if (!isAccountAdmin && role !== 'officer') {
      setRoleState('officer');
    }
  }, [isAccountAdmin, role]);

  const selectedMonthMeta = useMemo(
    () => AVAILABLE_MONTHS.find((m) => m.value === selectedMonth) ?? AVAILABLE_MONTHS[0],
    [selectedMonth],
  );

  const appendSystemLog = useCallback(
    (entry: {
      category: SystemLogCategory;
      action: string;
      target: string;
      detail: string;
      actor?: string;
      actorRole?: string;
    }) => {
      const id = `syslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setSystemLogs((prev) => [
        {
          id,
          time: getNowTimestamp(),
          category: entry.category,
          action: entry.action,
          target: entry.target,
          detail: entry.detail,
          actor: entry.actor ?? currentUserName,
          actorRole: entry.actorRole ?? currentUserRoleLabel,
        },
        ...prev,
      ]);
    },
    [currentUserName, currentUserRoleLabel],
  );

  const setRole = useCallback(
    (nextRole: RoleType) => {
      if (!isAccountAdmin) {
        showToast(
          'Chỉ tài khoản Quản lý hệ thống (Admin) mới được sử dụng chế độ hiển thị vai trò.',
          'error',
        );
        return;
      }
      const nextRoleLabel = nextRole === 'officer' ? 'Người chấm' : 'Quản lý hệ thống';
      setRoleState(nextRole);
      if (
        nextRole !== 'reviewer' &&
        (currentRoute === 'system-log' ||
          currentRoute === 'settings' ||
          currentRoute === 'thresholds')
      ) {
        setCurrentRoute('dashboard');
      }
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Chuyển chế độ vai trò',
        target: currentUser ? `${currentUser.name} (${currentUser.username})` : loggedInUsername,
        detail: `Chuyển chế độ hiển thị sang ${nextRoleLabel}`,
      });
    },
    [isAccountAdmin, currentUser, loggedInUsername, currentRoute, appendSystemLog, showToast],
  );

  useEffect(() => {
    if (pendingScrollRestoreRef.current === null) return;
    const targetY = pendingScrollRestoreRef.current;
    pendingScrollRestoreRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    });
  }, [currentRoute, selectedSubjectId]);

  const navigate = useCallback(
    (route: RouteId, options?: NavigateOptions) => {
      if (route === 'system-log' && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền truy cập Nhật ký hệ thống.', 'error');
        return;
      }
      if ((route === 'settings' || route === 'thresholds') && role !== 'reviewer') {
        showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền truy cập Cài đặt.', 'error');
        return;
      }
      const nextNavSection = options?.navSection ?? 'default';
      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;

      if (options?.clearHistory) {
        setHistoryStack([]);
      } else if (
        currentRoute !== 'login' &&
        (route !== currentRoute ||
          (options?.subjectId && options.subjectId !== selectedSubjectId))
      ) {
        setHistoryStack((prev) => {
          const last = prev[prev.length - 1];
          if (
            last &&
            last.route === currentRoute &&
            (last.subjectId ?? '') === selectedSubjectId
          ) {
            return prev;
          }
          return [
            ...prev.slice(-19),
            {
              route: currentRoute,
              subjectId: selectedSubjectId || undefined,
              navSection: activeNavSection,
              scrollY: currentScrollY,
            },
          ];
        });
      }

      if (options?.subjectId) {
        setSelectedSubjectId(options.subjectId);
      } else if (route === 'scoring') {
        setSelectedSubjectId('');
      }
      setActiveNavSection(nextNavSection);
      setCurrentRoute(route);

      if (options?.scrollToId) {
        pendingScrollRestoreRef.current = null;
        window.setTimeout(() => {
          const el = document.getElementById(options.scrollToId!);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else {
        pendingScrollRestoreRef.current = 0;
      }
    },
    [role, showToast, currentRoute, selectedSubjectId, activeNavSection],
  );

  const goBack = useCallback(
    (fallbackRoute: RouteId = 'dashboard') => {
      const target = historyStack[historyStack.length - 1];
      const isAdminRestricted =
        target &&
        (target.route === 'system-log' ||
          target.route === 'settings' ||
          target.route === 'thresholds');
      if (target && !(isAdminRestricted && role !== 'reviewer')) {
        setHistoryStack((prev) => prev.slice(0, -1));
        setSelectedSubjectId(target.subjectId ?? '');
        setActiveNavSection(target.navSection ?? 'default');
        pendingScrollRestoreRef.current = target.scrollY ?? 0;
        setCurrentRoute(target.route);
        return;
      }
      setHistoryStack([]);
      setActiveNavSection('default');
      if (fallbackRoute === 'scoring') {
        setSelectedSubjectId('');
      }
      pendingScrollRestoreRef.current = 0;
      setCurrentRoute(fallbackRoute);
    },
    [historyStack, role],
  );

  const login = useCallback(
    (username: string, password: string) => {
      const cleanUser = username.trim();
      if (!cleanUser || !password) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
      }
      const matched = users.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase());
      const expectedPassword = matched?.password ?? '123456';
      if (!matched || password !== expectedPassword) {
        return {
          ok: false,
          error: 'Tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng thử lại.',
        };
      }
      if (!matched.active) {
        return {
          ok: false,
          error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
        };
      }
      setLoggedInUsername(matched.username);
      setRoleState(matched.roleKey);
      setIsAuthenticated(true);
      setHistoryStack([]);
      setActiveNavSection('default');
      setCurrentRoute('dashboard');
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Đăng nhập hệ thống',
        target: `${matched.name} (${matched.username})`,
        detail: `Đăng nhập với vai trò ${matched.role}`,
        actor: matched.name,
        actorRole: matched.role,
      });
      return { ok: true };
    },
    [users, appendSystemLog],
  );

  const logout = useCallback(() => {
    appendSystemLog({
      category: 'Hệ thống',
      action: 'Đăng xuất hệ thống',
      target: `${currentUserName} (${loggedInUsername})`,
      detail: 'Kết thúc phiên làm việc',
    });
    setIsAuthenticated(false);
    setHistoryStack([]);
    setActiveNavSection('default');
    setCurrentRoute('login');
  }, [appendSystemLog, currentUserName, loggedInUsername]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const computeFinalScore = useCallback(
    (criteriaSum: number, bonus: number, penalty: number, manual: number): number => {
      const cappedBonus = Math.min(5, Math.max(0, bonus));
      const raw = Math.max(0, criteriaSum + cappedBonus - penalty + manual);
      return Math.round(raw * 10) / 10;
    },
    [],
  );

  const classifyScore = useCallback(
    (
      score: number,
      subjectType: 'Cá nhân' | 'Tập thể',
      article14Violation = false,
    ): ClassificationResult => {
      if (article14Violation) {
        return {
          key: 'kht',
          label: 'Không đạt (Vi phạm Điều 14)',
          tone: 'error',
        };
      }
      const rule = subjectType === 'Tập thể' ? thresholds.collective : thresholds.individual;
      const tiersDesc = getNormalizedTiers(rule);
      const matched =
        tiersDesc.find((tier) => score >= tier.minScore) ?? tiersDesc[tiersDesc.length - 1];
      return {
        key: matched.key ?? toneToClassificationKey(matched.tone),
        label: matched.label,
        tone: matched.tone,
      };
    },
    [thresholds],
  );

  const saveScoreRecord = useCallback(
    (payload: {
      subjectId: string;
      period: string;
      criteria: CriteriaScoreBreakdown;
      selfCriteria?: CriteriaScoreBreakdown;
      criterionNotes?: Record<string, string>;
      article14Violation?: boolean;
      article14Items?: string[];
      events: ScoreEvent[];
      manualAdjust: number;
      reason: string;
      finalScore: number;
      status: 'Đã lưu' | 'Bản nháp';
    }) => {
      const existing = scores.find(
        (s) => s.subjectId === payload.subjectId && s.period === payload.period,
      );
      if (
        payload.status === 'Đã lưu' &&
        existing &&
        existing.status === 'Đã lưu' &&
        !payload.reason.trim()
      ) {
        return {
          ok: false,
          error: 'Vui lòng nhập lý do khi chỉnh sửa kết quả đã lưu.',
        };
      }

      const subject = subjects.find((s) => s.id === payload.subjectId);
      const todayVN = getTodayVN();
      const nowTime = getNowTimestamp();
      const monthMeta =
        AVAILABLE_MONTHS.find((m) => m.value === payload.period) ?? AVAILABLE_MONTHS[0];
      const formattedReason = capitalizeSentence(payload.reason);
      const formattedNotes = payload.criterionNotes
        ? Object.fromEntries(
            Object.entries(payload.criterionNotes).map(([k, v]) => [k, capitalizeSentence(v)]),
          )
        : undefined;
      const formattedEvents = payload.events.map((ev) => ({
        ...ev,
        title: capitalizeSentence(ev.title),
      }));

      const nextEntry: ScoreEntry = {
        subjectId: payload.subjectId,
        period: payload.period,
        criteria: payload.criteria,
        selfCriteria: payload.selfCriteria,
        criterionNotes: formattedNotes,
        article14Violation: payload.article14Violation,
        article14Items: payload.article14Items,
        events: formattedEvents,
        manualAdjust: payload.manualAdjust,
        reason: formattedReason,
        finalScore: payload.finalScore,
        status: payload.status,
        updated: todayVN,
        updatedBy: currentUserName,
      };

      setScores((prev) => {
        const idx = prev.findIndex(
          (s) => s.subjectId === payload.subjectId && s.period === payload.period,
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = nextEntry;
          return copy;
        }
        return [nextEntry, ...prev];
      });

      if (payload.status === 'Đã lưu' && subject) {
        const prevScore = existing ? existing.finalScore : 0;
        const logStatus: 'Đã lưu' | 'Đã cập nhật' =
          existing && existing.status === 'Đã lưu' ? 'Đã cập nhật' : 'Đã lưu';

        setAuditLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            time: nowTime,
            month: monthMeta.short,
            subjectId: subject.id,
            subjectName: subject.name,
            prev: prevScore,
            next: payload.finalScore,
            reason:
              formattedReason ||
              `Chốt điểm thi đua ${monthMeta.label.toLowerCase()}`,
            user: currentUserName,
            status: logStatus,
          },
          ...prev,
        ]);

        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            message: `${currentUserName} đã ${logStatus === 'Đã cập nhật' ? 'cập nhật' : 'lưu'} điểm ${subject.name} (${payload.finalScore.toFixed(1)}).`,
            time: 'Vừa xong',
            read: false,
          },
          ...prev,
        ]);
      }

      if (subject) {
        const prevScore = existing ? existing.finalScore : null;
        appendSystemLog({
          category: 'Chấm điểm',
          action:
            payload.status === 'Bản nháp'
              ? 'Lưu bản nháp chấm điểm'
              : existing && existing.status === 'Đã lưu'
                ? 'Cập nhật kết quả chấm điểm'
                : 'Lưu kết quả chấm điểm',
          target: `${subject.name} (${monthMeta.short})`,
          detail:
            prevScore !== null && existing?.status === 'Đã lưu'
              ? `Điểm ${prevScore.toFixed(1)} → ${payload.finalScore.toFixed(1)}${formattedReason ? ` · ${formattedReason}` : ''}`
              : `Tổng điểm: ${payload.finalScore.toFixed(1)} (${payload.status})${formattedReason ? ` · ${formattedReason}` : ''}`,
        });
      }

      return { ok: true };
    },
    [scores, subjects, currentUserName, appendSystemLog],
  );

  const addSubject = useCallback(
    (record: Omit<SubjectRecord, 'changes'>) => {
      const incomingDisplayCode = (
        record.militaryCode !== undefined ? record.militaryCode : record.id
      ).trim();
      if (
        subjects.some((s) => {
          if (s.id === record.id) return true;
          if (!incomingDisplayCode) return false;
          const existingDisplayCode = (
            s.militaryCode !== undefined ? s.militaryCode : s.id
          ).trim();
          return (
            existingDisplayCode !== '' &&
            existingDisplayCode.toLowerCase() === incomingDisplayCode.toLowerCase()
          );
        })
      ) {
        return {
          ok: false,
          error: `Mã số quân nhân ${incomingDisplayCode || record.id} đã tồn tại trong hệ thống.`,
        };
      }
      const formattedName =
        record.type === 'Cá nhân'
          ? capitalizePersonName(record.name)
          : capitalizeSentence(record.name);
      const formattedRecord: Omit<SubjectRecord, 'changes'> = {
        ...record,
        name: formattedName,
        rank: capitalizeSentence(record.rank),
        position: record.position === '—' ? '—' : capitalizeSentence(record.position),
        collectiveLead: record.collectiveLead
          ? capitalizePersonName(record.collectiveLead)
          : '',
        group: capitalizeSentence(record.group),
        orgLevel: capitalizeSentence(record.orgLevel),
        note: capitalizeSentence(record.note),
      };
      const newRecord: SubjectRecord = {
        ...formattedRecord,
        changes: [
          `${formattedRecord.joined}: Thêm mới đối tượng (${formattedRecord.type}) vào ${formattedRecord.group}`,
        ],
      };
      setSubjects((prev) => [newRecord, ...prev]);
      appendSystemLog({
        category: 'Đối tượng',
        action: 'Thêm mới đối tượng',
        target: `${formattedRecord.name} (${incomingDisplayCode || formattedRecord.id})`,
        detail: `${formattedRecord.type} · Đơn vị: ${formattedRecord.group} · Trạng thái: ${formattedRecord.status}`,
      });
      return { ok: true };
    },
    [subjects, appendSystemLog],
  );

  const updateSubject = useCallback(
    (id: string, partial: Partial<SubjectRecord>) => {
      const todayVN = getTodayVN();
      const target = subjects.find((s) => s.id === id);
      const targetType = partial.type ?? target?.type ?? 'Cá nhân';
      const formattedPartial: Partial<SubjectRecord> = {
        ...partial,
        ...(partial.name !== undefined
          ? {
              name:
                targetType === 'Cá nhân'
                  ? capitalizePersonName(partial.name)
                  : capitalizeSentence(partial.name),
            }
          : {}),
        ...(partial.rank !== undefined ? { rank: capitalizeSentence(partial.rank) } : {}),
        ...(partial.position !== undefined
          ? {
              position:
                partial.position === '—' ? '—' : capitalizeSentence(partial.position),
            }
          : {}),
        ...(partial.collectiveLead !== undefined
          ? {
              collectiveLead: partial.collectiveLead
                ? capitalizePersonName(partial.collectiveLead)
                : '',
            }
          : {}),
        ...(partial.group !== undefined ? { group: capitalizeSentence(partial.group) } : {}),
        ...(partial.orgLevel !== undefined
          ? { orgLevel: capitalizeSentence(partial.orgLevel) }
          : {}),
        ...(partial.note !== undefined ? { note: capitalizeSentence(partial.note) } : {}),
      };
      setSubjects((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextGroup = formattedPartial.group ?? item.group;
          const nextStatus = formattedPartial.status ?? item.status;
          const logEntry = `${todayVN}: Cập nhật thông tin (${item.group}, ${item.status}) → (${nextGroup}, ${nextStatus})`;
          return {
            ...item,
            ...formattedPartial,
            changes: [logEntry, ...(item.changes || [])],
          };
        }),
      );
      if (target) {
        const nextGroup = formattedPartial.group ?? target.group;
        const nextStatus = formattedPartial.status ?? target.status;
        appendSystemLog({
          category: 'Đối tượng',
          action: 'Cập nhật đối tượng',
          target: `${formattedPartial.name ?? target.name} (${id})`,
          detail: `(${target.group}, ${target.status}) → (${nextGroup}, ${nextStatus})`,
        });
      }
    },
    [subjects, appendSystemLog],
  );

  const transferSubject = useCallback(
    (id: string, dateVN: string, dest: string, reason: string) => {
      const target = subjects.find((s) => s.id === id);
      const cleanReason = capitalizeSentence(reason);
      setSubjects((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (dest === '__EXTERNAL__') {
            return {
              ...item,
              status: 'Đã chuyển công tác',
              changes: [
                `${dateVN}: Chuyển công tác ra ngoài hệ thống (${cleanReason})`,
                ...(item.changes || []),
              ],
            };
          }
          return {
            ...item,
            group: dest,
            status: 'Đang hoạt động',
            changes: [
              `${dateVN}: Điều chuyển từ ${item.group} → ${dest} (${cleanReason})`,
              ...(item.changes || []),
            ],
          };
        }),
      );
      if (target) {
        appendSystemLog({
          category: 'Đối tượng',
          action: 'Điều chuyển đối tượng',
          target: `${target.name} (${id})`,
          detail:
            dest === '__EXTERNAL__'
              ? `Chuyển công tác ra ngoài hệ thống (${cleanReason})`
              : `Điều chuyển ${target.group} → ${dest} (${cleanReason})`,
        });
      }
    },
    [subjects, appendSystemLog],
  );

  const archiveSubject = useCallback(
    (id: string) => {
      const todayVN = getTodayVN();
      const target = subjects.find((s) => s.id === id);
      setSubjects((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            status: 'Ngừng quản lý',
            changes: [
              `${todayVN}: Chuyển trạng thái Ngừng quản lý`,
              ...(item.changes || []),
            ],
          };
        }),
      );
      if (target) {
        appendSystemLog({
          category: 'Đối tượng',
          action: 'Ngừng quản lý đối tượng',
          target: `${target.name} (${id})`,
          detail: `Chuyển trạng thái từ ${target.status} sang Ngừng quản lý`,
        });
      }
    },
    [subjects, appendSystemLog],
  );

  const addCriterion = useCallback(
    (item: Omit<CriterionItem, 'id'>) => {
      if (role !== 'reviewer') return;
      const formattedItem: Omit<CriterionItem, 'id'> = {
        ...item,
        name: capitalizeSentence(item.name),
        desc: capitalizeSentence(item.desc),
        levels: capitalizeSentence(item.levels),
        rangeLabel: item.rangeLabel ? capitalizeSentence(item.rangeLabel) : undefined,
      };
      setCriteria((prev) => [...prev, { ...formattedItem, id: `crit-${Date.now()}` }]);
      appendSystemLog({
        category: 'Tiêu chí',
        action: 'Thêm tiêu chí mới',
        target: `${formattedItem.code} – ${formattedItem.name}`,
        detail: `Nhóm: ${formattedItem.cat} · Điểm tối đa: ${formattedItem.max}`,
      });
    },
    [role, appendSystemLog],
  );

  const updateCriterion = useCallback(
    (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => {
      if (role !== 'reviewer') return;
      const target = criteria.find((c) => c.id === id);
      const formattedUpdates: Partial<Omit<CriterionItem, 'id'>> = {
        ...updates,
        ...(updates.name !== undefined ? { name: capitalizeSentence(updates.name) } : {}),
        ...(updates.desc !== undefined ? { desc: capitalizeSentence(updates.desc) } : {}),
        ...(updates.levels !== undefined
          ? { levels: capitalizeSentence(updates.levels) }
          : {}),
        ...(updates.rangeLabel !== undefined
          ? {
              rangeLabel: updates.rangeLabel
                ? capitalizeSentence(updates.rangeLabel)
                : undefined,
            }
          : {}),
      };
      setCriteria((prev) => {
        const current = prev.find((c) => c.id === id);
        const oldCode = current?.code;
        const nextCode = formattedUpdates.code;
        const isMainCodeChanged =
          current?.cat === 'Tiêu chí chính' &&
          oldCode &&
          nextCode &&
          oldCode !== nextCode;

        return prev.map((c) => {
          if (c.id === id) {
            return { ...c, ...formattedUpdates };
          }
          if (isMainCodeChanged && c.cat === 'Tiêu chí phụ' && c.parentCode === oldCode) {
            return { ...c, parentCode: nextCode };
          }
          return c;
        });
      });
      if (target) {
        appendSystemLog({
          category: 'Tiêu chí',
          action: 'Cập nhật tiêu chí',
          target: `${formattedUpdates.code ?? target.code} – ${formattedUpdates.name ?? target.name}`,
          detail: `Điểm tối đa: ${formattedUpdates.max ?? target.max} · Nhóm: ${formattedUpdates.cat ?? target.cat}`,
        });
      }
    },
    [role, criteria, appendSystemLog],
  );

  const toggleCriterion = useCallback(
    (id: string) => {
      if (role !== 'reviewer') return;
      const target = criteria.find((c) => c.id === id);
      setCriteria((prev) =>
        prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
      );
      if (target) {
        appendSystemLog({
          category: 'Tiêu chí',
          action: target.active ? 'Ẩn tiêu chí' : 'Hiện tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Chuyển trạng thái sang ${target.active ? 'Đang ẩn' : 'Đang hiện'}`,
        });
      }
    },
    [role, criteria, appendSystemLog],
  );

  const deleteCriterion = useCallback(
    (id: string) => {
      if (role !== 'reviewer') return;
      const target = criteria.find((c) => c.id === id);
      setCriteria((prev) => prev.filter((c) => c.id !== id));
      if (target) {
        appendSystemLog({
          category: 'Tiêu chí',
          action: 'Xóa tiêu chí',
          target: `${target.code} – ${target.name}`,
          detail: `Nhóm: ${target.cat} · Điểm tối đa: ${target.max}`,
        });
      }
    },
    [role, criteria, appendSystemLog],
  );

  const resetDefaultCriteria = useCallback(() => {
    if (role !== 'reviewer') return;
    setCriteria(INITIAL_CRITERIA);
    appendSystemLog({
      category: 'Tiêu chí',
      action: 'Khôi phục tiêu chí mặc định',
      target: 'Bộ tiêu chí chấm điểm',
      detail: `Đưa toàn bộ danh mục (${INITIAL_CRITERIA.length} tiêu chí) về cấu hình mặc định`,
    });
  }, [role, appendSystemLog]);

  const setFormula = useCallback(
    (next: ScoringFormula) => {
      if (role !== 'reviewer') return;
      const labels: Record<ScoringFormula, string> = {
        standard: 'Chuẩn',
        capped: 'Giới hạn trần 100',
        weighted: 'Nhân hệ số phạt 1.5',
      };
      setFormulaState(next);
      appendSystemLog({
        category: 'Ngưỡng & Công thức',
        action: 'Đổi công thức tính điểm',
        target: 'Công thức tổng hợp',
        detail: `${labels[formula]} → ${labels[next]}`,
      });
    },
    [role, formula, appendSystemLog],
  );

  const addUser = useCallback(
    (user: Omit<SystemUser, 'id' | 'roleKey'>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thực hiện thao tác này.' };
      }
      const cleanUsername = user.username.trim();
      if (!cleanUsername) {
        return { ok: false, error: 'Tên đăng nhập không được để trống.' };
      }
      if (!user.password || user.password.length < 6) {
        return { ok: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
      }
      if (users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
        return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
      }
      const cleanName = capitalizePersonName(user.name);
      const cleanScope = capitalizeSentence(user.scope) || 'Ban Tham mưu';
      const roleKey: RoleType = user.role === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
      setUsers((prev) => [
        {
          ...user,
          name: cleanName,
          scope: cleanScope,
          username: cleanUsername,
          password: user.password,
          id: `usr-${Date.now()}`,
          roleKey,
        },
        ...prev,
      ]);
      appendSystemLog({
        category: 'Tài khoản',
        action: 'Tạo tài khoản mới',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${user.role} · Đơn vị: ${cleanScope}`,
      });
      return { ok: true };
    },
    [role, users, appendSystemLog],
  );

  const updateUser = useCallback(
    (id: string, updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thực hiện thao tác này.' };
      }
      const target = users.find((u) => u.id === id);
      if (!target) {
        return { ok: false, error: 'Không tìm thấy tài khoản cần cập nhật.' };
      }

      const cleanUsername =
        updates.username !== undefined ? updates.username.trim() : target.username;
      if (!cleanUsername) {
        return { ok: false, error: 'Tên đăng nhập không được để trống.' };
      }
      if (
        users.some(
          (u) => u.id !== id && u.username.toLowerCase() === cleanUsername.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
      }

      if (updates.password !== undefined && updates.password.length < 6) {
        return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
      }

      const cleanName =
        updates.name !== undefined ? capitalizePersonName(updates.name) : target.name;
      if (!cleanName) {
        return { ok: false, error: 'Họ và tên không được để trống.' };
      }
      const cleanScope =
        updates.scope !== undefined ? capitalizeSentence(updates.scope) : target.scope;

      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== id) return u;
          const nextRole = updates.role ?? u.role;
          const nextRoleKey: RoleType =
            nextRole === 'Quản lý hệ thống' ? 'reviewer' : 'officer';
          return {
            ...u,
            ...updates,
            username: cleanUsername,
            name: cleanName,
            scope: cleanScope || u.scope,
            role: nextRole,
            roleKey: nextRoleKey,
            password: updates.password !== undefined ? updates.password : u.password,
          };
        }),
      );

      if (target.username === loggedInUsername && cleanUsername !== target.username) {
        setLoggedInUsername(cleanUsername);
      }

      appendSystemLog({
        category: 'Tài khoản',
        action: 'Cập nhật tài khoản',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Vai trò: ${updates.role ?? target.role} · Đơn vị: ${cleanScope || target.scope}${
          updates.password !== undefined ? ' · Đã cập nhật mật khẩu' : ''
        }`,
      });

      return { ok: true };
    },
    [role, users, loggedInUsername, appendSystemLog],
  );

  const toggleUserActive = useCallback(
    (id: string) => {
      if (role !== 'reviewer') return;
      const target = users.find((u) => u.id === id);
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)),
      );
      if (target) {
        appendSystemLog({
          category: 'Tài khoản',
          action: target.active ? 'Khóa tài khoản' : 'Kích hoạt tài khoản',
          target: `${target.name} (${target.username})`,
          detail: `Chuyển trạng thái sang ${target.active ? 'Tạm khóa' : 'Hoạt động'}`,
        });
      }
    },
    [role, users, appendSystemLog],
  );

  const updateCurrentProfile = useCallback(
    (updates: { username: string; name: string; scope: string; avatarUrl?: string }) => {
      if (!currentUser) {
        return { ok: false, error: 'Không tìm thấy hồ sơ người dùng hiện tại.' };
      }
      const cleanName = capitalizePersonName(updates.name);
      const cleanUsername = updates.username.trim();
      const cleanScope = capitalizeSentence(updates.scope);

      if (!cleanName || !cleanUsername) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ họ tên và tên đăng nhập.' };
      }
      if (
        users.some(
          (u) => u.id !== currentUser.id && u.username.toLowerCase() === cleanUsername.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Tên đăng nhập ${cleanUsername} đã tồn tại.` };
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                name: cleanName,
                username: cleanUsername,
                scope: cleanScope || u.scope,
                avatarUrl:
                  updates.avatarUrl !== undefined
                    ? updates.avatarUrl || undefined
                    : u.avatarUrl,
              }
            : u,
        ),
      );
      if (cleanUsername !== loggedInUsername) {
        setLoggedInUsername(cleanUsername);
      }
      const avatarChanged =
        updates.avatarUrl !== undefined &&
        (updates.avatarUrl || undefined) !== currentUser.avatarUrl;
      appendSystemLog({
        category: 'Hồ sơ cá nhân',
        action: 'Cập nhật hồ sơ cá nhân',
        target: `${cleanName} (${cleanUsername})`,
        detail: `Đơn vị: ${cleanScope || currentUser.scope}${avatarChanged ? (updates.avatarUrl ? ' · Đã cập nhật ảnh đại diện' : ' · Đã xóa ảnh đại diện') : ''}`,
      });
      return { ok: true };
    },
    [currentUser, users, loggedInUsername, appendSystemLog],
  );

  const updateThresholdRule = useCallback(
    (scope: 'individual' | 'collective', rule: ThresholdRule) => {
      if (role !== 'reviewer') return;
      const prevRule = thresholds[scope];
      const normalizedRule = rule.tiers ? buildRuleFromTiers(rule.tiers) : rule;
      const summary = formatThresholdSummary(normalizedRule);
      const changeDetails = describeThresholdChanges(prevRule, normalizedRule);
      const tiersDesc = getNormalizedTiers(normalizedRule);
      const detailText = tiersDesc
        .map((t) => `${t.label}: ≥${t.minScore}`)
        .join(' · ');

      setThresholds((prev) => ({
        ...prev,
        [scope]: normalizedRule,
      }));
      setThresholdAudits((prev) => [
        {
          id: `th-${Date.now()}`,
          time: getNowTimestamp(),
          target: scope === 'individual' ? 'Cá nhân' : 'Tập thể / Đơn vị',
          thresholds: summary,
          changeDetails,
          user: currentUserName,
        },
        ...prev,
      ]);
      appendSystemLog({
        category: 'Ngưỡng & Công thức',
        action: 'Cập nhật ngưỡng xếp loại',
        target: scope === 'individual' ? 'Cá nhân' : 'Tập thể / Đơn vị',
        detail: changeDetails.length > 0 ? changeDetails.join(' | ') : detailText,
      });
    },
    [role, thresholds, currentUserName, appendSystemLog],
  );

  const addOrgUnit = useCallback(
    (name: string) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền thêm đơn vị.' };
      }
      const normalized = name.trim().replace(/\s+/g, ' ');
      if (!normalized) {
        return { ok: false, error: 'Vui lòng nhập tên đơn vị hoặc phạm vi phụ trách.' };
      }
      const cleanName = normalized.charAt(0).toUpperCase() + normalized.slice(1);
      if (orgUnits.some((u) => u.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: `Đơn vị "${cleanName}" đã tồn tại trong danh sách.` };
      }
      setOrgUnits((prev) => [...prev, cleanName]);
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Thêm đơn vị / phạm vi phụ trách',
        target: cleanName,
        detail: 'Đồng bộ với danh mục tài khoản và bộ lọc đơn vị',
      });
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog],
  );

  const updateOrgUnit = useCallback(
    (prevName: string, nextName: string) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền sửa đơn vị.' };
      }
      const normalized = nextName.trim().replace(/\s+/g, ' ');
      if (!normalized) {
        return { ok: false, error: 'Tên đơn vị không được để trống.' };
      }
      const cleanNext = normalized.charAt(0).toUpperCase() + normalized.slice(1);
      if (
        orgUnits.some(
          (u) => u !== prevName && u.toLowerCase() === cleanNext.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Đơn vị "${cleanNext}" đã tồn tại trong danh sách.` };
      }
      setOrgUnits((prev) => prev.map((u) => (u === prevName ? cleanNext : u)));
      setUsers((prev) =>
        prev.map((u) => (u.scope === prevName ? { ...u, scope: cleanNext } : u)),
      );
      setSubjects((prev) =>
        prev.map((s) => (s.group === prevName ? { ...s, group: cleanNext } : s)),
      );
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Cập nhật đơn vị / phạm vi phụ trách',
        target: cleanNext,
        detail: `${prevName} → ${cleanNext}`,
      });
      return { ok: true };
    },
    [role, orgUnits, appendSystemLog],
  );

  const deleteOrgUnit = useCallback(
    (name: string) => {
      if (role !== 'reviewer') {
        return { ok: false, error: 'Chỉ Admin (Quản lý hệ thống) mới có quyền xóa đơn vị.' };
      }
      if (orgUnits.length <= 1) {
        return { ok: false, error: 'Cần giữ lại ít nhất một đơn vị trong hệ thống.' };
      }
      const usedByUsers = users.filter((u) => u.scope === name).length;
      const usedBySubjects = subjects.filter((s) => s.group === name).length;
      if (usedByUsers > 0 || usedBySubjects > 0) {
        return {
          ok: false,
          error: `Không thể xóa "${name}" vì đang được gán cho ${usedBySubjects} đối tượng và ${usedByUsers} tài khoản.`,
        };
      }
      setOrgUnits((prev) => prev.filter((u) => u !== name));
      appendSystemLog({
        category: 'Hệ thống',
        action: 'Xóa đơn vị / phạm vi phụ trách',
        target: name,
        detail: 'Xóa khỏi danh mục đơn vị hệ thống',
      });
      return { ok: true };
    },
    [role, orgUnits, users, subjects, appendSystemLog],
  );

  const value: AppDataContextValue = {
    isAuthenticated,
    role,
    isAdmin,
    isAccountAdmin,
    currentUser,
    currentUserName,
    currentUserRoleLabel,
    currentUserInitials,
    currentRoute,
    previousRoute:
      historyStack.length > 0 ? historyStack[historyStack.length - 1].route : null,
    activeNavSection,
    selectedSubjectId,
    selectedMonth,
    selectedMonthLabel: selectedMonthMeta.label,
    selectedMonthShort: selectedMonthMeta.short,
    globalSearch,
    subjects,
    scores,
    auditLogs,
    criteria,
    users,
    orgUnits,
    thresholds,
    thresholdAudits,
    formula,
    notifications,
    systemLogs,
    toast,
    theme,
    setTheme,
    toggleTheme,
    setRole,
    setSelectedMonth,
    setGlobalSearch,
    navigate,
    goBack,
    login,
    logout,
    showToast,
    markAllNotificationsRead,
    saveScoreRecord,
    addSubject,
    updateSubject,
    transferSubject,
    archiveSubject,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    toggleCriterion,
    resetDefaultCriteria,
    setFormula,
    addUser,
    updateUser,
    toggleUserActive,
    updateCurrentProfile,
    addOrgUnit,
    updateOrgUnit,
    deleteOrgUnit,
    updateThresholdRule,
    classifyScore,
    computeFinalScore,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
