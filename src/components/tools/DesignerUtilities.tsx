import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, ImagePlus, Pause, Play, RefreshCw } from 'lucide-react';
import {
  cmykToRgb,
  hexToRgb,
  normalizeHex,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
} from '../../utils/colorMath';
import { copyToClipboard, downloadBlob, downloadTextFile } from '../../utils/exporters';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CodeBlock } from '../shared/CodeBlock';

type UtilTab = 'converters' | 'image' | 'svg' | 'favicon-qr' | 'animation' | 'copy-device';

export const DesignerUtilities: React.FC = () => {
  const { notify } = useWorkspace();
  const [activeTab, setActiveTab] = useState<UtilTab>('converters');

  // 1. Converters & Aspect Ratio
  const [convHex, setConvHex] = useState('#2563EB');
  const [rootPx, setRootPx] = useState(16);
  const [pxVal, setPxVal] = useState(24);
  const [parentPx, setParentPx] = useState(16);
  const [arWidth, setArWidth] = useState(1920);
  const [arHeight, setArHeight] = useState(1080);

  // 2. Image Crop / Resize / Compress Studio
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [imgOrigSize, setImgOrigSize] = useState(0);
  const [imgOrigDims, setImgOrigDims] = useState({ w: 0, h: 0 });
  const [resizeW, setResizeW] = useState(800);
  const [resizeH, setResizeH] = useState(600);
  const [cropAspect, setCropAspect] = useState<'free' | '1:1' | '16:9' | '4:3'>('free');
  const [outputFmt, setOutputFmt] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(0.85);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [processedSize, setProcessedSize] = useState(0);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  // 3. SVG Optimizer
  const [rawSvg, setRawSvg] = useState(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120.000" height="120.000" viewBox="0 0 120 120">\n  <!-- Decorative background -->\n  <g id="empty-layer"></g>\n  <rect x="10.00" y="10.00" width="100.00" height="100.00" rx="16" fill="#2563EB" />\n  <circle cx="60.00" cy="60.00" r="24.00" fill="#FFFFFF" />\n</svg>`
  );

  // 4. Favicon & QR Generator
  const [favText, setFavText] = useState('FW');
  const [favBg, setFavBg] = useState('#2563EB');
  const [favFg, setFavFg] = useState('#FFFFFF');
  const [favRadius, setFavRadius] = useState(24);
  const [qrInput, setQrInput] = useState('https://formwork.design');
  const [qrFg, setQrFg] = useState('#0F172A');
  const [qrBg, setQrBg] = useState('#FFFFFF');
  const [qrEcc, setQrEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrSvg, setQrSvg] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  // 5. Keyframe Animation Builder
  const [animName, setAnimName] = useState('floatLift');
  const [animDuration, setAnimDuration] = useState(1.2);
  const [animTiming, setAnimTiming] = useState('cubic-bezier(0.16, 1, 0.3, 1)');
  const [animIter, setAnimIter] = useState<'infinite' | '1' | '2'>('infinite');
  const [animPlaying, setAnimPlaying] = useState(true);
  const [kfFromY, setKfFromY] = useState(14);
  const [kfToY, setKfToY] = useState(0);
  const [kfFromScale, setKfFromScale] = useState(0.92);
  const [kfToScale, setKfToScale] = useState(1);
  const [kfRotate, setKfRotate] = useState(0);

  // 6. Lorem Ipsum & Device Previewer
  const [loremCount, setLoremCount] = useState(3);
  const [loremMode, setLoremMode] = useState<'paragraphs' | 'sentences' | 'ui'>('paragraphs');
  const [deviceWidth, setDeviceWidth] = useState(375);
  const [deviceHeight, setDeviceHeight] = useState(667);

  // Color conversions
  const convRgb = useMemo(() => hexToRgb(convHex), [convHex]);
  const convHsl = useMemo(() => rgbToHsl(convRgb), [convRgb]);
  const convCmyk = useMemo(() => rgbToCmyk(convRgb), [convRgb]);

  // Aspect ratio calculation
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const arGcd = gcd(Math.max(1, arWidth), Math.max(1, arHeight));
  const simplifiedAr = `${Math.round(arWidth / arGcd)}:${Math.round(arHeight / arGcd)}`;

  // Image processing
  const runImageProcess = (img: HTMLImageElement, w: number, h: number, crop: typeof cropAspect, fmt: typeof outputFmt, q: number) => {
    const canvas = document.createElement('canvas');
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (crop !== 'free') {
      const [aw, ah] = crop.split(':').map(Number);
      const targetRatio = aw / ah;
      const srcRatio = img.width / img.height;
      if (srcRatio > targetRatio) {
        sw = Math.round(img.height * targetRatio);
        sx = Math.round((img.width - sw) / 2);
      } else {
        sh = Math.round(img.width / targetRatio);
        sy = Math.round((img.height - sh) / 2);
      }
    }

    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setProcessedSize(blob.size);
        setProcessedUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
      },
      fmt,
      q
    );
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgOrigSize(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        loadedImgRef.current = img;
        setImgSrc(url);
        setImgOrigDims({ w: img.width, h: img.height });
        setResizeW(img.width);
        setResizeH(img.height);
        runImageProcess(img, img.width, img.height, cropAspect, outputFmt, quality);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (loadedImgRef.current) {
      runImageProcess(loadedImgRef.current, resizeW, resizeH, cropAspect, outputFmt, quality);
    }
  }, [resizeW, resizeH, cropAspect, outputFmt, quality]);

  // SVG Optimizer
  const optimizedSvg = useMemo(() => {
    return rawSvg
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\?xml[\s\S]*?\?>/gi, '')
      .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
      .replace(/<g[^>]*>\s*<\/g>/gi, '')
      .replace(/(\d+)\.00+\b/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();
  }, [rawSvg]);

  // QR Code generation
  useEffect(() => {
    const text = qrInput.trim() || 'https://formwork.design';
    if (qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, text, {
        width: 220,
        margin: 2,
        errorCorrectionLevel: qrEcc,
        color: { dark: qrFg, light: qrBg },
      }).catch(() => {});
    }
    QRCode.toString(text, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: qrEcc,
      color: { dark: qrFg, light: qrBg },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => {});
  }, [qrInput, qrFg, qrBg, qrEcc]);

  const downloadFaviconSize = (size: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const r = (favRadius / 100) * (size / 2);
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
    ctx.fillStyle = favBg;
    ctx.fill();
    ctx.fillStyle = favFg;
    ctx.font = `700 ${Math.round(size * 0.44)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(favText.slice(0, 2) || 'FW', size / 2, size / 2 + size * 0.03);
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(`favicon-${size}x${size}.png`, blob);
        notify(`Downloaded favicon-${size}x${size}.png`);
      }
    }, 'image/png');
  };

  const keyframeCss = `@keyframes ${animName} {
  0% {
    opacity: 0.4;
    transform: translateY(${kfFromY}px) scale(${kfFromScale}) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: translateY(${Math.round((kfFromY + kfToY) / 2)}px) scale(${((kfFromScale + kfToScale) / 2).toFixed(2)}) rotate(${Math.round(kfRotate / 2)}deg);
  }
  100% {
    opacity: 1;
    transform: translateY(${kfToY}px) scale(${kfToScale}) rotate(${kfRotate}deg);
  }
}

.animated-element {
  animation: ${animName} ${animDuration}s ${animTiming} ${animIter} alternate;
}`;

  const generatedCopy = useMemo(() => {
    const sentences = [
      'Design systems unify product teams around shared visual tokens and predictable component behavior.',
      'Consistent spacing scales eliminate ad-hoc pixel adjustments across responsive breakpoints.',
      'Accessible color contrast ensures interfaces remain legible under varied lighting conditions.',
      'Modular typographic hierarchies guide user attention from primary headlines to detailed metadata.',
      'Reusable component primitives accelerate delivery while preserving interaction polish.',
    ];
    const uiCopy = [
      'Publish design tokens to production',
      'Review contrast compliance report',
      'Export CSS custom properties',
      'Synchronize workspace preferences',
      'Archive deprecated component variants',
    ];
    if (loremMode === 'ui') {
      return uiCopy.slice(0, Math.min(5, loremCount)).join('\n');
    }
    if (loremMode === 'sentences') {
      return Array.from({ length: loremCount }, (_, i) => sentences[i % sentences.length]).join(' ');
    }
    return Array.from({ length: loremCount }, (_, i) =>
      `${sentences[i % sentences.length]} ${sentences[(i + 1) % sentences.length]} ${sentences[(i + 2) % sentences.length]}`
    ).join('\n\n');
  }, [loremCount, loremMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            { id: 'converters', label: 'Unit, Color & Ratio' },
            { id: 'image', label: 'Image Crop & Compress' },
            { id: 'svg', label: 'SVG Optimizer' },
            { id: 'favicon-qr', label: 'Favicon & QR Code' },
            { id: 'animation', label: 'Keyframe Animation' },
            { id: 'copy-device', label: 'Copy & Device Frame' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'converters' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* HEX / RGB / HSL / CMYK */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold">Color Space Converter</h2>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={convHex}
                onChange={(e) => setConvHex(e.target.value.toUpperCase())}
                className="w-10 h-10 rounded border border-slate-300 cursor-pointer bg-transparent"
              />
              <input
                type="text"
                value={convHex}
                onChange={(e) => {
                  const norm = normalizeHex(e.target.value);
                  if (norm) setConvHex(norm);
                }}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
              />
            </div>
            <div className="space-y-2 text-xs font-mono">
              {[
                { label: 'HEX', val: convHex },
                { label: 'RGB', val: `rgb(${convRgb.r}, ${convRgb.g}, ${convRgb.b})` },
                { label: 'HSL', val: `hsl(${convHsl.h}, ${convHsl.s}%, ${convHsl.l}%)` },
                { label: 'CMYK', val: `cmyk(${convCmyk.c}%, ${convCmyk.m}%, ${convCmyk.y}%, ${convCmyk.k}%)` },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                >
                  <span>{row.val}</span>
                  <button
                    type="button"
                    onClick={() => {
                      copyToClipboard(row.val);
                      notify(`Copied ${row.val}`);
                    }}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setConvHex(rgbToHex(cmykToRgb({ c: 80, m: 45, y: 0, k: 10 })))
              }
              className="text-xs text-blue-600 hover:underline cursor-pointer"
            >
              Load Print Cyan Sample
            </button>
          </div>

          {/* PX / REM / EM Converter */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold">PX ↔ REM ↔ EM Converter</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Root (html) px</label>
                <input
                  type="number"
                  min={8}
                  max={32}
                  value={rootPx}
                  onChange={(e) => setRootPx(Number(e.target.value) || 16)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Parent (em) px</label>
                <input
                  type="number"
                  min={8}
                  max={48}
                  value={parentPx}
                  onChange={(e) => setParentPx(Number(e.target.value) || 16)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Pixels (px)</label>
                <input
                  type="number"
                  value={pxVal}
                  onChange={(e) => setPxVal(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">REM Value</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                    {(pxVal / rootPx).toFixed(4)}rem
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">EM Value</div>
                  <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                    {(pxVal / parentPx).toFixed(4)}em
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Aspect Ratio Calculator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold">Aspect Ratio Calculator</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Width (px)</label>
                <input
                  type="number"
                  min={1}
                  value={arWidth}
                  onChange={(e) => setArWidth(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Height (px)</label>
                <input
                  type="number"
                  min={1}
                  value={arHeight}
                  onChange={(e) => setArHeight(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">Simplified Ratio</span>
              <span className="font-mono text-base font-bold tabular-nums">{simplifiedAr}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '16:9', w: 1920, h: 1080 },
                { label: '4:3', w: 1200, h: 900 },
                { label: '1:1', w: 1080, h: 1080 },
                { label: '9:16', w: 1080, h: 1920 },
                { label: '21:9', w: 2560, h: 1080 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setArWidth(p.w);
                    setArHeight(p.h);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono text-slate-500">
              CSS: aspect-ratio: {arWidth} / {arHeight};
            </div>
          </div>
        </div>
      )}

      {activeTab === 'image' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Image Cropping, Resizing & Compression</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Convert between WebP, JPEG, and PNG with live byte-size comparison.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer">
              <ImagePlus className="w-4 h-4" />
              <span>Upload Image</span>
              <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
            </label>
          </div>

          {!imgSrc ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center text-sm text-slate-500">
              Upload a PNG, JPG, or WebP image to resize, crop, compress, and convert formats.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={16}
                      max={4096}
                      value={resizeW}
                      onChange={(e) => setResizeW(Math.max(16, Number(e.target.value) || 16))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Height (px)</label>
                    <input
                      type="number"
                      min={16}
                      max={4096}
                      value={resizeH}
                      onChange={(e) => setResizeH(Math.max(16, Number(e.target.value) || 16))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Crop Aspect</label>
                    <select
                      value={cropAspect}
                      onChange={(e) => setCropAspect(e.target.value as typeof cropAspect)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="free">Original / Free</option>
                      <option value="1:1">Square (1:1)</option>
                      <option value="16:9">Widescreen (16:9)</option>
                      <option value="4:3">Standard (4:3)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Output Format</label>
                    <select
                      value={outputFmt}
                      onChange={(e) => setOutputFmt(e.target.value as typeof outputFmt)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="image/webp">WebP</option>
                      <option value="image/jpeg">JPEG</option>
                      <option value="image/png">PNG</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-500 mb-1">
                    <span>Quality</span>
                    <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Original</span>
                    <span className="font-mono tabular-nums">
                      {imgOrigDims.w}×{imgOrigDims.h} · {(imgOrigSize / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Processed</span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {resizeW}×{resizeH} · {(processedSize / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>

                {processedUrl && (
                  <a
                    href={processedUrl}
                    download={`processed.${outputFmt.split('/')[1]}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Processed Image</span>
                  </a>
                )}
              </div>

              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-4 flex items-center justify-center">
                {processedUrl && (
                  <img
                    src={processedUrl}
                    alt="Processed preview"
                    className="max-h-80 object-contain rounded"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'svg' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Input SVG Markup</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {rawSvg.length} bytes
              </span>
            </div>
            <textarea
              value={rawSvg}
              onChange={(e) => setRawSvg(e.target.value)}
              rows={11}
              spellCheck={false}
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
            />
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between">
              <div
                className="w-24 h-24 rounded-lg checkerboard-bg border border-slate-200 dark:border-slate-700 flex items-center justify-center p-2 [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: optimizedSvg }}
              />
              <div className="text-right space-y-1">
                <div className="text-xs text-slate-500">Optimized Size</div>
                <div className="text-2xl font-bold font-mono tabular-nums">
                  {optimizedSvg.length} B
                </div>
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  Saved {Math.max(0, rawSvg.length - optimizedSvg.length)} bytes (
                  {rawSvg.length > 0
                    ? Math.round(((rawSvg.length - optimizedSvg.length) / rawSvg.length) * 100)
                    : 0}
                  %)
                </div>
              </div>
            </div>

            <CodeBlock
              title="Optimized SVG Output"
              tabs={[
                {
                  id: 'svg',
                  label: 'SVG',
                  code: optimizedSvg,
                  filename: 'optimized.svg',
                  mimeType: 'image/svg+xml',
                },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'favicon-qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Favicon Generator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold">Favicon Generator</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Initials (1-2)</label>
                <input
                  type="text"
                  maxLength={2}
                  value={favText}
                  onChange={(e) => setFavText(e.target.value.toUpperCase())}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">BG Color</label>
                <input
                  type="color"
                  value={favBg}
                  onChange={(e) => setFavBg(e.target.value.toUpperCase())}
                  className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Text Color</label>
                <input
                  type="color"
                  value={favFg}
                  onChange={(e) => setFavFg(e.target.value.toUpperCase())}
                  className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Radius %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={favRadius}
                  onChange={(e) => setFavRadius(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="flex items-end gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              {[64, 32, 16].map((sz) => (
                <div key={sz} className="flex flex-col items-center gap-1.5">
                  <div
                    style={{
                      width: `${sz}px`,
                      height: `${sz}px`,
                      backgroundColor: favBg,
                      color: favFg,
                      borderRadius: `${(favRadius / 100) * (sz / 2)}px`,
                      fontSize: `${Math.round(sz * 0.44)}px`,
                    }}
                    className="flex items-center justify-center font-bold select-none"
                  >
                    {favText || 'FW'}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">{sz}px</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {[16, 32, 180, 512].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => downloadFaviconSize(sz)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{sz}×{sz} PNG</span>
                </button>
              ))}
            </div>
          </div>

          {/* QR Code Generator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold">QR Code Generator</h2>
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Enter URL or text payload..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Foreground</label>
                <input
                  type="color"
                  value={qrFg}
                  onChange={(e) => setQrFg(e.target.value.toUpperCase())}
                  className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Background</label>
                <input
                  type="color"
                  value={qrBg}
                  onChange={(e) => setQrBg(e.target.value.toUpperCase())}
                  className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Correction</label>
                <select
                  value={qrEcc}
                  onChange={(e) => setQrEcc(e.target.value as typeof qrEcc)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <canvas ref={qrCanvasRef} className="rounded-lg border border-slate-200 dark:border-slate-700" />
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (qrSvg) {
                      downloadTextFile('qrcode.svg', qrSvg, 'image/svg+xml');
                      notify('Downloaded qrcode.svg');
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SVG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    qrCanvasRef.current?.toBlob((blob) => {
                      if (blob) {
                        downloadBlob('qrcode.png', blob);
                        notify('Downloaded qrcode.png');
                      }
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'animation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">CSS Keyframe Animation Builder</h2>
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 font-medium cursor-pointer"
              >
                {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{animPlaying ? 'Pause' : 'Play'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 mb-1">Animation Name</label>
                <input
                  type="text"
                  value={animName}
                  onChange={(e) => setAnimName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') || 'customAnim')}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Iterations</label>
                <select
                  value={animIter}
                  onChange={(e) => setAnimIter(e.target.value as typeof animIter)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="infinite">Infinite</option>
                  <option value="1">1 Time</option>
                  <option value="2">2 Times</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-500 mb-1">Timing Function</label>
              <select
                value={animTiming}
                onChange={(e) => setAnimTiming(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              >
                <option value="cubic-bezier(0.16, 1, 0.3, 1)">Smooth Out (0.16, 1, 0.3, 1)</option>
                <option value="ease-in-out">ease-in-out</option>
                <option value="linear">linear</option>
                <option value="cubic-bezier(0.34, 1.56, 0.64, 1)">Spring Overshoot</option>
              </select>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="flex justify-between text-slate-500 mb-1">
                  <span>Duration</span>
                  <span className="font-mono tabular-nums">{animDuration}s</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={4}
                  step={0.1}
                  value={animDuration}
                  onChange={(e) => setAnimDuration(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500">Start Y: {kfFromY}px</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={kfFromY}
                    onChange={(e) => setKfFromY(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <span className="text-slate-500">End Y: {kfToY}px</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={kfToY}
                    onChange={(e) => setKfToY(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <span className="text-slate-500">Start Scale: {kfFromScale}</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.4}
                    step={0.02}
                    value={kfFromScale}
                    onChange={(e) => setKfFromScale(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <span className="text-slate-500">End Rotate: {kfRotate}°</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={kfRotate}
                    onChange={(e) => setKfRotate(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 flex items-center justify-center min-h-[240px]">
              <style>{keyframeCss}</style>
              <div
                style={{
                  animation: animPlaying
                    ? `${animName} ${animDuration}s ${animTiming} ${animIter} alternate`
                    : 'none',
                }}
                className="w-28 h-28 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-xs font-semibold shadow-lg"
              >
                Animate
              </div>
            </div>

            <CodeBlock
              title="CSS Keyframes"
              tabs={[{ id: 'css', label: 'CSS', code: keyframeCss, filename: 'animations.css', mimeType: 'text/css' }]}
            />
          </div>
        </div>
      )}

      {activeTab === 'copy-device' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lorem & Copy Generator */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Placeholder & UI Copy Generator</h2>
              <button
                type="button"
                onClick={() => {
                  copyToClipboard(generatedCopy);
                  notify('Copied generated copy');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <select
                value={loremMode}
                onChange={(e) => setLoremMode(e.target.value as typeof loremMode)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="paragraphs">Paragraphs</option>
                <option value="sentences">Sentences</option>
                <option value="ui">UI Microcopy</option>
              </select>
              <input
                type="number"
                min={1}
                max={8}
                value={loremCount}
                onChange={(e) => setLoremCount(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <textarea
              readOnly
              rows={9}
              value={generatedCopy}
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
            />
          </div>

          {/* Responsive Device Previewer */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Responsive Device Frame</h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Phone (375×667)', w: 375, h: 667 },
                  { label: 'Tablet (768×540)', w: 768, h: 540 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDeviceWidth(preset.w);
                      setDeviceHeight(preset.h);
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDeviceWidth(deviceHeight);
                    setDeviceHeight(deviceWidth);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Rotate</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-auto flex justify-center">
              <div
                style={{ width: `${Math.min(deviceWidth, 768)}px`, height: `${Math.min(deviceHeight, 460)}px` }}
                className="rounded-2xl border-4 border-slate-800 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex flex-col shrink-0 transition-all"
              >
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono">
                  <span>Device Viewport</span>
                  <span className="tabular-nums">
                    {deviceWidth} × {deviceHeight}
                  </span>
                </div>
                <div className="p-4 space-y-3 overflow-y-auto text-xs">
                  <div className="font-semibold text-sm">Responsive Card Stack</div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    {generatedCopy.split('\n')[0]}
                  </p>
                  <div className={`grid gap-2 ${deviceWidth < 500 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                      Primary Module
                    </div>
                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      Secondary Module
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
