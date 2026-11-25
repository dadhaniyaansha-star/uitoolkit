import React, { useMemo, useState } from 'react';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

type LayoutTab = 'spacing' | 'grid' | 'flexbox' | 'shape';

export const LayoutSpacingStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LayoutTab>('spacing');

  // Spacing & Box Model
  const [baseUnit, setBaseUnit] = useState<4 | 8>(4);
  const [progression, setProgression] = useState<'linear' | 'geometric'>('linear');
  const [padTop, setPadTop] = useState(24);
  const [padRight, setPadRight] = useState(32);
  const [padBottom, setPadBottom] = useState(24);
  const [padLeft, setPadLeft] = useState(32);
  const [marTop, setMarTop] = useState(16);
  const [marRight, setMarRight] = useState(16);
  const [marBottom, setMarBottom] = useState(16);
  const [marLeft, setMarLeft] = useState(16);

  // Grid System
  const [gridCols, setGridCols] = useState<number>(12);
  const [gridGap, setGridGap] = useState<number>(20);
  const [containerMaxW, setContainerMaxW] = useState<number>(1200);
  const [containerPad, setContainerPad] = useState<number>(24);

  // Flexbox & Grid Playground
  const [displayMode, setDisplayMode] = useState<'flex' | 'grid'>('flex');
  const [flexDir, setFlexDir] = useState<'row' | 'column'>('row');
  const [flexWrap, setFlexWrap] = useState<'nowrap' | 'wrap'>('wrap');
  const [justify, setJustify] = useState<'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around'>('space-between');
  const [align, setAlign] = useState<'stretch' | 'flex-start' | 'center' | 'flex-end'>('center');
  const [playGap, setPlayGap] = useState(12);
  const [playItems, setPlayItems] = useState(4);

  // Shape, Transform & Breakpoint
  const [linkCorners, setLinkCorners] = useState(true);
  const [tl, setTl] = useState(16);
  const [tr, setTr] = useState(16);
  const [br, setBr] = useState(16);
  const [bl, setBl] = useState(16);
  const [opacity, setOpacity] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [scale, setScale] = useState(1);
  const [translateX, setTranslateX] = useState(0);
  const [translateY, setTranslateY] = useState(0);
  const [skewX, setSkewX] = useState(0);
  const [posMode, setPosMode] = useState<'static' | 'relative' | 'absolute' | 'sticky'>('relative');
  const [viewportWidth, setViewportWidth] = useState(1024);

  const spacingScale = useMemo(() => {
    const multipliers =
      progression === 'linear'
        ? [1, 2, 3, 4, 6, 8, 10, 12, 16, 20]
        : [1, 2, 4, 8, 12, 16, 24, 32];
    return multipliers.map((m, idx) => ({
      token: `space-${idx + 1}`,
      px: baseUnit * m,
      rem: Number(((baseUnit * m) / 16).toFixed(3)),
    }));
  }, [baseUnit, progression]);

  const boxModelCss = `.box-element {
  margin: ${marTop}px ${marRight}px ${marBottom}px ${marLeft}px;
  padding: ${padTop}px ${padRight}px ${padBottom}px ${padLeft}px;
}`;

  const spacingVarsCss = `:root {\n${spacingScale
    .map((s) => `  --${s.token}: ${s.px}px; /* ${s.rem}rem */`)
    .join('\n')}\n}`;

  const gridCss = `.layout-container {
  width: 100%;
  max-width: ${containerMaxW}px;
  margin-inline: auto;
  padding-inline: ${containerPad}px;
}

.layout-grid {
  display: grid;
  grid-template-columns: repeat(${gridCols}, minmax(0, 1fr));
  gap: ${gridGap}px;
}`;

  const flexCss =
    displayMode === 'flex'
      ? `.playground-container {
  display: flex;
  flex-direction: ${flexDir};
  flex-wrap: ${flexWrap};
  justify-content: ${justify};
  align-items: ${align};
  gap: ${playGap}px;
}`
      : `.playground-container {
  display: grid;
  grid-template-columns: repeat(${Math.min(4, playItems)}, minmax(0, 1fr));
  justify-items: ${justify === 'space-between' || justify === 'space-around' ? 'stretch' : justify.replace('flex-', '')};
  align-items: ${align.replace('flex-', '')};
  gap: ${playGap}px;
}`;

  const shapeRadiusValue = linkCorners ? `${tl}px` : `${tl}px ${tr}px ${br}px ${bl}px`;
  const shapeCss = `.transformed-shape {
  position: ${posMode};
  border-radius: ${shapeRadiusValue};
  opacity: ${opacity};
  transform: translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale}) skewX(${skewX}deg);
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.12);
}`;

  const activeBreakpointLabel =
    viewportWidth < 640
      ? 'Base / Mobile (< 640px)'
      : viewportWidth < 768
      ? 'SM (≥ 640px)'
      : viewportWidth < 1024
      ? 'MD / Tablet (≥ 768px)'
      : viewportWidth < 1280
      ? 'LG / Laptop (≥ 1024px)'
      : 'XL / Desktop (≥ 1280px)';

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            { id: 'spacing', label: 'Spacing Scale & Box Model' },
            { id: 'grid', label: 'Grid System Generator' },
            { id: 'flexbox', label: 'Flexbox & Grid Playground' },
            { id: 'shape', label: 'Shape, Transform & Breakpoints' },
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

      {activeTab === 'spacing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Spacing Scale */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Spacing Scale Generator
              </h2>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {([4, 8] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setBaseUnit(unit)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md tabular-nums cursor-pointer ${
                      baseUnit === unit
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    {unit}px
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setProgression('linear')}
                className={`flex-1 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  progression === 'linear'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Linear Steps
              </button>
              <button
                type="button"
                onClick={() => setProgression('geometric')}
                className={`flex-1 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  progression === 'geometric'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Geometric Steps
              </button>
            </div>

            <div className="space-y-2.5 pt-2">
              {spacingScale.map((s) => (
                <div key={s.token} className="flex items-center gap-3 text-xs">
                  <span className="w-20 font-mono text-slate-600 dark:text-slate-400 shrink-0">
                    --{s.token}
                  </span>
                  <span className="w-16 font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {s.px}px
                  </span>
                  <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded h-3 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, (s.px / 128) * 100)}%` }}
                      className="h-full bg-blue-600 rounded"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Box Model Visualizer */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Padding & Margin Box-Model Visualizer
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  { label: 'Margin Top', val: marTop, set: setMarTop },
                  { label: 'Margin Right', val: marRight, set: setMarRight },
                  { label: 'Margin Bottom', val: marBottom, set: setMarBottom },
                  { label: 'Margin Left', val: marLeft, set: setMarLeft },
                  { label: 'Padding Top', val: padTop, set: setPadTop },
                  { label: 'Padding Right', val: padRight, set: setPadRight },
                  { label: 'Padding Bottom', val: padBottom, set: setPadBottom },
                  { label: 'Padding Left', val: padLeft, set: setPadLeft },
                ].map((ctrl) => (
                  <div key={ctrl.label}>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>{ctrl.label}</span>
                      <span className="font-mono tabular-nums">{ctrl.val}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={64}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                ))}
              </div>

              <HandoffInspector title="Box Model Specimen">
                <div className="p-6 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-auto">
                  <div
                    style={{
                      padding: `${marTop}px ${marRight}px ${marBottom}px ${marLeft}px`,
                    }}
                    className="bg-amber-100/80 dark:bg-amber-950/40 border border-dashed border-amber-400 dark:border-amber-700 rounded-lg transition-all"
                  >
                    <div
                      style={{
                        padding: `${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`,
                      }}
                      className="bg-emerald-100/80 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 rounded-md transition-all"
                    >
                      <div className="px-6 py-4 bg-blue-600 text-white rounded text-xs font-mono text-center whitespace-nowrap">
                        Content Box
                      </div>
                    </div>
                  </div>
                </div>
              </HandoffInspector>
              <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>Amber: Margin ({marTop} {marRight} {marBottom} {marLeft}px)</span>
                <span>·</span>
                <span>Emerald: Padding ({padTop} {padRight} {padBottom} {padLeft}px)</span>
              </div>
            </div>

            <CodeBlock
              title="Spacing & Box CSS"
              tabs={[
                { id: 'box', label: 'Box Model CSS', code: boxModelCss, filename: 'box-model.css', mimeType: 'text/css' },
                { id: 'vars', label: 'Scale Variables', code: spacingVarsCss, filename: 'spacing.css', mimeType: 'text/css' },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'grid' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Responsive Grid System Generator
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {[2, 3, 4, 12].map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setGridCols(cols)}
                    className={`px-3 py-1 text-xs font-medium rounded-md tabular-nums cursor-pointer ${
                      gridCols === cols
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {cols}-Column
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Columns</span>
                  <span className="font-mono tabular-nums">{gridCols}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={16}
                  value={gridCols}
                  onChange={(e) => setGridCols(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Column Gap</span>
                  <span className="font-mono tabular-nums">{gridGap}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={gridGap}
                  onChange={(e) => setGridGap(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Max Width</span>
                  <span className="font-mono tabular-nums">{containerMaxW}px</span>
                </div>
                <input
                  type="range"
                  min={640}
                  max={1440}
                  step={20}
                  value={containerMaxW}
                  onChange={(e) => setContainerMaxW(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Container Pad</span>
                  <span className="font-mono tabular-nums">{containerPad}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={containerPad}
                  onChange={(e) => setContainerPad(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <HandoffInspector title={`${gridCols}-Column Grid System`}>
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <div
                  style={{
                    maxWidth: `${containerMaxW}px`,
                    paddingInline: `${containerPad}px`,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                    gap: `${gridGap}px`,
                  }}
                  className="mx-auto"
                >
                  {Array.from({ length: gridCols }).map((_, i) => (
                    <div
                      key={i}
                      className="h-28 rounded-md bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-xs font-mono tabular-nums text-blue-700 dark:text-blue-300"
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
              </div>
            </HandoffInspector>
          </div>

          <CodeBlock
            title="Grid Layout CSS"
            tabs={[{ id: 'css', label: 'CSS', code: gridCss, filename: 'grid.css', mimeType: 'text/css' }]}
          />
        </div>
      )}

      {activeTab === 'flexbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Flexbox & Grid Controls
              </h2>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['flex', 'grid'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDisplayMode(m)}
                    className={`px-2.5 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                      displayMode === m
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {displayMode === 'flex' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">flex-direction</label>
                  <select
                    value={flexDir}
                    onChange={(e) => setFlexDir(e.target.value as 'row' | 'column')}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="row">row</option>
                    <option value="column">column</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">flex-wrap</label>
                  <select
                    value={flexWrap}
                    onChange={(e) => setFlexWrap(e.target.value as 'nowrap' | 'wrap')}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="nowrap">nowrap</option>
                    <option value="wrap">wrap</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-500 mb-1">justify-content</label>
              <select
                value={justify}
                onChange={(e) => setJustify(e.target.value as typeof justify)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="flex-start">flex-start</option>
                <option value="center">center</option>
                <option value="flex-end">flex-end</option>
                <option value="space-between">space-between</option>
                <option value="space-around">space-around</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">align-items</label>
              <select
                value={align}
                onChange={(e) => setAlign(e.target.value as typeof align)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="stretch">stretch</option>
                <option value="flex-start">flex-start</option>
                <option value="center">center</option>
                <option value="flex-end">flex-end</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Gap</span>
                <span className="font-mono tabular-nums">{playGap}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={playGap}
                onChange={(e) => setPlayGap(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Child Items</span>
                <span className="font-mono tabular-nums">{playItems}</span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                value={playItems}
                onChange={(e) => setPlayItems(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <HandoffInspector title={displayMode === 'flex' ? 'Flexbox Playground' : 'CSS Grid Playground'}>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div
                  style={
                    displayMode === 'flex'
                      ? {
                          display: 'flex',
                          flexDirection: flexDir,
                          flexWrap,
                          justifyContent: justify,
                          alignItems: align,
                          gap: `${playGap}px`,
                          minHeight: '240px',
                        }
                      : {
                          display: 'grid',
                          gridTemplateColumns: `repeat(${Math.min(4, playItems)}, minmax(0, 1fr))`,
                          justifyItems:
                            justify === 'space-between' || justify === 'space-around'
                              ? 'stretch'
                              : (justify.replace('flex-', '') as 'start' | 'center' | 'end'),
                          alignItems: align.replace('flex-', ''),
                          gap: `${playGap}px`,
                          minHeight: '240px',
                        }
                  }
                  className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {Array.from({ length: playItems }).map((_, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-3 rounded-lg bg-blue-600 text-white text-xs font-mono font-semibold flex items-center justify-center min-w-[68px]"
                    >
                      Item {idx + 1}
                    </div>
                  ))}
                </div>
              </div>
            </HandoffInspector>

            <CodeBlock
              title="Container CSS"
              tabs={[{ id: 'css', label: 'CSS', code: flexCss, filename: 'layout-container.css', mimeType: 'text/css' }]}
            />
          </div>
        </div>
      )}

      {activeTab === 'shape' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Radius, Transform & Position
                </h2>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkCorners}
                    onChange={(e) => setLinkCorners(e.target.checked)}
                    className="rounded"
                  />
                  <span>Link corners</span>
                </label>
              </div>

              {linkCorners ? (
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Border Radius</span>
                    <span className="font-mono tabular-nums">{tl}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={tl}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setTl(v);
                      setTr(v);
                      setBr(v);
                      setBl(v);
                    }}
                    className="w-full studio-slider"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Top Left', val: tl, set: setTl },
                    { label: 'Top Right', val: tr, set: setTr },
                    { label: 'Bottom Right', val: br, set: setBr },
                    { label: 'Bottom Left', val: bl, set: setBl },
                  ].map((c) => (
                    <div key={c.label}>
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>{c.label}</span>
                        <span className="font-mono tabular-nums">{c.val}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={c.val}
                        onChange={(e) => c.set(Number(e.target.value))}
                        className="w-full studio-slider"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Rotate</span>
                    <span className="font-mono tabular-nums">{rotate}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={rotate}
                    onChange={(e) => setRotate(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Scale</span>
                    <span className="font-mono tabular-nums">{scale}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.05}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Translate X</span>
                    <span className="font-mono tabular-nums">{translateX}px</span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    value={translateX}
                    onChange={(e) => setTranslateX(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Translate Y</span>
                    <span className="font-mono tabular-nums">{translateY}px</span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    value={translateY}
                    onChange={(e) => setTranslateY(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Skew X</span>
                    <span className="font-mono tabular-nums">{skewX}°</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    value={skewX}
                    onChange={(e) => setSkewX(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">CSS Position</label>
                <select
                  value={posMode}
                  onChange={(e) => setPosMode(e.target.value as typeof posMode)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="static">static</option>
                  <option value="relative">relative</option>
                  <option value="absolute">absolute</option>
                  <option value="sticky">sticky</option>
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <HandoffInspector title="Shape & Transform Specimen">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 flex items-center justify-center min-h-[260px] checkerboard-bg overflow-hidden">
                  <div
                    style={{
                      borderRadius: shapeRadiusValue,
                      opacity,
                      transform: `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale}) skewX(${skewX}deg)`,
                      boxShadow: '0 10px 25px rgba(15, 23, 42, 0.16)',
                    }}
                    className="w-40 h-40 bg-blue-600 text-white flex items-center justify-center text-xs font-mono transition-transform duration-75"
                  >
                    {shapeRadiusValue}
                  </div>
                </div>
              </HandoffInspector>

              <CodeBlock
                title="Shape & Transform CSS"
                tabs={[{ id: 'css', label: 'CSS', code: shapeCss, filename: 'shape.css', mimeType: 'text/css' }]}
              />
            </div>
          </div>

          {/* Responsive Breakpoint Visualizer & Measurement Ruler */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Responsive Breakpoint Visualizer
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Active breakpoint: <strong className="text-slate-900 dark:text-slate-100">{activeBreakpointLabel}</strong> · {viewportWidth}px
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[375, 640, 768, 1024, 1280, 1440].map((bp) => (
                  <button
                    key={bp}
                    type="button"
                    onClick={() => setViewportWidth(bp)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums border cursor-pointer ${
                      viewportWidth === bp
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {bp}px
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              min={320}
              max={1440}
              value={viewportWidth}
              onChange={(e) => setViewportWidth(Number(e.target.value))}
              className="w-full studio-slider"
            />

            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <div
                style={{ width: `${Math.round((viewportWidth / 1440) * 100)}%`, minWidth: '220px' }}
                className="mx-auto rounded-lg border border-blue-500/40 bg-white dark:bg-slate-900 p-4 transition-all"
              >
                <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span>Simulated Viewport</span>
                  <span className="tabular-nums">{viewportWidth}px</span>
                </div>
                <div
                  className={`grid gap-2 ${
                    viewportWidth < 640
                      ? 'grid-cols-1'
                      : viewportWidth < 1024
                      ? 'grid-cols-2'
                      : 'grid-cols-4'
                  }`}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-12 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-mono text-slate-600 dark:text-slate-300"
                    >
                      Col {n}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
