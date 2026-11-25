import React, { useEffect, useMemo, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import { TypographySystem } from '../../types/toolkit';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

const GOOGLE_FONT_CATALOG = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Outfit',
  'Bricolage Grotesque',
  'Manrope',
  'Public Sans',
  'Archivo',
  'Oswald',
  'Playfair Display',
  'Fraunces',
  'Cormorant Garamond',
  'Source Serif 4',
  'Lora',
  'JetBrains Mono',
  'IBM Plex Mono',
  'Space Mono',
];

const FONT_PAIRINGS = [
  { name: 'Modern SaaS', heading: 'Plus Jakarta Sans', body: 'DM Sans', mono: 'JetBrains Mono' },
  { name: 'Editorial Authority', heading: 'Playfair Display', body: 'Public Sans', mono: 'IBM Plex Mono' },
  { name: 'Geometric Studio', heading: 'Outfit', body: 'Manrope', mono: 'JetBrains Mono' },
  { name: 'Warm Publishing', heading: 'Fraunces', body: 'Source Serif 4', mono: 'Space Mono' },
  { name: 'Industrial Precision', heading: 'Archivo', body: 'DM Sans', mono: 'IBM Plex Mono' },
  { name: 'Expressive Brand', heading: 'Bricolage Grotesque', body: 'Plus Jakarta Sans', mono: 'JetBrains Mono' },
];

const SCALE_RATIOS = [
  { label: 'Minor Second (1.067)', value: 1.067 },
  { label: 'Major Second (1.125)', value: 1.125 },
  { label: 'Minor Third (1.200)', value: 1.2 },
  { label: 'Major Third (1.250)', value: 1.25 },
  { label: 'Perfect Fourth (1.333)', value: 1.333 },
  { label: 'Augmented Fourth (1.414)', value: 1.414 },
  { label: 'Golden Ratio (1.618)', value: 1.618 },
];

const INITIAL_TYPOGRAPHY: TypographySystem = {
  id: 'type-default',
  name: 'Enterprise Interface Scale',
  headingFont: 'Plus Jakarta Sans',
  bodyFont: 'DM Sans',
  monoFont: 'JetBrains Mono',
  baseSize: 16,
  scaleRatio: 1.25,
  headingWeight: 700,
  bodyWeight: 400,
  headingLineHeight: 1.18,
  bodyLineHeight: 1.6,
  letterSpacing: -0.015,
  textTransform: 'none',
};

export const TypographyToolkit: React.FC = () => {
  const { state, saveTypographySystem, deleteTypographySystem, notify } = useWorkspace();
  const [sys, setSys] = useState<TypographySystem>(INITIAL_TYPOGRAPHY);
  const [sampleHeading, setSampleHeading] = useState(
    'Precision typography brings structural clarity to complex interfaces.'
  );
  const [sampleBody, setSampleBody] = useState(
    'Thoughtful typographic scales harmonize headline cadence with readable body measure. Consistent line heights and calibrated letter spacing ensure legibility across desktop and mobile viewports.'
  );

  // Dynamically load selected Google Fonts
  useEffect(() => {
    const fonts = Array.from(new Set([sys.headingFont, sys.bodyFont, sys.monoFont]));
    const families = fonts
      .map((f) => `family=${f.replace(/\s+/g, '+')}:wght@400;500;600;700`)
      .join('&');
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    let link = document.getElementById('formwork-dynamic-gfonts') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = 'formwork-dynamic-gfonts';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.href !== href) {
      link.href = href;
    }
  }, [sys.headingFont, sys.bodyFont, sys.monoFont]);

  const typeScale = useMemo(() => {
    const base = sys.baseSize;
    const r = sys.scaleRatio;
    return [
      { token: 'display', label: 'H1 / Display', px: Math.round(base * Math.pow(r, 4)), role: 'heading' },
      { token: 'h2', label: 'H2 / Section', px: Math.round(base * Math.pow(r, 3)), role: 'heading' },
      { token: 'h3', label: 'H3 / Subsection', px: Math.round(base * Math.pow(r, 2)), role: 'heading' },
      { token: 'h4', label: 'H4 / Card Title', px: Math.round(base * r), role: 'heading' },
      { token: 'body', label: 'Body / Paragraph', px: base, role: 'body' },
      { token: 'label', label: 'Label / UI Control', px: Math.max(12, Math.round(base / r)), role: 'body' },
      { token: 'caption', label: 'Caption / Metadata', px: Math.max(11, Math.round(base / Math.pow(r, 1.4))), role: 'body' },
    ];
  }, [sys.baseSize, sys.scaleRatio]);

  const cssExport = useMemo(() => {
    const gfontsUrl = `https://fonts.googleapis.com/css2?${Array.from(
      new Set([sys.headingFont, sys.bodyFont, sys.monoFont])
    )
      .map((f) => `family=${f.replace(/\s+/g, '+')}:wght@400;500;600;700`)
      .join('&')}&display=swap`;

    return `/* Google Fonts Import */
@import url('${gfontsUrl}');

:root {
  --font-heading: '${sys.headingFont}', system-ui, sans-serif;
  --font-body: '${sys.bodyFont}', system-ui, sans-serif;
  --font-mono: '${sys.monoFont}', monospace;
  --text-base: ${sys.baseSize}px;
  --leading-heading: ${sys.headingLineHeight};
  --leading-body: ${sys.bodyLineHeight};
  --tracking-heading: ${sys.letterSpacing}em;
${typeScale
  .map((step) => `  --text-${step.token}: ${(step.px / 16).toFixed(3)}rem; /* ${step.px}px */`)
  .join('\n')}
}

h1, h2, h3, h4 {
  font-family: var(--font-heading);
  font-weight: ${sys.headingWeight};
  line-height: var(--leading-heading);
  letter-spacing: var(--tracking-heading);
  text-transform: ${sys.textTransform};
}

body, p {
  font-family: var(--font-body);
  font-weight: ${sys.bodyWeight};
  font-size: var(--text-body);
  line-height: var(--leading-body);
}`;
  }, [sys, typeScale]);

  const handleSave = () => {
    const saved: TypographySystem = {
      ...sys,
      id: `type-${Date.now()}`,
      name: sys.name.trim() || `${sys.headingFont} + ${sys.bodyFont}`,
    };
    saveTypographySystem(saved);
    notify(`Saved typography system "${saved.name}"`);
  };

  return (
    <div className="space-y-6">
      {/* Recommended Font Pairings */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Curated Google Font Pairings
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click to apply pairing
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FONT_PAIRINGS.map((pair) => {
            const active = sys.headingFont === pair.heading && sys.bodyFont === pair.body;
            return (
              <button
                key={pair.name}
                type="button"
                onClick={() =>
                  setSys((prev) => ({
                    ...prev,
                    headingFont: pair.heading,
                    bodyFont: pair.body,
                    monoFont: pair.mono,
                  }))
                }
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {pair.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {pair.heading} · {pair.body}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Typography Controls
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              System Name
            </label>
            <input
              type="text"
              value={sys.name}
              onChange={(e) => setSys((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Heading Font
              </label>
              <select
                value={sys.headingFont}
                onChange={(e) => setSys((p) => ({ ...p, headingFont: e.target.value }))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                {GOOGLE_FONT_CATALOG.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Body Font
              </label>
              <select
                value={sys.bodyFont}
                onChange={(e) => setSys((p) => ({ ...p, bodyFont: e.target.value }))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                {GOOGLE_FONT_CATALOG.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Scale Ratio
              </label>
              <select
                value={sys.scaleRatio}
                onChange={(e) => setSys((p) => ({ ...p, scaleRatio: Number(e.target.value) }))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                {SCALE_RATIOS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Base Size</span>
                <span className="font-mono tabular-nums">{sys.baseSize}px</span>
              </div>
              <input
                type="range"
                min={12}
                max={22}
                value={sys.baseSize}
                onChange={(e) => setSys((p) => ({ ...p, baseSize: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Body Leading</span>
                <span className="font-mono tabular-nums">{sys.bodyLineHeight}</span>
              </div>
              <input
                type="range"
                min={1.2}
                max={2.0}
                step={0.05}
                value={sys.bodyLineHeight}
                onChange={(e) => setSys((p) => ({ ...p, bodyLineHeight: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Heading Leading</span>
                <span className="font-mono tabular-nums">{sys.headingLineHeight}</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={1.6}
                step={0.02}
                value={sys.headingLineHeight}
                onChange={(e) => setSys((p) => ({ ...p, headingLineHeight: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Letter Spacing</span>
                <span className="font-mono tabular-nums">{sys.letterSpacing}em</span>
              </div>
              <input
                type="range"
                min={-0.05}
                max={0.15}
                step={0.005}
                value={sys.letterSpacing}
                onChange={(e) => setSys((p) => ({ ...p, letterSpacing: Number(e.target.value) }))}
                className="w-full studio-slider"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Heading Wt</label>
              <select
                value={sys.headingWeight}
                onChange={(e) => setSys((p) => ({ ...p, headingWeight: Number(e.target.value) }))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value={500}>500</option>
                <option value={600}>600</option>
                <option value={700}>700</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Body Wt</label>
              <select
                value={sys.bodyWeight}
                onChange={(e) => setSys((p) => ({ ...p, bodyWeight: Number(e.target.value) }))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value={400}>400</option>
                <option value={500}>500</option>
                <option value={600}>600</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Transform</label>
              <select
                value={sys.textTransform}
                onChange={(e) =>
                  setSys((p) => ({
                    ...p,
                    textTransform: e.target.value as TypographySystem['textTransform'],
                  }))
                }
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="none">None</option>
                <option value="capitalize">Capitalize</option>
                <option value="uppercase">Uppercase</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Typography System</span>
          </button>

          {state.savedTypography.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-500">Saved Systems</div>
              {state.savedTypography.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setSys(item)}
                    className="font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 truncate cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTypographySystem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Specimen & Modular Scale */}
        <div className="xl:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <input
                type="text"
                value={sampleHeading}
                onChange={(e) => setSampleHeading(e.target.value)}
                aria-label="Preview heading text"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={sampleBody}
                onChange={(e) => setSampleBody(e.target.value)}
                aria-label="Preview body text"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            {/* Roles Specimen */}
            <HandoffInspector title={`Typography · ${sys.name}`}>
              <div className={state.preferences.handoffMode ? 'p-5 space-y-4' : 'space-y-4'}>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Live Hierarchy Preview · {sys.headingFont} / {sys.bodyFont}
                </div>
                <h1
                  style={{
                    fontFamily: `"${sys.headingFont}", sans-serif`,
                    fontSize: `${typeScale[0].px}px`,
                    fontWeight: sys.headingWeight,
                    lineHeight: sys.headingLineHeight,
                    letterSpacing: `${sys.letterSpacing}em`,
                    textTransform: sys.textTransform,
                  }}
                  className="text-slate-900 dark:text-slate-100"
                >
                  {sampleHeading}
                </h1>
                <p
                  style={{
                    fontFamily: `"${sys.bodyFont}", sans-serif`,
                    fontSize: `${sys.baseSize}px`,
                    fontWeight: sys.bodyWeight,
                    lineHeight: sys.bodyLineHeight,
                  }}
                  className="text-slate-600 dark:text-slate-300 max-w-2xl"
                >
                  {sampleBody}
                </p>

                <div className="pt-3 flex flex-wrap items-center gap-4 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-[11px] text-slate-400 mb-1">Label Preview</div>
                    <span
                      style={{
                        fontFamily: `"${sys.bodyFont}", sans-serif`,
                        fontSize: `${typeScale[5].px}px`,
                        fontWeight: 600,
                      }}
                      className="text-slate-800 dark:text-slate-200"
                    >
                      Form Field Label
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400 mb-1">Caption Preview</div>
                    <span
                      style={{
                        fontFamily: `"${sys.bodyFont}", sans-serif`,
                        fontSize: `${typeScale[6].px}px`,
                      }}
                      className="text-slate-500 dark:text-slate-400"
                    >
                      Updated 4 minutes ago · Read-only token
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400 mb-1">Button Preview</div>
                    <button
                      type="button"
                      style={{
                        fontFamily: `"${sys.headingFont}", sans-serif`,
                        fontSize: `${Math.max(13, sys.baseSize - 2)}px`,
                        fontWeight: 600,
                      }}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white"
                    >
                      Publish Scale
                    </button>
                  </div>
                </div>
              </div>
            </HandoffInspector>
          </div>

          {/* Complete Modular Scale Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Generated Type Scale
              </h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Ratio {sys.scaleRatio}
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {typeScale.map((step) => (
                <div
                  key={step.token}
                  className="px-5 py-3 flex items-center justify-between gap-4"
                >
                  <div className="w-36 shrink-0">
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {step.label}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {step.px}px · {(step.px / 16).toFixed(3)}rem
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: `"${
                        step.role === 'heading' ? sys.headingFont : sys.bodyFont
                      }", sans-serif`,
                      fontSize: `${Math.min(step.px, 40)}px`,
                      fontWeight: step.role === 'heading' ? sys.headingWeight : sys.bodyWeight,
                      textTransform: step.role === 'heading' ? sys.textTransform : 'none',
                    }}
                    className="flex-1 truncate text-slate-900 dark:text-slate-100"
                  >
                    The quick brown fox jumps over the lazy dog
                  </div>
                </div>
              ))}
            </div>
          </div>

          <CodeBlock
            title="Typography CSS Variables & Rules"
            tabs={[
              {
                id: 'css',
                label: 'CSS Stylesheet',
                code: cssExport,
                filename: 'typography.css',
                mimeType: 'text/css',
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
};
