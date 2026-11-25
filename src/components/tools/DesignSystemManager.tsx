import React, { useMemo, useRef, useState } from 'react';
import { Copy, Plus, RotateCcw, RotateCw, Trash2, Upload } from 'lucide-react';
import { DesignSystem } from '../../types/toolkit';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportDesignSystemTokens } from '../../utils/exporters';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

export const DesignSystemManager: React.FC = () => {
  const {
    state,
    activeDesignSystem,
    setActiveDesignSystemId,
    saveDesignSystem,
    deleteDesignSystem,
    notify,
  } = useWorkspace();

  const [undoStack, setUndoStack] = useState<DesignSystem[]>([]);
  const [redoStack, setRedoStack] = useState<DesignSystem[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateSystem = (updater: (ds: DesignSystem) => DesignSystem) => {
    setUndoStack((prev) => [...prev.slice(-20), activeDesignSystem]);
    setRedoStack([]);
    saveDesignSystem({
      ...updater(activeDesignSystem),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, activeDesignSystem]);
    saveDesignSystem(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, activeDesignSystem]);
    saveDesignSystem(next);
  };

  const handleCreateSystem = () => {
    const newDs: DesignSystem = {
      ...activeDesignSystem,
      id: `ds-${Date.now()}`,
      name: `Design System ${state.designSystems.length + 1}`,
      updatedAt: new Date().toISOString(),
    };
    saveDesignSystem(newDs);
    notify(`Created "${newDs.name}"`);
  };

  const handleDuplicate = () => {
    const dup: DesignSystem = {
      ...activeDesignSystem,
      id: `ds-${Date.now()}`,
      name: `${activeDesignSystem.name} Copy`,
      updatedAt: new Date().toISOString(),
    };
    saveDesignSystem(dup);
    notify(`Duplicated "${activeDesignSystem.name}"`);
  };

  const handleImportTokens = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON structure.');
      }

      const colorBlock = (parsed.color ?? parsed.colors) as Record<string, unknown> | undefined;
      if (!colorBlock || typeof colorBlock !== 'object') {
        throw new Error('Missing "color" or "colors" token group in JSON.');
      }

      const resolveVal = (v: unknown, fallback: string) => {
        if (typeof v === 'string') return v;
        if (v && typeof v === 'object' && '$value' in v && typeof (v as { $value: unknown }).$value === 'string') {
          return (v as { $value: string }).$value;
        }
        return fallback;
      };

      const imported: DesignSystem = {
        ...activeDesignSystem,
        id: `ds-${Date.now()}`,
        name: typeof parsed.name === 'string' ? parsed.name : file.name.replace(/\.json$/i, ''),
        updatedAt: new Date().toISOString(),
        colors: {
          primary: resolveVal(colorBlock.primary, activeDesignSystem.colors.primary),
          secondary: resolveVal(colorBlock.secondary, activeDesignSystem.colors.secondary),
          accent: resolveVal(colorBlock.accent, activeDesignSystem.colors.accent),
          success: resolveVal(colorBlock.success, activeDesignSystem.colors.success),
          warning: resolveVal(colorBlock.warning, activeDesignSystem.colors.warning),
          danger: resolveVal(colorBlock.danger, activeDesignSystem.colors.danger),
          neutral: resolveVal(colorBlock.neutral, activeDesignSystem.colors.neutral),
          background: resolveVal(colorBlock.background, activeDesignSystem.colors.background),
          surface: resolveVal(colorBlock.surface, activeDesignSystem.colors.surface),
          text: resolveVal(colorBlock.text, activeDesignSystem.colors.text),
        },
      };
      saveDesignSystem(imported);
      notify(`Imported design tokens "${imported.name}"`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Unable to import token file.');
    } finally {
      e.target.value = '';
    }
  };

  const cssOut = useMemo(() => exportDesignSystemTokens(activeDesignSystem, 'css'), [activeDesignSystem]);
  const jsonOut = useMemo(() => exportDesignSystemTokens(activeDesignSystem, 'json'), [activeDesignSystem]);
  const twOut = useMemo(() => exportDesignSystemTokens(activeDesignSystem, 'tailwind'), [activeDesignSystem]);

  return (
    <div className="space-y-6">
      {/* System Switcher Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeDesignSystem.id}
            onChange={(e) => setActiveDesignSystemId(e.target.value)}
            aria-label="Select design system"
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
          >
            {state.designSystems.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreateSystem}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New System</span>
          </button>

          <button
            type="button"
            onClick={handleDuplicate}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportTokens}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>

          {state.designSystems.length > 1 && (
            <button
              type="button"
              onClick={() => {
                deleteDesignSystem(activeDesignSystem.id);
                notify('Deleted design system');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Redo</span>
          </button>
        </div>
      </div>

      {importError && (
        <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          {importError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Token Editors */}
        <div className="xl:col-span-6 space-y-6">
          {/* Identity & Semantic Colors */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Color Tokens
              </h2>
              <input
                type="text"
                value={activeDesignSystem.name}
                onChange={(e) => updateSystem((ds) => ({ ...ds, name: e.target.value }))}
                aria-label="Design system name"
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(Object.keys(activeDesignSystem.colors) as Array<keyof DesignSystem['colors']>).map(
                (key) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-1.5"
                  >
                    <div className="text-[11px] font-medium capitalize text-slate-500">{key}</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activeDesignSystem.colors[key]}
                        onChange={(e) =>
                          updateSystem((ds) => ({
                            ...ds,
                            colors: { ...ds.colors, [key]: e.target.value.toUpperCase() },
                          }))
                        }
                        className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent shrink-0"
                      />
                      <input
                        type="text"
                        value={activeDesignSystem.colors[key]}
                        onChange={(e) =>
                          updateSystem((ds) => ({
                            ...ds,
                            colors: { ...ds.colors, [key]: e.target.value },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Typography, Radius, Spacing & Breakpoint Tokens */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Typography, Radius & Breakpoint Tokens
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Heading Font</label>
                <input
                  type="text"
                  value={activeDesignSystem.typography.headingFont}
                  onChange={(e) =>
                    updateSystem((ds) => ({
                      ...ds,
                      typography: { ...ds.typography, headingFont: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Body Font</label>
                <input
                  type="text"
                  value={activeDesignSystem.typography.bodyFont}
                  onChange={(e) =>
                    updateSystem((ds) => ({
                      ...ds,
                      typography: { ...ds.typography, bodyFont: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Base Size (px)</label>
                <input
                  type="number"
                  min={12}
                  max={22}
                  value={activeDesignSystem.typography.baseSize}
                  onChange={(e) =>
                    updateSystem((ds) => ({
                      ...ds,
                      typography: { ...ds.typography, baseSize: Number(e.target.value) || 16 },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
              {(['none', 'sm', 'md', 'lg', 'xl', 'full'] as const).map((rKey) => (
                <div key={rKey}>
                  <label className="block text-[11px] text-slate-500 mb-1">radius-{rKey}</label>
                  <input
                    type="number"
                    min={0}
                    value={activeDesignSystem.radius[rKey]}
                    onChange={(e) =>
                      updateSystem((ds) => ({
                        ...ds,
                        radius: { ...ds.radius, [rKey]: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
              {(['sm', 'md', 'lg', 'xl'] as const).map((bp) => (
                <div key={bp}>
                  <label className="block text-[11px] text-slate-500 mb-1">bp-{bp} (px)</label>
                  <input
                    type="number"
                    min={320}
                    value={activeDesignSystem.breakpoints[bp]}
                    onChange={(e) =>
                      updateSystem((ds) => ({
                        ...ds,
                        breakpoints: { ...ds.breakpoints, [bp]: Number(e.target.value) || 640 },
                      }))
                    }
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Style Guide & Token Export */}
        <div className="xl:col-span-6 space-y-6">
          <HandoffInspector title={`Design System · ${activeDesignSystem.name}`}>
            <div
              style={{
                backgroundColor: activeDesignSystem.colors.background,
                color: activeDesignSystem.colors.text,
                borderRadius: `${activeDesignSystem.radius.lg}px`,
              }}
              className="p-6 border border-slate-200 dark:border-slate-800 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs opacity-65">Synchronized Token Preview</div>
                  <h3
                    style={{ fontFamily: `"${activeDesignSystem.typography.headingFont}", sans-serif` }}
                    className="text-xl font-bold mt-0.5"
                  >
                    {activeDesignSystem.name}
                  </h3>
                </div>
                <button
                  type="button"
                  style={{
                    backgroundColor: activeDesignSystem.colors.primary,
                    borderRadius: `${activeDesignSystem.radius.md}px`,
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white"
                >
                  Primary Action
                </button>
              </div>

              <div
                style={{
                  backgroundColor: activeDesignSystem.colors.surface,
                  borderRadius: `${activeDesignSystem.radius.md}px`,
                  boxShadow: activeDesignSystem.shadows.md,
                }}
                className="p-4 border border-slate-200/70 space-y-3"
              >
                <p
                  style={{
                    fontFamily: `"${activeDesignSystem.typography.bodyFont}", sans-serif`,
                    fontSize: `${activeDesignSystem.typography.baseSize}px`,
                  }}
                  className="text-slate-700"
                >
                  Surface card preview inheriting surface color, radius-md ({activeDesignSystem.radius.md}px), and elevation token.
                </p>
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-white">
                  <span
                    style={{
                      backgroundColor: activeDesignSystem.colors.success,
                      borderRadius: `${activeDesignSystem.radius.sm}px`,
                    }}
                    className="px-2.5 py-1"
                  >
                    Success
                  </span>
                  <span
                    style={{
                      backgroundColor: activeDesignSystem.colors.warning,
                      borderRadius: `${activeDesignSystem.radius.sm}px`,
                    }}
                    className="px-2.5 py-1"
                  >
                    Warning
                  </span>
                  <span
                    style={{
                      backgroundColor: activeDesignSystem.colors.danger,
                      borderRadius: `${activeDesignSystem.radius.sm}px`,
                    }}
                    className="px-2.5 py-1"
                  >
                    Danger
                  </span>
                </div>
              </div>
            </div>
          </HandoffInspector>

          <CodeBlock
            title="Design Token Exports"
            tabs={[
              { id: 'css', label: 'CSS Variables', code: cssOut, filename: 'design-tokens.css', mimeType: 'text/css' },
              { id: 'json', label: 'W3C JSON', code: jsonOut, filename: 'design-tokens.json', mimeType: 'application/json' },
              { id: 'tw', label: 'Tailwind v4', code: twOut, filename: 'theme.css', mimeType: 'text/css' },
            ]}
          />
        </div>
      </div>
    </div>
  );
};
