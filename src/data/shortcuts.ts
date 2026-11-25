import { ToolId } from '../types/toolkit';

export interface ToolShortcutDef {
  toolId: ToolId;
  digit: string;
  hotkey: string;
  displayKey: string;
  label: string;
}

export interface ActionShortcutDef {
  id:
    | 'search'
    | 'copy-css'
    | 'handoff'
    | 'version-history'
    | 'export-project'
    | 'toggle-theme'
    | 'toggle-sidebar'
    | 'help';
  hotkey: string;
  displayKey: string;
  label: string;
  description: string;
}

export const TOOL_SHORTCUTS: ToolShortcutDef[] = [
  { toolId: 'dashboard', digit: '0', hotkey: 'ctrl+0, meta+0', displayKey: 'Ctrl + 0', label: 'Workspace Overview' },
  { toolId: 'colors', digit: '1', hotkey: 'ctrl+1, meta+1', displayKey: 'Ctrl + 1', label: 'Color Studio' },
  { toolId: 'buttons', digit: '2', hotkey: 'ctrl+2, meta+2', displayKey: 'Ctrl + 2', label: 'Button Designer' },
  { toolId: 'typography', digit: '3', hotkey: 'ctrl+3, meta+3', displayKey: 'Ctrl + 3', label: 'Typography Toolkit' },
  { toolId: 'components', digit: '4', hotkey: 'ctrl+4, meta+4', displayKey: 'Ctrl + 4', label: 'UI Component Library' },
  { toolId: 'layout', digit: '5', hotkey: 'ctrl+5, meta+5', displayKey: 'Ctrl + 5', label: 'Layout & Spacing' },
  { toolId: 'effects', digit: '6', hotkey: 'ctrl+6, meta+6', displayKey: 'Ctrl + 6', label: 'Gradients & Effects' },
  { toolId: 'icons', digit: '7', hotkey: 'ctrl+7, meta+7', displayKey: 'Ctrl + 7', label: 'Icon & SVG Studio' },
  { toolId: 'tokens', digit: '8', hotkey: 'ctrl+8, meta+8', displayKey: 'Ctrl + 8', label: 'Design Systems & Tokens' },
  { toolId: 'playground', digit: '9', hotkey: 'ctrl+9, meta+9', displayKey: 'Ctrl + 9', label: 'CSS & Code Playground' },
  { toolId: 'utilities', digit: 'U', hotkey: 'ctrl+shift+u, meta+shift+u', displayKey: 'Ctrl + Shift + U', label: 'Designer Utilities' },
];

export const ACTION_SHORTCUTS: ActionShortcutDef[] = [
  {
    id: 'search',
    hotkey: 'ctrl+k, meta+k',
    displayKey: 'Ctrl + K',
    label: 'Command Palette',
    description: 'Search tools, switch design systems, or run actions like Export Project and Toggle Theme.',
  },
  {
    id: 'copy-css',
    hotkey: 'ctrl+shift+c, meta+shift+c',
    displayKey: 'Ctrl + Shift + C',
    label: 'Copy CSS',
    description: 'Copy generated CSS from the active tool or design system tokens.',
  },
  {
    id: 'handoff',
    hotkey: 'ctrl+shift+h, meta+shift+h',
    displayKey: 'Ctrl + Shift + H',
    label: 'Toggle Handoff Mode',
    description: 'Inspect CSS values, spacing guides, and layer specs on UI previews.',
  },
  {
    id: 'version-history',
    hotkey: 'ctrl+shift+v, meta+shift+v',
    displayKey: 'Ctrl + Shift + V',
    label: 'Version History',
    description: 'Open workspace snapshots and revert to previous design states.',
  },
  {
    id: 'export-project',
    hotkey: 'ctrl+shift+e, meta+shift+e',
    displayKey: 'Ctrl + Shift + E',
    label: 'Export Project',
    description: 'Download all design tokens, components, and palettes as JSON.',
  },
  {
    id: 'toggle-theme',
    hotkey: 'ctrl+shift+l, meta+shift+l',
    displayKey: 'Ctrl + Shift + L',
    label: 'Toggle Light / Dark Theme',
    description: 'Switch the workspace interface between light and dark modes.',
  },
  {
    id: 'toggle-sidebar',
    hotkey: 'ctrl+b, meta+b',
    displayKey: 'Ctrl + B',
    label: 'Toggle Sidebar',
    description: 'Collapse or expand the left toolkit navigation rail.',
  },
  {
    id: 'help',
    hotkey: 'shift+/',
    displayKey: '?',
    label: 'Keyboard Shortcuts',
    description: 'Show or close this keyboard shortcut reference dialog.',
  },
];

export function getShortcutLabelForTool(toolId: ToolId): string | undefined {
  return TOOL_SHORTCUTS.find((s) => s.toolId === toolId)?.displayKey;
}
