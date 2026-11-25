import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, downloadTextFile } from '../../utils/exporters';
import { useWorkspace } from '../../context/WorkspaceContext';

export interface CodeTab {
  id: string;
  label: string;
  code: string;
  filename: string;
  mimeType?: string;
}

interface CodeBlockProps {
  tabs: CodeTab[];
  title?: string;
  maxHeight?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  tabs,
  title = 'Generated Code',
  maxHeight = '320px',
}) => {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const { notify, registerCssCopyHandler } = useWorkspace();
  const blockId = useId();

  const currentTab = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const tabsRef = useRef(tabs);
  const currentTabRef = useRef(currentTab);
  tabsRef.current = tabs;
  currentTabRef.current = currentTab;

  useEffect(() => {
    const cssCandidate =
      tabsRef.current.find(
        (t) =>
          t.mimeType === 'text/css' ||
          t.filename.endsWith('.css') ||
          t.id === 'css'
      ) ?? null;
    if (!cssCandidate) return;

    return registerCssCopyHandler(
      `codeblock-${blockId}`,
      `${title} (${cssCandidate.label})`,
      () => {
        const cur = currentTabRef.current;
        if (
          cur &&
          (cur.mimeType === 'text/css' || cur.filename.endsWith('.css') || cur.id === 'css')
        ) {
          return cur.code;
        }
        const fallbackCss = tabsRef.current.find(
          (t) => t.mimeType === 'text/css' || t.filename.endsWith('.css') || t.id === 'css'
        );
        return fallbackCss?.code ?? '';
      },
      1
    );
  }, [blockId, registerCssCopyHandler, title]);

  if (!currentTab) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(currentTab.code);
    if (ok) {
      setCopied(true);
      notify(`Copied ${currentTab.label} to clipboard`);
      setTimeout(() => setCopied(false), 1600);
    } else {
      notify('Unable to copy to clipboard', 'error');
    }
  };

  const handleDownload = () => {
    downloadTextFile(currentTab.filename, currentTab.code, currentTab.mimeType ?? 'text/plain');
    notify(`Downloaded ${currentTab.filename}`);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {title}
          </span>
          {tabs.length > 1 && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveId(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    currentTab.id === tab.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>
      <pre
        style={{ maxHeight }}
        className="p-4 overflow-auto text-xs leading-relaxed font-mono text-slate-800 dark:text-slate-200 bg-slate-50/50 dark:bg-slate-950/60"
      >
        <code>{currentTab.code}</code>
      </pre>
    </div>
  );
};
