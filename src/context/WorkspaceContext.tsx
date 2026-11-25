import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ButtonConfig,
  CollabConnectionStatus,
  CollabRoomMode,
  CollabSession,
  CollabTeam,
  CollabUserProfile,
  CustomSvgIcon,
  DesignSystem,
  ProjectExportBundle,
  RemoteCursor,
  SavedPalette,
  SnapshotKind,
  ThemeMode,
  ToastMessage,
  ToolId,
  TypographySystem,
  VersionHistoryState,
  WorkspacePreferences,
  WorkspaceSnapshot,
  WorkspaceState,
} from '../types/toolkit';
import { auth, googleAuthProvider } from '../lib/firebase';
import { copyToClipboard, downloadTextFile, exportDesignSystemTokens } from '../utils/exporters';

const STORAGE_KEY = 'formwork_ui_toolkit_v1';
const HISTORY_STORAGE_KEY = 'formwork_version_history_v1';
const SNAPSHOT_INTERVAL = 10;
const MAX_SNAPSHOTS = 30;

const DEFAULT_DESIGN_SYSTEMS: DesignSystem[] = [
  {
    id: 'ds-cobalt',
    name: 'Cobalt Enterprise',
    updatedAt: new Date().toISOString(),
    colors: {
      primary: '#2563EB',
      secondary: '#475569',
      accent: '#0EA5E9',
      success: '#16A34A',
      warning: '#D97706',
      danger: '#DC2626',
      neutral: '#64748B',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      text: '#0F172A',
    },
    typography: {
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'DM Sans',
      monoFont: 'JetBrains Mono',
      baseSize: 16,
      scaleRatio: 1.25,
    },
    spacing: {
      baseUnit: 4,
      scale: [4, 8, 12, 16, 24, 32, 48, 64, 96],
    },
    radius: {
      none: 0,
      sm: 4,
      md: 8,
      lg: 12,
      xl: 16,
      full: 9999,
    },
    shadows: {
      sm: '0 1px 2px rgba(15, 23, 42, 0.06)',
      md: '0 4px 12px rgba(15, 23, 42, 0.08)',
      lg: '0 12px 28px rgba(15, 23, 42, 0.12)',
    },
    breakpoints: {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1440,
    },
  },
  {
    id: 'ds-obsidian',
    name: 'Nordic Slate',
    updatedAt: new Date().toISOString(),
    colors: {
      primary: '#0F766E',
      secondary: '#334155',
      accent: '#0284C7',
      success: '#15803D',
      warning: '#B45309',
      danger: '#B91C1C',
      neutral: '#71717A',
      background: '#FAFAFA',
      surface: '#FFFFFF',
      text: '#18181B',
    },
    typography: {
      headingFont: 'Outfit',
      bodyFont: 'Manrope',
      monoFont: 'IBM Plex Mono',
      baseSize: 15,
      scaleRatio: 1.2,
    },
    spacing: {
      baseUnit: 8,
      scale: [4, 8, 16, 24, 32, 48, 64, 80, 112],
    },
    radius: {
      none: 0,
      sm: 2,
      md: 6,
      lg: 10,
      xl: 14,
      full: 9999,
    },
    shadows: {
      sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
      md: '0 4px 10px rgba(0, 0, 0, 0.07)',
      lg: '0 16px 32px rgba(0, 0, 0, 0.1)',
    },
    breakpoints: {
      sm: 640,
      md: 768,
      lg: 1200,
      xl: 1440,
    },
  },
];

const DEFAULT_PALETTES: SavedPalette[] = [
  {
    id: 'pal-cobalt',
    name: 'Precision Cobalt',
    colors: ['#0F172A', '#1E293B', '#2563EB', '#38BDF8', '#F8FAFC'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'pal-forest',
    name: 'Nordic Pine',
    colors: ['#14532D', '#15803D', '#22C55E', '#DCFCE7', '#F0FDF4'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'pal-amber',
    name: 'Editorial Brass',
    colors: ['#1C1917', '#44403C', '#D97706', '#FDE68A', '#FAFAF9'],
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_STATE: WorkspaceState = {
  preferences: {
    theme: 'light',
    sidebarCollapsed: false,
    defaultExportFormat: 'css',
    handoffMode: false,
  },
  recentTools: ['colors', 'buttons', 'components', 'tokens'],
  favoriteTools: ['colors', 'buttons', 'typography', 'tokens'],
  colorHistory: ['#2563EB', '#0F172A', '#16A34A', '#D97706', '#DC2626', '#0EA5E9'],
  favoriteColors: ['#2563EB', '#0F172A', '#0F766E'],
  savedPalettes: DEFAULT_PALETTES,
  savedButtons: [],
  savedTypography: [],
  favoriteIcons: ['Layers', 'Palette', 'Code2', 'Sliders', 'Sparkles', 'CheckCircle2'],
  customIcons: [],
  designSystems: DEFAULT_DESIGN_SYSTEMS,
  activeDesignSystemId: DEFAULT_DESIGN_SYSTEMS[0].id,
};

function cloneWorkspaceState(s: WorkspaceState): WorkspaceState {
  return JSON.parse(JSON.stringify(s)) as WorkspaceState;
}

function serializeDesignState(s: WorkspaceState): string {
  return JSON.stringify({
    preferences: s.preferences,
    favoriteTools: s.favoriteTools,
    colorHistory: s.colorHistory,
    favoriteColors: s.favoriteColors,
    savedPalettes: s.savedPalettes,
    savedButtons: s.savedButtons,
    savedTypography: s.savedTypography,
    favoriteIcons: s.favoriteIcons,
    customIcons: s.customIcons,
    designSystems: s.designSystems,
    activeDesignSystemId: s.activeDesignSystemId,
  });
}

function summarizeSnapshot(
  nextState: WorkspaceState,
  prevSnapshot?: WorkspaceSnapshot
): string {
  const activeSys =
    nextState.designSystems.find((d) => d.id === nextState.activeDesignSystemId) ??
    nextState.designSystems[0];

  const baseCounts = `${nextState.designSystems.length} system${
    nextState.designSystems.length === 1 ? '' : 's'
  } · ${nextState.savedPalettes.length} palette${
    nextState.savedPalettes.length === 1 ? '' : 's'
  } · ${nextState.savedButtons.length} button${
    nextState.savedButtons.length === 1 ? '' : 's'
  }`;

  if (!prevSnapshot) {
    return `${activeSys.name} · ${baseCounts}`;
  }

  const prevState = prevSnapshot.state;
  const changes: string[] = [];

  if (JSON.stringify(nextState.designSystems) !== JSON.stringify(prevState.designSystems)) {
    changes.push(`Updated ${activeSys.name} tokens`);
  } else if (nextState.activeDesignSystemId !== prevState.activeDesignSystemId) {
    changes.push(`Switched to ${activeSys.name}`);
  }

  if (nextState.savedPalettes.length !== prevState.savedPalettes.length) {
    const diff = nextState.savedPalettes.length - prevState.savedPalettes.length;
    changes.push(`${diff > 0 ? `+${diff}` : diff} palette${Math.abs(diff) === 1 ? '' : 's'}`);
  } else if (JSON.stringify(nextState.savedPalettes) !== JSON.stringify(prevState.savedPalettes)) {
    changes.push('Edited palettes');
  }

  if (nextState.savedButtons.length !== prevState.savedButtons.length) {
    const diff = nextState.savedButtons.length - prevState.savedButtons.length;
    changes.push(
      `${diff > 0 ? `+${diff}` : diff} button preset${Math.abs(diff) === 1 ? '' : 's'}`
    );
  }

  if (nextState.savedTypography.length !== prevState.savedTypography.length) {
    const diff = nextState.savedTypography.length - prevState.savedTypography.length;
    changes.push(
      `${diff > 0 ? `+${diff}` : diff} type scale${Math.abs(diff) === 1 ? '' : 's'}`
    );
  }

  if (
    JSON.stringify(nextState.colorHistory) !== JSON.stringify(prevState.colorHistory) ||
    JSON.stringify(nextState.favoriteColors) !== JSON.stringify(prevState.favoriteColors)
  ) {
    changes.push('Color updates');
  }

  if (
    JSON.stringify(nextState.customIcons) !== JSON.stringify(prevState.customIcons) ||
    JSON.stringify(nextState.favoriteIcons) !== JSON.stringify(prevState.favoriteIcons)
  ) {
    changes.push('Icon updates');
  }

  if (JSON.stringify(nextState.preferences) !== JSON.stringify(prevState.preferences)) {
    changes.push('Workspace preferences');
  }

  return changes.length > 0 ? changes.slice(0, 3).join(' · ') : `${activeSys.name} · ${baseCounts}`;
}

function buildWorkspaceSnapshot(
  sourceState: WorkspaceState,
  opts: {
    version: number;
    kind: SnapshotKind;
    label: string;
    changeNumber: number;
    previous?: WorkspaceSnapshot;
  }
): WorkspaceSnapshot {
  const cloned = cloneWorkspaceState(sourceState);
  return {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    version: opts.version,
    label: opts.label,
    kind: opts.kind,
    createdAt: new Date().toISOString(),
    changeNumber: opts.changeNumber,
    summary: summarizeSnapshot(cloned, opts.previous),
    state: cloned,
  };
}

interface WorkspaceContextValue {
  state: WorkspaceState;
  activeTool: ToolId;
  setActiveTool: (tool: ToolId) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleHandoffMode: () => void;
  updatePreferences: (patch: Partial<WorkspacePreferences>) => void;
  toggleFavoriteTool: (tool: ToolId) => void;
  addColorHistory: (hex: string) => void;
  clearColorHistory: () => void;
  toggleFavoriteColor: (hex: string) => void;
  savePalette: (palette: SavedPalette) => void;
  updatePalette: (palette: SavedPalette) => void;
  deletePalette: (id: string) => void;
  saveButtonPreset: (btn: ButtonConfig) => void;
  deleteButtonPreset: (id: string) => void;
  saveTypographySystem: (sys: TypographySystem) => void;
  deleteTypographySystem: (id: string) => void;
  toggleFavoriteIcon: (name: string) => void;
  addCustomIcon: (icon: CustomSvgIcon) => void;
  deleteCustomIcon: (id: string) => void;
  activeDesignSystem: DesignSystem;
  setActiveDesignSystemId: (id: string) => void;
  saveDesignSystem: (ds: DesignSystem) => void;
  deleteDesignSystem: (id: string) => void;
  buildProjectExportBundle: () => ProjectExportBundle;
  exportProject: (filename?: string) => ProjectExportBundle;
  exportWorkspaceJson: () => string;
  importWorkspaceJson: (raw: string) => { ok: boolean; error?: string; projectName?: string };
  importProjectFile: (file: File) => Promise<{ ok: boolean; error?: string; projectName?: string }>;
  registerCssCopyHandler: (id: string, label: string, getCss: () => string, priority?: number) => () => void;
  copyActiveCss: () => Promise<boolean>;
  resetWorkspace: () => void;
  snapshots: WorkspaceSnapshot[];
  totalChanges: number;
  changesSinceLastSnapshot: number;
  snapshotInterval: number;
  currentDesignFingerprint: string;
  isSnapshotActive: (snapshot: WorkspaceSnapshot) => boolean;
  createManualSnapshot: (label?: string) => WorkspaceSnapshot;
  revertToSnapshot: (id: string) => boolean;
  deleteSnapshot: (id: string) => void;
  clearVersionHistory: () => void;
  toasts: ToastMessage[];
  notify: (title: string, type?: ToastMessage['type']) => void;
  // Real-time Collaborative Cursor & Team / Shared Session State
  authLoading: boolean;
  isSignedIn: boolean;
  collabProfile: CollabUserProfile | null;
  teams: CollabTeam[];
  sessions: CollabSession[];
  collabMode: CollabRoomMode;
  activeTeamId: number | null;
  activeSessionId: string | null;
  activeRoomLabel: string | null;
  collabStatus: CollabConnectionStatus;
  collabError: string | null;
  remoteCursors: Record<string, RemoteCursor>;
  signInWithGoogle: () => Promise<void>;
  signOutCollab: () => Promise<void>;
  refreshCollabWorkspace: () => Promise<void>;
  createTeam: (name: string) => Promise<CollabTeam | null>;
  joinTeam: (inviteCode: string) => Promise<CollabTeam | null>;
  leaveTeamById: (teamId: number) => Promise<boolean>;
  selectTeamRoom: (teamId: number) => void;
  createSharedSession: (name: string, teamId?: number | null) => Promise<CollabSession | null>;
  joinSharedSession: (codeOrId: string) => Promise<CollabSession | null>;
  selectSessionRoom: (sessionId: string) => void;
  pauseCollab: () => void;
  updateCursorColor: (hex: string) => Promise<boolean>;
  broadcastCursorMove: (xPct: number, yPx: number) => void;
  broadcastCursorLeave: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<WorkspaceState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
        return {
          ...DEFAULT_STATE,
          ...parsed,
          preferences: {
            ...DEFAULT_STATE.preferences,
            ...(parsed.preferences ?? {}),
          },
          designSystems:
            parsed.designSystems && parsed.designSystems.length > 0
              ? parsed.designSystems
              : DEFAULT_DESIGN_SYSTEMS,
        };
      }
    } catch {
      // Fallback to defaults if corrupted
    }
    return DEFAULT_STATE;
  });

  const [activeTool, setActiveToolState] = useState<ToolId>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const cssProvidersRef = useRef<
    Map<string, { label: string; getCss: () => string; priority: number }>
  >(new Map());

  const [historyState, setHistoryState] = useState<VersionHistoryState>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VersionHistoryState>;
        if (Array.isArray(parsed.snapshots)) {
          return {
            snapshots: parsed.snapshots,
            totalChanges: typeof parsed.totalChanges === 'number' ? parsed.totalChanges : 0,
            changesSinceLastSnapshot:
              typeof parsed.changesSinceLastSnapshot === 'number'
                ? parsed.changesSinceLastSnapshot
                : 0,
            nextVersion:
              typeof parsed.nextVersion === 'number'
                ? parsed.nextVersion
                : parsed.snapshots.length + 1,
          };
        }
      }
    } catch {
      // Fallback to initial baseline snapshot
    }
    const baseline = buildWorkspaceSnapshot(state, {
      version: 1,
      kind: 'baseline',
      label: 'Initial Baseline',
      changeNumber: 0,
    });
    return {
      snapshots: [baseline],
      totalChanges: 0,
      changesSinceLastSnapshot: 0,
      nextVersion: 2,
    };
  });

  const prevDesignFingerprintRef = useRef<string>(serializeDesignState(state));
  const skipNextChangeTrackRef = useRef<boolean>(false);
  const lastNotifiedSnapshotIdRef = useRef<string | null>(
    historyState.snapshots[0]?.id ?? null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyState));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [historyState]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences.theme]);

  const notify = useCallback((title: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Track workspace mutations and auto-snapshot every 10 changes
  useEffect(() => {
    const nextFingerprint = serializeDesignState(state);
    if (nextFingerprint === prevDesignFingerprintRef.current) {
      return;
    }
    prevDesignFingerprintRef.current = nextFingerprint;

    if (skipNextChangeTrackRef.current) {
      skipNextChangeTrackRef.current = false;
      return;
    }

    setHistoryState((prev) => {
      const nextTotal = prev.totalChanges + 1;
      const nextSince = prev.changesSinceLastSnapshot + 1;
      if (nextSince >= SNAPSHOT_INTERVAL) {
        const version = prev.nextVersion;
        const snapshot = buildWorkspaceSnapshot(state, {
          version,
          kind: 'auto',
          label: `Auto-snapshot v${version}`,
          changeNumber: nextTotal,
          previous: prev.snapshots[0],
        });
        return {
          snapshots: [snapshot, ...prev.snapshots].slice(0, MAX_SNAPSHOTS),
          totalChanges: nextTotal,
          changesSinceLastSnapshot: 0,
          nextVersion: version + 1,
        };
      }
      return {
        ...prev,
        totalChanges: nextTotal,
        changesSinceLastSnapshot: nextSince,
      };
    });
  }, [state]);

  // Emit toast notification outside state updater when an auto-snapshot is created
  useEffect(() => {
    const latest = historyState.snapshots[0];
    if (!latest || latest.id === lastNotifiedSnapshotIdRef.current) return;
    lastNotifiedSnapshotIdRef.current = latest.id;
    if (latest.kind === 'auto') {
      notify(`Auto-saved snapshot "${latest.label}" (${latest.changeNumber} changes)`, 'info');
    }
  }, [historyState.snapshots, notify]);

  const setActiveTool = useCallback((tool: ToolId) => {
    setActiveToolState(tool);
    if (tool !== 'dashboard') {
      setState((prev) => ({
        ...prev,
        recentTools: [tool, ...prev.recentTools.filter((t) => t !== tool)].slice(0, 6),
      }));
    }
  }, []);

  // ============================================================================
  // Real-Time Collaborative Cursor Tracking, Teams & Shared Sessions
  // ============================================================================
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [collabProfile, setCollabProfile] = useState<CollabUserProfile | null>(null);
  const [teams, setTeams] = useState<CollabTeam[]>([]);
  const [sessions, setSessions] = useState<CollabSession[]>([]);
  const [collabMode, setCollabMode] = useState<CollabRoomMode>('off');
  const [activeTeamId, setActiveTeamId] = useState<number | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeRoomLabel, setActiveRoomLabel] = useState<string | null>(null);
  const [collabStatus, setCollabStatus] = useState<CollabConnectionStatus>('disconnected');
  const [collabError, setCollabError] = useState<string | null>(null);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});

  const wsRef = useRef<WebSocket | null>(null);
  const lastCursorEmitRef = useRef<number>(0);
  const activeToolRef = useRef<ToolId>(activeTool);
  activeToolRef.current = activeTool;
  const pendingInviteRef = useRef<{ sessionCode?: string; teamCode?: string } | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sessionCode = params.get('session')?.trim();
      const teamCode = params.get('team')?.trim();
      if (sessionCode || teamCode) {
        pendingInviteRef.current = {
          sessionCode: sessionCode || undefined,
          teamCode: teamCode || undefined,
        };
      }
    } catch {
      // Ignore invalid URL query
    }
  }, []);

  const authFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}, userOverride?: User | null): Promise<T> => {
      const targetUser = userOverride ?? firebaseUser;
      if (!targetUser) {
        throw new Error('Sign in with Google to collaborate.');
      }
      const token = await targetUser.getIdToken();
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers ?? {}),
        },
      });
      const data = (await res.json()) as T & { error?: string };
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [firebaseUser]
  );

  const loadCollabWorkspace = useCallback(
    async (userObj: User) => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          user: CollabUserProfile;
          teams: CollabTeam[];
          sessions: CollabSession[];
        }>('/api/collab/me', { method: 'GET' }, userObj);

        setCollabProfile(data.user);
        let nextTeams = data.teams;
        let nextSessions = data.sessions;

        const invite = pendingInviteRef.current;
        if (invite?.sessionCode) {
          pendingInviteRef.current = null;
          try {
            const joined = await authFetch<{
              session: CollabSession;
              sessions: CollabSession[];
            }>(
              '/api/collab/sessions/join',
              {
                method: 'POST',
                body: JSON.stringify({ codeOrId: invite.sessionCode }),
              },
              userObj
            );
            nextSessions = joined.sessions;
            setSessions(nextSessions);
            setTeams(nextTeams);
            setActiveSessionId(joined.session.id);
            setActiveTeamId(joined.session.teamId);
            setCollabMode('session');
            window.history.replaceState({}, '', window.location.pathname);
            notify(`Joined shared session "${joined.session.name}"`);
            return;
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to join invited session.';
            setCollabError(msg);
            notify(msg, 'error');
          }
        } else if (invite?.teamCode) {
          pendingInviteRef.current = null;
          try {
            const joined = await authFetch<{
              team: CollabTeam | null;
              teams: CollabTeam[];
              sessions: CollabSession[];
            }>(
              '/api/collab/teams/join',
              {
                method: 'POST',
                body: JSON.stringify({ inviteCode: invite.teamCode }),
              },
              userObj
            );
            nextTeams = joined.teams;
            nextSessions = joined.sessions;
            setTeams(nextTeams);
            setSessions(nextSessions);
            if (joined.team) {
              setActiveTeamId(joined.team.id);
              setCollabMode('team');
              window.history.replaceState({}, '', window.location.pathname);
              notify(`Joined team "${joined.team.name}"`);
              return;
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to join invited team.';
            setCollabError(msg);
            notify(msg, 'error');
          }
        }

        setTeams(nextTeams);
        setSessions(nextSessions);

        // Automatically activate team cursor sync when user belongs to a team
        setCollabMode((prevMode) => {
          if (prevMode !== 'off') return prevMode;
          if (nextTeams.length > 0) {
            setActiveTeamId(nextTeams[0].id);
            return 'team';
          }
          if (nextSessions.length > 0) {
            setActiveSessionId(nextSessions[0].id);
            return 'session';
          }
          return 'off';
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load collaboration state.';
        setCollabError(msg);
      }
    },
    [authFetch, notify]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
      if (user) {
        void loadCollabWorkspace(user);
      } else {
        setCollabProfile(null);
        setTeams([]);
        setSessions([]);
        setCollabMode('off');
        setActiveTeamId(null);
        setActiveSessionId(null);
        setActiveRoomLabel(null);
        setCollabStatus('disconnected');
        setRemoteCursors({});
      }
    });
    return () => unsubscribe();
  }, [loadCollabWorkspace]);

  const signInWithGoogle = useCallback(async () => {
    try {
      setCollabError(null);
      await signInWithPopup(auth, googleAuthProvider);
      notify('Signed in for live collaboration');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setCollabError(msg);
      notify(msg, 'error');
    }
  }, [notify]);

  const signOutCollab = useCallback(async () => {
    try {
      wsRef.current?.close(1000, 'Signed out');
      wsRef.current = null;
      await signOut(auth);
      notify('Signed out of collaboration', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-out failed.';
      notify(msg, 'error');
    }
  }, [notify]);

  const refreshCollabWorkspace = useCallback(async () => {
    if (!firebaseUser) return;
    await loadCollabWorkspace(firebaseUser);
  }, [firebaseUser, loadCollabWorkspace]);

  const createTeam = useCallback(
    async (name: string): Promise<CollabTeam | null> => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          team: CollabTeam | null;
          teams: CollabTeam[];
          sessions: CollabSession[];
        }>('/api/collab/teams', {
          method: 'POST',
          body: JSON.stringify({ name }),
        });
        setTeams(data.teams);
        setSessions(data.sessions);
        if (data.team) {
          setActiveTeamId(data.team.id);
          setActiveSessionId(null);
          setCollabMode('team');
          notify(`Created team "${data.team.name}"`);
        }
        return data.team;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create team.';
        setCollabError(msg);
        notify(msg, 'error');
        return null;
      }
    },
    [authFetch, notify]
  );

  const joinTeam = useCallback(
    async (inviteCode: string): Promise<CollabTeam | null> => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          team: CollabTeam | null;
          teams: CollabTeam[];
          sessions: CollabSession[];
        }>('/api/collab/teams/join', {
          method: 'POST',
          body: JSON.stringify({ inviteCode }),
        });
        setTeams(data.teams);
        setSessions(data.sessions);
        if (data.team) {
          setActiveTeamId(data.team.id);
          setActiveSessionId(null);
          setCollabMode('team');
          notify(`Joined team "${data.team.name}"`);
        }
        return data.team;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to join team.';
        setCollabError(msg);
        notify(msg, 'error');
        return null;
      }
    },
    [authFetch, notify]
  );

  const leaveTeamById = useCallback(
    async (teamId: number): Promise<boolean> => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          ok: boolean;
          teams: CollabTeam[];
          sessions: CollabSession[];
        }>(`/api/collab/teams/${teamId}`, { method: 'DELETE' });
        setTeams(data.teams);
        setSessions(data.sessions);
        if (activeTeamId === teamId) {
          setActiveTeamId(data.teams[0]?.id ?? null);
          if (data.teams.length === 0) {
            setCollabMode('off');
          }
        }
        notify('Left team', 'info');
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to leave team.';
        setCollabError(msg);
        notify(msg, 'error');
        return false;
      }
    },
    [activeTeamId, authFetch, notify]
  );

  const selectTeamRoom = useCallback((teamId: number) => {
    setActiveTeamId(teamId);
    setActiveSessionId(null);
    setCollabMode('team');
  }, []);

  const createSharedSession = useCallback(
    async (name: string, teamId?: number | null): Promise<CollabSession | null> => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          session: CollabSession;
          sessions: CollabSession[];
        }>('/api/collab/sessions', {
          method: 'POST',
          body: JSON.stringify({
            name,
            teamId: teamId ?? null,
            activeTool: activeToolRef.current,
          }),
        });
        setSessions(data.sessions);
        setActiveSessionId(data.session.id);
        setCollabMode('session');
        notify(`Started shared session "${data.session.name}"`);
        return data.session;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create shared session.';
        setCollabError(msg);
        notify(msg, 'error');
        return null;
      }
    },
    [authFetch, notify]
  );

  const joinSharedSession = useCallback(
    async (codeOrId: string): Promise<CollabSession | null> => {
      try {
        setCollabError(null);
        const data = await authFetch<{
          session: CollabSession;
          sessions: CollabSession[];
        }>('/api/collab/sessions/join', {
          method: 'POST',
          body: JSON.stringify({ codeOrId }),
        });
        setSessions(data.sessions);
        setActiveSessionId(data.session.id);
        setCollabMode('session');
        notify(`Joined session "${data.session.name}"`);
        return data.session;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to join shared session.';
        setCollabError(msg);
        notify(msg, 'error');
        return null;
      }
    },
    [authFetch, notify]
  );

  const selectSessionRoom = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId);
    setCollabMode('session');
  }, []);

  const pauseCollab = useCallback(() => {
    setCollabMode('off');
    setRemoteCursors({});
    setActiveRoomLabel(null);
    setCollabStatus('disconnected');
  }, []);

  const updateCursorColor = useCallback(
    async (hex: string): Promise<boolean> => {
      try {
        const data = await authFetch<{ cursorColor: string }>('/api/collab/me/color', {
          method: 'PATCH',
          body: JSON.stringify({ cursorColor: hex }),
        });
        setCollabProfile((prev) =>
          prev ? { ...prev, cursorColor: data.cursorColor } : prev
        );
        notify(`Updated cursor badge color to ${data.cursorColor}`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update cursor color.';
        notify(msg, 'error');
        return false;
      }
    },
    [authFetch, notify]
  );

  // Manage WebSocket real-time cursor room connection inside WorkspaceContext
  useEffect(() => {
    const roomId =
      collabMode === 'team'
        ? activeTeamId !== null
          ? String(activeTeamId)
          : null
        : collabMode === 'session'
        ? activeSessionId
        : null;

    if (!firebaseUser || collabMode === 'off' || !roomId) {
      if (wsRef.current) {
        wsRef.current.close(1000, 'Room inactive');
        wsRef.current = null;
      }
      setCollabStatus('disconnected');
      setRemoteCursors({});
      setActiveRoomLabel(null);
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (cancelled) return;
      setCollabStatus('connecting');
      setCollabError(null);

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/collab`);
      wsRef.current = ws;

      ws.onopen = async () => {
        if (cancelled) {
          ws.close();
          return;
        }
        try {
          const token = await firebaseUser.getIdToken();
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'auth',
                token,
                roomType: collabMode,
                roomId,
                activeTool: activeToolRef.current,
              })
            );
          }
        } catch {
          setCollabStatus('error');
          setCollabError('Unable to retrieve sign-in token for live cursors.');
        }
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          switch (msg.type) {
            case 'room:joined': {
              setCollabStatus('connected');
              setActiveRoomLabel(
                typeof msg.roomLabel === 'string' ? msg.roomLabel : null
              );
              const members = Array.isArray(msg.members)
                ? (msg.members as RemoteCursor[])
                : [];
              const nextMap: Record<string, RemoteCursor> = {};
              for (const m of members) {
                if (m?.uid && m.uid !== firebaseUser.uid) {
                  nextMap[m.uid] = m;
                }
              }
              setRemoteCursors(nextMap);
              break;
            }
            case 'presence:joined': {
              const member = msg.member as RemoteCursor | undefined;
              if (!member?.uid || member.uid === firebaseUser.uid) break;
              setRemoteCursors((prev) => ({
                ...prev,
                [member.uid]: member,
              }));
              break;
            }
            case 'cursor:updated': {
              const uid = typeof msg.uid === 'string' ? msg.uid : '';
              if (!uid || uid === firebaseUser.uid) break;
              setRemoteCursors((prev) => ({
                ...prev,
                [uid]: {
                  uid,
                  displayName:
                    typeof msg.displayName === 'string'
                      ? msg.displayName
                      : prev[uid]?.displayName ?? 'Teammate',
                  email:
                    typeof msg.email === 'string'
                      ? msg.email
                      : prev[uid]?.email ?? '',
                  avatarUrl:
                    typeof msg.avatarUrl === 'string'
                      ? msg.avatarUrl
                      : msg.avatarUrl === null
                      ? null
                      : prev[uid]?.avatarUrl ?? null,
                  cursorColor:
                    typeof msg.cursorColor === 'string'
                      ? msg.cursorColor
                      : prev[uid]?.cursorColor ?? '#2563EB',
                  xPct: typeof msg.xPct === 'number' ? msg.xPct : prev[uid]?.xPct ?? 0.5,
                  yPx: typeof msg.yPx === 'number' ? msg.yPx : prev[uid]?.yPx ?? 120,
                  activeTool: (typeof msg.activeTool === 'string'
                    ? msg.activeTool
                    : prev[uid]?.activeTool ?? 'dashboard') as ToolId,
                  visible: Boolean(msg.visible),
                  updatedAt:
                    typeof msg.updatedAt === 'number' ? msg.updatedAt : Date.now(),
                },
              }));
              break;
            }
            case 'presence:left': {
              const uid = typeof msg.uid === 'string' ? msg.uid : '';
              if (!uid) break;
              setRemoteCursors((prev) => {
                if (!(uid in prev)) return prev;
                const copy = { ...prev };
                delete copy[uid];
                return copy;
              });
              break;
            }
            case 'error': {
              const errMsg =
                typeof msg.message === 'string'
                  ? msg.message
                  : 'Collaboration socket error.';
              setCollabError(errMsg);
              setCollabStatus('error');
              break;
            }
          }
        } catch {
          // Ignore malformed WS frames
        }
      };

      ws.onclose = (ev) => {
        if (cancelled) return;
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        setRemoteCursors({});
        // Do not auto-retry authorization failures (4002/4003)
        if (ev.code === 4002 || ev.code === 4003) {
          setCollabStatus('error');
          return;
        }
        setCollabStatus('disconnected');
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Switching room');
        wsRef.current = null;
      }
    };
  }, [activeSessionId, activeTeamId, collabMode, firebaseUser]);

  // Notify teammates when switching active design tool
  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && collabStatus === 'connected') {
      ws.send(JSON.stringify({ type: 'tool:change', activeTool }));
    }
  }, [activeTool, collabStatus]);

  const broadcastCursorMove = useCallback(
    (xPct: number, yPx: number) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN || collabStatus !== 'connected') {
        return;
      }
      const now = performance.now();
      if (now - lastCursorEmitRef.current < 42) {
        return;
      }
      lastCursorEmitRef.current = now;
      ws.send(
        JSON.stringify({
          type: 'cursor:move',
          xPct: Math.min(1, Math.max(0, xPct)),
          yPx: Math.round(yPx),
          activeTool: activeToolRef.current,
        })
      );
    },
    [collabStatus]
  );

  const broadcastCursorLeave = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || collabStatus !== 'connected') {
      return;
    }
    ws.send(JSON.stringify({ type: 'cursor:leave' }));
  }, [collabStatus]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const toggleHandoffMode = useCallback(() => {
    setState((prev) => {
      const next = !prev.preferences.handoffMode;
      notify(next ? 'Developer Handoff mode enabled' : 'Developer Handoff mode disabled', 'info');
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          handoffMode: next,
        },
      };
    });
  }, [notify]);

  const updatePreferences = useCallback((patch: Partial<WorkspacePreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const toggleFavoriteTool = useCallback((tool: ToolId) => {
    setState((prev) => {
      const exists = prev.favoriteTools.includes(tool);
      return {
        ...prev,
        favoriteTools: exists
          ? prev.favoriteTools.filter((t) => t !== tool)
          : [...prev.favoriteTools, tool],
      };
    });
  }, []);

  const addColorHistory = useCallback((hex: string) => {
    const normalized = hex.toUpperCase();
    setState((prev) => ({
      ...prev,
      colorHistory: [normalized, ...prev.colorHistory.filter((c) => c !== normalized)].slice(0, 18),
    }));
  }, []);

  const clearColorHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      colorHistory: [],
    }));
    notify('Cleared color history', 'info');
  }, [notify]);

  const toggleFavoriteColor = useCallback((hex: string) => {
    const normalized = hex.toUpperCase();
    setState((prev) => {
      const exists = prev.favoriteColors.includes(normalized);
      return {
        ...prev,
        favoriteColors: exists
          ? prev.favoriteColors.filter((c) => c !== normalized)
          : [normalized, ...prev.favoriteColors],
      };
    });
  }, []);

  const savePalette = useCallback((palette: SavedPalette) => {
    setState((prev) => ({
      ...prev,
      savedPalettes: [palette, ...prev.savedPalettes],
    }));
  }, []);

  const updatePalette = useCallback((palette: SavedPalette) => {
    setState((prev) => ({
      ...prev,
      savedPalettes: prev.savedPalettes.map((p) => (p.id === palette.id ? palette : p)),
    }));
  }, []);

  const deletePalette = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedPalettes: prev.savedPalettes.filter((p) => p.id !== id),
    }));
  }, []);

  const saveButtonPreset = useCallback((btn: ButtonConfig) => {
    setState((prev) => {
      const exists = prev.savedButtons.some((b) => b.id === btn.id);
      return {
        ...prev,
        savedButtons: exists
          ? prev.savedButtons.map((b) => (b.id === btn.id ? btn : b))
          : [btn, ...prev.savedButtons],
      };
    });
  }, []);

  const deleteButtonPreset = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedButtons: prev.savedButtons.filter((b) => b.id !== id),
    }));
  }, []);

  const saveTypographySystem = useCallback((sys: TypographySystem) => {
    setState((prev) => {
      const exists = prev.savedTypography.some((s) => s.id === sys.id);
      return {
        ...prev,
        savedTypography: exists
          ? prev.savedTypography.map((s) => (s.id === sys.id ? sys : s))
          : [sys, ...prev.savedTypography],
      };
    });
  }, []);

  const deleteTypographySystem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedTypography: prev.savedTypography.filter((s) => s.id !== id),
    }));
  }, []);

  const toggleFavoriteIcon = useCallback((name: string) => {
    setState((prev) => {
      const exists = prev.favoriteIcons.includes(name);
      return {
        ...prev,
        favoriteIcons: exists
          ? prev.favoriteIcons.filter((i) => i !== name)
          : [name, ...prev.favoriteIcons],
      };
    });
  }, []);

  const addCustomIcon = useCallback((icon: CustomSvgIcon) => {
    setState((prev) => ({
      ...prev,
      customIcons: [icon, ...prev.customIcons],
    }));
  }, []);

  const deleteCustomIcon = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customIcons: prev.customIcons.filter((i) => i.id !== id),
    }));
  }, []);

  const activeDesignSystem =
    state.designSystems.find((d) => d.id === state.activeDesignSystemId) ??
    state.designSystems[0];

  const setActiveDesignSystemId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeDesignSystemId: id }));
  }, []);

  const saveDesignSystem = useCallback((ds: DesignSystem) => {
    setState((prev) => {
      const exists = prev.designSystems.some((d) => d.id === ds.id);
      return {
        ...prev,
        designSystems: exists
          ? prev.designSystems.map((d) => (d.id === ds.id ? ds : d))
          : [...prev.designSystems, ds],
        activeDesignSystemId: ds.id,
      };
    });
  }, []);

  const deleteDesignSystem = useCallback((id: string) => {
    setState((prev) => {
      if (prev.designSystems.length <= 1) return prev;
      const filtered = prev.designSystems.filter((d) => d.id !== id);
      return {
        ...prev,
        designSystems: filtered,
        activeDesignSystemId:
          prev.activeDesignSystemId === id ? filtered[0].id : prev.activeDesignSystemId,
      };
    });
  }, []);

  const buildProjectExportBundle = useCallback((): ProjectExportBundle => {
    const exportedAt = new Date().toISOString();
    return {
      schemaVersion: '1.0.0',
      exportedAt,
      project: {
        name: activeDesignSystem.name,
        activeDesignSystemId: activeDesignSystem.id,
      },
      designTokens: {
        activeSystem: activeDesignSystem,
        systems: state.designSystems,
      },
      componentConfigurations: {
        buttons: state.savedButtons,
        typographySystems: state.savedTypography,
        favoriteIcons: state.favoriteIcons,
        customIcons: state.customIcons,
      },
      colorPalettes: {
        savedPalettes: state.savedPalettes,
        favoriteColors: state.favoriteColors,
        colorHistory: state.colorHistory,
      },
      workspacePreferences: state.preferences,
      pinnedTools: state.favoriteTools,
    };
  }, [activeDesignSystem, state]);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(buildProjectExportBundle(), null, 2);
  }, [buildProjectExportBundle]);

  const exportProject = useCallback(
    (filename?: string): ProjectExportBundle => {
      const bundle = buildProjectExportBundle();
      const slug = bundle.project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'formwork';
      const targetFilename =
        filename ?? `formwork-${slug}-${bundle.exportedAt.slice(0, 10)}.json`;
      downloadTextFile(
        targetFilename,
        JSON.stringify(bundle, null, 2),
        'application/json;charset=utf-8'
      );
      notify(`Exported project "${bundle.project.name}" (${targetFilename})`);
      return bundle;
    },
    [buildProjectExportBundle, notify]
  );

  const importWorkspaceJson = useCallback((raw: string): { ok: boolean; error?: string; projectName?: string } => {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid JSON file.' };
      }

      // Support structured ProjectExportBundle format
      if ('designTokens' in parsed && 'colorPalettes' in parsed && 'componentConfigurations' in parsed) {
        const bundle = parsed as unknown as Partial<ProjectExportBundle>;
        const systems = bundle.designTokens?.systems;
        if (!Array.isArray(systems) || systems.length === 0) {
          return { ok: false, error: 'Invalid project export: missing designTokens.systems.' };
        }
        const activeSystem =
          (bundle.project?.activeDesignSystemId &&
            systems.find((s) => s.id === bundle.project?.activeDesignSystemId)) ||
          systems[0];

        setState((prev) => ({
          ...DEFAULT_STATE,
          ...prev,
          preferences: {
            ...DEFAULT_STATE.preferences,
            ...(bundle.workspacePreferences ?? {}),
          },
          favoriteTools: Array.isArray(bundle.pinnedTools) ? bundle.pinnedTools : prev.favoriteTools,
          designSystems: systems,
          activeDesignSystemId: activeSystem.id,
          savedButtons: Array.isArray(bundle.componentConfigurations?.buttons)
            ? bundle.componentConfigurations.buttons
            : prev.savedButtons,
          savedTypography: Array.isArray(bundle.componentConfigurations?.typographySystems)
            ? bundle.componentConfigurations.typographySystems
            : prev.savedTypography,
          favoriteIcons: Array.isArray(bundle.componentConfigurations?.favoriteIcons)
            ? bundle.componentConfigurations.favoriteIcons
            : prev.favoriteIcons,
          customIcons: Array.isArray(bundle.componentConfigurations?.customIcons)
            ? bundle.componentConfigurations.customIcons
            : prev.customIcons,
          savedPalettes: Array.isArray(bundle.colorPalettes?.savedPalettes)
            ? bundle.colorPalettes.savedPalettes
            : prev.savedPalettes,
          favoriteColors: Array.isArray(bundle.colorPalettes?.favoriteColors)
            ? bundle.colorPalettes.favoriteColors
            : prev.favoriteColors,
          colorHistory: Array.isArray(bundle.colorPalettes?.colorHistory)
            ? bundle.colorPalettes.colorHistory
            : prev.colorHistory,
        }));
        return { ok: true, projectName: bundle.project?.name ?? activeSystem.name };
      }

      // Fallback: flat WorkspaceState format
      const legacy = parsed as Partial<WorkspaceState>;
      if (!Array.isArray(legacy.designSystems)) {
        return { ok: false, error: 'Invalid project JSON format: missing design systems.' };
      }
      const nextSystems =
        legacy.designSystems.length > 0 ? legacy.designSystems : DEFAULT_DESIGN_SYSTEMS;
      const activeSystem =
        nextSystems.find((s) => s.id === legacy.activeDesignSystemId) ?? nextSystems[0];

      setState({
        ...DEFAULT_STATE,
        ...legacy,
        preferences: {
          ...DEFAULT_STATE.preferences,
          ...(legacy.preferences ?? {}),
        },
        designSystems: nextSystems,
        activeDesignSystemId: activeSystem.id,
      });
      return { ok: true, projectName: activeSystem.name };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to parse JSON.',
      };
    }
  }, []);

  const importProjectFile = useCallback(
    async (file: File): Promise<{ ok: boolean; error?: string; projectName?: string }> => {
      if (!file) {
        const error = 'No file selected.';
        notify(error, 'error');
        return { ok: false, error };
      }
      const isJsonFile =
        file.type === 'application/json' ||
        file.type === 'text/json' ||
        file.name.toLowerCase().endsWith('.json');
      if (!isJsonFile) {
        const error = 'Please upload a valid .json project file.';
        notify(error, 'error');
        return { ok: false, error };
      }
      try {
        const raw = await file.text();
        if (!raw.trim()) {
          const error = 'Uploaded JSON file is empty.';
          notify(error, 'error');
          return { ok: false, error };
        }
        const result = importWorkspaceJson(raw);
        if (result.ok) {
          notify(
            result.projectName
              ? `Restored project "${result.projectName}"`
              : 'Restored project session from file'
          );
        } else {
          notify(result.error ?? 'Failed to restore project file.', 'error');
        }
        return result;
      } catch (err) {
        const error = err instanceof Error ? err.message : 'Unable to read uploaded file.';
        notify(error, 'error');
        return { ok: false, error };
      }
    },
    [importWorkspaceJson, notify]
  );

  const registerCssCopyHandler = useCallback(
    (id: string, label: string, getCss: () => string, priority = 1) => {
      cssProvidersRef.current.set(id, { label, getCss, priority });
      return () => {
        cssProvidersRef.current.delete(id);
      };
    },
    []
  );

  const copyActiveCss = useCallback(async () => {
    const entries = Array.from(cssProvidersRef.current.values()).sort(
      (a, b) => b.priority - a.priority
    );
    const chosen = entries[0];
    const cssText = chosen
      ? chosen.getCss()
      : exportDesignSystemTokens(activeDesignSystem, 'css');
    const sourceLabel = chosen ? chosen.label : `${activeDesignSystem.name} CSS Variables`;

    if (!cssText.trim()) {
      notify('No CSS available to copy in the current view', 'info');
      return false;
    }
    const ok = await copyToClipboard(cssText);
    if (ok) {
      notify(`Copied ${sourceLabel}`);
    } else {
      notify('Unable to copy CSS to clipboard', 'error');
    }
    return ok;
  }, [activeDesignSystem, notify]);

  const currentDesignFingerprint = serializeDesignState(state);

  const isSnapshotActive = useCallback(
    (snapshot: WorkspaceSnapshot) =>
      serializeDesignState(snapshot.state) === currentDesignFingerprint,
    [currentDesignFingerprint]
  );

  const createManualSnapshot = useCallback(
    (label?: string): WorkspaceSnapshot => {
      const version = historyState.nextVersion;
      const snapshot = buildWorkspaceSnapshot(state, {
        version,
        kind: 'manual',
        label: label?.trim() || `Checkpoint v${version}`,
        changeNumber: historyState.totalChanges,
        previous: historyState.snapshots[0],
      });
      lastNotifiedSnapshotIdRef.current = snapshot.id;
      setHistoryState((prev) => ({
        ...prev,
        snapshots: [snapshot, ...prev.snapshots].slice(0, MAX_SNAPSHOTS),
        changesSinceLastSnapshot: 0,
        nextVersion: prev.nextVersion + 1,
      }));
      notify(`Saved snapshot "${snapshot.label}"`);
      return snapshot;
    },
    [historyState.nextVersion, historyState.snapshots, historyState.totalChanges, notify, state]
  );

  const revertToSnapshot = useCallback(
    (id: string): boolean => {
      const target = historyState.snapshots.find((s) => s.id === id);
      if (!target) return false;

      const currentFp = serializeDesignState(state);
      const targetFp = serializeDesignState(target.state);

      if (currentFp !== targetFp) {
        skipNextChangeTrackRef.current = true;
        setState(cloneWorkspaceState(target.state));
      }

      setHistoryState((prev) => {
        const shouldBackup =
          prev.changesSinceLastSnapshot > 0 && currentFp !== targetFp;
        if (shouldBackup) {
          const backupVersion = prev.nextVersion;
          const backup = buildWorkspaceSnapshot(state, {
            version: backupVersion,
            kind: 'pre-revert',
            label: `Backup before v${target.version}`,
            changeNumber: prev.totalChanges,
            previous: prev.snapshots[0],
          });
          lastNotifiedSnapshotIdRef.current = backup.id;
          return {
            ...prev,
            snapshots: [backup, ...prev.snapshots].slice(0, MAX_SNAPSHOTS),
            changesSinceLastSnapshot: 0,
            nextVersion: backupVersion + 1,
          };
        }
        return {
          ...prev,
          changesSinceLastSnapshot: 0,
        };
      });

      notify(`Reverted workspace to "${target.label}"`, 'info');
      return true;
    },
    [historyState.snapshots, notify, state]
  );

  const deleteSnapshot = useCallback(
    (id: string) => {
      setHistoryState((prev) => ({
        ...prev,
        snapshots: prev.snapshots.filter((s) => s.id !== id),
      }));
      notify('Removed snapshot from history', 'info');
    },
    [notify]
  );

  const clearVersionHistory = useCallback(() => {
    setHistoryState((prev) => ({
      ...prev,
      snapshots: [],
      changesSinceLastSnapshot: 0,
    }));
    notify('Cleared version history', 'info');
  }, [notify]);

  const resetWorkspace = useCallback(() => {
    const currentFp = serializeDesignState(state);
    const defaultFp = serializeDesignState(DEFAULT_STATE);
    if (currentFp !== defaultFp) {
      skipNextChangeTrackRef.current = true;
      setHistoryState((prev) => {
        const version = prev.nextVersion;
        const backup = buildWorkspaceSnapshot(state, {
          version,
          kind: 'pre-revert',
          label: 'Backup before reset',
          changeNumber: prev.totalChanges,
          previous: prev.snapshots[0],
        });
        lastNotifiedSnapshotIdRef.current = backup.id;
        return {
          ...prev,
          snapshots: [backup, ...prev.snapshots].slice(0, MAX_SNAPSHOTS),
          changesSinceLastSnapshot: 0,
          nextVersion: version + 1,
        };
      });
    }
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, [state]);

  return (
    <WorkspaceContext.Provider
      value={{
        state,
        activeTool,
        setActiveTool,
        toggleTheme,
        setTheme,
        toggleHandoffMode,
        updatePreferences,
        toggleFavoriteTool,
        addColorHistory,
        clearColorHistory,
        toggleFavoriteColor,
        savePalette,
        updatePalette,
        deletePalette,
        saveButtonPreset,
        deleteButtonPreset,
        saveTypographySystem,
        deleteTypographySystem,
        toggleFavoriteIcon,
        addCustomIcon,
        deleteCustomIcon,
        activeDesignSystem,
        setActiveDesignSystemId,
        saveDesignSystem,
        deleteDesignSystem,
        buildProjectExportBundle,
        exportProject,
        exportWorkspaceJson,
        importWorkspaceJson,
        importProjectFile,
        registerCssCopyHandler,
        copyActiveCss,
        resetWorkspace,
        snapshots: historyState.snapshots,
        totalChanges: historyState.totalChanges,
        changesSinceLastSnapshot: historyState.changesSinceLastSnapshot,
        snapshotInterval: SNAPSHOT_INTERVAL,
        currentDesignFingerprint,
        isSnapshotActive,
        createManualSnapshot,
        revertToSnapshot,
        deleteSnapshot,
        clearVersionHistory,
        toasts,
        notify,
        authLoading,
        isSignedIn: Boolean(firebaseUser),
        collabProfile,
        teams,
        sessions,
        collabMode,
        activeTeamId,
        activeSessionId,
        activeRoomLabel,
        collabStatus,
        collabError,
        remoteCursors,
        signInWithGoogle,
        signOutCollab,
        refreshCollabWorkspace,
        createTeam,
        joinTeam,
        leaveTeamById,
        selectTeamRoom,
        createSharedSession,
        joinSharedSession,
        selectSessionRoom,
        pauseCollab,
        updateCursorColor,
        broadcastCursorMove,
        broadcastCursorLeave,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
