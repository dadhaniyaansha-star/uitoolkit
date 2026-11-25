import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Copy, Crosshair, Layers, MousePointer, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { copyToClipboard } from '../../utils/exporters';
import { rgbToHex } from '../../utils/colorMath';

interface HandoffInspectorProps {
  title: string;
  children: React.ReactNode;
}

interface LayerNode {
  id: string;
  el: HTMLElement;
  tag: string;
  label: string;
  depth: number;
}

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
  stageWidth: number;
  stageHeight: number;
}

interface InspectedSpecs {
  tag: string;
  label: string;
  width: number;
  height: number;
  contentWidth: number;
  contentHeight: number;
  margin: { top: number; right: number; bottom: number; left: number };
  padding: { top: number; right: number; bottom: number; left: number };
  border: { top: number; right: number; bottom: number; left: number };
  display: string;
  position: string;
  flexDirection: string;
  justifyContent: string;
  alignItems: string;
  gap: string;
  borderRadius: string;
  boxShadow: string;
  opacity: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
  colorRaw: string;
  colorHex: string;
  bgRaw: string;
  bgHex: string;
  borderColorRaw: string;
  borderColorHex: string;
  cssBlock: string;
}

function parseColorToHex(cssColor: string): string {
  const match = cssColor.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!match) return cssColor;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (a === 0) return 'transparent';
  const hex = rgbToHex({ r, g, b });
  return a < 1 ? `${hex} (${Math.round(a * 100)}%)` : hex;
}

function describeElement(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  const aria = el.getAttribute('aria-label');
  if (aria) return `${tag} · "${aria}"`;
  if (role) return `${tag}[role="${role}"]`;
  const text = Array.from(el.childNodes)
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent?.trim() ?? '')
    .join(' ')
    .trim();
  if (text && text.length <= 24) {
    return `${tag} · "${text}"`;
  }
  const firstCls = typeof el.className === 'string'
    ? el.className
        .split(/\s+/)
        .find((c) => c && !c.startsWith('hover:') && !c.startsWith('focus:'))
    : undefined;
  return firstCls ? `${tag}.${firstCls}` : tag;
}

function collectLayerTree(root: HTMLElement, maxDepth = 4): LayerNode[] {
  const nodes: LayerNode[] = [];
  let counter = 0;

  const walk = (el: HTMLElement, depth: number) => {
    if (depth > maxDepth || nodes.length >= 40) return;
    Array.from(el.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (child.dataset.handoffOverlay === 'true') return;
      const rect = child.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      counter += 1;
      nodes.push({
        id: `layer-${counter}`,
        el: child,
        tag: child.tagName.toLowerCase(),
        label: describeElement(child),
        depth,
      });
      walk(child, depth + 1);
    });
  };

  walk(root, 0);
  return nodes;
}

function readElementSpecs(el: HTMLElement): InspectedSpecs {
  const cs = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const num = (v: string) => Math.round((parseFloat(v) || 0) * 10) / 10;

  const margin = {
    top: num(cs.marginTop),
    right: num(cs.marginRight),
    bottom: num(cs.marginBottom),
    left: num(cs.marginLeft),
  };
  const padding = {
    top: num(cs.paddingTop),
    right: num(cs.paddingRight),
    bottom: num(cs.paddingBottom),
    left: num(cs.paddingLeft),
  };
  const border = {
    top: num(cs.borderTopWidth),
    right: num(cs.borderRightWidth),
    bottom: num(cs.borderBottomWidth),
    left: num(cs.borderLeftWidth),
  };

  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  const contentWidth = Math.max(
    0,
    Math.round(rect.width - padding.left - padding.right - border.left - border.right)
  );
  const contentHeight = Math.max(
    0,
    Math.round(rect.height - padding.top - padding.bottom - border.top - border.bottom)
  );

  const colorHex = parseColorToHex(cs.color);
  const bgHex = parseColorToHex(cs.backgroundColor);
  const borderColorHex = parseColorToHex(cs.borderTopColor);

  const cssLines: string[] = [
    `display: ${cs.display};`,
    ...(cs.position !== 'static' ? [`position: ${cs.position};`] : []),
    ...(cs.display.includes('flex')
      ? [
          `flex-direction: ${cs.flexDirection};`,
          `justify-content: ${cs.justifyContent};`,
          `align-items: ${cs.alignItems};`,
        ]
      : []),
    ...(cs.gap && cs.gap !== 'normal' && cs.gap !== '0px' ? [`gap: ${cs.gap};`] : []),
    `width: ${width}px;`,
    `height: ${height}px;`,
    ...(padding.top || padding.right || padding.bottom || padding.left
      ? [`padding: ${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px;`]
      : []),
    ...(margin.top || margin.right || margin.bottom || margin.left
      ? [`margin: ${margin.top}px ${margin.right}px ${margin.bottom}px ${margin.left}px;`]
      : []),
    ...(bgHex !== 'transparent' ? [`background-color: ${bgHex};`] : []),
    `color: ${colorHex};`,
    ...(border.top > 0
      ? [`border: ${border.top}px ${cs.borderTopStyle} ${borderColorHex};`]
      : []),
    ...(cs.borderRadius !== '0px' ? [`border-radius: ${cs.borderRadius};`] : []),
    ...(cs.boxShadow !== 'none' ? [`box-shadow: ${cs.boxShadow};`] : []),
    `font-family: ${cs.fontFamily.split(',')[0].replace(/['"]/g, '')};`,
    `font-size: ${cs.fontSize};`,
    `font-weight: ${cs.fontWeight};`,
    `line-height: ${cs.lineHeight};`,
    ...(cs.letterSpacing !== 'normal' ? [`letter-spacing: ${cs.letterSpacing};`] : []),
    ...(cs.opacity !== '1' ? [`opacity: ${cs.opacity};`] : []),
  ];

  const selector = el.tagName.toLowerCase();
  const cssBlock = `.${selector}-layer {\n  ${cssLines.join('\n  ')}\n}`;

  return {
    tag: selector,
    label: describeElement(el),
    width,
    height,
    contentWidth,
    contentHeight,
    margin,
    padding,
    border,
    display: cs.display,
    position: cs.position,
    flexDirection: cs.flexDirection,
    justifyContent: cs.justifyContent,
    alignItems: cs.alignItems,
    gap: cs.gap,
    borderRadius: cs.borderRadius,
    boxShadow: cs.boxShadow,
    opacity: cs.opacity,
    fontFamily: cs.fontFamily.split(',')[0].replace(/['"]/g, ''),
    fontSize: cs.fontSize,
    fontWeight: cs.fontWeight,
    lineHeight: cs.lineHeight,
    letterSpacing: cs.letterSpacing,
    colorRaw: cs.color,
    colorHex,
    bgRaw: cs.backgroundColor,
    bgHex,
    borderColorRaw: cs.borderTopColor,
    borderColorHex,
    cssBlock,
  };
}

export const HandoffInspector: React.FC<HandoffInspectorProps> = ({ title, children }) => {
  const { state, toggleHandoffMode, notify } = useWorkspace();
  const handoffActive = state.preferences.handoffMode;

  const stageRef = useRef<HTMLDivElement>(null);
  const [interactionMode, setInteractionMode] = useState<'inspect' | 'interact'>('inspect');
  const [selectedEl, setSelectedEl] = useState<HTMLElement | null>(null);
  const [hoveredEl, setHoveredEl] = useState<HTMLElement | null>(null);
  const [layers, setLayers] = useState<LayerNode[]>([]);
  const [boxRect, setBoxRect] = useState<BoxRect | null>(null);
  const [hoverRect, setHoverRect] = useState<BoxRect | null>(null);

  const measureElement = useCallback((el: HTMLElement | null): BoxRect | null => {
    const stage = stageRef.current;
    if (!el || !stage || !stage.contains(el)) return null;
    const sRect = stage.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    return {
      left: eRect.left - sRect.left,
      top: eRect.top - sRect.top,
      width: eRect.width,
      height: eRect.height,
      stageWidth: sRect.width,
      stageHeight: sRect.height,
    };
  }, []);

  const refreshTreeAndSelection = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || !handoffActive) return;
    const nextLayers = collectLayerTree(stage);
    setLayers(nextLayers);
    setSelectedEl((prev) => {
      if (prev && stage.contains(prev)) {
        setBoxRect(measureElement(prev));
        return prev;
      }
      const first = nextLayers[0]?.el ?? null;
      setBoxRect(measureElement(first));
      return first;
    });
  }, [handoffActive, measureElement]);

  useEffect(() => {
    if (!handoffActive) {
      setSelectedEl(null);
      setHoveredEl(null);
      setBoxRect(null);
      setHoverRect(null);
      return;
    }
    const timer = setTimeout(refreshTreeAndSelection, 40);
    window.addEventListener('resize', refreshTreeAndSelection);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', refreshTreeAndSelection);
    };
  }, [handoffActive, children, refreshTreeAndSelection]);

  useEffect(() => {
    if (!handoffActive) return;
    setBoxRect(measureElement(selectedEl));
  }, [handoffActive, selectedEl, measureElement]);

  useEffect(() => {
    if (!handoffActive) return;
    setHoverRect(measureElement(hoveredEl));
  }, [handoffActive, hoveredEl, measureElement]);

  const specs = useMemo(() => {
    if (!handoffActive || !selectedEl || !stageRef.current?.contains(selectedEl)) return null;
    return readElementSpecs(selectedEl);
  }, [handoffActive, selectedEl, boxRect]);

  if (!handoffActive) {
    return <>{children}</>;
  }

  const handleCopyValue = async (val: string, label: string) => {
    const ok = await copyToClipboard(val);
    if (ok) notify(`Copied ${label}: ${val}`);
  };

  return (
    <div className="rounded-xl border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      {/* Handoff Toolbar */}
      <div className="px-4 py-2.5 border-b border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs">
          <Crosshair className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Handoff Inspector
          </span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-slate-600 dark:text-slate-300 truncate">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => setInteractionMode('inspect')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                interactionMode === 'inspect'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Crosshair className="w-3 h-3" />
              <span>Inspect</span>
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode('interact')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                interactionMode === 'interact'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <MousePointer className="w-3 h-3" />
              <span>Interact</span>
            </button>
          </div>

          {specs && (
            <button
              type="button"
              onClick={() => handleCopyValue(specs.cssBlock, 'Layer CSS')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Copy Layer CSS</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleHandoffMode}
            aria-label="Exit Handoff Mode"
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Split Inspection Canvas & Developer Spec Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Preview Stage with Redline Guides */}
        <div
          ref={stageRef}
          onMouseMove={(e) => {
            if (interactionMode !== 'inspect') return;
            const target = e.target as HTMLElement | null;
            if (!target || target === stageRef.current || target.dataset.handoffOverlay === 'true') {
              setHoveredEl(null);
              return;
            }
            setHoveredEl(target);
          }}
          onMouseLeave={() => setHoveredEl(null)}
          onClickCapture={(e) => {
            if (interactionMode !== 'inspect') return;
            const target = e.target as HTMLElement | null;
            if (!target || target === stageRef.current || target.dataset.handoffOverlay === 'true') {
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            setSelectedEl(target);
            setLayers(collectLayerTree(stageRef.current!));
          }}
          className={`lg:col-span-7 relative overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 ${
            interactionMode === 'inspect' ? 'cursor-crosshair' : ''
          }`}
        >
          {children}

          {/* Hover Outline */}
          {interactionMode === 'inspect' && hoverRect && hoveredEl !== selectedEl && (
            <div
              data-handoff-overlay="true"
              style={{
                left: `${hoverRect.left}px`,
                top: `${hoverRect.top}px`,
                width: `${hoverRect.width}px`,
                height: `${hoverRect.height}px`,
              }}
              className="pointer-events-none absolute border border-dashed border-blue-400 z-20"
            />
          )}

          {/* Selected Box + Margin/Padding + Redlines */}
          {boxRect && specs && (
            <div data-handoff-overlay="true" className="pointer-events-none absolute inset-0 z-30">
              {/* Margin outer box */}
              {(specs.margin.top > 0 ||
                specs.margin.right > 0 ||
                specs.margin.bottom > 0 ||
                specs.margin.left > 0) && (
                <div
                  data-handoff-overlay="true"
                  style={{
                    left: `${boxRect.left - specs.margin.left}px`,
                    top: `${boxRect.top - specs.margin.top}px`,
                    width: `${boxRect.width + specs.margin.left + specs.margin.right}px`,
                    height: `${boxRect.height + specs.margin.top + specs.margin.bottom}px`,
                    borderTopWidth: `${specs.margin.top}px`,
                    borderRightWidth: `${specs.margin.right}px`,
                    borderBottomWidth: `${specs.margin.bottom}px`,
                    borderLeftWidth: `${specs.margin.left}px`,
                  }}
                  className="absolute border-amber-400/35"
                />
              )}

              {/* Padding inner bands */}
              <div
                data-handoff-overlay="true"
                style={{
                  left: `${boxRect.left}px`,
                  top: `${boxRect.top}px`,
                  width: `${boxRect.width}px`,
                  height: `${boxRect.height}px`,
                  borderTopWidth: `${specs.padding.top}px`,
                  borderRightWidth: `${specs.padding.right}px`,
                  borderBottomWidth: `${specs.padding.bottom}px`,
                  borderLeftWidth: `${specs.padding.left}px`,
                }}
                className="absolute border-emerald-500/25"
              />

              {/* Crisp Selection Outline */}
              <div
                data-handoff-overlay="true"
                style={{
                  left: `${boxRect.left}px`,
                  top: `${boxRect.top}px`,
                  width: `${boxRect.width}px`,
                  height: `${boxRect.height}px`,
                }}
                className="absolute border-2 border-blue-600"
              >
                <span
                  data-handoff-overlay="true"
                  className="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-blue-600 text-white font-mono text-[10px] tabular-nums whitespace-nowrap shadow-xs"
                >
                  {specs.width} × {specs.height}px
                </span>
              </div>

              {/* Distance Redline Guides to Stage Bounds */}
              {boxRect.top > 8 && (
                <div
                  data-handoff-overlay="true"
                  style={{
                    left: `${boxRect.left + boxRect.width / 2}px`,
                    top: 0,
                    height: `${boxRect.top}px`,
                  }}
                  className="absolute border-l border-dashed border-rose-500 flex items-center"
                >
                  <span className="ml-1 px-1 rounded bg-rose-600 text-white font-mono text-[9px] tabular-nums">
                    {Math.round(boxRect.top)}
                  </span>
                </div>
              )}

              {boxRect.left > 8 && (
                <div
                  data-handoff-overlay="true"
                  style={{
                    left: 0,
                    top: `${boxRect.top + boxRect.height / 2}px`,
                    width: `${boxRect.left}px`,
                  }}
                  className="absolute border-t border-dashed border-rose-500 flex justify-center"
                >
                  <span className="-mt-3.5 px-1 rounded bg-rose-600 text-white font-mono text-[9px] tabular-nums">
                    {Math.round(boxRect.left)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Developer Spec Panel */}
        <div className="lg:col-span-5 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-4 max-h-[560px] overflow-y-auto text-xs">
          {/* Layer Tree */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Layer Specs ({layers.length})</span>
              </span>
              <span className="font-normal">Click layer to inspect</span>
            </div>
            <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/70">
              {layers.map((layer) => {
                const isSelected = selectedEl === layer.el;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setSelectedEl(layer.el)}
                    style={{ paddingLeft: `${10 + layer.depth * 12}px` }}
                    className={`w-full pr-3 py-1.5 text-left font-mono text-[11px] truncate transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {layer.label}
                  </button>
                );
              })}
            </div>
          </div>

          {specs ? (
            <>
              {/* Box Model & Spacing Measurements */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Spacing & Box Model (px)
                </div>
                <div className="p-2.5 rounded-lg border border-amber-300/60 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 text-center font-mono text-[10px] tabular-nums">
                  <div className="text-amber-700 dark:text-amber-300 mb-1">
                    margin · {specs.margin.top} / {specs.margin.right} / {specs.margin.bottom} / {specs.margin.left}
                  </div>
                  <div className="p-2.5 rounded border border-emerald-400/60 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25">
                    <div className="text-emerald-700 dark:text-emerald-300 mb-1">
                      padding · {specs.padding.top} / {specs.padding.right} / {specs.padding.bottom} / {specs.padding.left}
                    </div>
                    <div className="py-1.5 px-2 rounded bg-blue-600 text-white font-semibold">
                      {specs.contentWidth} × {specs.contentHeight} (outer {specs.width} × {specs.height})
                    </div>
                  </div>
                </div>
              </div>

              {/* Colors & Typography */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyValue(specs.bgHex, 'Background')}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-left hover:border-blue-400 cursor-pointer"
                >
                  <div className="text-[10px] text-slate-400">Background</div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate">
                    <span
                      style={{ backgroundColor: specs.bgRaw }}
                      className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600 shrink-0"
                    />
                    <span className="truncate">{specs.bgHex}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyValue(specs.colorHex, 'Text Color')}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-left hover:border-blue-400 cursor-pointer"
                >
                  <div className="text-[10px] text-slate-400">Text Color</div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate">
                    <span
                      style={{ backgroundColor: specs.colorRaw }}
                      className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600 shrink-0"
                    />
                    <span className="truncate">{specs.colorHex}</span>
                  </div>
                </button>
              </div>

              {/* Properties Table */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {[
                  { prop: 'display', val: specs.display },
                  ...(specs.gap && specs.gap !== 'normal' && specs.gap !== '0px'
                    ? [{ prop: 'gap', val: specs.gap }]
                    : []),
                  { prop: 'font', val: `${specs.fontFamily} · ${specs.fontSize} / ${specs.fontWeight}` },
                  { prop: 'line-height', val: specs.lineHeight },
                  { prop: 'border-radius', val: specs.borderRadius },
                  ...(specs.border.top > 0
                    ? [{ prop: 'border', val: `${specs.border.top}px solid ${specs.borderColorHex}` }]
                    : []),
                  { prop: 'opacity', val: specs.opacity },
                ].map((row) => (
                  <button
                    key={row.prop}
                    type="button"
                    onClick={() => handleCopyValue(`${row.prop}: ${row.val};`, row.prop)}
                    className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <span className="font-mono text-[11px] text-slate-500">{row.prop}</span>
                    <span className="font-mono text-[11px] text-slate-900 dark:text-slate-100 truncate">
                      {row.val}
                    </span>
                  </button>
                ))}
              </div>

              {/* Copyable Layer CSS Block */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Computed Layer CSS</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyValue(specs.cssBlock, 'Layer CSS')}
                    className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <pre className="p-3 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  <code>{specs.cssBlock}</code>
                </pre>
              </div>
            </>
          ) : (
            <div className="p-4 text-center text-slate-500">
              Click any element in the preview canvas to inspect its CSS values, spacing, and layer specs.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
