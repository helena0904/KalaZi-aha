import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform as RNPlatform } from 'react-native';

import {
  ACCOUNTS,
  DEFAULT_SETTINGS,
  FEED_POSTS,
  INCIDENTS,
  PROTECTION,
} from '@/data/seed';
import { analyzeText } from '@/lib/ai';
import {
  buildProtectionIndex,
  evaluateFeed,
  normalizeHandle,
  protectionKey,
  type FeedResult,
} from '@/lib/filterEngine';
import { extractFeedMetadata } from '@/lib/companion';
import {
  contentMatchRef,
  isSignalActive,
  signalEligibility,
  signalExpiryFrom,
} from '@/lib/signals';
import type {
  Account,
  BehaviorType,
  FeedPost,
  Incident,
  Platform,
  ProtectionEntry,
  ReportInput,
  Settings,
  SyncEvent,
  SyncState,
  ToastMessage,
} from '@/types';

const STORAGE_KEY = 'kaleziah.companion.v2';

interface AppStats {
  verifiedProtected: number;
  personalFlags: number;
  pendingReview: number;
  incidents: number;
  verifiedIncidents: number;
  feedHidden: number;
  feedBlurred: number;
  feedFlagged: number;
}

interface AppContextValue {
  ready: boolean;
  posts: FeedPost[];
  accounts: Account[];
  incidents: Incident[];
  protection: ProtectionEntry[];
  settings: Settings;
  sync: SyncState;
  toast: ToastMessage | null;
  feed: FeedResult;
  stats: AppStats;
  identityVerified: boolean;
  quickFlag: (postId: string) => void;
  submitReport: (input: ReportInput) => string;
  confirmIncident: (incidentId: string) => void;
  disputeIncident: (incidentId: string) => void;
  addToShield: (incidentId: string) => void;
  removeProtection: (entryId: string) => void;
  appealProtection: (entryId: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  syncNow: () => void;
  simulateIncoming: () => void;
  resetDemo: () => void;
  setIdentityVerified: (value: boolean) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const AVATAR_COLORS = [
  '#2DD4BF',
  '#A78BFA',
  '#FB7185',
  '#FBBF24',
  '#60A5FA',
  '#34D399',
  '#F472B6',
];

let counter = 0;
function uid(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function haptic(
  style:
    | Haptics.ImpactFeedbackStyle
    | 'success' = Haptics.ImpactFeedbackStyle.Light,
): void {
  if (RNPlatform.OS === 'web') return;
  try {
    if (style === 'success') {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );
    } else {
      void Haptics.impactAsync(style);
    }
  } catch {
    // haptics are optional
  }
}

function rankEntry(entry: ProtectionEntry): number {
  const status =
    entry.status === 'verified' ? 3 : entry.status === 'watchlist' ? 2 : 1;
  return status * 2 + (entry.source === 'community' ? 1 : 0);
}

function union<T>(a: T[], b: T[]): T[] {
  return Array.from(new Set([...a, ...b]));
}

function upsertProtection(
  list: ProtectionEntry[],
  incoming: ProtectionEntry,
): ProtectionEntry[] {
  const key = protectionKey(incoming.platform, incoming.handle);
  const index = list.findIndex((e) => protectionKey(e.platform, e.handle) === key);
  if (index === -1) return [incoming, ...list];

  const existing = list[index];
  const preferred = rankEntry(incoming) >= rankEntry(existing) ? incoming : existing;
  const merged: ProtectionEntry = {
    ...existing,
    ...preferred,
    id: existing.id,
    categories: union(existing.categories, incoming.categories),
    reportCount: Math.max(existing.reportCount, incoming.reportCount),
    verifiedBy: Math.max(existing.verifiedBy, incoming.verifiedBy),
    addedAt: existing.addedAt,
    note: incoming.note ?? existing.note,
    evasionSuspect: existing.evasionSuspect || incoming.evasionSuspect,
  };
  const copy = [...list];
  copy[index] = merged;
  return copy;
}

function communityEntryFromIncident(incident: Incident): ProtectionEntry {
  const category = incident.behavior ?? 'Other';
  const createdAt = nowIso();
  const eligible = signalEligibility(incident).eligible;
  return {
    id: uid('prot'),
    accountId: incident.accountId,
    handle: incident.handle,
    displayName: incident.displayName,
    platform: incident.platform,
    avatarColor: incident.avatarColor,
    status: 'verified',
    source: 'community',
    categories: incident.aiCategories.length
      ? incident.aiCategories
      : [incident.behavior],
    reportCount: Math.max(1, incident.confirmations),
    verifiedBy: incident.confirmations,
    addedAt: createdAt,
    note: 'Community-verified through the review process.',
    signalId: eligible ? uid('sig') : undefined,
    contentMatchRef: eligible
      ? contentMatchRef(incident.platform, category, incident.content)
      : undefined,
    validationStatus: eligible ? 'validated' : 'needs_review',
    expiresAt: eligible ? signalExpiryFrom(createdAt) : undefined,
  };
}

function personalEntryFromIncident(incident: Incident): ProtectionEntry {
  return {
    id: uid('prot'),
    accountId: incident.accountId,
    handle: incident.handle,
    displayName: incident.displayName,
    platform: incident.platform,
    avatarColor: incident.avatarColor,
    status: 'verified',
    source: 'personal',
    categories: incident.aiCategories.length
      ? incident.aiCategories
      : [incident.behavior],
    reportCount: 1,
    verifiedBy: 0,
    addedAt: nowIso(),
    note: 'Flagged by you. Hidden on this device until community review.',
  };
}

function makeEvent(kind: SyncEvent['kind'], message: string): SyncEvent {
  return { id: uid('evt'), at: nowIso(), kind, message };
}

function findAccountByHandle(handle: string, platform: Platform): Account | undefined {
  const key = normalizeHandle(handle);
  return ACCOUNTS.find(
    (a) => a.platform === platform && normalizeHandle(a.handle) === key,
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [posts, setPosts] = useState<FeedPost[]>(FEED_POSTS);
  const [incidents, setIncidents] = useState<Incident[]>(INCIDENTS);
  const [protection, setProtection] = useState<ProtectionEntry[]>(PROTECTION);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [identityVerified, setIdentityVerifiedState] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [sync, setSync] = useState<SyncState>({
    connected: false,
    syncing: false,
    revision: 1,
    cacheUpdatedAt: nowIso(),
    updatesApplied: 0,
    events: [
      {
        id: 'evt_boot',
        at: nowIso(),
        kind: 'sync',
        message: 'Backend sync unavailable. Using the local protection cache.',
      },
    ],
  });

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const incidentsRef = useRef(incidents);
  const protectionRef = useRef(protection);
  const postsRef = useRef(posts);
  const settingsRef = useRef(settings);

  useEffect(() => {
    incidentsRef.current = incidents;
    protectionRef.current = protection;
    postsRef.current = posts;
    settingsRef.current = settings;
  }, [incidents, protection, posts, settings]);

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      setToast({ id: Date.now(), message, tone });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 3400);
    },
    [],
  );

  const updateProtectionCache = useCallback(
    (update: (current: ProtectionEntry[]) => ProtectionEntry[]) => {
      setProtection(update);
      setSync((current) => ({
        ...current,
        revision: current.revision + 1,
        cacheUpdatedAt: nowIso(),
      }));
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // Restore persisted state.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const saved = JSON.parse(raw) as {
            incidents?: Incident[];
            protection?: ProtectionEntry[];
            settings?: Settings;
            identityVerified?: boolean;
            sync?: Pick<SyncState, 'revision' | 'cacheUpdatedAt' | 'updatesApplied'>;
          };
          if (saved.incidents) setIncidents(saved.incidents);
          if (saved.protection) setProtection(saved.protection);
          if (saved.settings) setSettings({ ...DEFAULT_SETTINGS, ...saved.settings });
          if (saved.sync) {
            setSync((current) => ({
              ...current,
              ...saved.sync,
              connected: false,
              syncing: false,
              events: [
                makeEvent(
                  'sync',
                  'Backend sync unavailable. Using the local protection cache.',
                ),
              ],
            }));
          }
          if (typeof saved.identityVerified === 'boolean') {
            setIdentityVerifiedState(saved.identityVerified);
          }
        }
      } catch {
        // start from seed on corrupt storage
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Debounced persistence.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          incidents,
          protection,
          settings,
          identityVerified,
          sync: {
            revision: sync.revision,
            cacheUpdatedAt: sync.cacheUpdatedAt,
            updatesApplied: sync.updatesApplied,
          },
        }),
      ).catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [ready, incidents, protection, settings, identityVerified, sync]);

  const protectionIndex = useMemo(
    () => buildProtectionIndex(protection),
    [protection],
  );

  const feed = useMemo(
    () => evaluateFeed(posts, ACCOUNTS, protectionIndex, settings),
    [posts, protectionIndex, settings],
  );

  const stats = useMemo<AppStats>(
    () => ({
      verifiedProtected: protection.filter(
        (p) => p.status === 'verified' && isSignalActive(p),
      ).length,
      personalFlags: protection.filter((p) => p.source === 'personal').length,
      pendingReview: protection.filter(
        (p) =>
          p.source === 'community' &&
          !(p.status === 'verified' && isSignalActive(p)),
      ).length,
      incidents: incidents.length,
      verifiedIncidents: incidents.filter((i) => i.status === 'verified').length,
      feedHidden: feed.hidden,
      feedBlurred: feed.blurred,
      feedFlagged: feed.flagged,
    }),
    [protection, incidents, feed],
  );

  const quickFlag = useCallback(
    (postId: string) => {
      const post = postsRef.current.find((p) => p.id === postId);
      if (!post) return;
      const account = ACCOUNTS.find((a) => a.id === post.accountId);
      if (!account) return;

      const analysis = analyzeText(post.content);
      const behavior: BehaviorType = analysis.categories[0] ?? 'Gender-Based Harassment';
      const currentProtection = protectionRef.current.find(
        (entry) =>
          entry.platform === post.platform &&
          normalizeHandle(entry.handle) === normalizeHandle(account.handle),
      );
      const incident: Incident = {
        id: uid('inc'),
        accountId: account.id,
        handle: account.handle,
        displayName: account.displayName,
        platform: post.platform,
        avatarColor: account.avatarColor,
        content: post.content,
        reportedAt: nowIso(),
        behavior,
        status: 'pending',
        confirmations: 0,
        disputes: 0,
        threshold: 3,
        evidenceNote: 'Flagged from the companion feed.',
        sourceMetadata: extractFeedMetadata(post, account, currentProtection),
        aiCategories: analysis.categories,
        aiScore: analysis.score,
        classificationOutcome: analysis.outcome,
        severity: analysis.severity,
        detectedLanguage: analysis.language,
        requiresHumanReview: analysis.requiresHumanReview,
        postId: post.id,
        addedToShield: false,
      };

      setIncidents((prev) => [incident, ...prev]);
      updateProtectionCache((prev) =>
        upsertProtection(prev, personalEntryFromIncident(incident)),
      );
      haptic();
      showToast(`Flagged ${account.handle}. Hidden from your feed.`, 'success');
    },
    [showToast, updateProtectionCache],
  );

  const submitReport = useCallback(
    (input: ReportInput): string => {
      const account = findAccountByHandle(input.handle, input.platform);
      const analysis = analyzeText(input.content);
      const behavior = input.behavior ?? analysis.categories[0] ?? 'Gender-Based Harassment';
      const incident: Incident = {
        id: uid('inc'),
        accountId: input.accountId ?? account?.id ?? uid('acc'),
        handle: input.handle.startsWith('@') ? input.handle : `@${input.handle}`,
        displayName: input.displayName?.trim() || account?.displayName || 'Reported account',
        platform: input.platform,
        avatarColor:
          account?.avatarColor ??
          AVATAR_COLORS[Math.abs(input.handle.length) % AVATAR_COLORS.length],
        content: input.content,
        reportedAt: nowIso(),
        behavior,
        status: 'pending',
        confirmations: 0,
        disputes: 0,
        threshold: 3,
        evidenceNote: input.evidenceNote,
        sourceMetadata: input.sourceMetadata,
        aiCategories: analysis.categories.length ? analysis.categories : [behavior],
        aiScore: analysis.score,
        classificationOutcome: analysis.outcome,
        severity: analysis.severity,
        detectedLanguage: analysis.language,
        requiresHumanReview: analysis.requiresHumanReview,
        postId: input.postId,
        addedToShield: false,
      };

      setIncidents((prev) => [incident, ...prev]);
      updateProtectionCache((prev) =>
        upsertProtection(prev, personalEntryFromIncident(incident)),
      );
      haptic('success');
      showToast('Incident card created and hidden on your device.', 'success');
      return incident.id;
    },
    [showToast, updateProtectionCache],
  );

  const confirmIncident = useCallback(
    (incidentId: string) => {
      const incident = incidentsRef.current.find((i) => i.id === incidentId);
      if (!incident) return;
      if (incident.status === 'verified') {
        showToast('This incident is already verified.', 'info');
        return;
      }

      const confirmations = incident.confirmations + 1;
      const verified = confirmations >= incident.threshold;

      setIncidents((prev) =>
        prev.map((i) =>
          i.id === incidentId
            ? {
                ...i,
                confirmations,
                status: verified ? 'verified' : 'reviewing',
                addedToShield: verified || i.addedToShield,
              }
            : i,
        ),
      );

      if (verified) {
        updateProtectionCache((prev) =>
          upsertProtection(
            prev,
            communityEntryFromIncident({ ...incident, confirmations, status: 'verified' }),
          ),
        );
        haptic('success');
        showToast(`${incident.handle} verified and added to Community Shield.`, 'success');
      } else {
        haptic();
        showToast(
          `Confirmation recorded (${confirmations}/${incident.threshold}).`,
          'info',
        );
      }
    },
    [showToast, updateProtectionCache],
  );

  const disputeIncident = useCallback(
    (incidentId: string) => {
      const incident = incidentsRef.current.find((i) => i.id === incidentId);
      if (!incident) return;

      const disputes = incident.disputes + 1;
      const status =
        disputes >= 2 && disputes > incident.confirmations ? 'disputed' : incident.status;

      setIncidents((prev) =>
        prev.map((i) =>
          i.id === incidentId ? { ...i, disputes, status: status as Incident['status'] } : i,
        ),
      );
      haptic();
      showToast('Dispute recorded. Reviewers will re-check the context.', 'warn');
    },
    [showToast],
  );

  const addToShield = useCallback(
    (incidentId: string) => {
      const incident = incidentsRef.current.find((i) => i.id === incidentId);
      if (!incident) return;
      setIncidents((prev) =>
        prev.map((i) =>
          i.id === incidentId
            ? { ...i, status: 'verified', addedToShield: true }
            : i,
        ),
      );
      updateProtectionCache((prev) =>
        upsertProtection(
          prev,
          communityEntryFromIncident({ ...incident, status: 'verified' }),
        ),
      );
      haptic('success');
      showToast(`${incident.handle} added to Community Shield.`, 'success');
    },
    [showToast, updateProtectionCache],
  );

  const removeProtection = useCallback(
    (entryId: string) => {
      const entry = protectionRef.current.find((e) => e.id === entryId);
      if (!entry) return;
      updateProtectionCache((prev) => prev.filter((e) => e.id !== entryId));
      setIncidents((prev) =>
        prev.map((i) =>
          protectionKey(i.platform, i.handle) === protectionKey(entry.platform, entry.handle)
            ? { ...i, addedToShield: false }
            : i,
        ),
      );
      haptic();
      showToast(`${entry.handle} removed from your shield.`, 'info');
    },
    [showToast, updateProtectionCache],
  );

  const appealProtection = useCallback(
    (entryId: string) => {
      const entry = protectionRef.current.find((e) => e.id === entryId);
      if (!entry) return;
      setProtection((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? {
                ...e,
                status: 'watchlist',
                validationStatus: 'withdrawn',
                withdrawnAt: nowIso(),
                note: 'Appeal submitted. Signal withdrawn pending re-review.',
              }
            : e,
        ),
      );
      setSync((state) => ({
        ...state,
        revision: state.revision + 1,
        cacheUpdatedAt: nowIso(),
        events: [
          makeEvent(
            'withdrawn',
            `Signal withdrawn for ${entry.handle} after appeal`,
          ),
          ...state.events,
        ].slice(0, 24),
      }));
      showToast('Appeal submitted. Signal withdrawn and filtering updated.', 'warn');
    },
    [showToast],
  );

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      settingsRef.current = next;
      return next;
    });
    haptic();
  }, []);

  const syncNow = useCallback(() => {
    setSync((current) => ({
      ...current,
      connected: false,
      syncing: false,
    }));
    showToast(
      'Backend sync is not configured. Your cached protection list is still active.',
      'warn',
    );
  }, [showToast]);

  const simulateIncoming = useCallback(() => {
    const content =
      'You will regret this. I will find you and make you pay.';
    const post: FeedPost = {
      id: uid('post'),
      accountId: 'acc_fikru',
      platform: 'Facebook',
      content,
      minutesAgo: 0,
      likes: 0,
      replies: 0,
      isDM: true,
    };
    setPosts((prev) => [post, ...prev]);
    const filtered = settingsRef.current.shieldEnabled;
    haptic();
    showToast(
      filtered
        ? 'New message arrived — filtered by your Community Shield.'
        : 'New message arrived — shield is off, content is visible.',
      filtered ? 'success' : 'warn',
    );
  }, [showToast]);

  const resetDemo = useCallback(() => {
    setPosts(FEED_POSTS.map((p) => ({ ...p })));
    setIncidents(INCIDENTS.map((i) => ({ ...i })));
    setProtection(PROTECTION.map((p) => ({ ...p })));
    setSettings({ ...DEFAULT_SETTINGS });
    setIdentityVerifiedState(false);
    setSync({
      connected: false,
      syncing: false,
      revision: 1,
      cacheUpdatedAt: nowIso(),
      updatesApplied: 0,
      events: [
        makeEvent('sync', 'Demo reset. Using the local protection cache.'),
      ],
    });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    showToast('Demo data restored.', 'info');
  }, [showToast]);

  const setIdentityVerified = useCallback((value: boolean) => {
    setIdentityVerifiedState(value);
    haptic();
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const value: AppContextValue = {
    ready,
    posts,
    accounts: ACCOUNTS,
    incidents,
    protection,
    settings,
    sync,
    toast,
    feed,
    stats,
    identityVerified,
    quickFlag,
    submitReport,
    confirmIncident,
    disputeIncident,
    addToShield,
    removeProtection,
    appealProtection,
    updateSettings,
    syncNow,
    simulateIncoming,
    resetDemo,
    setIdentityVerified,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return ctx;
}
