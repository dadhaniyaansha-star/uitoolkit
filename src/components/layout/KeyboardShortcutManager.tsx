import React from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { useWorkspace } from '../../context/WorkspaceContext';
import { TOOL_SHORTCUTS } from '../../data/shortcuts';

interface KeyboardShortcutManagerProps {
  onToggleSearch: () => void;
  onToggleShortcutsHelp: () => void;
  onToggleVersionHistory: () => void;
  onCloseOverlays: () => void;
}

export const KeyboardShortcutManager: React.FC<KeyboardShortcutManagerProps> = ({
  onToggleSearch,
  onToggleShortcutsHelp,
  onToggleVersionHistory,
  onCloseOverlays,
}) => {
  const {
    state,
    setActiveTool,
    toggleTheme,
    toggleHandoffMode,
    updatePreferences,
    exportProject,
    copyActiveCss,
    notify,
  } = useWorkspace();

  const modifierOptions = {
    preventDefault: true,
    enableOnFormTags: ['INPUT', 'SELECT', 'TEXTAREA'] as Array<'INPUT' | 'SELECT' | 'TEXTAREA'>,
  };

  // Register tool switching hotkeys (Ctrl+0..9, Ctrl+Shift+U)
  useHotkeys(TOOL_SHORTCUTS[0].hotkey, () => {
    setActiveTool('dashboard');
    notify('Switched to Workspace Overview', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[1].hotkey, () => {
    setActiveTool('colors');
    notify('Switched to Color Studio', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[2].hotkey, () => {
    setActiveTool('buttons');
    notify('Switched to Button Designer', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[3].hotkey, () => {
    setActiveTool('typography');
    notify('Switched to Typography Toolkit', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[4].hotkey, () => {
    setActiveTool('components');
    notify('Switched to UI Component Library', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[5].hotkey, () => {
    setActiveTool('layout');
    notify('Switched to Layout & Spacing', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[6].hotkey, () => {
    setActiveTool('effects');
    notify('Switched to Gradients & Effects', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[7].hotkey, () => {
    setActiveTool('icons');
    notify('Switched to Icon & SVG Studio', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[8].hotkey, () => {
    setActiveTool('tokens');
    notify('Switched to Design Systems & Tokens', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[9].hotkey, () => {
    setActiveTool('playground');
    notify('Switched to CSS & Code Playground', 'info');
  }, modifierOptions);

  useHotkeys(TOOL_SHORTCUTS[10].hotkey, () => {
    setActiveTool('utilities');
    notify('Switched to Designer Utilities', 'info');
  }, modifierOptions);

  // Common global actions
  useHotkeys('ctrl+k, meta+k', onToggleSearch, modifierOptions);

  useHotkeys(
    'ctrl+shift+c, meta+shift+c',
    () => {
      void copyActiveCss();
    },
    modifierOptions
  );

  useHotkeys(
    'ctrl+shift+h, meta+shift+h',
    () => {
      toggleHandoffMode();
    },
    modifierOptions
  );

  useHotkeys('ctrl+shift+v, meta+shift+v', onToggleVersionHistory, modifierOptions);

  useHotkeys(
    'ctrl+shift+e, meta+shift+e',
    () => {
      exportProject();
    },
    modifierOptions
  );

  useHotkeys(
    'ctrl+shift+l, meta+shift+l',
    () => {
      toggleTheme();
    },
    modifierOptions
  );

  useHotkeys(
    'ctrl+b, meta+b',
    () => {
      updatePreferences({ sidebarCollapsed: !state.preferences.sidebarCollapsed });
    },
    modifierOptions
  );

  useHotkeys(
    'shift+/',
    onToggleShortcutsHelp,
    { preventDefault: true, enableOnFormTags: false }
  );

  useHotkeys(
    'escape',
    onCloseOverlays,
    { enableOnFormTags: ['INPUT', 'SELECT', 'TEXTAREA'] }
  );

  return null;
};
