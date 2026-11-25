import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BarChart2,
  Bell,
  Bookmark,
  Box,
  Briefcase,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  Code2,
  Compass,
  Copy,
  Cpu,
  CreditCard,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode,
  FileText,
  Filter,
  Flag,
  Folder,
  Globe,
  Grid,
  Hash,
  Heart,
  Home,
  Image as ImageIcon,
  Inbox,
  Info,
  Key,
  Layers,
  Layout,
  Link,
  List,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  MessageSquare,
  Mic,
  Minimize2,
  Monitor,
  Moon,
  MoreHorizontal,
  MousePointer,
  Music,
  Package,
  Palette,
  Paperclip,
  Pause,
  Percent,
  Phone,
  PieChart,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Tag,
  Terminal,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Users,
  Video,
  Volume2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { copyToClipboard, downloadBlob, downloadTextFile } from '../../utils/exporters';

interface IconEntry {
  name: string;
  category: string;
  Component: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; className?: string }>;
}

const ICON_LIBRARY: IconEntry[] = [
  { name: 'Home', category: 'Interface', Component: Home },
  { name: 'Search', category: 'Interface', Component: Search },
  { name: 'Settings', category: 'Interface', Component: Settings },
  { name: 'Sliders', category: 'Interface', Component: Sliders },
  { name: 'Menu', category: 'Interface', Component: Menu },
  { name: 'MoreHorizontal', category: 'Interface', Component: MoreHorizontal },
  { name: 'Plus', category: 'Interface', Component: Plus },
  { name: 'X', category: 'Interface', Component: X },
  { name: 'Check', category: 'Interface', Component: Check },
  { name: 'Filter', category: 'Interface', Component: Filter },
  { name: 'Eye', category: 'Interface', Component: Eye },
  { name: 'EyeOff', category: 'Interface', Component: EyeOff },
  { name: 'Maximize2', category: 'Interface', Component: Maximize2 },
  { name: 'Minimize2', category: 'Interface', Component: Minimize2 },
  { name: 'ExternalLink', category: 'Interface', Component: ExternalLink },
  { name: 'RefreshCw', category: 'Interface', Component: RefreshCw },
  { name: 'Trash2', category: 'Interface', Component: Trash2 },
  { name: 'Edit3', category: 'Interface', Component: Edit3 },
  { name: 'Copy', category: 'Interface', Component: Copy },
  { name: 'Bookmark', category: 'Interface', Component: Bookmark },
  { name: 'Star', category: 'Interface', Component: Star },
  { name: 'Heart', category: 'Interface', Component: Heart },
  { name: 'Flag', category: 'Interface', Component: Flag },

  { name: 'ArrowUp', category: 'Arrows', Component: ArrowUp },
  { name: 'ArrowDown', category: 'Arrows', Component: ArrowDown },
  { name: 'ArrowLeft', category: 'Arrows', Component: ArrowLeft },
  { name: 'ArrowRight', category: 'Arrows', Component: ArrowRight },
  { name: 'ChevronUp', category: 'Arrows', Component: ChevronUp },
  { name: 'ChevronDown', category: 'Arrows', Component: ChevronDown },
  { name: 'ChevronLeft', category: 'Arrows', Component: ChevronLeft },
  { name: 'ChevronRight', category: 'Arrows', Component: ChevronRight },

  { name: 'Palette', category: 'Design', Component: Palette },
  { name: 'Layers', category: 'Design', Component: Layers },
  { name: 'Layout', category: 'Design', Component: Layout },
  { name: 'Grid', category: 'Design', Component: Grid },
  { name: 'MousePointer', category: 'Design', Component: MousePointer },
  { name: 'Sparkles', category: 'Design', Component: Sparkles },
  { name: 'Box', category: 'Design', Component: Box },
  { name: 'Sun', category: 'Design', Component: Sun },
  { name: 'Moon', category: 'Design', Component: Moon },
  { name: 'Compass', category: 'Design', Component: Compass },

  { name: 'Code2', category: 'Development', Component: Code2 },
  { name: 'Terminal', category: 'Development', Component: Terminal },
  { name: 'Database', category: 'Development', Component: Database },
  { name: 'Cpu', category: 'Development', Component: Cpu },
  { name: 'Cloud', category: 'Development', Component: Cloud },
  { name: 'Globe', category: 'Development', Component: Globe },
  { name: 'Key', category: 'Development', Component: Key },
  { name: 'Lock', category: 'Development', Component: Lock },
  { name: 'Shield', category: 'Development', Component: Shield },
  { name: 'Zap', category: 'Development', Component: Zap },

  { name: 'FileText', category: 'Files', Component: FileText },
  { name: 'FileCode', category: 'Files', Component: FileCode },
  { name: 'Folder', category: 'Files', Component: Folder },
  { name: 'Archive', category: 'Files', Component: Archive },
  { name: 'Download', category: 'Files', Component: Download },
  { name: 'Upload', category: 'Files', Component: Upload },
  { name: 'Paperclip', category: 'Files', Component: Paperclip },
  { name: 'Link', category: 'Files', Component: Link },

  { name: 'Mail', category: 'Communication', Component: Mail },
  { name: 'Inbox', category: 'Communication', Component: Inbox },
  { name: 'Send', category: 'Communication', Component: Send },
  { name: 'MessageSquare', category: 'Communication', Component: MessageSquare },
  { name: 'Bell', category: 'Communication', Component: Bell },
  { name: 'Phone', category: 'Communication', Component: Phone },
  { name: 'Share2', category: 'Communication', Component: Share2 },
  { name: 'Users', category: 'Communication', Component: Users },
  { name: 'User', category: 'Communication', Component: User },
  { name: 'ThumbsUp', category: 'Communication', Component: ThumbsUp },

  { name: 'Image', category: 'Media', Component: ImageIcon },
  { name: 'Camera', category: 'Media', Component: Camera },
  { name: 'Video', category: 'Media', Component: Video },
  { name: 'Music', category: 'Media', Component: Music },
  { name: 'Mic', category: 'Media', Component: Mic },
  { name: 'Play', category: 'Media', Component: Play },
  { name: 'Pause', category: 'Media', Component: Pause },
  { name: 'Volume2', category: 'Media', Component: Volume2 },

  { name: 'ShoppingBag', category: 'Commerce', Component: ShoppingBag },
  { name: 'ShoppingCart', category: 'Commerce', Component: ShoppingCart },
  { name: 'CreditCard', category: 'Commerce', Component: CreditCard },
  { name: 'Package', category: 'Commerce', Component: Package },
  { name: 'Tag', category: 'Commerce', Component: Tag },
  { name: 'Percent', category: 'Commerce', Component: Percent },
  { name: 'Briefcase', category: 'Commerce', Component: Briefcase },
  { name: 'Award', category: 'Commerce', Component: Award },

  { name: 'BarChart2', category: 'Data', Component: BarChart2 },
  { name: 'PieChart', category: 'Data', Component: PieChart },
  { name: 'TrendingUp', category: 'Data', Component: TrendingUp },
  { name: 'Activity', category: 'Data', Component: Activity },
  { name: 'List', category: 'Data', Component: List },
  { name: 'Hash', category: 'Data', Component: Hash },

  { name: 'CheckCircle2', category: 'System', Component: CheckCircle2 },
  { name: 'AlertCircle', category: 'System', Component: AlertCircle },
  { name: 'AlertTriangle', category: 'System', Component: AlertTriangle },
  { name: 'Info', category: 'System', Component: Info },
  { name: 'Clock', category: 'System', Component: Clock },
  { name: 'Calendar', category: 'System', Component: Calendar },
  { name: 'MapPin', category: 'System', Component: MapPin },
  { name: 'Monitor', category: 'System', Component: Monitor },
  { name: 'Smartphone', category: 'System', Component: Smartphone },
  { name: 'Wifi', category: 'System', Component: Wifi },
  { name: 'Printer', category: 'System', Component: Printer },
];

export const IconStudio: React.FC = () => {
  const { state, toggleFavoriteIcon, addCustomIcon, deleteCustomIcon, notify } = useWorkspace();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedName, setSelectedName] = useState('Layers');
  const [selectedCustomId, setSelectedCustomId] = useState<string | null>(null);
  const [iconColor, setIconColor] = useState('#2563EB');
  const [iconSize, setIconSize] = useState(40);
  const [strokeWidth, setStrokeWidth] = useState(1.75);
  const [previewBg, setPreviewBg] = useState<'light' | 'dark' | 'accent' | 'checker'>('light');

  const previewSvgWrapperRef = useRef<HTMLDivElement>(null);

  const categories = [
    'All',
    'Favorites',
    'Custom',
    'Interface',
    'Arrows',
    'Design',
    'Development',
    'Files',
    'Communication',
    'Media',
    'Commerce',
    'Data',
    'System',
  ];

  const filteredIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ICON_LIBRARY.filter((item) => {
      if (category === 'Favorites' && !state.favoriteIcons.includes(item.name)) return false;
      if (category === 'Custom') return false;
      if (category !== 'All' && category !== 'Favorites' && item.category !== category) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, category, state.favoriteIcons]);

  const activeLibraryIcon =
    ICON_LIBRARY.find((i) => i.name === selectedName) ?? ICON_LIBRARY[0];
  const activeCustomIcon = state.customIcons.find((c) => c.id === selectedCustomId) ?? null;

  const extractSvgMarkup = (): string => {
    if (activeCustomIcon) {
      return activeCustomIcon.svgContent;
    }
    const el = previewSvgWrapperRef.current?.querySelector('svg');
    if (!el) return '';
    const clone = el.cloneNode(true) as SVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(iconSize));
    clone.setAttribute('height', String(iconSize));
    clone.setAttribute('stroke', iconColor);
    clone.setAttribute('stroke-width', String(strokeWidth));
    return clone.outerHTML;
  };

  const handleCopySvg = async () => {
    const svg = extractSvgMarkup();
    if (!svg) return;
    await copyToClipboard(svg);
    notify('Copied SVG markup to clipboard');
  };

  const handleDownloadSvg = () => {
    const svg = extractSvgMarkup();
    if (!svg) return;
    const filename = `${(activeCustomIcon ? activeCustomIcon.name : activeLibraryIcon.name).toLowerCase()}.svg`;
    downloadTextFile(filename, svg, 'image/svg+xml');
    notify(`Downloaded ${filename}`);
  };

  const handleDownloadPng = () => {
    const svg = extractSvgMarkup();
    if (!svg) return;
    const exportScale = 4;
    const px = iconSize * exportScale;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = px;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, px, px);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            const filename = `${(activeCustomIcon ? activeCustomIcon.name : activeLibraryIcon.name).toLowerCase()}-${px}px.png`;
            downloadBlob(filename, pngBlob);
            notify(`Exported ${filename}`);
          }
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleUploadCustomSvg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!text.includes('<svg')) {
        notify('Invalid SVG file', 'error');
        return;
      }
      // Strip script tags for safety
      const sanitized = text.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').trim();
      const id = `svg-${Date.now()}`;
      addCustomIcon({
        id,
        name: file.name.replace(/\.svg$/i, ''),
        svgContent: sanitized,
        createdAt: new Date().toISOString(),
      });
      setSelectedCustomId(id);
      notify(`Uploaded custom icon "${file.name}"`);
    } catch {
      notify('Unable to read SVG file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const isFav = !activeCustomIcon && state.favoriteIcons.includes(activeLibraryIcon.name);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Library Browser */}
        <div className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 100+ vector icons..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Custom SVG</span>
              <input
                type="file"
                accept=".svg,image/svg+xml"
                onChange={handleUploadCustomSvg}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
                {cat === 'Custom' && ` (${state.customIcons.length})`}
              </button>
            ))}
          </div>

          {category === 'Custom' ? (
            state.customIcons.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                No custom SVG icons uploaded yet. Use "Upload Custom SVG" above to add your own.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {state.customIcons.map((ci) => (
                  <div
                    key={ci.id}
                    className={`relative p-3 rounded-lg border flex flex-col items-center gap-2 cursor-pointer ${
                      selectedCustomId === ci.id
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                    onClick={() => setSelectedCustomId(ci.id)}
                  >
                    <div
                      className="w-7 h-7 flex items-center justify-center [&>svg]:w-6 [&>svg]:h-6"
                      dangerouslySetInnerHTML={{ __html: ci.svgContent }}
                    />
                    <span className="text-[11px] truncate w-full text-center text-slate-600 dark:text-slate-400">
                      {ci.name}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomIcon(ci.id);
                        if (selectedCustomId === ci.id) setSelectedCustomId(null);
                      }}
                      aria-label={`Delete ${ci.name}`}
                      className="absolute top-1 right-1 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredIcons.map(({ name, Component }) => {
                const isSelected = !selectedCustomId && selectedName === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setSelectedCustomId(null);
                      setSelectedName(name);
                    }}
                    className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Component size={20} strokeWidth={1.75} />
                    <span className="text-[10px] truncate w-full text-center opacity-80">
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Inspector & Export */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 sticky top-20">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeCustomIcon ? activeCustomIcon.name : activeLibraryIcon.name}
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeCustomIcon ? 'Custom SVG' : activeLibraryIcon.category}
              </div>
            </div>
            {!activeCustomIcon && (
              <button
                type="button"
                onClick={() => toggleFavoriteIcon(activeLibraryIcon.name)}
                aria-label="Toggle favorite icon"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
              </button>
            )}
          </div>

          <div
            ref={previewSvgWrapperRef}
            className={`h-44 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center ${
              previewBg === 'dark'
                ? 'bg-slate-950'
                : previewBg === 'accent'
                ? 'bg-blue-600'
                : previewBg === 'checker'
                ? 'checkerboard-bg'
                : 'bg-slate-50'
            }`}
          >
            {activeCustomIcon ? (
              <div
                style={{ width: `${iconSize}px`, height: `${iconSize}px`, color: iconColor }}
                className="[&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: activeCustomIcon.svgContent }}
              />
            ) : (
              <activeLibraryIcon.Component
                size={iconSize}
                strokeWidth={strokeWidth}
                color={iconColor}
              />
            )}
          </div>

          {/* Background Preview Mode */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['light', 'dark', 'accent', 'checker'] as const).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setPreviewBg(bg)}
                className={`flex-1 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                  previewBg === bg
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                    : 'text-slate-500'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-600 dark:text-slate-400">Icon Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={iconColor}
                  onChange={(e) => setIconColor(e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={iconColor}
                  onChange={(e) => setIconColor(e.target.value)}
                  className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-500 mb-1">
                <span>Size</span>
                <span className="font-mono tabular-nums">{iconSize}px</span>
              </div>
              <input
                type="range"
                min={16}
                max={96}
                step={2}
                value={iconSize}
                onChange={(e) => setIconSize(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            {!activeCustomIcon && (
              <div>
                <div className="flex justify-between text-slate-500 mb-1">
                  <span>Stroke Width</span>
                  <span className="font-mono tabular-nums">{strokeWidth}</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={3}
                  step={0.25}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy SVG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
