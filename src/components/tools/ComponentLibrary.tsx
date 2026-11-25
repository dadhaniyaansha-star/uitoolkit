import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Plus,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { CodeBlock } from '../shared/CodeBlock';
import { HandoffInspector } from '../shared/HandoffInspector';

type ComponentId =
  | 'buttons'
  | 'inputs'
  | 'search'
  | 'selection'
  | 'switches'
  | 'dropdowns'
  | 'navigation'
  | 'cards'
  | 'badges'
  | 'tabs'
  | 'modals'
  | 'tooltips'
  | 'progress'
  | 'sliders'
  | 'tables'
  | 'alerts'
  | 'avatars'
  | 'pagination'
  | 'accordions'
  | 'loaders';

interface ComponentSpec {
  id: ComponentId;
  name: string;
  category: string;
}

const COMPONENTS: ComponentSpec[] = [
  { id: 'buttons', name: 'Buttons & Icon Buttons', category: 'Actions' },
  { id: 'inputs', name: 'Input Fields & Textareas', category: 'Forms' },
  { id: 'search', name: 'Search Bars', category: 'Forms' },
  { id: 'selection', name: 'Checkboxes & Radios', category: 'Forms' },
  { id: 'switches', name: 'Toggle Switches', category: 'Forms' },
  { id: 'dropdowns', name: 'Dropdowns & Select Menus', category: 'Forms' },
  { id: 'navigation', name: 'Navigation Bars & Sidebars', category: 'Navigation' },
  { id: 'cards', name: 'Cards & Info Panels', category: 'Layout' },
  { id: 'badges', name: 'Badges & Status Indicators', category: 'Feedback' },
  { id: 'tabs', name: 'Tabs & Segmented Controls', category: 'Navigation' },
  { id: 'modals', name: 'Modals & Dialogs', category: 'Overlays' },
  { id: 'tooltips', name: 'Tooltips & Popovers', category: 'Overlays' },
  { id: 'progress', name: 'Progress Bars', category: 'Feedback' },
  { id: 'sliders', name: 'Sliders & Range Controls', category: 'Forms' },
  { id: 'tables', name: 'Tables & Data Grids', category: 'Data' },
  { id: 'alerts', name: 'Alerts & Toast Messages', category: 'Feedback' },
  { id: 'avatars', name: 'Avatars & Profiles', category: 'Data' },
  { id: 'pagination', name: 'Pagination & Breadcrumbs', category: 'Navigation' },
  { id: 'accordions', name: 'Accordions & Expandables', category: 'Layout' },
  { id: 'loaders', name: 'Loaders & Skeletons', category: 'Feedback' },
];

export const ComponentLibrary: React.FC = () => {
  const [activeId, setActiveId] = useState<ComponentId>('buttons');
  const [filterText, setFilterText] = useState('');

  // Shared Customization Props
  const [accentColor, setAccentColor] = useState('#2563EB');
  const [radius, setRadius] = useState(8);
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [variant, setVariant] = useState<'solid' | 'outline' | 'subtle'>('solid');
  const [previewDark, setPreviewDark] = useState(false);

  // Interactive Component States
  const [inputValue, setInputValue] = useState('design-system@acme.io');
  const [textareaValue, setTextareaValue] = useState('Consistent visual tokens across web and mobile.');
  const [searchValue, setSearchValue] = useState('');
  const [checkedItems, setCheckedItems] = useState<string[]>(['tokens', 'wcag']);
  const [radioValue, setRadioValue] = useState('production');
  const [toggleOn, setToggleOn] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownChoice, setDropdownChoice] = useState('Plus Jakarta Sans');
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [progressVal, setProgressVal] = useState(68);
  const [sliderVal, setSliderVal] = useState(44);
  const [currentPage, setCurrentPage] = useState(2);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);
  const [toastVisible, setToastVisible] = useState(true);

  const sizePad =
    size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-5 py-3 text-base' : 'px-4 py-2 text-sm';

  const filteredList = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return COMPONENTS;
    return COMPONENTS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
  }, [filterText]);

  const activeSpec = COMPONENTS.find((c) => c.id === activeId) ?? COMPONENTS[0];

  const codeSnippets = useMemo(() => {
    const cssBase = `:root {
  --accent: ${accentColor};
  --radius: ${radius}px;
}`;
    switch (activeId) {
      case 'buttons':
        return {
          html: `<div class="btn-group">
  <button type="button" class="ui-btn ui-btn--${variant}">Primary Action</button>
  <button type="button" class="ui-btn-icon" aria-label="Add item">+</button>
</div>`,
          css: `${cssBase}
.ui-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: ${size === 'sm' ? '6px 12px' : size === 'lg' ? '12px 20px' : '8px 16px'};
  border-radius: var(--radius);
  font-weight: 600;
  cursor: pointer;
  background: ${variant === 'solid' ? accentColor : 'transparent'};
  color: ${variant === 'solid' ? '#ffffff' : accentColor};
  border: 1px solid ${accentColor};
}`,
          react: `export function ActionButtons() {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        style={{ backgroundColor: '${variant === 'solid' ? accentColor : 'transparent'}', borderRadius: '${radius}px', borderColor: '${accentColor}' }}
        className="${sizePad} font-semibold border transition-opacity hover:opacity-90 ${variant === 'solid' ? 'text-white' : ''}"
      >
        Primary Action
      </button>
    </div>
  );
}`,
        };
      case 'inputs':
        return {
          html: `<div class="field-group">
  <label for="email-input" class="field-label">Work Email</label>
  <input id="email-input" type="email" class="field-input" value="${inputValue}" />
  <label for="notes-input" class="field-label">Design Notes</label>
  <textarea id="notes-input" rows="3" class="field-input">${textareaValue}</textarea>
</div>`,
          css: `${cssBase}
.field-group { display: flex; flex-direction: column; gap: 8px; max-width: 380px; }
.field-label { font-size: 13px; font-weight: 600; color: #334155; }
.field-input {
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: var(--radius);
  font-size: 14px;
}
.field-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px ${accentColor}33;
}`,
          react: `export function FormField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-700">Work Email</span>
      <input
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ borderRadius: '${radius}px' }}
        className="w-full px-3 py-2 border border-slate-300 text-sm focus:outline-none focus:ring-2"
      />
    </label>
  );
}`,
        };
      case 'switches':
        return {
          html: `<button type="button" role="switch" aria-checked="${toggleOn}" class="ui-switch ${toggleOn ? 'is-on' : ''}">
  <span class="ui-switch-thumb"></span>
</button>`,
          css: `${cssBase}
.ui-switch {
  width: 44px;
  height: 24px;
  padding: 2px;
  border-radius: 9999px;
  border: none;
  background: #cbd5e1;
  cursor: pointer;
  transition: background 150ms ease;
}
.ui-switch.is-on { background: var(--accent); }
.ui-switch-thumb {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  background: #ffffff;
  transform: translateX(${toggleOn ? '20px' : '0'});
  transition: transform 150ms ease;
}`,
          react: `export function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{ backgroundColor: checked ? '${accentColor}' : '#cbd5e1' }}
      className="w-11 h-6 p-0.5 rounded-full transition-colors cursor-pointer"
    >
      <span className={\`block w-5 h-5 rounded-full bg-white transition-transform \${checked ? 'translate-x-5' : 'translate-x-0'}\`} />
    </button>
  );
}`,
        };
      default:
        return {
          html: `<div class="ui-component ui-component--${activeId}" style="--accent: ${accentColor}; --radius: ${radius}px;">
  <!-- ${activeSpec.name} markup -->
  <div class="ui-surface">Interactive ${activeSpec.name}</div>
</div>`,
          css: `${cssBase}
.ui-component {
  font-family: system-ui, sans-serif;
  border-radius: var(--radius);
  border: 1px solid #e2e8f0;
  padding: 16px;
}
.ui-component .accent {
  color: var(--accent);
}`,
          react: `export function ${activeSpec.id.charAt(0).toUpperCase() + activeSpec.id.slice(1)}Component() {
  return (
    <div
      style={{ borderRadius: '${radius}px', borderColor: '${accentColor}' }}
      className="p-4 border bg-white text-slate-900"
    >
      ${activeSpec.name}
    </div>
  );
}`,
        };
    }
  }, [activeId, activeSpec.id, activeSpec.name, accentColor, radius, size, sizePad, variant, inputValue, textareaValue, toggleOn]);

  const renderPreview = () => {
    switch (activeId) {
      case 'buttons':
        return (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              style={{
                backgroundColor:
                  variant === 'solid'
                    ? accentColor
                    : variant === 'subtle'
                    ? `${accentColor}1A`
                    : 'transparent',
                color: variant === 'solid' ? '#FFFFFF' : accentColor,
                border: `1px solid ${variant === 'subtle' ? 'transparent' : accentColor}`,
                borderRadius: `${radius}px`,
              }}
              className={`${sizePad} font-semibold transition-opacity hover:opacity-90 cursor-pointer`}
            >
              Primary Action
            </button>
            <button
              type="button"
              style={{
                borderRadius: `${radius}px`,
                borderColor: accentColor,
                color: accentColor,
              }}
              className="p-2.5 border hover:opacity-80 cursor-pointer"
              aria-label="Add item"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              style={{ borderRadius: `${radius}px` }}
              className={`${sizePad} border border-slate-300 dark:border-slate-700 font-medium cursor-pointer`}
            >
              Secondary
            </button>
          </div>
        );

      case 'inputs':
        return (
          <div className="w-full max-w-sm space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Work Email</label>
              <input
                type="email"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                style={{ borderRadius: `${radius}px`, outlineColor: accentColor }}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Description</label>
              <textarea
                rows={3}
                value={textareaValue}
                onChange={(e) => setTextareaValue(e.target.value)}
                style={{ borderRadius: `${radius}px`, outlineColor: accentColor }}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>
        );

      case 'search':
        return (
          <div className="w-full max-w-md space-y-2">
            <div
              style={{ borderRadius: `${radius}px` }}
              className="flex items-center gap-2.5 px-3.5 py-2.5 border border-slate-300 dark:border-slate-700"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search components, tokens, or palettes..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => setSearchValue('')}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        );

      case 'selection':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-md">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold">Checkboxes</div>
              {[
                { id: 'tokens', label: 'Export CSS tokens' },
                { id: 'wcag', label: 'Enforce WCAG AA' },
                { id: 'minify', label: 'Minify output' },
              ].map((item) => {
                const checked = checkedItems.includes(item.id);
                return (
                  <label key={item.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedItems((prev) =>
                          checked ? prev.filter((i) => i !== item.id) : [...prev, item.id]
                        )
                      }
                      style={{ accentColor }}
                      className="w-4 h-4 rounded"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
            <div className="space-y-2.5">
              <div className="text-xs font-semibold">Radio Group</div>
              {[
                { id: 'production', label: 'Production Build' },
                { id: 'staging', label: 'Staging Preview' },
                { id: 'draft', label: 'Local Draft' },
              ].map((item) => (
                <label key={item.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="env"
                    checked={radioValue === item.id}
                    onChange={() => setRadioValue(item.id)}
                    style={{ accentColor }}
                    className="w-4 h-4"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        );

      case 'switches':
        return (
          <div className="flex items-center gap-4">
            <button
              type="button"
              role="switch"
              aria-checked={toggleOn}
              onClick={() => setToggleOn((v) => !v)}
              style={{ backgroundColor: toggleOn ? accentColor : '#94A3B8' }}
              className="w-12 h-6 p-0.5 rounded-full transition-colors cursor-pointer"
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  toggleOn ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-sm font-medium">
              {toggleOn ? 'Autosave Enabled' : 'Autosave Paused'}
            </span>
          </div>
        );

      case 'dropdowns':
        return (
          <div className="relative w-64">
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              style={{ borderRadius: `${radius}px` }}
              className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 flex items-center justify-between text-sm cursor-pointer"
            >
              <span>{dropdownChoice}</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
            {dropdownOpen && (
              <div
                style={{ borderRadius: `${radius}px` }}
                className="mt-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg overflow-hidden"
              >
                {['Plus Jakarta Sans', 'DM Sans', 'Outfit', 'Manrope'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setDropdownChoice(opt);
                      setDropdownOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span>{opt}</span>
                    {dropdownChoice === opt && <Check className="w-3.5 h-3.5" style={{ color: accentColor }} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case 'navigation':
        return (
          <div className="w-full space-y-4">
            <nav
              style={{ borderRadius: `${radius}px` }}
              className="px-4 py-3 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4"
            >
              <span className="font-bold text-sm">Studio</span>
              <div className="flex items-center gap-5 text-xs font-medium opacity-80">
                <span className="cursor-pointer hover:opacity-100">Overview</span>
                <span className="cursor-pointer hover:opacity-100">Tokens</span>
                <span className="cursor-pointer hover:opacity-100">Exports</span>
              </div>
              <button
                type="button"
                style={{ backgroundColor: accentColor, borderRadius: `${radius}px` }}
                className="px-3 py-1.5 text-xs font-medium text-white"
              >
                Publish
              </button>
            </nav>
            <div
              style={{ borderRadius: `${radius}px` }}
              className="w-56 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1 text-xs"
            >
              {['Dashboard', 'Color Palette', 'Settings'].map((item, i) => (
                <div
                  key={item}
                  style={i === 0 ? { backgroundColor: `${accentColor}18`, color: accentColor } : undefined}
                  className="px-3 py-2 rounded-md font-medium flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'cards':
        return (
          <div
            style={{ borderRadius: `${radius}px` }}
            className="w-full max-w-sm border border-slate-200 dark:border-slate-700 p-5 space-y-3"
          >
            <div className="text-xs opacity-60">Design System · Updated Today</div>
            <h4 className="text-base font-semibold">Enterprise Component Tokens</h4>
            <p className="text-sm opacity-75 leading-relaxed">
              Synchronized semantic tokens across buttons, inputs, tables, and responsive grids.
            </p>
            <div className="pt-2 flex items-center justify-between border-t border-slate-200 dark:border-slate-700">
              <span className="text-xs font-mono tabular-nums opacity-70">24 variables</span>
              <button
                type="button"
                style={{ color: accentColor }}
                className="text-xs font-semibold cursor-pointer"
              >
                Inspect tokens
              </button>
            </div>
          </div>
        );

      case 'badges':
        return (
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <span
              style={{ backgroundColor: `${accentColor}1A`, color: accentColor, borderRadius: `${radius}px` }}
              className="px-2.5 py-1 inline-flex items-center gap-1.5"
            >
              <Info className="w-3.5 h-3.5" />
              In Review
            </span>
            <span
              style={{ borderRadius: `${radius}px` }}
              className="px-2.5 py-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified
            </span>
            <span
              style={{ borderRadius: `${radius}px` }}
              className="px-2.5 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Pending Update
            </span>
          </div>
        );

      case 'tabs':
        return (
          <div className="w-full max-w-md space-y-3">
            <div
              style={{ borderRadius: `${radius}px` }}
              className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-800"
            >
              {['Design', 'Tokens', 'Code'].map((tab, idx) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTabIdx(idx)}
                  style={{
                    borderRadius: `${Math.max(2, radius - 2)}px`,
                    backgroundColor: activeTabIdx === idx ? accentColor : 'transparent',
                    color: activeTabIdx === idx ? '#FFFFFF' : undefined,
                  }}
                  className="px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="text-sm opacity-80">
              Active Panel: <strong>{['Design Canvas', 'Semantic Tokens', 'CSS / TSX Output'][activeTabIdx]}</strong>
            </div>
          </div>
        );

      case 'modals':
        return (
          <div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              style={{ backgroundColor: accentColor, borderRadius: `${radius}px` }}
              className={`${sizePad} text-white font-semibold cursor-pointer`}
            >
              Open Confirmation Dialog
            </button>
            {modalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
                <div
                  style={{ borderRadius: `${radius}px` }}
                  className="w-full max-w-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 p-5 shadow-2xl space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-semibold">Publish Design System?</h4>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    This will update all exported CSS variables and JSON token manifests.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      style={{ backgroundColor: accentColor }}
                      className="px-3 py-1.5 rounded-md text-white text-xs font-medium cursor-pointer"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'tooltips':
        return (
          <div className="relative inline-flex items-center gap-4">
            <div className="group relative">
              <button
                type="button"
                style={{ borderRadius: `${radius}px` }}
                className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Hover for Tooltip
              </button>
              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded bg-slate-900 text-white text-[11px] whitespace-nowrap shadow-lg">
                WCAG AA Verified (7.4:1)
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPopoverOpen((p) => !p)}
                style={{ backgroundColor: accentColor, borderRadius: `${radius}px` }}
                className="px-3.5 py-2 text-white text-xs font-medium cursor-pointer"
              >
                Toggle Popover
              </button>
              {popoverOpen && (
                <div
                  style={{ borderRadius: `${radius}px` }}
                  className="absolute top-full left-0 mt-2 w-56 p-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl text-xs z-20"
                >
                  <div className="font-semibold mb-1">Token Properties</div>
                  <p className="text-slate-500 dark:text-slate-400">
                    Click outside or toggle button to dismiss this interactive popover.
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 'progress':
        return (
          <div className="w-full max-w-md space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span>Token Migration</span>
                <span className="font-mono tabular-nums">{progressVal}%</span>
              </div>
              <div
                style={{ borderRadius: `${radius}px` }}
                className="h-2.5 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  style={{ width: `${progressVal}%`, backgroundColor: accentColor }}
                  className="h-full transition-all"
                />
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={progressVal}
              onChange={(e) => setProgressVal(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>
        );

      case 'sliders':
        return (
          <div className="w-full max-w-sm space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span>Spacing Multiplier</span>
              <span className="font-mono tabular-nums">{sliderVal}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderVal}
              onChange={(e) => setSliderVal(Number(e.target.value))}
              style={{ accentColor }}
              className="w-full studio-slider"
            />
          </div>
        );

      case 'tables':
        return (
          <div
            style={{ borderRadius: `${radius}px` }}
            className="w-full overflow-x-auto border border-slate-200 dark:border-slate-700"
          >
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Token</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {[
                  { token: '--color-primary', role: 'Primary CTA', val: accentColor },
                  { token: '--radius-md', role: 'Surface Corner', val: `${radius}px` },
                  { token: '--space-4', role: 'Base Padding', val: '16px' },
                ].map((row) => (
                  <tr key={row.token} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono">{row.token}</td>
                    <td className="px-4 py-2.5">{row.role}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-right">{row.val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'alerts':
        return (
          <div className="w-full max-w-md space-y-3">
            <div
              style={{ borderRadius: `${radius}px`, borderColor: `${accentColor}50`, backgroundColor: `${accentColor}12` }}
              className="p-3.5 border flex items-start gap-2.5 text-xs"
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
              <div>
                <div className="font-semibold">System Synchronized</div>
                <p className="opacity-80 mt-0.5">All local design tokens are up to date.</p>
              </div>
            </div>
            {toastVisible ? (
              <div
                style={{ borderRadius: `${radius}px` }}
                className="p-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-md flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <Bell className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  <span>CSS stylesheet copied to clipboard</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToastVisible(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setToastVisible(true)}
                className="text-xs font-medium underline cursor-pointer"
              >
                Show Toast Again
              </button>
            )}
          </div>
        );

      case 'avatars':
        return (
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-3">
              <div
                style={{ backgroundColor: accentColor }}
                className="w-10 h-10 rounded-full text-white flex items-center justify-center text-sm font-semibold"
              >
                AD
              </div>
              <div>
                <div className="text-sm font-semibold">Ansha Dadhaniya</div>
                <div className="text-xs opacity-65">Principal Product Designer</div>
              </div>
            </div>
            <div className="flex -space-x-2">
              {['SK', 'MR', 'JL'].map((init, i) => (
                <div
                  key={init}
                  className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-700 text-white text-xs font-medium flex items-center justify-center"
                  style={{ opacity: 1 - i * 0.12 }}
                >
                  {init}
                </div>
              ))}
              <div className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-800 text-xs font-medium flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        );

      case 'pagination':
        return (
          <div className="space-y-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
              <span className="opacity-60">Workspace</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-40" />
              <span className="opacity-60">Components</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-40" />
              <span className="font-semibold" style={{ color: accentColor }}>
                Navigation
              </span>
            </nav>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{ borderRadius: `${radius}px` }}
                className="p-2 border border-slate-300 dark:border-slate-700 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {[1, 2, 3, 4].map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  style={{
                    borderRadius: `${radius}px`,
                    backgroundColor: currentPage === page ? accentColor : 'transparent',
                    color: currentPage === page ? '#FFFFFF' : undefined,
                  }}
                  className="w-8 h-8 text-xs font-medium tabular-nums border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(4, p + 1))}
                style={{ borderRadius: `${radius}px` }}
                className="p-2 border border-slate-300 dark:border-slate-700 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );

      case 'accordions':
        return (
          <div
            style={{ borderRadius: `${radius}px` }}
            className="w-full max-w-md border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700 overflow-hidden"
          >
            {[
              { q: 'How are design tokens structured?', a: 'Tokens follow the W3C Design Token format and export cleanly to CSS variables.' },
              { q: 'Are components accessible by default?', a: 'Yes, all interactive primitives support keyboard focus and ARIA attributes.' },
            ].map((item, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(isOpen ? null : idx)}
                    className="w-full px-4 py-3 text-left text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3 text-xs opacity-75 leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'loaders':
        return (
          <div className="w-full max-w-md space-y-5">
            <div className="flex items-center gap-4">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accentColor }} />
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: accentColor }} />
                <span className="w-2 h-2 rounded-full animate-bounce [animation-delay:120ms]" style={{ backgroundColor: accentColor }} />
                <span className="w-2 h-2 rounded-full animate-bounce [animation-delay:240ms]" style={{ backgroundColor: accentColor }} />
              </div>
              <span className="text-xs font-medium">Loading workspace...</span>
            </div>
            <div className="space-y-2.5 animate-pulse">
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Component Directory Sidebar */}
      <div className="lg:col-span-4 xl:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter 20 components..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>

        <div className="space-y-0.5 max-h-[600px] overflow-y-auto pr-1">
          {filteredList.map((comp) => (
            <button
              key={comp.id}
              type="button"
              onClick={() => setActiveId(comp.id)}
              className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                activeId === comp.id
                  ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="truncate">{comp.name}</span>
              <span className="text-[10px] opacity-60 shrink-0 ml-2">{comp.category}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Playground & Export */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-6">
        {/* Controls Bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {activeSpec.name}
            </h2>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Category: {activeSpec.category}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <span className="text-slate-500">Accent</span>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent"
              />
            </label>

            <label className="inline-flex items-center gap-1.5">
              <span className="text-slate-500">Radius</span>
              <input
                type="number"
                min={0}
                max={24}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value) || 0)}
                className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums"
              />
            </label>

            <select
              value={size}
              onChange={(e) => setSize(e.target.value as typeof size)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="sm">Size: Small</option>
              <option value="md">Size: Medium</option>
              <option value="lg">Size: Large</option>
            </select>

            <select
              value={variant}
              onChange={(e) => setVariant(e.target.value as typeof variant)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="solid">Variant: Solid</option>
              <option value="outline">Variant: Outline</option>
              <option value="subtle">Variant: Subtle</option>
            </select>

            <button
              type="button"
              onClick={() => setPreviewDark((d) => !d)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {previewDark ? 'Dark Canvas' : 'Light Canvas'}
            </button>
          </div>
        </div>

        {/* Live Stage */}
        <HandoffInspector title={activeSpec.name}>
          <div
            className={`rounded-xl border border-slate-200 dark:border-slate-800 min-h-[260px] p-8 flex items-center justify-center transition-colors ${
              previewDark ? 'bg-slate-950 text-slate-100 dark' : 'bg-white text-slate-900'
            }`}
          >
            {renderPreview()}
          </div>
        </HandoffInspector>

        {/* Export Code */}
        <CodeBlock
          title={`${activeSpec.name} Code`}
          tabs={[
            { id: 'react', label: 'React TSX', code: codeSnippets.react, filename: `${activeSpec.id}.tsx`, mimeType: 'text/typescript' },
            { id: 'html', label: 'HTML', code: codeSnippets.html, filename: `${activeSpec.id}.html`, mimeType: 'text/html' },
            { id: 'css', label: 'CSS', code: codeSnippets.css, filename: `${activeSpec.id}.css`, mimeType: 'text/css' },
          ]}
        />
      </div>
    </div>
  );
};
