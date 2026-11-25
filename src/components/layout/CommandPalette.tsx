import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Code2,
  Component,
  Copy,
  Crosshair,
  Download,
  Eraser,
  Grid3X3,
  History,
  Keyboard,
  Layers,
  LayoutDashboard,
  Moon,
  MousePointerClick,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Shapes,
  Sliders,
  Sun,
  Trash2,
  Type,
  Upload,
  Wrench,
} from 'lucide-react';
import { TOOL_CATALOG } from '../../data/toolCatalog';
import { getShortcutLabelForTool } from '../../data/shortcuts';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ToolId } from '../../types/toolkit';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
  onOpenShortcuts: () => void;
  onTriggerImport: () => void;
}

type CommandGroup = 'Actions' | 'Tools' | 'Design Systems';

interface PaletteCommand {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle: string;
  keywords: string[];
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
  destructive?: boolean;
  requiresConfirm?: boolean;
  execute: () => void;
}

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

function scoreCommand(cmd: PaletteCommand, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const title = cmd.title.toLowerCase();
  const sub = cmd.subtitle.toLowerCase();
  const group = cmd.group.toLowerCase();
  const kwMatch = cmd.keywords.some((k) => k.toLowerCase().includes(q));

  if (title === q) return 100;
  if (title.startsWith(q)) return 85;
  if (title.includes(q)) return 70;
  if (cmd.keywords.some((k) => k.toLowerCase().startsWith(q))) return 55;
  if (kwMatch) return 45;
  if (sub.includes(q) || group.includes(q)) return 30;

  // Multi-word AND match
  const terms = q.split(/\s+/).filter(Boolean);
  if (terms.length > 1) {
    const haystack = `${title} ${sub} ${group} ${cmd.keywords.join(' ').toLowerCase()}`;
    if (terms.every((t) => haystack.includes(t))) return 40;
  }

  return 0;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onOpenHistory,
  onOpenShortcuts,
  onTriggerImport,
}) => {
  const {
    state,
    activeTool,
    setActiveTool,
    toggleTheme,
    toggleHandoffMode,
    updatePreferences,
    exportProject,
    copyActiveCss,
    createManualSnapshot,
    clearVersionHistory,
    clearColorHistory,
    resetWorkspace,
    setActiveDesignSystemId,
    notify,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'actions' | 'tools'>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pendingConfirmId, setPendingConfirmId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setScope('all');
      setSelectedIndex(0);
      setPendingConfirmId(null);
      setTimeout(() => inputRef.current?.focus(), 15);
    }
  }, [open]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const isDark = state.preferences.theme === 'dark';
    const isCollapsed = state.preferences.sidebarCollapsed;
    const isHandoff = state.preferences.handoffMode;

    const actionCommands: PaletteCommand[] = [
      {
        id: 'action-export-project',
        group: 'Actions',
        title: 'Export Project',
        subtitle: 'Download all design tokens, buttons, and palettes as JSON',
        keywords: ['export', 'download', 'json', 'backup', 'project', 'bundle'],
        shortcut: 'Ctrl + Shift + E',
        icon: Download,
        execute: () => {
          exportProject();
          onClose();
        },
      },
      {
        id: 'action-import-project',
        group: 'Actions',
        title: 'Import Project JSON',
        subtitle: 'Restore workspace session from a saved project file',
        keywords: ['import', 'upload', 'restore', 'open', 'json', 'file'],
        icon: Upload,
        execute: () => {
          onClose();
          onTriggerImport();
        },
      },
      {
        id: 'action-toggle-theme',
        group: 'Actions',
        title: isDark ? 'Toggle Theme (Switch to Light)' : 'Toggle Theme (Switch to Dark)',
        subtitle: `Currently in ${state.preferences.theme} mode`,
        keywords: ['theme', 'dark', 'light', 'mode', 'appearance', 'toggle'],
        shortcut: 'Ctrl + Shift + L',
        icon: isDark ? Sun : Moon,
        execute: () => {
          toggleTheme();
          notify(`Switched to ${isDark ? 'light' : 'dark'} theme`, 'info');
          onClose();
        },
      },
      {
        id: 'action-toggle-handoff',
        group: 'Actions',
        title: isHandoff ? 'Disable Developer Handoff Mode' : 'Enable Developer Handoff Mode',
        subtitle: 'Inspect CSS values, spacing guides, and layer specs on previews',
        keywords: ['handoff', 'inspect', 'redline', 'spacing', 'specs', 'developer'],
        shortcut: 'Ctrl + Shift + H',
        icon: Crosshair,
        execute: () => {
          toggleHandoffMode();
          onClose();
        },
      },
      {
        id: 'action-copy-css',
        group: 'Actions',
        title: 'Copy Active CSS',
        subtitle: 'Copy CSS from the active design tool or token variables',
        keywords: ['copy', 'css', 'stylesheet', 'clipboard', 'tokens'],
        shortcut: 'Ctrl + Shift + C',
        icon: Copy,
        execute: () => {
          void copyActiveCss();
          onClose();
        },
      },
      {
        id: 'action-open-history',
        group: 'Actions',
        title: 'Open Version History',
        subtitle: 'Browse automatic 10-change snapshots and revert workspace states',
        keywords: ['version', 'history', 'snapshot', 'revert', 'timeline', 'undo'],
        shortcut: 'Ctrl + Shift + V',
        icon: History,
        execute: () => {
          onClose();
          onOpenHistory();
        },
      },
      {
        id: 'action-save-snapshot',
        group: 'Actions',
        title: 'Save Workspace Snapshot',
        subtitle: 'Create a manual checkpoint of your current design state',
        keywords: ['save', 'snapshot', 'checkpoint', 'version', 'milestone'],
        icon: BookmarkPlus,
        execute: () => {
          createManualSnapshot();
          onClose();
        },
      },
      {
        id: 'action-clear-history',
        group: 'Actions',
        title: 'Clear Workspace History',
        subtitle: 'Remove all saved version snapshots and reset change counter',
        keywords: ['clear', 'delete', 'workspace', 'history', 'snapshots', 'purge'],
        icon: Trash2,
        destructive: true,
        execute: () => {
          clearVersionHistory();
          onClose();
        },
      },
      {
        id: 'action-clear-colors',
        group: 'Actions',
        title: 'Clear Color History',
        subtitle: 'Clear recently picked color swatches from Color Studio',
        keywords: ['clear', 'color', 'history', 'swatches', 'recent'],
        icon: Eraser,
        destructive: true,
        execute: () => {
          clearColorHistory();
          onClose();
        },
      },
      {
        id: 'action-toggle-sidebar',
        group: 'Actions',
        title: isCollapsed ? 'Expand Sidebar Navigation' : 'Collapse Sidebar Navigation',
        subtitle: 'Toggle the left toolkit navigation rail width',
        keywords: ['sidebar', 'collapse', 'expand', 'navigation', 'rail'],
        shortcut: 'Ctrl + B',
        icon: isCollapsed ? PanelLeftOpen : PanelLeftClose,
        execute: () => {
          updatePreferences({ sidebarCollapsed: !isCollapsed });
          onClose();
        },
      },
      {
        id: 'action-shortcuts',
        group: 'Actions',
        title: 'View Keyboard Shortcuts',
        subtitle: 'Open the full keyboard shortcut reference modal',
        keywords: ['keyboard', 'shortcuts', 'hotkeys', 'help', 'keys'],
        shortcut: '?',
        icon: Keyboard,
        execute: () => {
          onClose();
          onOpenShortcuts();
        },
      },
      {
        id: 'action-reset-workspace',
        group: 'Actions',
        title: 'Reset Workspace to Defaults',
        subtitle: 'Restore default design systems, palettes, and preferences',
        keywords: ['reset', 'factory', 'default', 'wipe', 'restore'],
        icon: RotateCcw,
        destructive: true,
        requiresConfirm: true,
        execute: () => {
          resetWorkspace();
          notify('Workspace reset to defaults');
          onClose();
        },
      },
    ];

    const toolCommands: PaletteCommand[] = TOOL_CATALOG.map((tool) => ({
      id: `tool-${tool.id}`,
      group: 'Tools',
      title: tool.name,
      subtitle: `${tool.category} · ${tool.summary}`,
      keywords: [...tool.keywords, tool.category, tool.id, activeTool === tool.id ? 'active' : ''],
      shortcut: getShortcutLabelForTool(tool.id),
      icon: TOOL_ICONS[tool.id],
      execute: () => {
        setActiveTool(tool.id);
        onClose();
      },
    }));

    const systemCommands: PaletteCommand[] = state.designSystems.map((ds) => ({
      id: `ds-${ds.id}`,
      group: 'Design Systems',
      title: `Switch System: ${ds.name}`,
      subtitle: `${ds.typography.headingFont} / ${ds.typography.bodyFont} · ${ds.colors.primary}`,
      keywords: ['design system', 'switch', 'tokens', ds.name, ds.colors.primary],
      icon: Sliders,
      execute: () => {
        setActiveDesignSystemId(ds.id);
        notify(`Switched active design system to "${ds.name}"`, 'info');
        onClose();
      },
    }));

    return [...actionCommands, ...toolCommands, ...systemCommands];
  }, [
    state.preferences.theme,
    state.preferences.sidebarCollapsed,
    state.preferences.handoffMode,
    state.designSystems,
    activeTool,
    exportProject,
    onClose,
    onTriggerImport,
    toggleTheme,
    notify,
    toggleHandoffMode,
    copyActiveCss,
    onOpenHistory,
    createManualSnapshot,
    clearVersionHistory,
    clearColorHistory,
    updatePreferences,
    onOpenShortcuts,
    resetWorkspace,
    setActiveTool,
    setActiveDesignSystemId,
  ]);

  const filteredCommands = useMemo(() => {
    const scoped = commands.filter((cmd) => {
      if (scope === 'actions') return cmd.group === 'Actions' || cmd.group === 'Design Systems';
      if (scope === 'tools') return cmd.group === 'Tools';
      return true;
    });

    if (!query.trim()) return scoped;

    return scoped
      .map((cmd) => ({ cmd, score: scoreCommand(cmd, query) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.cmd);
  }, [commands, query, scope]);

  useEffect(() => {
    setSelectedIndex(0);
    setPendingConfirmId(null);
  }, [query, scope]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-command-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, open]);

  if (!open) return null;

  const runCommand = (cmd: PaletteCommand) => {
    if (cmd.requiresConfirm && pendingConfirmId !== cmd.id) {
      setPendingConfirmId(cmd.id);
      return;
    }
    setPendingConfirmId(null);
    cmd.execute();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredCommands.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      setPendingConfirmId(null);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredCommands.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      setPendingConfirmId(null);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredCommands[selectedIndex];
      if (chosen) {
        runCommand(chosen);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Group filtered commands for visual hierarchy while keeping flat index for keyboard nav
  const groupedSections: Array<{ group: CommandGroup; items: Array<{ cmd: PaletteCommand; index: number }> }> = [];
  (['Actions', 'Tools', 'Design Systems'] as const).forEach((group) => {
    const items: Array<{ cmd: PaletteCommand; index: number }> = [];
    filteredCommands.forEach((cmd, index) => {
      if (cmd.group === group) items.push({ cmd, index });
    });
    if (items.length > 0) {
      groupedSections.push({ group, items });
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-slate-950/55"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search tools or run actions (Export Project, Toggle Theme, Clear History...)"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Scope Filter Bar */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'actions', label: 'Actions' },
                { id: 'tools', label: 'Tools' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scope === tab.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
            {filteredCommands.length} command{filteredCommands.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Results List */}
        <div ref={listRef} className="max-h-[360px] overflow-y-auto py-1.5">
          {filteredCommands.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-1">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching tools or actions
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try searching for "Export Project", "Toggle Theme", "Clear Workspace History", or a tool name.
              </p>
            </div>
          ) : (
            groupedSections.map((section) => (
              <div key={section.group} className="py-1">
                <div className="px-4 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
                  {section.group}
                </div>
                {section.items.map(({ cmd, index }) => {
                  const Icon = cmd.icon;
                  const isHighlighted = index === selectedIndex;
                  const isConfirming = pendingConfirmId === cmd.id;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      data-command-index={index}
                      onMouseEnter={() => setSelectedIndex(index)}
                      onClick={() => runCommand(cmd)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-blue-50 dark:bg-blue-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            cmd.destructive
                              ? 'text-red-500 dark:text-red-400'
                              : isHighlighted
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-medium truncate ${
                                isConfirming
                                  ? 'text-red-600 dark:text-red-400'
                                  : isHighlighted
                                  ? 'text-blue-900 dark:text-blue-100'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {isConfirming ? `Click or press Enter to confirm: ${cmd.title}` : cmd.title}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {cmd.subtitle}
                          </p>
                        </div>
                      </div>

                      {cmd.shortcut && (
                        <kbd className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Keyboard Footer */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]">
                ↵
              </kbd>
              <span>Run</span>
            </span>
          </div>
          <span>Cmd+K Command Palette</span>
        </div>
      </div>
    </div>
  );
};
