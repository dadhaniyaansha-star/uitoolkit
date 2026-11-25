import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ButtonConfig } from '../../types/toolkit';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

const BUTTON_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  ArrowRight,
  Plus,
  Download,
  Upload,
  Check,
  Send,
  Trash2,
  Sparkles,
};

const VARIANT_DEFAULTS: Record<ButtonConfig['variant'], Partial<ButtonConfig>> = {
  primary: {
    bgColor: '#2563EB',
    textColor: '#FFFFFF',
    borderColor: '#2563EB',
    borderWidth: 1,
    hoverBgColor: '#1D4ED8',
    hoverTextColor: '#FFFFFF',
    hoverBorderColor: '#1D4ED8',
  },
  secondary: {
    bgColor: '#0F172A',
    textColor: '#FFFFFF',
    borderColor: '#0F172A',
    borderWidth: 1,
    hoverBgColor: '#1E293B',
    hoverTextColor: '#FFFFFF',
    hoverBorderColor: '#1E293B',
  },
  tertiary: {
    bgColor: '#EFF6FF',
    textColor: '#1D4ED8',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    hoverBgColor: '#DBEAFE',
    hoverTextColor: '#1E40AF',
    hoverBorderColor: '#93C5FD',
  },
  outline: {
    bgColor: 'transparent',
    textColor: '#0F172A',
    borderColor: '#CBD5E1',
    borderWidth: 1,
    hoverBgColor: '#F1F5F9',
    hoverTextColor: '#0F172A',
    hoverBorderColor: '#94A3B8',
  },
  ghost: {
    bgColor: 'transparent',
    textColor: '#334155',
    borderColor: 'transparent',
    borderWidth: 1,
    hoverBgColor: '#F1F5F9',
    hoverTextColor: '#0F172A',
    hoverBorderColor: 'transparent',
  },
  text: {
    bgColor: 'transparent',
    textColor: '#2563EB',
    borderColor: 'transparent',
    borderWidth: 0,
    hoverBgColor: 'transparent',
    hoverTextColor: '#1D4ED8',
    hoverBorderColor: 'transparent',
  },
  destructive: {
    bgColor: '#DC2626',
    textColor: '#FFFFFF',
    borderColor: '#DC2626',
    borderWidth: 1,
    hoverBgColor: '#B91C1C',
    hoverTextColor: '#FFFFFF',
    hoverBorderColor: '#B91C1C',
  },
};

const INITIAL_BUTTON: ButtonConfig = {
  id: 'btn-default',
  name: 'Primary Action',
  variant: 'primary',
  label: 'Deploy System',
  bgColor: '#2563EB',
  textColor: '#FFFFFF',
  borderColor: '#2563EB',
  borderWidth: 1,
  hoverBgColor: '#1D4ED8',
  hoverTextColor: '#FFFFFF',
  hoverBorderColor: '#1D4ED8',
  borderRadius: 8,
  paddingX: 20,
  paddingY: 10,
  minHeight: 40,
  widthMode: 'auto',
  customWidth: 200,
  fontFamily: 'Plus Jakarta Sans',
  fontSize: 14,
  fontWeight: 600,
  letterSpacing: 0,
  iconName: 'ArrowRight',
  iconPosition: 'right',
  shadow: 'sm',
  opacity: 1,
  previewState: 'default',
};

const SHADOW_MAP: Record<ButtonConfig['shadow'], string> = {
  none: 'none',
  sm: '0 1px 2px rgba(15, 23, 42, 0.08)',
  md: '0 4px 12px rgba(15, 23, 42, 0.14)',
  lg: '0 10px 24px rgba(15, 23, 42, 0.2)',
};

export const ButtonDesigner: React.FC = () => {
  const { state, saveButtonPreset, deleteButtonPreset, notify } = useWorkspace();
  const [config, setConfig] = useState<ButtonConfig>(INITIAL_BUTTON);
  const [undoStack, setUndoStack] = useState<ButtonConfig[]>([]);
  const [redoStack, setRedoStack] = useState<ButtonConfig[]>([]);
  const [surfaceMode, setSurfaceMode] = useState<'light' | 'dark' | 'checker'>('light');
  const [isHovered, setIsHovered] = useState(false);

  const updateConfig = (patch: Partial<ButtonConfig>) => {
    setUndoStack((prev) => [...prev.slice(-20), config]);
    setRedoStack([]);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const applyVariant = (variant: ButtonConfig['variant']) => {
    updateConfig({
      variant,
      ...VARIANT_DEFAULTS[variant],
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, config]);
    setConfig(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, config]);
    setConfig(next);
  };

  const ActiveIcon = BUTTON_ICONS[config.iconName] ?? ArrowRight;

  const isForceHover = config.previewState === 'hover' || isHovered;
  const isForceActive = config.previewState === 'active';
  const isForceFocus = config.previewState === 'focus';
  const isDisabled = config.previewState === 'disabled';
  const isLoading = config.previewState === 'loading';

  const computedStyle: React.CSSProperties = {
    backgroundColor: isForceHover ? config.hoverBgColor : config.bgColor,
    color: isForceHover ? config.hoverTextColor : config.textColor,
    border: `${config.borderWidth}px solid ${
      isForceHover ? config.hoverBorderColor : config.borderColor
    }`,
    borderRadius: `${config.borderRadius}px`,
    padding: `${config.paddingY}px ${config.paddingX}px`,
    minHeight: `${config.minHeight}px`,
    width:
      config.widthMode === 'full'
        ? '100%'
        : config.widthMode === 'custom'
        ? `${config.customWidth}px`
        : 'auto',
    fontFamily: `"${config.fontFamily}", sans-serif`,
    fontSize: `${config.fontSize}px`,
    fontWeight: config.fontWeight,
    letterSpacing: `${config.letterSpacing}em`,
    boxShadow: isForceFocus
      ? `${SHADOW_MAP[config.shadow] === 'none' ? '' : SHADOW_MAP[config.shadow] + ', '}0 0 0 3px rgba(37, 99, 235, 0.35)`
      : SHADOW_MAP[config.shadow],
    opacity: isDisabled ? 0.5 : config.opacity,
    transform: isForceActive ? 'scale(0.97)' : 'scale(1)',
    transition: 'all 150ms cubic-bezier(0.16, 1, 0.3, 1)',
    cursor: isDisabled ? 'not-allowed' : isLoading ? 'wait' : 'pointer',
  };

  const cssCode = useMemo(() => {
    const widthRule =
      config.widthMode === 'full'
        ? '  width: 100%;\n'
        : config.widthMode === 'custom'
        ? `  width: ${config.customWidth}px;\n`
        : '';
    return `.custom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
${widthRule}  min-height: ${config.minHeight}px;
  padding: ${config.paddingY}px ${config.paddingX}px;
  background-color: ${config.bgColor};
  color: ${config.textColor};
  border: ${config.borderWidth}px solid ${config.borderColor};
  border-radius: ${config.borderRadius}px;
  font-family: "${config.fontFamily}", sans-serif;
  font-size: ${config.fontSize}px;
  font-weight: ${config.fontWeight};
  letter-spacing: ${config.letterSpacing}em;
  box-shadow: ${SHADOW_MAP[config.shadow]};
  opacity: ${config.opacity};
  cursor: pointer;
  transition: all 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.custom-btn:hover:not(:disabled) {
  background-color: ${config.hoverBgColor};
  color: ${config.hoverTextColor};
  border-color: ${config.hoverBorderColor};
}

.custom-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.custom-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.35);
}

.custom-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}`;
  }, [config]);

  const htmlCode = useMemo(() => {
    const iconSvg =
      config.iconPosition !== 'none'
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`
        : '';
    const inner =
      config.iconPosition === 'left'
        ? `${iconSvg}\n  <span>${config.label}</span>`
        : config.iconPosition === 'right'
        ? `<span>${config.label}</span>\n  ${iconSvg}`
        : `<span>${config.label}</span>`;
    return `<button type="button" class="custom-btn"${
      config.previewState === 'disabled' ? ' disabled' : ''
    }>\n  ${inner}\n</button>`;
  }, [config]);

  const reactCode = useMemo(() => {
    const iconImport =
      config.iconPosition !== 'none'
        ? `import { ${config.iconName} } from 'lucide-react';\n\n`
        : '';
    const iconEl =
      config.iconPosition !== 'none' ? `<${config.iconName} className="w-4 h-4" />` : '';
    return `${iconImport}export function CustomButton({
  loading = ${config.previewState === 'loading'},
  disabled = ${config.previewState === 'disabled'},
  onClick,
}: {
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className="custom-btn"
    >
      ${
        config.iconPosition === 'left'
          ? `{!loading && ${iconEl}}\n      <span>{loading ? 'Loading...' : '${config.label}'}</span>`
          : config.iconPosition === 'right'
          ? `<span>{loading ? 'Loading...' : '${config.label}'}</span>\n      {!loading && ${iconEl}}`
          : `<span>{loading ? 'Loading...' : '${config.label}'}</span>`
      }
    </button>
  );
}`;
  }, [config]);

  const handleSavePreset = () => {
    const preset: ButtonConfig = {
      ...config,
      id: `btn-${Date.now()}`,
      name: config.name.trim() || `${config.variant} button`,
    };
    saveButtonPreset(preset);
    notify(`Saved button preset "${preset.name}"`);
  };

  return (
    <div className="space-y-6">
      {/* Top Variant & Undo Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          {(
            ['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'text', 'destructive'] as const
          ).map((variant) => (
            <button
              key={variant}
              type="button"
              onClick={() => applyVariant(variant)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                config.variant === variant
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {variant}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Redo</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Preset Name
              </label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => updateConfig({ name: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Button Text
              </label>
              <input
                type="text"
                value={config.label}
                onChange={(e) => updateConfig({ label: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          {/* Colors */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Colors & Hover States
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Background', key: 'bgColor' as const },
                { label: 'Hover BG', key: 'hoverBgColor' as const },
                { label: 'Text Color', key: 'textColor' as const },
                { label: 'Hover Text', key: 'hoverTextColor' as const },
                { label: 'Border Color', key: 'borderColor' as const },
                { label: 'Hover Border', key: 'hoverBorderColor' as const },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={config[field.key] === 'transparent' ? '#ffffff' : config[field.key]}
                      onChange={(e) => updateConfig({ [field.key]: e.target.value.toUpperCase() })}
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={config[field.key]}
                      onChange={(e) => updateConfig({ [field.key]: e.target.value })}
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dimensions & Shape */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Dimensions & Geometry
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Padding X</span>
                  <span className="font-mono tabular-nums">{config.paddingX}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={48}
                  value={config.paddingX}
                  onChange={(e) => updateConfig({ paddingX: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Padding Y</span>
                  <span className="font-mono tabular-nums">{config.paddingY}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  value={config.paddingY}
                  onChange={(e) => updateConfig({ paddingY: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Border Radius</span>
                  <span className="font-mono tabular-nums">{config.borderRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={config.borderRadius}
                  onChange={(e) => updateConfig({ borderRadius: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Min Height</span>
                  <span className="font-mono tabular-nums">{config.minHeight}px</span>
                </div>
                <input
                  type="range"
                  min={28}
                  max={64}
                  value={config.minHeight}
                  onChange={(e) => updateConfig({ minHeight: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Width Mode</label>
                <select
                  value={config.widthMode}
                  onChange={(e) =>
                    updateConfig({ widthMode: e.target.value as ButtonConfig['widthMode'] })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="auto">Auto (Hug Content)</option>
                  <option value="full">Full Width (100%)</option>
                  <option value="custom">Custom Fixed Width</option>
                </select>
              </div>
              {config.widthMode === 'custom' && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Custom Width (px)</label>
                  <input
                    type="number"
                    min={80}
                    max={480}
                    value={config.customWidth}
                    onChange={(e) => updateConfig({ customWidth: Number(e.target.value) || 180 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-500 mb-1">Border Width (px)</label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={config.borderWidth}
                  onChange={(e) => updateConfig({ borderWidth: Number(e.target.value) || 0 })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Typography, Icon & Effects */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Typography, Icons & Elevation
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Font Size</label>
                <input
                  type="number"
                  min={11}
                  max={24}
                  value={config.fontSize}
                  onChange={(e) => updateConfig({ fontSize: Number(e.target.value) || 14 })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Weight</label>
                <select
                  value={config.fontWeight}
                  onChange={(e) => updateConfig({ fontWeight: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value={400}>400 Regular</option>
                  <option value={500}>500 Medium</option>
                  <option value={600}>600 SemiBold</option>
                  <option value={700}>700 Bold</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Tracking (em)</label>
                <input
                  type="number"
                  step={0.01}
                  min={-0.05}
                  max={0.2}
                  value={config.letterSpacing}
                  onChange={(e) => updateConfig({ letterSpacing: Number(e.target.value) || 0 })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Icon Position</label>
                <select
                  value={config.iconPosition}
                  onChange={(e) =>
                    updateConfig({ iconPosition: e.target.value as ButtonConfig['iconPosition'] })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="none">No Icon</option>
                  <option value="left">Icon Left</option>
                  <option value="right">Icon Right</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Select Icon</label>
                <select
                  value={config.iconName}
                  onChange={(e) => updateConfig({ iconName: e.target.value })}
                  disabled={config.iconPosition === 'none'}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs disabled:opacity-40"
                >
                  {Object.keys(BUTTON_ICONS).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Shadow</label>
                <select
                  value={config.shadow}
                  onChange={(e) =>
                    updateConfig({ shadow: e.target.value as ButtonConfig['shadow'] })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="none">None</option>
                  <option value="sm">Subtle (SM)</option>
                  <option value="md">Elevated (MD)</option>
                  <option value="lg">Prominent (LG)</option>
                </select>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Opacity</span>
                  <span className="font-mono tabular-nums">{Math.round(config.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={config.opacity}
                  onChange={(e) => updateConfig({ opacity: Number(e.target.value) })}
                  className="w-full studio-slider mt-1"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Preview & Code Export */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['default', 'hover', 'active', 'focus', 'disabled', 'loading'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateConfig({ previewState: st })}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                        config.previewState === st
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['light', 'dark', 'checker'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSurfaceMode(mode)}
                      className={`px-2 py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                        surfaceMode === mode
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                          : 'text-slate-500'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSavePreset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Preset</span>
                </button>
              </div>
            </div>

            <HandoffInspector title={`Button · ${config.name || config.variant}`}>
              <div
                className={`min-h-[240px] p-8 flex items-center justify-center ${
                  surfaceMode === 'dark'
                    ? 'bg-slate-950'
                    : surfaceMode === 'checker'
                    ? 'checkerboard-bg'
                    : 'bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  disabled={isDisabled || isLoading}
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => setIsHovered(false)}
                  onClick={() => notify(`Triggered "${config.label}" button`)}
                  style={computedStyle}
                  className="inline-flex items-center justify-center gap-2 select-none"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {!isLoading && config.iconPosition === 'left' && <ActiveIcon className="w-4 h-4" />}
                  <span>{isLoading ? 'Processing...' : config.label}</span>
                  {!isLoading && config.iconPosition === 'right' && <ActiveIcon className="w-4 h-4" />}
                </button>
              </div>
            </HandoffInspector>
          </div>

          {/* Saved Button Presets */}
          {state.savedButtons.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Saved Button Presets ({state.savedButtons.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {state.savedButtons.map((preset) => (
                  <div
                    key={preset.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setConfig(preset)}
                      className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 cursor-pointer"
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteButtonPreset(preset.id)}
                      aria-label={`Delete ${preset.name}`}
                      className="text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <CodeBlock
            title="Button Component Export"
            tabs={[
              { id: 'css', label: 'CSS', code: cssCode, filename: 'button.css', mimeType: 'text/css' },
              { id: 'html', label: 'HTML', code: htmlCode, filename: 'button.html', mimeType: 'text/html' },
              { id: 'react', label: 'React TSX', code: reactCode, filename: 'CustomButton.tsx', mimeType: 'text/typescript' },
            ]}
          />
        </div>
      </div>
    </div>
  );
};
