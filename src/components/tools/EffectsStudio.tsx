import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { hexWithAlpha, hexToRgb, rgbToHex, clamp } from '../../utils/colorMath';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

type EffectsTab = 'gradients' | 'shadows' | 'glass-neu' | 'filters';

interface GradientStop {
  id: string;
  color: string;
  position: number;
  opacity: number;
}

interface ShadowLayer {
  id: string;
  enabled: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
  inset: boolean;
}

const GRADIENT_PRESETS: Array<{ name: string; type: 'linear' | 'radial' | 'conic'; angle: number; stops: Omit<GradientStop, 'id'>[] }> = [
  {
    name: 'Cobalt Horizon',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#1E3A8A', position: 0, opacity: 1 },
      { color: '#2563EB', position: 50, opacity: 1 },
      { color: '#38BDF8', position: 100, opacity: 1 },
    ],
  },
  {
    name: 'Emerald Mist',
    type: 'linear',
    angle: 120,
    stops: [
      { color: '#064E3B', position: 0, opacity: 1 },
      { color: '#10B981', position: 100, opacity: 1 },
    ],
  },
  {
    name: 'Warm Sandstone',
    type: 'radial',
    angle: 90,
    stops: [
      { color: '#FDE68A', position: 0, opacity: 1 },
      { color: '#D97706', position: 65, opacity: 1 },
      { color: '#78350F', position: 100, opacity: 1 },
    ],
  },
  {
    name: 'Prismatic Sweep',
    type: 'conic',
    angle: 45,
    stops: [
      { color: '#2563EB', position: 0, opacity: 1 },
      { color: '#0EA5E9', position: 33, opacity: 1 },
      { color: '#14B8A6', position: 66, opacity: 1 },
      { color: '#2563EB', position: 100, opacity: 1 },
    ],
  },
];

export const EffectsStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<EffectsTab>('gradients');

  // Gradient State
  const [gradType, setGradType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [gradAngle, setGradAngle] = useState(135);
  const [radialX, setRadialX] = useState(50);
  const [radialY, setRadialY] = useState(50);
  const [stops, setStops] = useState<GradientStop[]>([
    { id: 's1', color: '#1E3A8A', position: 0, opacity: 1 },
    { id: 's2', color: '#2563EB', position: 52, opacity: 1 },
    { id: 's3', color: '#38BDF8', position: 100, opacity: 1 },
  ]);
  const [gradHistory, setGradHistory] = useState<GradientStop[][]>([]);
  const [gradRedo, setGradRedo] = useState<GradientStop[][]>([]);

  // Box Shadow State
  const [shadows, setShadows] = useState<ShadowLayer[]>([
    { id: 'sh1', enabled: true, x: 0, y: 4, blur: 12, spread: -2, color: '#0F172A', opacity: 0.08, inset: false },
    { id: 'sh2', enabled: true, x: 0, y: 16, blur: 32, spread: -4, color: '#0F172A', opacity: 0.14, inset: false },
  ]);
  const [textShadow, setTextShadow] = useState({
    x: 0,
    y: 4,
    blur: 14,
    color: '#0F172A',
    opacity: 0.25,
    text: 'Elevated Typography',
  });

  // Glassmorphism & Neumorphism State
  const [glass, setGlass] = useState({
    blur: 14,
    saturate: 160,
    bgOpacity: 0.22,
    borderOpacity: 0.35,
    tint: '#FFFFFF',
  });
  const [neu, setNeu] = useState({
    bgColor: '#E2E8F0',
    distance: 10,
    blur: 20,
    intensity: 0.18,
    shape: 'flat' as 'flat' | 'pressed' | 'convex' | 'concave',
  });

  // CSS Filters State
  const [filters, setFilters] = useState({
    blur: 0,
    brightness: 100,
    contrast: 100,
    grayscale: 0,
    hueRotate: 0,
    invert: 0,
    saturate: 100,
    sepia: 0,
  });

  const updateStops = (next: GradientStop[]) => {
    setGradHistory((h) => [...h.slice(-15), stops]);
    setGradRedo([]);
    setStops(next);
  };

  const gradientCssValue = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.position - b.position);
    const stopStr = sorted
      .map((s) => `${s.opacity < 1 ? hexWithAlpha(s.color, s.opacity) : s.color} ${s.position}%`)
      .join(', ');
    if (gradType === 'linear') return `linear-gradient(${gradAngle}deg, ${stopStr})`;
    if (gradType === 'radial') return `radial-gradient(circle at ${radialX}% ${radialY}%, ${stopStr})`;
    return `conic-gradient(from ${gradAngle}deg at ${radialX}% ${radialY}%, ${stopStr})`;
  }, [gradType, gradAngle, radialX, radialY, stops]);

  const boxShadowCssValue = useMemo(() => {
    const active = shadows.filter((s) => s.enabled);
    if (active.length === 0) return 'none';
    return active
      .map(
        (s) =>
          `${s.inset ? 'inset ' : ''}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${hexWithAlpha(
            s.color,
            s.opacity
          )}`
      )
      .join(', ');
  }, [shadows]);

  const textShadowCssValue = `${textShadow.x}px ${textShadow.y}px ${textShadow.blur}px ${hexWithAlpha(
    textShadow.color,
    textShadow.opacity
  )}`;

  const glassCssCode = `.glass-surface {
  background: ${hexWithAlpha(glass.tint, glass.bgOpacity)};
  backdrop-filter: blur(${glass.blur}px) saturate(${glass.saturate}%);
  -webkit-backdrop-filter: blur(${glass.blur}px) saturate(${glass.saturate}%);
  border: 1px solid ${hexWithAlpha('#FFFFFF', glass.borderOpacity)};
  border-radius: 16px;
}`;

  const neuColors = useMemo(() => {
    const rgb = hexToRgb(neu.bgColor);
    const shift = (delta: number) =>
      rgbToHex({
        r: clamp(rgb.r + delta, 0, 255),
        g: clamp(rgb.g + delta, 0, 255),
        b: clamp(rgb.b + delta, 0, 255),
      });
    const delta = Math.round(255 * neu.intensity);
    const light = shift(delta);
    const dark = shift(-delta);
    const d = neu.distance;
    const b = neu.blur;
    const shadow =
      neu.shape === 'pressed'
        ? `inset ${d}px ${d}px ${b}px ${dark}, inset -${d}px -${d}px ${b}px ${light}`
        : `${d}px ${d}px ${b}px ${dark}, -${d}px -${d}px ${b}px ${light}`;
    const background =
      neu.shape === 'convex'
        ? `linear-gradient(145deg, ${light}, ${dark})`
        : neu.shape === 'concave'
        ? `linear-gradient(145deg, ${dark}, ${light})`
        : neu.bgColor;
    return { shadow, background };
  }, [neu]);

  const neuCssCode = `.neumorphic-card {
  border-radius: 20px;
  background: ${neuColors.background};
  box-shadow: ${neuColors.shadow};
}`;

  const filterCssValue = `blur(${filters.blur}px) brightness(${filters.brightness}%) contrast(${filters.contrast}%) grayscale(${filters.grayscale}%) hue-rotate(${filters.hueRotate}deg) invert(${filters.invert}%) saturate(${filters.saturate}%) sepia(${filters.sepia}%)`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            { id: 'gradients', label: 'Gradient Studio' },
            { id: 'shadows', label: 'Box & Text Shadows' },
            { id: 'glass-neu', label: 'Glassmorphism & Neumorphism' },
            { id: 'filters', label: 'CSS Filters' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'gradients' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Gradient Controls
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={gradHistory.length === 0}
                  onClick={() => {
                    const prev = gradHistory[gradHistory.length - 1];
                    setGradHistory((h) => h.slice(0, -1));
                    setGradRedo((r) => [...r, stops]);
                    setStops(prev);
                  }}
                  aria-label="Undo gradient change"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={gradRedo.length === 0}
                  onClick={() => {
                    const next = gradRedo[gradRedo.length - 1];
                    setGradRedo((r) => r.slice(0, -1));
                    setGradHistory((h) => [...h, stops]);
                    setStops(next);
                  }}
                  aria-label="Redo gradient change"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['linear', 'radial', 'conic'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setGradType(t)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    gradType === t
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {(gradType === 'linear' || gradType === 'conic') && (
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Angle</span>
                  <span className="font-mono tabular-nums">{gradAngle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={gradAngle}
                  onChange={(e) => setGradAngle(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            )}

            {(gradType === 'radial' || gradType === 'conic') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Center X</span>
                    <span className="font-mono tabular-nums">{radialX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={radialX}
                    onChange={(e) => setRadialX(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Center Y</span>
                    <span className="font-mono tabular-nums">{radialY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={radialY}
                    onChange={(e) => setRadialY(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {/* Color Stops */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Color Stops ({stops.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateStops([
                      ...stops,
                      { id: `s-${Date.now()}`, color: '#10B981', position: 75, opacity: 1 },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stop</span>
                </button>
              </div>

              <div className="space-y-2">
                {stops.map((stop) => (
                  <div
                    key={stop.id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={stop.color}
                        onChange={(e) =>
                          updateStops(
                            stops.map((s) =>
                              s.id === stop.id ? { ...s, color: e.target.value.toUpperCase() } : s
                            )
                          )
                        }
                        className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer shrink-0 bg-transparent"
                      />
                      <span className="font-mono text-xs text-slate-700 dark:text-slate-300 w-16">
                        {stop.color}
                      </span>
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={stop.position}
                          onChange={(e) =>
                            updateStops(
                              stops.map((s) =>
                                s.id === stop.id ? { ...s, position: Number(e.target.value) } : s
                              )
                            )
                          }
                          className="w-full studio-slider"
                        />
                        <span className="font-mono text-xs tabular-nums w-9 text-right">
                          {stop.position}%
                        </span>
                      </div>
                      {stops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => updateStops(stops.filter((s) => s.id !== stop.id))}
                          aria-label="Remove gradient stop"
                          className="text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>Opacity</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={stop.opacity}
                        onChange={(e) =>
                          updateStops(
                            stops.map((s) =>
                              s.id === stop.id ? { ...s, opacity: Number(e.target.value) } : s
                            )
                          )
                        }
                        className="flex-1 studio-slider"
                      />
                      <span className="font-mono tabular-nums w-9 text-right">
                        {Math.round(stop.opacity * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Presets */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-500">Quick Presets</div>
              <div className="grid grid-cols-2 gap-2">
                {GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setGradType(preset.type);
                      setGradAngle(preset.angle);
                      updateStops(
                        preset.stops.map((s, i) => ({ ...s, id: `p-${Date.now()}-${i}` }))
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-left hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <HandoffInspector title="Gradient Surface">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden checkerboard-bg">
                <div style={{ backgroundImage: gradientCssValue }} className="h-72 w-full" />
              </div>
            </HandoffInspector>

            <CodeBlock
              title="Gradient CSS"
              tabs={[
                {
                  id: 'css',
                  label: 'CSS',
                  code: `.gradient-surface {\n  background-image: ${gradientCssValue};\n}`,
                  filename: 'gradient.css',
                  mimeType: 'text/css',
                },
                {
                  id: 'tw',
                  label: 'Tailwind Arbitrary',
                  code: `<div className="bg-[${gradientCssValue.replace(/\s+/g, '_')}]">...</div>`,
                  filename: 'gradient.tsx',
                  mimeType: 'text/typescript',
                },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'shadows' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Multi-Layer Box Shadows
              </h2>
              <button
                type="button"
                onClick={() =>
                  setShadows((prev) => [
                    ...prev,
                    {
                      id: `sh-${Date.now()}`,
                      enabled: true,
                      x: 0,
                      y: 8,
                      blur: 20,
                      spread: 0,
                      color: '#0F172A',
                      opacity: 0.12,
                      inset: false,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Layer</span>
              </button>
            </div>

            <div className="space-y-3">
              {shadows.map((layer, idx) => (
                <div
                  key={layer.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Layer {idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.inset}
                          onChange={(e) =>
                            setShadows((prev) =>
                              prev.map((s) =>
                                s.id === layer.id ? { ...s, inset: e.target.checked } : s
                              )
                            )
                          }
                        />
                        <span>Inset</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setShadows((prev) =>
                            prev.map((s) =>
                              s.id === layer.id ? { ...s, enabled: !s.enabled } : s
                            )
                          )
                        }
                        aria-label="Toggle shadow layer"
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        {layer.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      {shadows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setShadows((prev) => prev.filter((s) => s.id !== layer.id))}
                          aria-label="Delete shadow layer"
                          className="text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                    {[
                      { label: 'Offset X', key: 'x' as const, min: -40, max: 40 },
                      { label: 'Offset Y', key: 'y' as const, min: -40, max: 60 },
                      { label: 'Blur', key: 'blur' as const, min: 0, max: 80 },
                      { label: 'Spread', key: 'spread' as const, min: -24, max: 32 },
                    ].map((ctrl) => (
                      <div key={ctrl.key}>
                        <div className="flex justify-between text-slate-500 mb-0.5">
                          <span>{ctrl.label}</span>
                          <span className="font-mono tabular-nums">{layer[ctrl.key]}px</span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={layer[ctrl.key]}
                          onChange={(e) =>
                            setShadows((prev) =>
                              prev.map((s) =>
                                s.id === layer.id ? { ...s, [ctrl.key]: Number(e.target.value) } : s
                              )
                            )
                          }
                          className="w-full studio-slider"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) =>
                        setShadows((prev) =>
                          prev.map((s) =>
                            s.id === layer.id ? { ...s, color: e.target.value.toUpperCase() } : s
                          )
                        )
                      }
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer"
                    />
                    <span className="text-[11px] text-slate-500">Opacity</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={layer.opacity}
                      onChange={(e) =>
                        setShadows((prev) =>
                          prev.map((s) =>
                            s.id === layer.id ? { ...s, opacity: Number(e.target.value) } : s
                          )
                        )
                      }
                      className="flex-1 studio-slider"
                    />
                    <span className="font-mono text-xs tabular-nums w-9 text-right">
                      {Math.round(layer.opacity * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Text Shadow Controls */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Text Shadow Generator
              </h3>
              <input
                type="text"
                value={textShadow.text}
                onChange={(e) => setTextShadow((p) => ({ ...p, text: e.target.value }))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500">X: {textShadow.x}px</span>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    value={textShadow.x}
                    onChange={(e) => setTextShadow((p) => ({ ...p, x: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <span className="text-slate-500">Y: {textShadow.y}px</span>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    value={textShadow.y}
                    onChange={(e) => setTextShadow((p) => ({ ...p, y: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <span className="text-slate-500">Blur: {textShadow.blur}px</span>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={textShadow.blur}
                    onChange={(e) => setTextShadow((p) => ({ ...p, blur: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <HandoffInspector title="Box & Text Shadows">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-10 flex flex-col items-center justify-center gap-8 min-h-[300px]">
                <div
                  style={{ boxShadow: boxShadowCssValue }}
                  className="w-64 h-36 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Elevated Surface
                </div>
                <div
                  style={{ textShadow: textShadowCssValue }}
                  className="text-3xl font-bold text-slate-900 dark:text-slate-100 text-center"
                >
                  {textShadow.text}
                </div>
              </div>
            </HandoffInspector>

            <CodeBlock
              title="Shadow CSS"
              tabs={[
                {
                  id: 'box',
                  label: 'Box Shadow CSS',
                  code: `.shadow-surface {\n  box-shadow: ${boxShadowCssValue};\n}`,
                  filename: 'box-shadow.css',
                  mimeType: 'text/css',
                },
                {
                  id: 'text',
                  label: 'Text Shadow CSS',
                  code: `.shadow-heading {\n  text-shadow: ${textShadowCssValue};\n}`,
                  filename: 'text-shadow.css',
                  mimeType: 'text/css',
                },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'glass-neu' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Glassmorphism */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Backdrop Blur & Glassmorphism
              </h2>

              <HandoffInspector title="Glassmorphism Surface">
                <div
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 20% 20%, #2563EB 0%, transparent 45%), radial-gradient(circle at 80% 75%, #0EA5E9 0%, transparent 50%), linear-gradient(135deg, #0F172A, #1E293B)',
                  }}
                  className="h-56 rounded-xl p-6 flex items-center justify-center"
                >
                  <div
                    style={{
                      background: hexWithAlpha(glass.tint, glass.bgOpacity),
                      backdropFilter: `blur(${glass.blur}px) saturate(${glass.saturate}%)`,
                      WebkitBackdropFilter: `blur(${glass.blur}px) saturate(${glass.saturate}%)`,
                      border: `1px solid ${hexWithAlpha('#FFFFFF', glass.borderOpacity)}`,
                    }}
                    className="w-full max-w-xs p-5 rounded-2xl text-white shadow-xl"
                  >
                    <div className="text-xs font-medium opacity-80">Glass Surface</div>
                    <div className="text-lg font-semibold mt-1">Frosted Panel</div>
                    <p className="text-xs opacity-85 mt-1.5">
                      Backdrop blur {glass.blur}px · Saturation {glass.saturate}%
                    </p>
                  </div>
                </div>
              </HandoffInspector>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Blur</span>
                    <span className="font-mono tabular-nums">{glass.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={glass.blur}
                    onChange={(e) => setGlass((g) => ({ ...g, blur: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Saturate</span>
                    <span className="font-mono tabular-nums">{glass.saturate}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={240}
                    value={glass.saturate}
                    onChange={(e) => setGlass((g) => ({ ...g, saturate: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Fill Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(glass.bgOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.7}
                    step={0.02}
                    value={glass.bgOpacity}
                    onChange={(e) => setGlass((g) => ({ ...g, bgOpacity: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Border Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(glass.borderOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.02}
                    value={glass.borderOpacity}
                    onChange={(e) =>
                      setGlass((g) => ({ ...g, borderOpacity: Number(e.target.value) }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>

            <CodeBlock
              title="Glassmorphism CSS"
              tabs={[{ id: 'glass', label: 'CSS', code: glassCssCode, filename: 'glass.css', mimeType: 'text/css' }]}
            />
          </div>

          {/* Neumorphism */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Neumorphism Generator
                </h2>
                <input
                  type="color"
                  value={neu.bgColor}
                  onChange={(e) => setNeu((n) => ({ ...n, bgColor: e.target.value.toUpperCase() }))}
                  className="w-8 h-8 rounded border border-slate-300 cursor-pointer bg-transparent"
                />
              </div>

              <HandoffInspector title="Neumorphic Card">
                <div
                  style={{ backgroundColor: neu.bgColor }}
                  className="h-56 rounded-xl flex items-center justify-center"
                >
                  <div
                    style={{
                      background: neuColors.background,
                      boxShadow: neuColors.shadow,
                    }}
                    className="w-40 h-40 rounded-2xl flex items-center justify-center text-xs font-medium text-slate-700"
                  >
                    {neu.shape}
                  </div>
                </div>
              </HandoffInspector>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['flat', 'pressed', 'convex', 'concave'] as const).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setNeu((n) => ({ ...n, shape }))}
                    className={`flex-1 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                      neu.shape === shape
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Distance</span>
                    <span className="font-mono tabular-nums">{neu.distance}px</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    value={neu.distance}
                    onChange={(e) => setNeu((n) => ({ ...n, distance: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Blur</span>
                    <span className="font-mono tabular-nums">{neu.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    value={neu.blur}
                    onChange={(e) => setNeu((n) => ({ ...n, blur: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Intensity</span>
                    <span className="font-mono tabular-nums">{Math.round(neu.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.35}
                    step={0.01}
                    value={neu.intensity}
                    onChange={(e) => setNeu((n) => ({ ...n, intensity: Number(e.target.value) }))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>

            <CodeBlock
              title="Neumorphism CSS"
              tabs={[{ id: 'neu', label: 'CSS', code: neuCssCode, filename: 'neumorphism.css', mimeType: 'text/css' }]}
            />
          </div>
        </div>
      )}

      {activeTab === 'filters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                CSS Filter Controls
              </h2>
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    blur: 0,
                    brightness: 100,
                    contrast: 100,
                    grayscale: 0,
                    hueRotate: 0,
                    invert: 0,
                    saturate: 100,
                    sepia: 0,
                  })
                }
                className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { label: 'Blur', key: 'blur' as const, min: 0, max: 20, unit: 'px' },
                { label: 'Brightness', key: 'brightness' as const, min: 20, max: 200, unit: '%' },
                { label: 'Contrast', key: 'contrast' as const, min: 20, max: 200, unit: '%' },
                { label: 'Saturate', key: 'saturate' as const, min: 0, max: 250, unit: '%' },
                { label: 'Grayscale', key: 'grayscale' as const, min: 0, max: 100, unit: '%' },
                { label: 'Hue Rotate', key: 'hueRotate' as const, min: 0, max: 360, unit: 'deg' },
                { label: 'Sepia', key: 'sepia' as const, min: 0, max: 100, unit: '%' },
                { label: 'Invert', key: 'invert' as const, min: 0, max: 100, unit: '%' },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>{ctrl.label}</span>
                    <span className="font-mono tabular-nums">
                      {filters[ctrl.key]}
                      {ctrl.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={filters[ctrl.key]}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, [ctrl.key]: Number(e.target.value) }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <HandoffInspector title="CSS Filter Surface">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-center justify-center">
                <div
                  style={{ filter: filterCssValue }}
                  className="w-full max-w-md h-64 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
                >
                  <svg viewBox="0 0 400 240" className="w-full h-full">
                    <defs>
                      <linearGradient id="skyGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#1E40AF" />
                        <stop offset="50%" stopColor="#0EA5E9" />
                        <stop offset="100%" stopColor="#F59E0B" />
                      </linearGradient>
                    </defs>
                    <rect width="400" height="240" fill="url(#skyGrad)" />
                    <circle cx="310" cy="65" r="34" fill="#FDE68A" />
                    <path d="M0 190 L95 110 L180 170 L270 95 L400 190 L400 240 L0 240 Z" fill="#0F172A" opacity="0.85" />
                    <path d="M0 210 L130 145 L240 205 L340 140 L400 185 L400 240 L0 240 Z" fill="#1E293B" />
                  </svg>
                </div>
              </div>
            </HandoffInspector>

            <CodeBlock
              title="CSS Filter Rule"
              tabs={[
                {
                  id: 'css',
                  label: 'CSS',
                  code: `.filtered-media {\n  filter: ${filterCssValue};\n}`,
                  filename: 'filters.css',
                  mimeType: 'text/css',
                },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
};
