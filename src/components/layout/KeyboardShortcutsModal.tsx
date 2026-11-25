import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { ACTION_SHORTCUTS, TOOL_SHORTCUTS } from '../../data/shortcuts';
import { ToolId } from '../../types/toolkit';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTool: (toolId: ToolId) => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  open,
  onClose,
  onSelectTool,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2
              id="shortcuts-modal-title"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tool Switching */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Switch Toolkit Modules
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {TOOL_SHORTCUTS.map((s) => (
                <button
                  key={s.toolId}
                  type="button"
                  onClick={() => {
                    onSelectTool(s.toolId);
                    onClose();
                  }}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {s.label}
                  </span>
                  <kbd className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {s.displayKey}
                  </kbd>
                </button>
              ))}
            </div>
          </div>

          {/* Global Actions */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Common Actions
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {ACTION_SHORTCUTS.map((action) => (
                <div
                  key={action.id}
                  className="px-3 py-2.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {action.label}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {action.description}
                    </p>
                  </div>
                  <kbd className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                    {action.displayKey}
                  </kbd>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              On macOS, both <span className="font-mono">Ctrl</span> and{' '}
              <span className="font-mono">⌘ Cmd</span> modifier keys are supported.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
