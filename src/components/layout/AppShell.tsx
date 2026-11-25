import React, { useRef, useState } from 'react';
import {
  LayoutDashboard,
  Palette,
  MousePointerClick,
  Type,
  Component,
  Grid3X3,
  Layers,
  Shapes,
  Code2,
  Sliders,
  Wrench,
  Search,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Star,
  Download,
  Upload,
  Keyboard,
  Crosshair,
  History,
  Users,
  Link2,
} from 'lucide-react';
import { ToolId } from '../../types/toolkit';
import { TOOL_CATALOG } from '../../data/toolCatalog';
import { getShortcutLabelForTool } from '../../data/shortcuts';
import { useWorkspace } from '../../context/WorkspaceContext';
import { copyToClipboard } from '../../utils/exporters';
import { KeyboardShortcutManager } from './KeyboardShortcutManager';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { VersionHistoryPanel } from './VersionHistoryPanel';
import { CommandPalette } from './CommandPalette';
import { CollaborativeCursorsOverlay } from './CollaborativeCursorsOverlay';
import { CollaborationPanel } from './CollaborationPanel';

const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  colors: Palette,
  buttons: MousePointerClick,
  typography: Type,
  components: Component,
  layout: Grid3X3,
  effects: Layers,
  icons: Shapes,
  playground: Code2,
  tokens: Sliders,
  utilities: Wrench,
};

const CATEGORY_ORDER: Array<'Workspace' | 'Foundations' | 'Components' | 'Systems & Code' | 'Utilities'> = [
  'Workspace',
  'Foundations',
  'Components',
  'Systems & Code',
  'Utilities',
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeTool,
    setActiveTool,
    toggleTheme,
    toggleHandoffMode,
    updatePreferences,
    toggleFavoriteTool,
    exportProject,
    importProjectFile,
    changesSinceLastSnapshot,
    snapshotInterval,
    isSignedIn,
    collabMode,
    activeTeamId,
    activeSessionId,
    activeRoomLabel,
    collabStatus,
    remoteCursors,
    teams,
    broadcastCursorMove,
    broadcastCursorLeave,
    notify,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const projectFileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLElement>(null);

  const remotePeers = Object.values(remoteCursors);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isSignedIn || collabMode === 'off') return;
    const el = canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPx = e.clientY - rect.top;
    broadcastCursorMove(xPct, yPx);
  };

  const handleCanvasPointerLeave = () => {
    if (!isSignedIn || collabMode === 'off') return;
    broadcastCursorLeave();
  };

  const handleQuickShareLink = async () => {
    const url = new URL(window.location.href);
    url.search = '';
    if (collabMode === 'session' && activeSessionId) {
      url.searchParams.set('session', activeSessionId);
    } else if (collabMode === 'team' && activeTeamId) {
      const team = teams.find((t) => t.id === activeTeamId);
      if (!team) return;
      url.searchParams.set('team', team.inviteCode);
    } else {
      setCollabOpen(true);
      return;
    }
    const ok = await copyToClipboard(url.toString());
    if (ok) notify('Copied invite link to clipboard');
  };

  const collapsed = state.preferences.sidebarCollapsed;
  const handoffMode = state.preferences.handoffMode;
  const activeEntry = TOOL_CATALOG.find((t) => t.id === activeTool) ?? TOOL_CATALOG[0];

  const handleSelectTool = (id: ToolId) => {
    setActiveTool(id);
    setMobileOpen(false);
    setCommandOpen(false);
  };

  const handleExportWorkspace = () => {
    exportProject();
  };

  const handleImportWorkspaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importProjectFile(file);
    e.target.value = '';
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        {(!collapsed || isMobile) && (
          <button
            type="button"
            onClick={() => handleSelectTool('dashboard')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            Formwork
          </button>
        )}
        {!isMobile ? (
          <button
            type="button"
            onClick={() => updatePreferences({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Toolkit modules">
        {CATEGORY_ORDER.map((category) => {
          const items = TOOL_CATALOG.filter((t) => t.category === category);
          return (
            <div key={category}>
              {(!collapsed || isMobile) && (
                <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500 tracking-wide">
                  {category}
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = TOOL_ICONS[item.id];
                  const isActive = activeTool === item.id;
                  const isFav = state.favoriteTools.includes(item.id);
                  const shortcutLabel = getShortcutLabelForTool(item.id);
                  return (
                    <div key={item.id} className="group relative flex items-center">
                      <button
                        type="button"
                        onClick={() => handleSelectTool(item.id)}
                        title={
                          collapsed && !isMobile
                            ? `${item.name}${shortcutLabel ? ` (${shortcutLabel})` : ''}`
                            : shortcutLabel
                        }
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <span className="truncate">{item.name}</span>
                        )}
                      </button>
                      {(!collapsed || isMobile) && item.id !== 'dashboard' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteTool(item.id);
                          }}
                          aria-label={isFav ? `Unpin ${item.name}` : `Pin ${item.name}`}
                          className={`absolute right-1.5 p-1 rounded transition-opacity cursor-pointer ${
                            isFav
                              ? 'text-amber-500 opacity-100'
                              : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-500' : ''}`} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-68 max-w-[82vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => setActiveTool('dashboard')}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Formwork
              </button>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap shrink-0">
                {activeEntry.category}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeEntry.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open Command Palette"
              title="Command Palette (Ctrl+K / Cmd+K)"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Command Palette</span>
              <kbd className="hidden md:inline font-mono text-[11px] text-slate-400 dark:text-slate-500">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleHandoffMode}
              aria-pressed={handoffMode}
              title="Toggle Handoff Mode (Ctrl+Shift+H)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                handoffMode
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Handoff</span>
            </button>

            <button
              type="button"
              onClick={() => setCollabOpen(true)}
              aria-expanded={collabOpen}
              title="Team & Shared Session Cursors"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                collabOpen || (isSignedIn && collabMode !== 'off')
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Collaborate</span>
              {isSignedIn && collabMode !== 'off' && (
                <span className="font-mono text-[11px] tabular-nums">
                  {remotePeers.length + 1}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-expanded={historyOpen}
              title={`Version History (${changesSinceLastSnapshot}/${snapshotInterval} edits · Ctrl+Shift+V)`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                historyOpen
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden md:inline">History</span>
              <span className="hidden lg:inline font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                {changesSinceLastSnapshot}/{snapshotInterval}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${state.preferences.theme === 'dark' ? 'light' : 'dark'} mode`}
              title="Toggle theme (Ctrl+Shift+L)"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {state.preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <input
              ref={projectFileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportWorkspaceFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => projectFileInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Project</span>
            </button>

            <button
              type="button"
              onClick={handleExportWorkspace}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Project</span>
            </button>
          </div>
        </header>

        {/* Main Scroll Viewport (Design Canvas with Collaborative Cursor Overlay) */}
        <main
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          className="relative flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto"
        >
          <CollaborativeCursorsOverlay />

          {isSignedIn && collabMode !== 'off' && (
            <div className="mb-4 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    collabStatus === 'connected'
                      ? 'bg-emerald-500'
                      : collabStatus === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                />
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {activeRoomLabel ?? (collabMode === 'team' ? 'Team Canvas' : 'Shared Session')}
                </span>
                <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {collabStatus === 'connected'
                    ? `${remotePeers.length} ${remotePeers.length === 1 ? 'teammate' : 'teammates'} online`
                    : collabStatus === 'connecting'
                    ? 'Connecting...'
                    : 'Reconnecting...'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {remotePeers.length > 0 && (
                  <div className="flex items-center gap-1.5 mr-1">
                    {remotePeers.slice(0, 5).map((peer) => {
                      const peerToolName =
                        TOOL_CATALOG.find((t) => t.id === peer.activeTool)?.name ?? peer.activeTool;
                      return (
                        <button
                          key={peer.uid}
                          type="button"
                          onClick={() => setActiveTool(peer.activeTool)}
                          title={`${peer.displayName} (${peerToolName}) — click to view`}
                          style={{ borderColor: peer.cursorColor }}
                          className="w-6 h-6 rounded-md border-2 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:scale-105 transition-transform"
                        >
                          {peer.avatarUrl ? (
                            <img
                              src={peer.avatarUrl}
                              alt={peer.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{peer.displayName.slice(0, 2).toUpperCase()}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleQuickShareLink()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3 h-3" />
                  <span>Copy Invite</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCollabOpen(true)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                >
                  Manage
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onTriggerImport={() => projectFileInputRef.current?.click()}
      />

      <KeyboardShortcutManager
        onToggleSearch={() => {
          setShortcutsOpen(false);
          setHistoryOpen(false);
          setCollabOpen(false);
          setCommandOpen((prev) => !prev);
        }}
        onToggleShortcutsHelp={() => {
          setCommandOpen(false);
          setHistoryOpen(false);
          setCollabOpen(false);
          setShortcutsOpen((prev) => !prev);
        }}
        onToggleVersionHistory={() => {
          setCommandOpen(false);
          setShortcutsOpen(false);
          setCollabOpen(false);
          setHistoryOpen((prev) => !prev);
        }}
        onCloseOverlays={() => {
          setCommandOpen(false);
          setShortcutsOpen(false);
          setHistoryOpen(false);
          setCollabOpen(false);
          setMobileOpen(false);
        }}
      />

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        onSelectTool={(id) => setActiveTool(id)}
      />

      <VersionHistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
      />

      <CollaborationPanel
        open={collabOpen}
        onClose={() => setCollabOpen(false)}
      />
    </div>
  );
};
