import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Download,
  Palette,
  RotateCcw,
  Star,
  Upload,
  Sliders,
} from 'lucide-react';
import { TOOL_CATALOG } from '../../data/toolCatalog';
import { useWorkspace } from '../../context/WorkspaceContext';
import { copyToClipboard } from '../../utils/exporters';

export const DashboardView: React.FC = () => {
  const {
    state,
    setActiveTool,
    toggleFavoriteTool,
    activeDesignSystem,
    exportProject,
    importProjectFile,
    resetWorkspace,
    updatePreferences,
    notify,
  } = useWorkspace();

  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const recentEntries = state.recentTools
    .map((id) => TOOL_CATALOG.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const favoriteEntries = state.favoriteTools
    .map((id) => TOOL_CATALOG.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const categories = ['All', 'Foundations', 'Components', 'Systems & Code', 'Utilities'];
  const directoryTools = TOOL_CATALOG.filter((t) => {
    if (t.id === 'dashboard') return false;
    if (filterCategory === 'All') return true;
    return t.category === filterCategory;
  });

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importProjectFile(file);
    e.target.value = '';
  };

  const handleExportProject = () => {
    exportProject();
  };

  return (
    <div className="space-y-8">
      {/* Header & Active System Summary */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Design Engineering Workspace
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Create calibrated color systems, customize interactive components, inspect typography scales, and export production-ready CSS, React, and W3C design tokens.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTool('colors')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Color Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('tokens')}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              Manage Tokens
            </button>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Active Design System</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {activeDesignSystem.name}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Saved Palettes</div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {state.savedPalettes.length} palettes
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Button & Type Presets</div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {state.savedButtons.length} buttons · {state.savedTypography.length} type sets
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Active Semantic Swatches</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[
                activeDesignSystem.colors.primary,
                activeDesignSystem.colors.accent,
                activeDesignSystem.colors.success,
                activeDesignSystem.colors.warning,
                activeDesignSystem.colors.danger,
              ].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    copyToClipboard(hex);
                    notify(`Copied ${hex}`);
                  }}
                  title={`Copy ${hex}`}
                  style={{ backgroundColor: hex }}
                  className="w-5 h-5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Favorites & Recent Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Pinned Tools
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {favoriteEntries.length} pinned
            </span>
          </div>
          {favoriteEntries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Star any tool in the sidebar to pin it here for quick access.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {favoriteEntries.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/70 dark:bg-slate-800/40 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tool.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tool.category}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recently Used
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {recentEntries.length} recent
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recentEntries.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/70 dark:bg-slate-800/40 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {tool.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {tool.category}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Saved Palettes Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Saved Color Palettes
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveTool('colors')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Manage in Color Studio
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.savedPalettes.slice(0, 6).map((pal) => (
            <div
              key={pal.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex h-12">
                {pal.colors.map((hex, i) => (
                  <button
                    key={`${pal.id}-${i}`}
                    type="button"
                    onClick={() => {
                      copyToClipboard(hex);
                      notify(`Copied ${hex}`);
                    }}
                    title={`Copy ${hex}`}
                    style={{ backgroundColor: hex }}
                    className="flex-1 h-full cursor-pointer transition-opacity hover:opacity-90"
                  />
                ))}
              </div>
              <div className="px-3 py-2 flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/50">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {pal.name}
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {pal.colors.length} colors
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Toolkit Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            All Toolkit Modules
          </h3>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {directoryTools.map((tool) => {
            const isFav = state.favoriteTools.includes(tool.id);
            return (
              <div
                key={tool.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {tool.category}
                      </div>
                      <h4 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                        {tool.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteTool(tool.id)}
                      aria-label={isFav ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tool.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <span>Open tool</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workspace Preferences & Backup */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sliders className="w-5 h-5 text-slate-500 dark:text-slate-400 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Workspace Preferences & Local Storage
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                All palettes, custom buttons, typography systems, and design tokens autosave locally in your browser.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>Default export</span>
              <select
                value={state.preferences.defaultExportFormat}
                onChange={(e) =>
                  updatePreferences({
                    defaultExportFormat: e.target.value as 'css' | 'react' | 'html' | 'json',
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
              >
                <option value="css">CSS</option>
                <option value="react">React TSX</option>
                <option value="html">HTML</option>
                <option value="json">JSON</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleExportProject}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Project</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Workspace</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    resetWorkspace();
                    setConfirmReset(false);
                    notify('Workspace reset to defaults');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
