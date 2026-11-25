export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface RGBA extends RGB {
  a: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface HSV {
  h: number;
  s: number;
  v: number;
}

export interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

export type HarmonyType =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'tetradic'
  | 'monochromatic'
  | 'split-complementary';

export type ColorBlindnessType =
  | 'normal'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia';

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(input: string): string | null {
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toUpperCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): RGB {
  const clean = normalizeHex(hex) ?? '#2563EB';
  const num = parseInt(clean.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hNorm = (((h % 360) + 360) % 360) / 360;
  const sNorm = clamp(s, 0, 100) / 100;
  const lNorm = clamp(l, 0, 100) / 100;

  if (sNorm === 0) {
    const val = Math.round(lNorm * 255);
    return { r: val, g: val, b: val };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm;
  const p = 2 * lNorm - q;
  return {
    r: Math.round(hue2rgb(p, q, hNorm + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hNorm) * 255),
    b: Math.round(hue2rgb(p, q, hNorm - 1 / 3) * 255),
  };
}

export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

export function hsvToRgb({ h, s, v }: HSV): RGB {
  const hNorm = (((h % 360) + 360) % 360) / 60;
  const sNorm = clamp(s, 0, 100) / 100;
  const vNorm = clamp(v, 0, 100) / 100;
  const i = Math.floor(hNorm);
  const f = hNorm - i;
  const p = vNorm * (1 - sNorm);
  const q = vNorm * (1 - f * sNorm);
  const t = vNorm * (1 - (1 - f) * sNorm);

  let r = 0;
  let g = 0;
  let b = 0;
  switch (i % 6) {
    case 0:
      r = vNorm; g = t; b = p;
      break;
    case 1:
      r = q; g = vNorm; b = p;
      break;
    case 2:
      r = p; g = vNorm; b = t;
      break;
    case 3:
      r = p; g = q; b = vNorm;
      break;
    case 4:
      r = t; g = p; b = vNorm;
      break;
    case 5:
      r = vNorm; g = p; b = q;
      break;
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

export function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const k = 1 - Math.max(rNorm, gNorm, bNorm);
  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  return {
    c: Math.round(((1 - rNorm - k) / (1 - k)) * 100),
    m: Math.round(((1 - gNorm - k) / (1 - k)) * 100),
    y: Math.round(((1 - bNorm - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function cmykToRgb({ c, m, y, k }: CMYK): RGB {
  const cN = clamp(c, 0, 100) / 100;
  const mN = clamp(m, 0, 100) / 100;
  const yN = clamp(y, 0, 100) / 100;
  const kN = clamp(k, 0, 100) / 100;
  return {
    r: Math.round(255 * (1 - cN) * (1 - kN)),
    g: Math.round(255 * (1 - mN) * (1 - kN)),
    b: Math.round(255 * (1 - yN) * (1 - kN)),
  };
}

export function getRelativeLuminance({ r, g, b }: RGB): number {
  const transform = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hexToRgb(hex1));
  const l2 = getRelativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getWCAGCompliance(ratio: number) {
  return {
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
  };
}

export function suggestAccessibleForeground(bgHex: string, preferredFgHex: string): string {
  if (getContrastRatio(bgHex, preferredFgHex) >= 4.5) {
    return preferredFgHex;
  }
  const hsl = rgbToHsl(hexToRgb(preferredFgHex));
  const bgLum = getRelativeLuminance(hexToRgb(bgHex));
  const step = bgLum > 0.5 ? -3 : 3;
  let l = hsl.l;
  for (let i = 0; i < 34; i++) {
    l = clamp(l + step, 0, 100);
    const candidate = rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l }));
    if (getContrastRatio(bgHex, candidate) >= 4.6) {
      return candidate;
    }
  }
  return bgLum > 0.5 ? '#0F172A' : '#FFFFFF';
}

export function generateHarmony(hex: string, type: HarmonyType): string[] {
  const hsl = rgbToHsl(hexToRgb(hex));
  const shift = (deg: number, sDelta = 0, lDelta = 0) =>
    rgbToHex(
      hslToRgb({
        h: (hsl.h + deg + 360) % 360,
        s: clamp(hsl.s + sDelta, 8, 96),
        l: clamp(hsl.l + lDelta, 12, 90),
      })
    );

  switch (type) {
    case 'complementary':
      return [hex, shift(180)];
    case 'analogous':
      return [shift(-30), hex, shift(30)];
    case 'triadic':
      return [hex, shift(120), shift(240)];
    case 'tetradic':
      return [hex, shift(90), shift(180), shift(270)];
    case 'split-complementary':
      return [hex, shift(150), shift(210)];
    case 'monochromatic':
      return [
        shift(0, -10, 28),
        shift(0, -5, 14),
        hex,
        shift(0, 5, -14),
        shift(0, 8, -28),
      ];
  }
}

export function generateColorScale(hex: string, count: 5 | 7 | 9 | 11): string[] {
  const hsl = rgbToHsl(hexToRgb(hex));
  const minL = 95;
  const maxL = 12;
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const l = Math.round(minL + (maxL - minL) * t);
    const s = clamp(Math.round(hsl.s * (0.85 + 0.15 * Math.sin(t * Math.PI))), 8, 98);
    result.push(rgbToHex(hslToRgb({ h: hsl.h, s, l })));
  }
  return result;
}

export function simulateColorBlindness(hex: string, type: ColorBlindnessType): string {
  if (type === 'normal') return hex;
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const toSrgb = (c: number) => {
    const v = clamp(c, 0, 1);
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  };

  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);

  let sr = lr;
  let sg = lg;
  let sb = lb;

  switch (type) {
    case 'protanopia':
      sr = 0.56667 * lr + 0.43333 * lg + 0.0 * lb;
      sg = 0.55833 * lr + 0.44167 * lg + 0.0 * lb;
      sb = 0.0 * lr + 0.24167 * lg + 0.75833 * lb;
      break;
    case 'deuteranopia':
      sr = 0.625 * lr + 0.375 * lg + 0.0 * lb;
      sg = 0.7 * lr + 0.3 * lg + 0.0 * lb;
      sb = 0.0 * lr + 0.3 * lg + 0.7 * lb;
      break;
    case 'tritanopia':
      sr = 0.95 * lr + 0.05 * lg + 0.0 * lb;
      sg = 0.0 * lr + 0.43333 * lg + 0.56667 * lb;
      sb = 0.0 * lr + 0.475 * lg + 0.525 * lb;
      break;
    case 'achromatopsia': {
      const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
      sr = lum;
      sg = lum;
      sb = lum;
      break;
    }
  }

  return rgbToHex({ r: toSrgb(sr), g: toSrgb(sg), b: toSrgb(sb) });
}

export function generateRandomProfessionalPalette(count = 5): string[] {
  const baseHue = Math.floor(Math.random() * 360);
  const schemes = [
    [0, 18, 195, 215, 35],
    [0, 30, 150, 210, 240],
    [0, 140, 180, 220, 45],
    [0, 10, 20, 190, 205],
  ];
  const offsets = schemes[Math.floor(Math.random() * schemes.length)];
  const palette: string[] = [];

  for (let i = 0; i < count; i++) {
    const h = (baseHue + offsets[i % offsets.length] + i * 7) % 360;
    const isNeutralSlot = i === count - 1;
    const isLightSlot = i === count - 2;
    const s = isNeutralSlot ? 12 + Math.floor(Math.random() * 14) : 52 + Math.floor(Math.random() * 32);
    const l = isNeutralSlot
      ? 16 + Math.floor(Math.random() * 12)
      : isLightSlot
      ? 84 + Math.floor(Math.random() * 10)
      : 38 + Math.floor(Math.random() * 24);
    palette.push(rgbToHex(hslToRgb({ h, s, l })));
  }
  return palette;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function extractColorsFromImageData(data: Uint8ClampedArray, maxColors = 6): string[] {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  const stride = Math.max(4, Math.floor(data.length / (4 * 4500)) * 4);

  for (let i = 0; i < data.length; i += stride) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  }

  const sorted = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .map((entry) => ({
      r: Math.round(entry.r / entry.count),
      g: Math.round(entry.g / entry.count),
      b: Math.round(entry.b / entry.count),
    }));

  const distinct: RGB[] = [];
  for (const c of sorted) {
    const tooClose = distinct.some(
      (d) => Math.hypot(d.r - c.r, d.g - c.g, d.b - c.b) < 42
    );
    if (!tooClose) {
      distinct.push(c);
    }
    if (distinct.length >= maxColors) break;
  }

  if (distinct.length === 0) {
    return ['#2563EB', '#0F172A', '#64748B', '#F8FAFC'];
  }
  return distinct.map(rgbToHex);
}

export const SMART_HARMONY_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const;

export type SmartHarmonyStep = (typeof SMART_HARMONY_STEPS)[number];
export type SmartHarmonyContrastTarget = 'AA' | 'AAA';
export type SmartHarmonyIntent =
  | 'balanced'
  | 'vibrant'
  | 'editorial'
  | 'enterprise'
  | 'organic';

export interface SmartHarmonyShadeSpec {
  step: number;
  role: string;
  hue: number;
  saturation: number;
  lightness: number;
}

export interface SmartHarmonyShade {
  step: SmartHarmonyStep;
  role: string;
  hex: string;
  hsl: HSL;
  textColor: string;
  textContrast: number;
  wcagLevel: 'AAA' | 'AA';
  contrastVsWhite: number;
  contrastVsDark: number;
  adjustedForContrast: boolean;
}

export interface SmartHarmonyResponse {
  paletteName: string;
  undertone: string;
  theorySummary: string;
  hueShiftStrategy: string;
  baseColor: string;
  baseHsl: HSL;
  contrastTarget: SmartHarmonyContrastTarget;
  intent: SmartHarmonyIntent;
  shades: SmartHarmonyShade[];
}

const DEFAULT_STEP_LIGHTNESS: Record<SmartHarmonyStep, [number, number, number]> = {
  50: [97, 94, 99],
  100: [93, 88, 96],
  200: [86, 79, 91],
  300: [76, 68, 83],
  400: [64, 55, 72],
  500: [52, 42, 62],
  600: [43, 34, 52],
  700: [35, 26, 43],
  800: [27, 19, 34],
  900: [19, 12, 25],
  950: [11, 6, 16],
};

const DEFAULT_STEP_ROLES: Record<SmartHarmonyStep, string> = {
  50: 'Canvas Tint',
  100: 'Subtle Surface',
  200: 'Soft Container',
  300: 'Border & Divider',
  400: 'Muted Accent',
  500: 'Primary Base',
  600: 'Hover State',
  700: 'Active / Pressed',
  800: 'Deep Surface',
  900: 'High-Contrast Ink',
  950: 'Deepest Ink',
};

function pickBestAccessibleInk(
  bgHex: string,
  candidates: string[],
  minRatio: number
): { textColor: string; textContrast: number } {
  let bestColor = candidates[0] ?? '#09090B';
  let bestRatio = getContrastRatio(bgHex, bestColor);

  // Prefer the first harmonious candidate that meets minRatio; otherwise pick highest overall
  for (const candidate of candidates) {
    const ratio = getContrastRatio(bgHex, candidate);
    if (ratio >= minRatio) {
      return { textColor: candidate, textContrast: ratio };
    }
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestColor = candidate;
    }
  }
  return { textColor: bestColor, textContrast: bestRatio };
}

export function calibrateSmartHarmonyShades(
  specs: SmartHarmonyShadeSpec[],
  baseColor: string,
  contrastTarget: SmartHarmonyContrastTarget
): SmartHarmonyShade[] {
  const minRatio = contrastTarget === 'AAA' ? 7.0 : 4.5;
  const baseHsl = rgbToHsl(hexToRgb(baseColor));

  const specByStep = new Map<number, SmartHarmonyShadeSpec>();
  for (const item of specs) {
    specByStep.set(Number(item.step), item);
  }

  // First pass: clamp HSL smoothly across the 11-step progression
  const preliminary = SMART_HARMONY_STEPS.map((step, index) => {
    const raw = specByStep.get(step) ?? specs[index];
    const [targetL, minL, maxL] = DEFAULT_STEP_LIGHTNESS[step];

    const rawHue =
      raw && Number.isFinite(raw.hue) ? ((Math.round(raw.hue) % 360) + 360) % 360 : baseHsl.h;
    const rawSat =
      raw && Number.isFinite(raw.saturation)
        ? clamp(Math.round(raw.saturation), 6, 98)
        : clamp(baseHsl.s, 10, 94);
    const rawLight =
      raw && Number.isFinite(raw.lightness)
        ? clamp(Math.round(raw.lightness), minL, maxL)
        : targetL;

    return {
      step,
      role: raw?.role?.trim() ? raw.role.trim().slice(0, 32) : DEFAULT_STEP_ROLES[step],
      hsl: { h: rawHue, s: rawSat, l: rawLight },
    };
  });

  // Enforce strict descending lightness progression so 50 -> 950 never inverts
  for (let i = 1; i < preliminary.length; i++) {
    const prevL = preliminary[i - 1].hsl.l;
    if (preliminary[i].hsl.l >= prevL - 3) {
      const [, minL] = DEFAULT_STEP_LIGHTNESS[preliminary[i].step];
      preliminary[i].hsl.l = clamp(prevL - 5, minL, prevL - 2);
    }
  }

  // Build harmonious dark & light ink anchors from the generated endpoints
  const deepestHex = rgbToHex(hslToRgb(preliminary[preliminary.length - 1].hsl));
  const lightestHex = rgbToHex(hslToRgb(preliminary[0].hsl));
  const inkCandidates = [
    deepestHex,
    '#0F172A',
    '#09090B',
    lightestHex,
    '#FFFFFF',
  ];

  // Second pass: verify and calibrate every shade for guaranteed WCAG contrast
  return preliminary.map((item) => {
    let { h, s, l } = item.hsl;
    let hex = rgbToHex(hslToRgb({ h, s, l }));
    let adjustedForContrast = false;

    let ink = pickBestAccessibleInk(hex, inkCandidates, minRatio);

    if (ink.textContrast < minRatio) {
      // Deterministically nudge lightness away from the mid-luminance dead zone
      const lum = getRelativeLuminance(hexToRgb(hex));
      const direction = lum >= 0.18 ? 1 : -1;
      let bestCandidateHex = hex;
      let bestCandidateHsl = { h, s, l };
      let bestCandidateInk = ink;

      for (let delta = 1; delta <= 45; delta++) {
        const nextL = clamp(l + direction * delta, 3, 98);
        const candHex = rgbToHex(hslToRgb({ h, s, l: nextL }));
        const candInk = pickBestAccessibleInk(candHex, inkCandidates, minRatio);
        if (candInk.textContrast >= minRatio) {
          bestCandidateHex = candHex;
          bestCandidateHsl = { h, s, l: nextL };
          bestCandidateInk = candInk;
          adjustedForContrast = true;
          break;
        }
        if (candInk.textContrast > bestCandidateInk.textContrast) {
          bestCandidateHex = candHex;
          bestCandidateHsl = { h, s, l: nextL };
          bestCandidateInk = candInk;
        }
      }

      // If pushing toward one direction didn't cross minRatio, try opposite direction
      if (bestCandidateInk.textContrast < minRatio) {
        for (let delta = 1; delta <= 60; delta++) {
          const nextL = clamp(l - direction * delta, 3, 98);
          const candHex = rgbToHex(hslToRgb({ h, s, l: nextL }));
          const candInk = pickBestAccessibleInk(candHex, inkCandidates, minRatio);
          if (candInk.textContrast >= minRatio) {
            bestCandidateHex = candHex;
            bestCandidateHsl = { h, s, l: nextL };
            bestCandidateInk = candInk;
            adjustedForContrast = true;
            break;
          }
        }
      }

      hex = bestCandidateHex;
      h = bestCandidateHsl.h;
      s = bestCandidateHsl.s;
      l = bestCandidateHsl.l;
      ink = bestCandidateInk;
    }

    const contrastVsWhite = getContrastRatio(hex, '#FFFFFF');
    const contrastVsDark = getContrastRatio(hex, '#0F172A');

    return {
      step: item.step,
      role: item.role,
      hex,
      hsl: { h, s, l },
      textColor: ink.textColor,
      textContrast: ink.textContrast,
      wcagLevel: ink.textContrast >= 7.0 ? 'AAA' : 'AA',
      contrastVsWhite,
      contrastVsDark,
      adjustedForContrast,
    };
  });
}

