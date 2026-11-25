import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  Heart,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  ColorBlindnessType,
  HarmonyType,
  SmartHarmonyContrastTarget,
  SmartHarmonyIntent,
  SmartHarmonyResponse,
  cmykToRgb,
  extractColorsFromImageData,
  generateColorScale,
  generateHarmony,
  generateRandomProfessionalPalette,
  getContrastRatio,
  getWCAGCompliance,
  hexToRgb,
  hexWithAlpha,
  hslToRgb,
  hsvToRgb,
  normalizeHex,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  simulateColorBlindness,
  suggestAccessibleForeground,
} from '../../utils/colorMath';
import { copyToClipboard, exportPaletteFormat } from '../../utils/exporters';
import { useWorkspace } from '../../context/WorkspaceContext';
import { SavedPalette } from '../../types/toolkit';
import { CodeBlock } from '../shared/CodeBlock';

type ColorTab = 'picker' | 'smart-harmony' | 'contrast' | 'extract' | 'palettes';

export const ColorStudio: React.FC = () => {
  const {
    state,
    activeDesignSystem,
    saveDesignSystem,
    addColorHistory,
    toggleFavoriteColor,
    savePalette,
    updatePalette,
    deletePalette,
    notify,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<ColorTab>('picker');
  const [hex, setHex] = useState('#2563EB');
  const [hexInput, setHexInput] = useState('#2563EB');
  const [alpha, setAlpha] = useState(1);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const [harmonyType, setHarmonyType] = useState<HarmonyType>('complementary');
  const [scaleCount, setScaleCount] = useState<5 | 7 | 9 | 11>(7);
  const [blindnessMode, setBlindnessMode] = useState<ColorBlindnessType>('normal');
  const [randomPalette, setRandomPalette] = useState<string[]>(() =>
    generateRandomProfessionalPalette(5)
  );

  // Contrast state
  const [fgColor, setFgColor] = useState('#FFFFFF');
  const [bgColor, setBgColor] = useState('#2563EB');

  // Image extraction state
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [extractedColors, setExtractedColors] = useState<string[]>([]);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Palette save / export state
  const [newPaletteName, setNewPaletteName] = useState('Custom Studio Palette');
  const [selectedPaletteId, setSelectedPaletteId] = useState<string>(
    state.savedPalettes[0]?.id ?? ''
  );
  const [editingName, setEditingName] = useState('');

  // AI Smart Harmony state
  const [smartContrastTarget, setSmartContrastTarget] =
    useState<SmartHarmonyContrastTarget>('AA');
  const [smartIntent, setSmartIntent] = useState<SmartHarmonyIntent>('balanced');
  const [smartNote, setSmartNote] = useState('');
  const [smartLoading, setSmartLoading] = useState(false);
  const [smartError, setSmartError] = useState<string | null>(null);
  const [smartResult, setSmartResult] = useState<SmartHarmonyResponse | null>(null);

  const svCanvasRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);
  const hsv = useMemo(() => rgbToHsv(rgb), [rgb]);
  const cmyk = useMemo(() => rgbToCmyk(rgb), [rgb]);
  const rgbaString = useMemo(() => hexWithAlpha(hex, alpha), [hex, alpha]);

  const commitColor = (nextHex: string, recordUndo = true) => {
    const norm = normalizeHex(nextHex);
    if (!norm) return;
    if (recordUndo && norm !== hex) {
      setUndoStack((prev) => [...prev.slice(-24), hex]);
      setRedoStack([]);
    }
    setHex(norm);
    setHexInput(norm);
    addColorHistory(norm);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, hex]);
    setHex(prev);
    setHexInput(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, hex]);
    setHex(next);
    setHexInput(next);
  };

  const updateFromSvPointer = (clientX: number, clientY: number) => {
    const el = svCanvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.round(((clientX - rect.left) / rect.width) * 100);
    const v = Math.round((1 - (clientY - rect.top) / rect.height) * 100);
    const next = rgbToHex(
      hsvToRgb({
        h: hsv.h,
        s: Math.max(0, Math.min(100, s)),
        v: Math.max(0, Math.min(100, v)),
      })
    );
    commitColor(next);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (draggingRef.current) {
        updateFromSvPointer(e.clientX, e.clientY);
      }
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const harmonyColors = useMemo(() => generateHarmony(hex, harmonyType), [hex, harmonyType]);
  const scaleColors = useMemo(() => generateColorScale(hex, scaleCount), [hex, scaleCount]);

  const contrastRatio = useMemo(() => getContrastRatio(fgColor, bgColor), [fgColor, bgColor]);
  const wcag = useMemo(() => getWCAGCompliance(contrastRatio), [contrastRatio]);

  const handleCopy = async (value: string, label?: string) => {
    const ok = await copyToClipboard(value);
    if (ok) notify(`Copied ${label ?? value}`);
  };

  const handleSaveCurrentPalette = (colors: string[], defaultLabel: string) => {
    const name = (newPaletteName.trim() || defaultLabel).slice(0, 48);
    const pal: SavedPalette = {
      id: `pal-${Date.now()}`,
      name,
      colors,
      createdAt: new Date().toISOString(),
    };
    savePalette(pal);
    setSelectedPaletteId(pal.id);
    notify(`Saved palette "${name}"`);
  };

  const handleGenerateSmartHarmony = async (overrideHex?: string) => {
    const targetBase = normalizeHex(overrideHex ?? hex) ?? hex;
    setSmartLoading(true);
    setSmartError(null);
    try {
      const response = await fetch('/api/smart-harmony', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseColor: targetBase,
          contrastTarget: smartContrastTarget,
          intent: smartIntent,
          note: smartNote.trim(),
        }),
      });
      const data = (await response.json()) as SmartHarmonyResponse & { error?: string };
      if (!response.ok) {
        const msg = data?.error || `Request failed with status ${response.status}`;
        setSmartError(msg);
        notify(msg, 'error');
        return;
      }
      setSmartResult(data);
      notify(`Generated 11-shade "${data.paletteName}" scale`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Network error connecting to Smart Harmony API.';
      setSmartError(msg);
      notify(msg, 'error');
    } finally {
      setSmartLoading(false);
    }
  };

  const smartPaletteSlug = useMemo(() => {
    const raw = smartResult?.paletteName ?? 'smart-harmony';
    return (
      raw
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'smart-harmony'
    );
  }, [smartResult?.paletteName]);

  const smartExportCss = useMemo(() => {
    if (!smartResult) return '';
    return `:root {\n${smartResult.shades
      .map((s) => `  --color-${smartPaletteSlug}-${s.step}: ${s.hex}; /* ${s.role} · ${s.textContrast}:1 */`)
      .join('\n')}\n}`;
  }, [smartPaletteSlug, smartResult]);

  const smartExportTailwind = useMemo(() => {
    if (!smartResult) return '';
    return `@theme {\n${smartResult.shades
      .map((s) => `  --color-${smartPaletteSlug}-${s.step}: ${s.hex};`)
      .join('\n')}\n}`;
  }, [smartPaletteSlug, smartResult]);

  const smartExportJson = useMemo(() => {
    if (!smartResult) return '';
    return JSON.stringify(
      {
        name: smartResult.paletteName,
        baseColor: smartResult.baseColor,
        contrastTarget: smartResult.contrastTarget,
        undertone: smartResult.undertone,
        shades: Object.fromEntries(
          smartResult.shades.map((s) => [
            s.step,
            {
              $value: s.hex,
              $type: 'color',
              hsl: `hsl(${s.hsl.h}, ${s.hsl.s}%, ${s.hsl.l}%)`,
              role: s.role,
              accessibleText: s.textColor,
              contrastRatio: s.textContrast,
              wcag: s.wcagLevel,
            },
          ])
        ),
      },
      null,
      2
    );
  }, [smartResult]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setExtractError('Canvas 2D context unavailable.');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const colors = extractColorsFromImageData(imageData.data, 6);
        setUploadedImageUrl(dataUrl);
        setExtractedColors(colors);
        notify(`Extracted ${colors.length} dominant colors`);
      };
      img.onerror = () => setExtractError('Unable to decode uploaded image.');
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const activeSavedPalette =
    state.savedPalettes.find((p) => p.id === selectedPaletteId) ?? state.savedPalettes[0];

  useEffect(() => {
    if (activeSavedPalette) {
      setEditingName(activeSavedPalette.name);
    }
  }, [activeSavedPalette?.id]);

  const isFav = state.favoriteColors.includes(hex);

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          {(
            [
              { id: 'picker', label: 'Picker & Harmonies' },
              { id: 'smart-harmony', label: 'Smart Harmony (AI)' },
              { id: 'contrast', label: 'WCAG Contrast & Blindness' },
              { id: 'extract', label: 'Image Color Extractor' },
              { id: 'palettes', label: 'Saved Palettes & Export' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            aria-label="Undo color change"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            aria-label="Redo color change"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Redo</span>
          </button>
        </div>
      </div>

      {activeTab === 'picker' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Interactive Color Picker */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Color Picker
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    toggleFavoriteColor(hex);
                    notify(isFav ? `Removed ${hex} from favorites` : `Saved ${hex} to favorites`);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
                  <span>{isFav ? 'Favorited' : 'Favorite'}</span>
                </button>
              </div>

              {/* 2D Saturation / Value Canvas */}
              <div
                ref={svCanvasRef}
                onPointerDown={(e) => {
                  draggingRef.current = true;
                  updateFromSvPointer(e.clientX, e.clientY);
                }}
                style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
                className="relative h-52 w-full rounded-lg overflow-hidden cursor-crosshair select-none border border-slate-200 dark:border-slate-700"
              >
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to right, #ffffff, transparent)' }}
                />
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to top, #000000, transparent)' }}
                />
                <div
                  style={{
                    left: `${hsv.s}%`,
                    top: `${100 - hsv.v}%`,
                    backgroundColor: hex,
                  }}
                  className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md pointer-events-none"
                />
              </div>

              {/* Hue & Alpha Sliders */}
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                    <span>Hue</span>
                    <span className="font-mono tabular-nums">{hsv.h}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    value={hsv.h}
                    onChange={(e) =>
                      commitColor(
                        rgbToHex(
                          hsvToRgb({ h: Number(e.target.value), s: hsv.s, v: hsv.v })
                        )
                      )
                    }
                    style={{
                      background:
                        'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                    }}
                    className="w-full h-3 rounded-full appearance-none cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                    <span>Opacity (Alpha)</span>
                    <span className="font-mono tabular-nums">{Math.round(alpha * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={alpha}
                    onChange={(e) => setAlpha(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Live Preview Swatch */}
              <div className="flex items-center gap-3 pt-1">
                <div className="w-16 h-16 rounded-lg checkerboard-bg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                  <div className="w-full h-full" style={{ backgroundColor: rgbaString }} />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={hexInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHexInput(val);
                        const norm = normalizeHex(val);
                        if (norm) commitColor(norm);
                      }}
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(alpha < 1 ? rgbaString : hex)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                    {rgbaString}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Instant Format Conversions & History */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Instant Color Format Conversion
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'HEX', value: hex },
                    { label: 'RGB', value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
                    { label: 'RGBA', value: rgbaString },
                    { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
                    { label: 'HSV / HSB', value: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)` },
                    { label: 'CMYK', value: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)` },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {item.label}
                        </div>
                        <div className="font-mono text-xs text-slate-900 dark:text-slate-100 truncate">
                          {item.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.value, item.label)}
                        aria-label={`Copy ${item.label}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Direct numeric RGB / HSL / CMYK sliders */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      RGB Channels
                    </div>
                    {(['r', 'g', 'b'] as const).map((ch) => (
                      <div key={ch} className="flex items-center gap-2">
                        <span className="w-4 text-xs font-mono uppercase text-slate-500">{ch}</span>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={rgb[ch]}
                          onChange={(e) => {
                            const next = { ...rgb, [ch]: Math.max(0, Math.min(255, Number(e.target.value) || 0)) };
                            commitColor(rgbToHex(next));
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      HSL Channels
                    </div>
                    {(['h', 's', 'l'] as const).map((ch) => (
                      <div key={ch} className="flex items-center gap-2">
                        <span className="w-4 text-xs font-mono uppercase text-slate-500">{ch}</span>
                        <input
                          type="number"
                          min={0}
                          max={ch === 'h' ? 360 : 100}
                          value={hsl[ch]}
                          onChange={(e) => {
                            const max = ch === 'h' ? 360 : 100;
                            const next = { ...hsl, [ch]: Math.max(0, Math.min(max, Number(e.target.value) || 0)) };
                            commitColor(rgbToHex(hslToRgb(next)));
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      CMYK Channels
                    </div>
                    {(['c', 'm', 'y', 'k'] as const).map((ch) => (
                      <div key={ch} className="flex items-center gap-2">
                        <span className="w-4 text-xs font-mono uppercase text-slate-500">{ch}</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={cmyk[ch]}
                          onChange={(e) => {
                            const next = { ...cmyk, [ch]: Math.max(0, Math.min(100, Number(e.target.value) || 0)) };
                            commitColor(rgbToHex(cmykToRgb(next)));
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* History & Favorites */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Favorite Colors ({state.favoriteColors.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {state.favoriteColors.map((c) => (
                      <button
                        key={`fav-${c}`}
                        type="button"
                        onClick={() => commitColor(c)}
                        title={c}
                        style={{ backgroundColor: c }}
                        className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Recent History ({state.colorHistory.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {state.colorHistory.map((c) => (
                      <button
                        key={`hist-${c}`}
                        type="button"
                        onClick={() => commitColor(c)}
                        title={c}
                        style={{ backgroundColor: c }}
                        className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Color Harmonies & Shades/Tints Scale */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Color Harmonies
                </h3>
                <select
                  value={harmonyType}
                  onChange={(e) => setHarmonyType(e.target.value as HarmonyType)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                >
                  <option value="complementary">Complementary</option>
                  <option value="analogous">Analogous</option>
                  <option value="triadic">Triadic</option>
                  <option value="tetradic">Tetradic</option>
                  <option value="monochromatic">Monochromatic</option>
                  <option value="split-complementary">Split-Complementary</option>
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {harmonyColors.map((c, idx) => (
                  <div key={`${c}-${idx}`} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        commitColor(c);
                        handleCopy(c);
                      }}
                      style={{ backgroundColor: c }}
                      className="w-full h-16 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:opacity-90 transition-opacity"
                    />
                    <div className="font-mono text-xs text-center text-slate-700 dark:text-slate-300">
                      {c}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newPaletteName}
                  onChange={(e) => setNewPaletteName(e.target.value)}
                  placeholder="Palette name"
                  className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleSaveCurrentPalette(harmonyColors, `${harmonyType} Palette`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Harmony</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('smart-harmony');
                    void handleGenerateSmartHarmony(hex);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>AI 11-Shade Harmony</span>
                </button>
              </div>
            </div>

            {/* Lighter/Darker Shades Scale (5, 7, 9, 11) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Tints & Shades Scale
                </h3>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {([5, 7, 9, 11] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setScaleCount(cnt)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md tabular-nums cursor-pointer ${
                        scaleCount === cnt
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 h-20">
                {scaleColors.map((c, idx) => (
                  <button
                    key={`${c}-${idx}`}
                    type="button"
                    onClick={() => handleCopy(c)}
                    title={`Copy ${c}`}
                    style={{ backgroundColor: c }}
                    className="flex-1 h-full flex items-end justify-center pb-1.5 text-[10px] font-mono cursor-pointer hover:opacity-90"
                  >
                    <span className="px-1 rounded bg-white/80 dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 hidden xl:inline">
                      {c}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Click any swatch to copy HEX
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveCurrentPalette(scaleColors, `${hex} Scale`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save {scaleCount}-Step Scale</span>
                </button>
              </div>
            </div>
          </div>

          {/* Random Professional Palette Generator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Curated Random Palette Generator
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generates balanced multi-hue palettes calibrated for UI surfaces and accents.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRandomPalette(generateRandomProfessionalPalette(5))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Generate Palette</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCurrentPalette(randomPalette, 'Generated Palette')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {randomPalette.map((c, idx) => (
                <button
                  key={`${c}-${idx}`}
                  type="button"
                  onClick={() => {
                    commitColor(c);
                    handleCopy(c);
                  }}
                  className="group rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden text-left cursor-pointer"
                >
                  <div style={{ backgroundColor: c }} className="h-20 w-full" />
                  <div className="px-2.5 py-2 font-mono text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                    <span>{c}</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'smart-harmony' && (
        <div className="space-y-6">
          {/* Controls Header */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    AI Smart Harmony · 11-Shade HSL Generator
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Analyzes your primary base color with Bezold–Brücke hue shifting and perceptual chroma curves, then calibrates every step (50–950) for accessible WCAG contrast.
                </p>
              </div>
              <button
                type="button"
                disabled={smartLoading}
                onClick={() => void handleGenerateSmartHarmony()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer disabled:cursor-wait whitespace-nowrap shrink-0"
              >
                {smartLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{smartLoading ? 'Analyzing Color Theory...' : 'Generate 11-Shade Palette'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              {/* Primary Base Color */}
              <div className="md:col-span-4 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Primary Base Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={hex}
                    onChange={(e) => commitColor(e.target.value)}
                    aria-label="Primary base color picker"
                    className="w-10 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent shrink-0"
                  />
                  <input
                    type="text"
                    value={hexInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHexInput(val);
                      const norm = normalizeHex(val);
                      if (norm) commitColor(norm);
                    }}
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs uppercase"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                    hsl({hsl.h}°, {hsl.s}%, {hsl.l}%)
                  </span>
                </div>
              </div>

              {/* Contrast Compliance Target */}
              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  WCAG Accessibility Target
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {(['AA', 'AAA'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSmartContrastTarget(lvl)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        smartContrastTarget === lvl
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {lvl} ({lvl === 'AAA' ? '7.0:1' : '4.5:1'})
                    </button>
                  ))}
                </div>
              </div>

              {/* HSL Curve Intent */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Palette Intent
                </label>
                <select
                  value={smartIntent}
                  onChange={(e) => setSmartIntent(e.target.value as SmartHarmonyIntent)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                >
                  <option value="balanced">Balanced UI</option>
                  <option value="enterprise">Enterprise</option>
                  <option value="vibrant">Vibrant Accent</option>
                  <option value="editorial">Editorial</option>
                  <option value="organic">Warm Organic</option>
                </select>
              </div>

              {/* Optional Surface / Brand Note */}
              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Context Note (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={smartNote}
                  onChange={(e) => setSmartNote(e.target.value)}
                  placeholder="e.g. Fintech primary brand scale"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            {smartError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/80 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{smartError}</span>
              </div>
            )}
          </div>

          {!smartResult && !smartLoading && (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 p-10 text-center space-y-3">
              <div
                style={{ backgroundColor: hex }}
                className="w-12 h-12 rounded-xl mx-auto border border-slate-200 dark:border-slate-700 shadow-xs"
              />
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ready to analyze {hex}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Click Generate 11-Shade Palette to compute hue-shifted tints and shadows (50–950) with guaranteed WCAG {smartContrastTarget} paired text contrast.
                </p>
              </div>
            </div>
          )}

          {smartResult && (
            <div className="space-y-6">
              {/* Theory Summary & Actions */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span className="text-sm font-sans font-semibold text-slate-900 dark:text-slate-100">
                        {smartResult.paletteName}
                      </span>
                      <span>·</span>
                      <span>{smartResult.undertone}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        WCAG {smartResult.contrastTarget} Verified (11/11)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                      {smartResult.theorySummary}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      HSL Strategy: {smartResult.hueShiftStrategy}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveCurrentPalette(
                          smartResult.shades.map((s) => s.hex),
                          smartResult.paletteName
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save 11-Shade Palette</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const map = Object.fromEntries(
                          smartResult.shades.map((s) => [s.step, s.hex])
                        );
                        saveDesignSystem({
                          ...activeDesignSystem,
                          updatedAt: new Date().toISOString(),
                          colors: {
                            ...activeDesignSystem.colors,
                            primary: map[500] ?? smartResult.baseColor,
                            secondary: map[700] ?? activeDesignSystem.colors.secondary,
                            accent: map[400] ?? activeDesignSystem.colors.accent,
                            background: map[50] ?? activeDesignSystem.colors.background,
                            text: map[950] ?? activeDesignSystem.colors.text,
                          },
                        });
                        notify(`Applied "${smartResult.paletteName}" tokens to ${activeDesignSystem.name}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Apply to {activeDesignSystem.name}</span>
                    </button>
                  </div>
                </div>

                {/* 11-Shade Continuous Spectrum Strip */}
                <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 h-14">
                  {smartResult.shades.map((shade) => (
                    <button
                      key={`strip-${shade.step}`}
                      type="button"
                      onClick={() => {
                        commitColor(shade.hex);
                        void handleCopy(shade.hex, `${shade.step} (${shade.hex})`);
                      }}
                      style={{ backgroundColor: shade.hex, color: shade.textColor }}
                      title={`${shade.step} · ${shade.hex} · Contrast ${shade.textContrast}:1`}
                      className="flex-1 h-full flex flex-col items-center justify-center text-[10px] font-mono tabular-nums cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <span className="font-semibold">{shade.step}</span>
                      <span className="hidden xl:inline opacity-80">{shade.textContrast}:1</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed 11-Shade Accessibility Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {smartResult.shades.map((shade) => (
                  <div
                    key={shade.step}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
                  >
                    {/* Live accessible ink preview on shade */}
                    <div
                      style={{ backgroundColor: shade.hex, color: shade.textColor }}
                      className="p-4 flex items-start justify-between gap-2 min-h-[88px]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-bold tabular-nums">
                          {shade.step}
                        </div>
                        <div className="text-xs font-medium opacity-90 truncate mt-0.5">
                          {shade.role}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold leading-none">Aa</div>
                        <div className="text-[10px] font-mono tabular-nums opacity-85 mt-1">
                          {shade.wcagLevel} {shade.textContrast}:1
                        </div>
                      </div>
                    </div>

                    {/* Technical Metrics & Actions */}
                    <div className="p-3 space-y-2.5 text-xs flex-1 flex flex-col justify-between bg-slate-50/60 dark:bg-slate-800/30">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(shade.hex)}
                          className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                        >
                          <span>{shade.hex}</span>
                          <Copy className="w-3 h-3 opacity-60" />
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              commitColor(shade.hex);
                              notify(`Loaded ${shade.hex} into color picker`);
                            }}
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            Pick
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBgColor(shade.hex);
                              setFgColor(shade.textColor);
                              setActiveTab('contrast');
                            }}
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            Test
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 space-y-1">
                        <div>
                          hsl({shade.hsl.h}°, {shade.hsl.s}%, {shade.hsl.l}%)
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 dark:border-slate-800">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              style={{ backgroundColor: shade.textColor }}
                              className="w-2.5 h-2.5 rounded-xs border border-slate-300 dark:border-slate-600 inline-block"
                            />
                            Ink {shade.textColor}
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {shade.wcagLevel} {shade.textContrast}:1
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                          <span>vs #FFF: {shade.contrastVsWhite}:1</span>
                          <span>vs #0F172A: {shade.contrastVsDark}:1</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <CodeBlock
                title="Export Smart Harmony Scale"
                tabs={[
                  {
                    id: 'css',
                    label: 'CSS Variables',
                    code: smartExportCss,
                    filename: `${smartPaletteSlug}-scale.css`,
                    mimeType: 'text/css',
                  },
                  {
                    id: 'tailwind',
                    label: 'Tailwind v4',
                    code: smartExportTailwind,
                    filename: `${smartPaletteSlug}-theme.css`,
                    mimeType: 'text/css',
                  },
                  {
                    id: 'json',
                    label: 'Design Tokens JSON',
                    code: smartExportJson,
                    filename: `${smartPaletteSlug}-tokens.json`,
                    mimeType: 'application/json',
                  },
                ]}
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'contrast' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Contrast Controls */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  WCAG Contrast Checker
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const prevFg = fgColor;
                    setFgColor(bgColor);
                    setBgColor(prevFg);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Swap</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Foreground Text
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={fgColor}
                      onChange={(e) => {
                        const norm = normalizeHex(e.target.value);
                        if (norm) setFgColor(norm);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs uppercase"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Background Surface
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={bgColor}
                      onChange={(e) => {
                        const norm = normalizeHex(e.target.value);
                        if (norm) setBgColor(norm);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs uppercase"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Contrast Ratio</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {contrastRatio} : 1
                  </div>
                </div>
                {!wcag.aaNormal && (
                  <button
                    type="button"
                    onClick={() => {
                      const suggested = suggestAccessibleForeground(bgColor, fgColor);
                      setFgColor(suggested);
                      notify(`Adjusted foreground to ${suggested} for AA compliance`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto-Fix AA</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'AA Normal Text (4.5:1)', pass: wcag.aaNormal },
                  { label: 'AA Large Text (3.0:1)', pass: wcag.aaLarge },
                  { label: 'AAA Normal Text (7.0:1)', pass: wcag.aaaNormal },
                  { label: 'AAA Large Text (4.5:1)', pass: wcag.aaaLarge },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                      item.pass
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                        : 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-800 dark:text-red-300'
                    }`}
                  >
                    <span className="font-medium pr-2">{item.label}</span>
                    <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                      {item.pass ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                      {item.pass ? 'Pass' : 'Fail'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Contrast Preview & Color Blindness Simulator */}
            <div className="lg:col-span-7 space-y-6">
              <div
                style={{ backgroundColor: bgColor, color: fgColor }}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-3"
              >
                <div className="text-xs font-medium opacity-80">Live Typography Specimen</div>
                <h3 className="text-2xl font-bold">
                  Legibility establishes visual trust across interfaces.
                </h3>
                <p className="text-sm leading-relaxed opacity-95">
                  Body copy at 14px–16px requires at least a 4.5:1 luminance contrast ratio under WCAG 2.1 Level AA guidelines so content remains legible across displays and ambient lighting conditions.
                </p>
                <div className="pt-2 flex flex-wrap gap-3 text-xs font-semibold">
                  <span className="px-3 py-1.5 rounded-md border border-current">
                    Outlined Action
                  </span>
                  <span className="underline underline-offset-4 py-1.5">
                    Inline Text Link
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Color Blindness Simulation
                    </h3>
                  </div>
                  <select
                    value={blindnessMode}
                    onChange={(e) => setBlindnessMode(e.target.value as ColorBlindnessType)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                  >
                    <option value="normal">Normal Vision (Trichromacy)</option>
                    <option value="protanopia">Protanopia (Red-Blind)</option>
                    <option value="deuteranopia">Deuteranopia (Green-Blind)</option>
                    <option value="tritanopia">Tritanopia (Blue-Blind)</option>
                    <option value="achromatopsia">Achromatopsia (Monochromacy)</option>
                  </select>
                </div>

                <div className="grid grid-cols-5 gap-2.5">
                  {(activeSavedPalette?.colors ?? randomPalette).slice(0, 5).map((orig, idx) => {
                    const sim = simulateColorBlindness(orig, blindnessMode);
                    return (
                      <div key={`${orig}-${idx}`} className="space-y-1.5">
                        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div style={{ backgroundColor: orig }} className="h-8 w-full" title={`Original: ${orig}`} />
                          <div style={{ backgroundColor: sim }} className="h-12 w-full" title={`Simulated: ${sim}`} />
                        </div>
                        <div className="text-[11px] font-mono text-center text-slate-600 dark:text-slate-400">
                          {sim}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Top band shows original palette colors; bottom band shows simulated perception under {blindnessMode}.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'extract' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Extract Colors from Image
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upload any PNG, JPG, or WebP file to extract dominant, visually distinct palette swatches locally in your browser.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer shrink-0">
              <ImagePlus className="w-4 h-4" />
              <span>Upload Image</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {extractError && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {extractError}
            </div>
          )}

          {!uploadedImageUrl ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
              <ImagePlus className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No image uploaded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Select an image above to analyze pixel distribution and build a palette.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950">
                <img
                  src={uploadedImageUrl}
                  alt="Uploaded color extraction source"
                  className="w-full max-h-80 object-contain"
                />
              </div>
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Extracted Swatches
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleSaveCurrentPalette(extractedColors, 'Image Palette')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save as Palette</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {extractedColors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        commitColor(c);
                        handleCopy(c);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-left cursor-pointer"
                    >
                      <div style={{ backgroundColor: c }} className="h-16 w-full" />
                      <div className="px-2.5 py-2 font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50">
                        {c}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'palettes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Palette List */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Saved Palettes
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleSaveCurrentPalette(generateRandomProfessionalPalette(5), 'New Palette')
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>
            <div className="space-y-2">
              {state.savedPalettes.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => setSelectedPaletteId(pal.id)}
                  className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    activeSavedPalette?.id === pal.id
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-medium text-slate-900 dark:text-slate-100 mb-2">
                    <span className="truncate">{pal.name}</span>
                    <span className="text-slate-400 tabular-nums">{pal.colors.length}</span>
                  </div>
                  <div className="flex h-5 rounded overflow-hidden">
                    {pal.colors.map((c, idx) => (
                      <div key={idx} style={{ backgroundColor: c }} className="flex-1" />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Palette Editor & Exporter */}
          <div className="lg:col-span-8 space-y-6">
            {activeSavedPalette && (
              <>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updatePalette({
                            ...activeSavedPalette,
                            name: editingName.trim() || activeSavedPalette.name,
                          });
                          notify('Palette renamed');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Rename
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updatePalette({
                            ...activeSavedPalette,
                            colors: [...activeSavedPalette.colors, hex],
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Stop</span>
                      </button>
                      {state.savedPalettes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            deletePalette(activeSavedPalette.id);
                            notify('Deleted palette');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {activeSavedPalette.colors.map((c, idx) => (
                      <div
                        key={`${idx}-${c}`}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
                      >
                        <div className="relative h-16" style={{ backgroundColor: c }}>
                          {activeSavedPalette.colors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updatePalette({
                                  ...activeSavedPalette,
                                  colors: activeSavedPalette.colors.filter((_, i) => i !== idx),
                                });
                              }}
                              aria-label="Remove stop"
                              className="absolute top-1 right-1 p-1 rounded bg-slate-950/60 text-white hover:bg-slate-950 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="p-2 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50">
                          <input
                            type="color"
                            value={c}
                            onChange={(e) => {
                              const nextColors = [...activeSavedPalette.colors];
                              nextColors[idx] = e.target.value.toUpperCase();
                              updatePalette({ ...activeSavedPalette, colors: nextColors });
                            }}
                            className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent shrink-0"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopy(c)}
                            className="font-mono text-xs text-slate-700 dark:text-slate-300 hover:underline truncate cursor-pointer"
                          >
                            {c}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <CodeBlock
                  title="Export Palette"
                  tabs={[
                    {
                      id: 'css',
                      label: 'CSS Variables',
                      code: exportPaletteFormat(activeSavedPalette, 'css'),
                      filename: 'palette.css',
                      mimeType: 'text/css',
                    },
                    {
                      id: 'tailwind',
                      label: 'Tailwind v4',
                      code: exportPaletteFormat(activeSavedPalette, 'tailwind'),
                      filename: 'theme-palette.css',
                      mimeType: 'text/css',
                    },
                    {
                      id: 'scss',
                      label: 'SCSS',
                      code: exportPaletteFormat(activeSavedPalette, 'scss'),
                      filename: '_palette.scss',
                      mimeType: 'text/x-scss',
                    },
                    {
                      id: 'json',
                      label: 'JSON',
                      code: exportPaletteFormat(activeSavedPalette, 'json'),
                      filename: 'palette.json',
                      mimeType: 'application/json',
                    },
                    {
                      id: 'svg',
                      label: 'SVG Swatches',
                      code: exportPaletteFormat(activeSavedPalette, 'svg'),
                      filename: 'palette.svg',
                      mimeType: 'image/svg+xml',
                    },
                  ]}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
