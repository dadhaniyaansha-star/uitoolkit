import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Monitor, Smartphone, Tablet } from 'lucide-react';
import { downloadTextFile } from '../../utils/exporters';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CodeBlock } from '../shared/CodeBlock';

const PLAYGROUND_PRESETS = [
  {
    name: 'Pricing Card',
    html: `<article class="pricing-card">
  <div class="tier">Pro Team</div>
  <div class="price">$39<span>/month</span></div>
  <p class="desc">Complete design token synchronization and multi-brand theming.</p>
  <ul class="features">
    <li>Unlimited palettes & systems</li>
    <li>W3C JSON & CSS variable export</li>
    <li>WCAG contrast automation</li>
  </ul>
  <button type="button" class="cta">Start Workspace</button>
</article>`,
    css: `body {
  margin: 0;
  padding: 32px;
  font-family: system-ui, -apple-system, sans-serif;
  background: #f8fafc;
  display: flex;
  justify-content: center;
}
.pricing-card {
  width: 100%;
  max-width: 340px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
}
.tier { font-size: 13px; font-weight: 600; color: #2563eb; }
.price { font-size: 36px; font-weight: 700; color: #0f172a; margin-top: 8px; }
.price span { font-size: 14px; font-weight: 400; color: #64748b; }
.desc { font-size: 14px; line-height: 1.5; color: #475569; margin: 12px 0 18px; }
.features { list-style: none; padding: 0; margin: 0 0 20px; display: grid; gap: 8px; font-size: 13px; color: #334155; }
.cta {
  width: 100%;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: #2563eb;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}`,
  },
  {
    name: 'Auth Card',
    html: `<form class="auth-card">
  <h2>Sign in to Studio</h2>
  <label>Email Address<input type="email" placeholder="alex@company.com" /></label>
  <label>Password<input type="password" placeholder="••••••••" /></label>
  <button type="submit">Continue</button>
</form>`,
    css: `body {
  margin: 0;
  padding: 32px;
  font-family: system-ui, sans-serif;
  background: #f1f5f9;
  display: flex;
  justify-content: center;
}
.auth-card {
  width: 100%;
  max-width: 340px;
  background: #ffffff;
  padding: 24px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  display: grid;
  gap: 14px;
}
h2 { margin: 0 0 4px; font-size: 18px; color: #0f172a; }
label { display: grid; gap: 6px; font-size: 12px; font-weight: 600; color: #334155; }
input { padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
button { padding: 10px; border: none; border-radius: 8px; background: #0f172a; color: #fff; font-weight: 600; cursor: pointer; }`,
  },
];

function cssRuleToTailwind(cssInput: string): string[] {
  const suggestions: string[] = [];
  const lines = cssInput.toLowerCase().split(';');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.includes('display: flex')) suggestions.push('flex');
    if (line.includes('display: grid')) suggestions.push('grid');
    if (line.includes('justify-content: center')) suggestions.push('justify-center');
    if (line.includes('justify-content: space-between')) suggestions.push('justify-between');
    if (line.includes('align-items: center')) suggestions.push('items-center');
    if (line.includes('flex-direction: column')) suggestions.push('flex-col');
    if (line.includes('font-weight: 600')) suggestions.push('font-semibold');
    if (line.includes('font-weight: 700')) suggestions.push('font-bold');
    if (line.includes('border-radius: 8px')) suggestions.push('rounded-lg');
    if (line.includes('border-radius: 12px')) suggestions.push('rounded-xl');
    if (line.includes('border-radius: 9999px')) suggestions.push('rounded-full');
    if (line.includes('padding: 16px')) suggestions.push('p-4');
    if (line.includes('padding: 24px')) suggestions.push('p-6');
    if (line.includes('gap: 12px')) suggestions.push('gap-3');
    if (line.includes('gap: 16px')) suggestions.push('gap-4');
    if (line.includes('width: 100%')) suggestions.push('w-full');
    if (line.includes('cursor: pointer')) suggestions.push('cursor-pointer');
  }
  return Array.from(new Set(suggestions));
}

export const CodePlayground: React.FC = () => {
  const { activeDesignSystem, notify, registerCssCopyHandler } = useWorkspace();
  const [htmlCode, setHtmlCode] = useState(PLAYGROUND_PRESETS[0].html);
  const [cssCode, setCssCode] = useState(PLAYGROUND_PRESETS[0].css);
  const cssCodeRef = useRef(cssCode);
  cssCodeRef.current = cssCode;

  useEffect(() => {
    return registerCssCopyHandler(
      'code-playground-editor',
      'Playground CSS Stylesheet',
      () => cssCodeRef.current,
      2
    );
  }, [registerCssCopyHandler]);

  const [previewWidth, setPreviewWidth] = useState<'100%' | '768px' | '375px'>('100%');
  const [cssConverterInput, setCssConverterInput] = useState(
    'display: flex;\nalign-items: center;\njustify-content: space-between;\npadding: 16px;\nborder-radius: 12px;\nfont-weight: 600;\ngap: 12px;'
  );

  const combinedDocument = useMemo(
    () => `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>${cssCode}</style>
</head>
<body>${htmlCode}</body>
</html>`,
    [htmlCode, cssCode]
  );

  const tailwindClasses = useMemo(
    () => cssRuleToTailwind(cssConverterInput),
    [cssConverterInput]
  );

  const activeCssVars = useMemo(
    () => `:root {
  --color-primary: ${activeDesignSystem.colors.primary};
  --color-secondary: ${activeDesignSystem.colors.secondary};
  --color-accent: ${activeDesignSystem.colors.accent};
  --color-surface: ${activeDesignSystem.colors.surface};
  --color-text: ${activeDesignSystem.colors.text};
  --radius-md: ${activeDesignSystem.radius.md}px;
  --font-heading: "${activeDesignSystem.typography.headingFont}", sans-serif;
  --font-body: "${activeDesignSystem.typography.bodyFont}", sans-serif;
}`,
    [activeDesignSystem]
  );

  const handleDownloadHtml = () => {
    downloadTextFile('component-preview.html', combinedDocument, 'text/html');
    notify('Downloaded component-preview.html');
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Templates:
          </span>
          {PLAYGROUND_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => {
                setHtmlCode(preset.html);
                setCssCode(preset.css);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setPreviewWidth('375px')}
              aria-label="Mobile preview"
              className={`p-1.5 rounded cursor-pointer ${
                previewWidth === '375px' ? 'bg-white dark:bg-slate-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewWidth('768px')}
              aria-label="Tablet preview"
              className={`p-1.5 rounded cursor-pointer ${
                previewWidth === '768px' ? 'bg-white dark:bg-slate-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewWidth('100%')}
              aria-label="Desktop preview"
              className={`p-1.5 rounded cursor-pointer ${
                previewWidth === '100%' ? 'bg-white dark:bg-slate-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download HTML</span>
          </button>
        </div>
      </div>

      {/* Split Editor & Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50">
              HTML Markup
            </div>
            <textarea
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              spellCheck={false}
              rows={9}
              className="w-full p-4 font-mono text-xs bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none resize-y"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50">
              CSS Stylesheet
            </div>
            <textarea
              value={cssCode}
              onChange={(e) => setCssCode(e.target.value)}
              spellCheck={false}
              rows={11}
              className="w-full p-4 font-mono text-xs bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none resize-y"
            />
          </div>
        </div>

        <div className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-4 flex flex-col">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
            <span>Live Sandboxed Preview</span>
            <span className="font-mono tabular-nums">{previewWidth}</span>
          </div>
          <div className="flex-1 flex justify-center overflow-auto">
            <iframe
              title="Live HTML CSS Preview"
              sandbox="allow-scripts"
              srcDoc={combinedDocument}
              style={{ width: previewWidth }}
              className="min-h-[460px] h-full bg-white rounded-lg border border-slate-200 dark:border-slate-700 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Tailwind Class Suggester & Active CSS Variables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            CSS to Tailwind Class Suggester
          </h3>
          <textarea
            value={cssConverterInput}
            onChange={(e) => setCssConverterInput(e.target.value)}
            rows={5}
            spellCheck={false}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
          />
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-blue-700 dark:text-blue-300">
            {tailwindClasses.length > 0
              ? `className="${tailwindClasses.join(' ')}"`
              : 'Enter standard CSS declarations above to map Tailwind utility classes.'}
          </div>
        </div>

        <CodeBlock
          title={`Active System CSS Variables (${activeDesignSystem.name})`}
          tabs={[
            {
              id: 'vars',
              label: 'CSS Variables',
              code: activeCssVars,
              filename: 'tokens.css',
              mimeType: 'text/css',
            },
          ]}
        />
      </div>
    </div>
  );
};
