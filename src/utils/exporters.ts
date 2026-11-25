import { DesignSystem, SavedPalette } from '../types/toolkit';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(filename, blob);
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportPaletteFormat(
  palette: SavedPalette,
  format: 'css' | 'json' | 'tailwind' | 'scss' | 'svg'
): string {
  const slug = palette.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'palette';

  switch (format) {
    case 'css':
      return `:root {\n${palette.colors
        .map((c, i) => `  --color-${slug}-${i + 1}: ${c};`)
        .join('\n')}\n}`;
    case 'scss':
      return palette.colors
        .map((c, i) => `$${slug}-${i + 1}: ${c};`)
        .join('\n');
    case 'tailwind':
      return `@theme {\n${palette.colors
        .map((c, i) => `  --color-${slug}-${(i + 1) * 100}: ${c};`)
        .join('\n')}\n}`;
    case 'json':
      return JSON.stringify(
        {
          name: palette.name,
          colors: palette.colors.reduce<Record<string, string>>((acc, c, i) => {
            acc[`step-${i + 1}`] = c;
            return acc;
          }, {}),
        },
        null,
        2
      );
    case 'svg': {
      const width = palette.colors.length * 120;
      const rects = palette.colors
        .map(
          (c, i) =>
            `  <rect x="${i * 120}" y="0" width="120" height="140" fill="${c}" />\n  <text x="${
              i * 120 + 12
            }" y="162" font-family="monospace" font-size="12" fill="#334155">${c}</text>`
        )
        .join('\n');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="180" viewBox="0 0 ${width} 180">\n  <rect width="${width}" height="180" fill="#ffffff" />\n${rects}\n</svg>`;
    }
  }
}

export function exportDesignSystemTokens(
  system: DesignSystem,
  format: 'css' | 'json' | 'tailwind'
): string {
  if (format === 'json') {
    return JSON.stringify(
      {
        name: system.name,
        color: Object.fromEntries(
          Object.entries(system.colors).map(([k, v]) => [k, { $value: v, $type: 'color' }])
        ),
        typography: {
          headingFont: { $value: system.typography.headingFont, $type: 'fontFamily' },
          bodyFont: { $value: system.typography.bodyFont, $type: 'fontFamily' },
          monoFont: { $value: system.typography.monoFont, $type: 'fontFamily' },
          baseSize: { $value: `${system.typography.baseSize}px`, $type: 'dimension' },
          scaleRatio: { $value: system.typography.scaleRatio, $type: 'number' },
        },
        spacing: Object.fromEntries(
          system.spacing.scale.map((val, idx) => [`space-${idx + 1}`, { $value: `${val}px`, $type: 'dimension' }])
        ),
        radius: Object.fromEntries(
          Object.entries(system.radius).map(([k, v]) => [k, { $value: `${v}px`, $type: 'dimension' }])
        ),
        shadow: Object.fromEntries(
          Object.entries(system.shadows).map(([k, v]) => [k, { $value: v, $type: 'shadow' }])
        ),
        breakpoint: Object.fromEntries(
          Object.entries(system.breakpoints).map(([k, v]) => [k, { $value: `${v}px`, $type: 'dimension' }])
        ),
      },
      null,
      2
    );
  }

  if (format === 'tailwind') {
    return `@theme {\n${Object.entries(system.colors)
      .map(([k, v]) => `  --color-${k}: ${v};`)
      .join('\n')}\n  --font-display: "${system.typography.headingFont}", sans-serif;\n  --font-sans: "${system.typography.bodyFont}", sans-serif;\n  --font-mono: "${system.typography.monoFont}", monospace;\n${Object.entries(
      system.radius
    )
      .map(([k, v]) => `  --radius-${k}: ${v}px;`)
      .join('\n')}\n${Object.entries(system.breakpoints)
      .map(([k, v]) => `  --breakpoint-${k}: ${v}px;`)
      .join('\n')}\n}`;
  }

  return `:root {\n  /* Colors */\n${Object.entries(system.colors)
    .map(([k, v]) => `  --color-${k}: ${v};`)
    .join('\n')}\n\n  /* Typography */\n  --font-heading: "${system.typography.headingFont}", sans-serif;\n  --font-body: "${system.typography.bodyFont}", sans-serif;\n  --font-mono: "${system.typography.monoFont}", monospace;\n  --text-base: ${system.typography.baseSize}px;\n\n  /* Spacing */\n${system.spacing.scale
    .map((val, i) => `  --space-${i + 1}: ${val}px;`)
    .join('\n')}\n\n  /* Radius */\n${Object.entries(system.radius)
    .map(([k, v]) => `  --radius-${k}: ${v}px;`)
    .join('\n')}\n\n  /* Shadows */\n${Object.entries(system.shadows)
    .map(([k, v]) => `  --shadow-${k}: ${v};`)
    .join('\n')}\n\n  /* Breakpoints */\n${Object.entries(system.breakpoints)
    .map(([k, v]) => `  --bp-${k}: ${v}px;`)
    .join('\n')}\n}`;
}
