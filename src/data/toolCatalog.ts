import { ToolId } from '../types/toolkit';

export interface ToolCatalogEntry {
  id: ToolId;
  name: string;
  category: 'Workspace' | 'Foundations' | 'Components' | 'Systems & Code' | 'Utilities';
  summary: string;
  keywords: string[];
}

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  {
    id: 'dashboard',
    name: 'Workspace Overview',
    category: 'Workspace',
    summary: 'Recent tools, pinned favorites, saved palettes, and active design system summary.',
    keywords: ['home', 'dashboard', 'workspace', 'favorites', 'recent', 'project', 'settings'],
  },
  {
    id: 'colors',
    name: 'Color Studio',
    category: 'Foundations',
    summary: 'Picker, HEX/RGB/HSL/HSV/CMYK, harmonies, WCAG contrast, color blindness, and image extraction.',
    keywords: ['color', 'picker', 'palette', 'wcag', 'contrast', 'harmony', 'shades', 'colorblind', 'image', 'extract'],
  },
  {
    id: 'typography',
    name: 'Typography Toolkit',
    category: 'Foundations',
    summary: 'Google Fonts integration, pairings, modular scales, line-height, and CSS variable export.',
    keywords: ['font', 'typography', 'google fonts', 'scale', 'pairing', 'heading', 'line height', 'letter spacing'],
  },
  {
    id: 'layout',
    name: 'Layout & Spacing',
    category: 'Foundations',
    summary: 'Spacing scales, box model visualizer, 2/3/4/12-column grids, Flexbox, shapes, and breakpoints.',
    keywords: ['spacing', 'padding', 'margin', 'grid', 'flexbox', 'border radius', 'transform', 'breakpoints'],
  },
  {
    id: 'effects',
    name: 'Gradients & Effects',
    category: 'Foundations',
    summary: 'Linear/radial/conic gradients, multi-layer shadows, glassmorphism, neumorphism, and CSS filters.',
    keywords: ['gradient', 'shadow', 'box shadow', 'text shadow', 'glassmorphism', 'neumorphism', 'blur', 'filter'],
  },
  {
    id: 'buttons',
    name: 'Button Designer',
    category: 'Components',
    summary: 'Variant presets, interactive states, icons, spacing, shadows, and CSS/HTML/React export.',
    keywords: ['button', 'cta', 'hover', 'loading', 'icon button', 'disabled', 'focus'],
  },
  {
    id: 'components',
    name: 'UI Component Library',
    category: 'Components',
    summary: '20 interactive UI components with live prop controls, previews, and production code export.',
    keywords: ['components', 'input', 'modal', 'tabs', 'table', 'toast', 'dropdown', 'switch', 'accordion', 'skeleton'],
  },
  {
    id: 'icons',
    name: 'Icon & SVG Studio',
    category: 'Components',
    summary: 'Searchable icon library, stroke/color controls, custom SVG upload, and SVG/PNG export.',
    keywords: ['icon', 'svg', 'png', 'stroke', 'illustration', 'upload', 'favorites'],
  },
  {
    id: 'tokens',
    name: 'Design Systems & Tokens',
    category: 'Systems & Code',
    summary: 'Manage multiple design systems, edit semantic tokens globally, and export CSS/JSON/Tailwind.',
    keywords: ['design system', 'tokens', 'variables', 'json', 'w3c', 'import', 'theme'],
  },
  {
    id: 'playground',
    name: 'CSS & Code Playground',
    category: 'Systems & Code',
    summary: 'Live HTML/CSS editor, responsive sandbox preview, CSS variable & Tailwind class generator.',
    keywords: ['css', 'html', 'playground', 'code', 'tailwind', 'preview', 'variables'],
  },
  {
    id: 'utilities',
    name: 'Designer Utilities',
    category: 'Utilities',
    summary: 'Unit converters, image compressor/cropper, SVG optimizer, favicon & QR generator, keyframe builder.',
    keywords: ['px', 'rem', 'em', 'cmyk', 'image', 'compress', 'crop', 'svg', 'favicon', 'qr', 'lorem', 'animation', 'aspect ratio'],
  },
];
