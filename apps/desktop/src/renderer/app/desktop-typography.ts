import { hhTheme } from '@hh/design-tokens';
import { useSyncExternalStore } from 'react';
import { windowsHost, windowsRequest } from '../host/desktop-bridge.js';
import { isWorkbenchPagePreview } from './desktop-color-mode.js';

export const desktopFontPresets = ['system', 'sans', 'serif'] as const;
export type DesktopFontPreset = (typeof desktopFontPresets)[number];
export type DesktopFontFamily = DesktopFontPreset | `local:${string}`;

export const desktopCodeFontPresets = [
  'system',
  'cascadia',
  'jetbrains',
  'fira',
  'consolas',
] as const;
export type DesktopCodeFontPreset = (typeof desktopCodeFontPresets)[number];
export type DesktopCodeFontFamily = DesktopCodeFontPreset | `local:${string}`;

export type FontVariantOption = {
  id: string;
  weight: number;
  italic: boolean;
  label: string;
};

export type LocalFontOption = {
  name: string;
  zhName?: string | null;
  variants: FontVariantOption[];
};

export const defaultDesktopFontFamily: DesktopFontFamily = 'system';
export const defaultDesktopCodeFontFamily: DesktopCodeFontFamily = 'system';
export const defaultFontVariant = '400-normal';

export const presetFontVariants: readonly FontVariantOption[] = [
  { id: '300-normal', weight: 300, italic: false, label: 'Light' },
  { id: '400-normal', weight: 400, italic: false, label: 'Regular' },
  { id: '500-normal', weight: 500, italic: false, label: 'Medium' },
  { id: '600-normal', weight: 600, italic: false, label: 'SemiBold' },
  { id: '700-normal', weight: 700, italic: false, label: 'Bold' },
  { id: '400-italic', weight: 400, italic: true, label: 'Italic' },
];

export const minUiFontSize = 12;
export const maxUiFontSize = 18;
export const defaultUiFontSize = 14;

export const minContentFontSize = 12;
export const maxContentFontSize = 24;
export const defaultContentFontSize = 14;

export const minCodeFontSize = 11;
export const maxCodeFontSize = 20;
export const defaultCodeFontSize = 12;

export const defaultDesktopZoom = 100;
export const minDesktopZoom = 70;
export const maxDesktopZoom = 150;
export const desktopZoomStep = 10;

const localPrefix = 'local:';
const fontFamilyKey = 'hh.desktop.font-family';
const fontVariantKey = 'hh.desktop.font-variant';
const codeFontFamilyKey = 'hh.desktop.code-font-family';
const codeFontVariantKey = 'hh.desktop.code-font-variant';
const fontSizeKey = 'hh.desktop.font-size';
const contentFontSizeKey = 'hh.desktop.content-font-size';
const codeFontSizeKey = 'hh.desktop.code-font-size';
const zoomKey = 'hh.desktop.zoom';

const typographyChange = 'hh-desktop-typography-change';
export const desktopZoomActivityEvent = 'hh-desktop-zoom-activity';

const uiFontStacks: Record<Exclude<DesktopFontPreset, 'system'>, string> = {
  sans: "'Inter', 'PingFang SC', 'Microsoft YaHei UI', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif",
  serif: "'Georgia', 'Songti SC', 'Noto Serif SC', 'STSong', 'SimSun', serif",
};

const codeFontStacks: Record<Exclude<DesktopCodeFontPreset, 'system'>, string> = {
  cascadia:
    "'Cascadia Mono', 'Cascadia Code', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
  jetbrains: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
  fira: "'Fira Code', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
  consolas: "'Consolas', ui-monospace, 'SFMono-Regular', Menlo, monospace",
};

export function uiFontPreviewStack(choice: string): string | undefined {
  const family = normalizeFontFamilyChoice(choice);
  if (family === 'system') return undefined;
  if (family.startsWith(localPrefix)) {
    const localName = sanitizeFontName(family.slice(localPrefix.length));
    return localName ? `'${localName}', system-ui, sans-serif` : undefined;
  }
  return family in uiFontStacks ? uiFontStacks[family as keyof typeof uiFontStacks] : undefined;
}

export function codeFontPreviewStack(choice: string): string | undefined {
  const family = normalizeCodeFontFamilyChoice(choice);
  if (family === 'system') return 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  if (family.startsWith(localPrefix)) {
    const localName = sanitizeFontName(family.slice(localPrefix.length));
    return localName
      ? `'${localName}', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
      : undefined;
  }
  return family in codeFontStacks
    ? codeFontStacks[family as keyof typeof codeFontStacks]
    : undefined;
}

const unusableFontPattern =
  /\b(symbol|wingdings|webdings|marlett|dingbats|emoji|icons?|mdl2|assets|outlook|specialty|mt extra|hololens|math)\b/i;

export function isUsableTextFont(name: string | null | undefined): boolean {
  const clean = sanitizeFontName(name);
  if (!clean || clean.startsWith('@')) return false;
  return !unusableFontPattern.test(clean);
}

export function sanitizeFontName(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/['";{}\r\n\\]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

export function normalizeFontFamilyChoice(value: string | null | undefined): DesktopFontFamily {
  if (!value) return defaultDesktopFontFamily;
  if (value.startsWith(localPrefix)) {
    const clean = sanitizeFontName(value.slice(localPrefix.length));
    return clean ? (`${localPrefix}${clean}` as DesktopFontFamily) : defaultDesktopFontFamily;
  }
  return desktopFontPresets.find((choice) => choice === value) ?? defaultDesktopFontFamily;
}

export function normalizeCodeFontFamilyChoice(
  value: string | null | undefined,
): DesktopCodeFontFamily {
  if (!value) return defaultDesktopCodeFontFamily;
  if (value.startsWith(localPrefix)) {
    const clean = sanitizeFontName(value.slice(localPrefix.length));
    return clean
      ? (`${localPrefix}${clean}` as DesktopCodeFontFamily)
      : defaultDesktopCodeFontFamily;
  }
  return desktopCodeFontPresets.find((choice) => choice === value) ?? defaultDesktopCodeFontFamily;
}

export function parseFontVariant(value: string | null | undefined): {
  id: string;
  weight: number;
  italic: boolean;
} {
  if (value) {
    const match = /^(\d{3})-(normal|italic)$/.exec(value.trim());
    if (match) {
      const weight = Math.min(900, Math.max(100, Number(match[1])));
      const italic = match[2] === 'italic';
      return { id: `${weight}-${italic ? 'italic' : 'normal'}`, weight, italic };
    }
  }
  return { id: defaultFontVariant, weight: 400, italic: false };
}

export function pickFallbackFontVariant(
  currentId: string,
  available: readonly FontVariantOption[],
): string {
  if (available.length === 0) return defaultFontVariant;
  if (available.some((variant) => variant.id === currentId)) return currentId;
  if (available.some((variant) => variant.id === defaultFontVariant)) return defaultFontVariant;
  return available[0]?.id ?? defaultFontVariant;
}

function clampFontSize(value: unknown, min: number, max: number, fallback: number): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string' && value.trim() === '') return fallback;
  const numeric = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, Math.round(numeric)));
}

export function clampUiFontSize(value: unknown): number {
  return clampFontSize(value, minUiFontSize, maxUiFontSize, defaultUiFontSize);
}

export function clampContentFontSize(value: unknown): number {
  return clampFontSize(value, minContentFontSize, maxContentFontSize, defaultContentFontSize);
}

export function clampCodeFontSize(value: unknown): number {
  return clampFontSize(value, minCodeFontSize, maxCodeFontSize, defaultCodeFontSize);
}

export function clampDesktopZoom(value: number): number {
  if (!Number.isFinite(value)) return defaultDesktopZoom;
  const rounded = Math.round(value / desktopZoomStep) * desktopZoomStep;
  return Math.min(maxDesktopZoom, Math.max(minDesktopZoom, rounded));
}

export function stepDesktopZoom(current: number, direction: 1 | -1): number {
  return clampDesktopZoom(clampDesktopZoom(current) + direction * desktopZoomStep);
}

function parseDesktopZoom(value: string | null | undefined): number {
  if (!value) return defaultDesktopZoom;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? clampDesktopZoom(parsed) : defaultDesktopZoom;
}

function readPreference(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePreference(key: string, value: string) {
  if (isWorkbenchPagePreview()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Keep the active window updated when storage is unavailable. */
  }
}

function applyUiFontFamilyToRoot(family: DesktopFontFamily, target: Document = document) {
  const root = target.documentElement;
  root.dataset.desktopFontFamily = family;
  if (family === 'system') {
    root.style.removeProperty('--font-sans');
    return;
  }
  if (family.startsWith(localPrefix)) {
    const localName = sanitizeFontName(family.slice(localPrefix.length));
    if (localName) root.style.setProperty('--font-sans', `'${localName}', system-ui, sans-serif`);
    else root.style.removeProperty('--font-sans');
    return;
  }
  const presetStack =
    family in uiFontStacks ? uiFontStacks[family as keyof typeof uiFontStacks] : null;
  if (presetStack) root.style.setProperty('--font-sans', presetStack);
  else root.style.removeProperty('--font-sans');
}

function applyUiFontVariantToRoot(variantId: string, target: Document = document) {
  const root = target.documentElement;
  const parsed = parseFontVariant(variantId);
  root.dataset.desktopFontVariant = parsed.id;
  if (parsed.id === defaultFontVariant) {
    root.style.removeProperty('--hh-ui-font-weight');
    root.style.removeProperty('--hh-ui-font-style');
    return;
  }
  root.style.setProperty('--hh-ui-font-weight', String(parsed.weight));
  root.style.setProperty('--hh-ui-font-style', parsed.italic ? 'italic' : 'normal');
}

function applyCodeFontFamilyToRoot(family: DesktopCodeFontFamily, target: Document = document) {
  const root = target.documentElement;
  root.dataset.desktopCodeFontFamily = family;
  let stack: string | null = null;
  if (family.startsWith(localPrefix)) {
    const localName = sanitizeFontName(family.slice(localPrefix.length));
    if (localName)
      stack = `'${localName}', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  } else if (family !== 'system' && family in codeFontStacks) {
    stack = codeFontStacks[family as keyof typeof codeFontStacks];
  }
  if (stack) {
    root.style.setProperty('--hh-code-font-family', stack);
    root.style.setProperty('--font-mono', stack);
  } else {
    root.style.removeProperty('--hh-code-font-family');
    root.style.removeProperty('--font-mono');
  }
}

function applyCodeFontVariantToRoot(variantId: string, target: Document = document) {
  const root = target.documentElement;
  const parsed = parseFontVariant(variantId);
  root.dataset.desktopCodeFontVariant = parsed.id;
  if (parsed.id === defaultFontVariant) {
    root.style.removeProperty('--hh-code-font-weight');
    root.style.removeProperty('--hh-code-font-style');
    return;
  }
  root.style.setProperty('--hh-code-font-weight', String(parsed.weight));
  root.style.setProperty('--hh-code-font-style', parsed.italic ? 'italic' : 'normal');
}

function applyUiFontSizeToRoot(size: number, target: Document = document) {
  const root = target.documentElement;
  const clamped = clampUiFontSize(size);
  root.dataset.desktopFontSize = String(clamped);
  // Keep root 16px intact so Tailwind rem-based spacing tokens don't bloat layout gaps.
  root.style.removeProperty('font-size');
  if (clamped === defaultUiFontSize) {
    root.style.removeProperty('--hh-ui-font-scale');
    root.style.setProperty('--hh-font-size-base', hhTheme.metrics['hh-font-size-base']);
    root.style.setProperty('--hh-font-size-sm', hhTheme.metrics['hh-font-size-sm']);
    root.style.removeProperty('--text-sm');
    root.style.removeProperty('--text-xs');
    return;
  }
  const smPx = Math.max(10, clamped - 2);
  root.style.setProperty(
    '--hh-ui-font-scale',
    String(Math.round((clamped / defaultUiFontSize) * 10000) / 10000),
  );
  root.style.setProperty('--hh-font-size-base', `${clamped}px`);
  root.style.setProperty('--hh-font-size-sm', `${smPx}px`);
  root.style.setProperty('--text-sm', `${clamped}px`);
  root.style.setProperty('--text-xs', `${smPx}px`);
}

function applyContentFontSizeToRoot(size: number, target: Document = document) {
  const root = target.documentElement;
  const clamped = clampContentFontSize(size);
  root.dataset.desktopContentFontSize = String(clamped);
  if (clamped === defaultContentFontSize) root.style.removeProperty('--hh-content-font-size');
  else root.style.setProperty('--hh-content-font-size', `${clamped}px`);
}

function applyCodeFontSizeToRoot(size: number, target: Document = document) {
  const root = target.documentElement;
  const clamped = clampCodeFontSize(size);
  root.dataset.desktopCodeFontSize = String(clamped);
  if (clamped === defaultCodeFontSize) root.style.removeProperty('--hh-code-font-size');
  else root.style.setProperty('--hh-code-font-size', `${clamped}px`);
}

let zoomRequestSeq = 0;

function applyCssZoom(root: HTMLElement, clamped: number) {
  if (clamped === defaultDesktopZoom) root.style.removeProperty('zoom');
  else root.style.setProperty('zoom', `${clamped}%`);
}

function applyZoomToRoot(percent: number, target: Document = document) {
  const root = target.documentElement;
  const clamped = clampDesktopZoom(percent);
  root.dataset.desktopZoom = String(clamped);
  const seq = ++zoomRequestSeq;
  if (target === document && windowsHost()) {
    void windowsRequest('windowsSetZoom', String(clamped / 100)).then(
      () => {
        if (seq === zoomRequestSeq) root.style.removeProperty('zoom');
      },
      () => {
        if (seq === zoomRequestSeq) applyCssZoom(root, clamped);
      },
    );
    return;
  }
  applyCssZoom(root, clamped);
}

export function reapplyDesktopTypography(target: Document = document) {
  if (typeof window === 'undefined') return;
  applyUiFontFamilyToRoot(normalizeFontFamilyChoice(readPreference(fontFamilyKey)), target);
  applyUiFontVariantToRoot(parseFontVariant(readPreference(fontVariantKey)).id, target);
  applyCodeFontFamilyToRoot(
    normalizeCodeFontFamilyChoice(readPreference(codeFontFamilyKey)),
    target,
  );
  applyCodeFontVariantToRoot(parseFontVariant(readPreference(codeFontVariantKey)).id, target);
  applyUiFontSizeToRoot(clampUiFontSize(readPreference(fontSizeKey)), target);
  applyContentFontSizeToRoot(clampContentFontSize(readPreference(contentFontSizeKey)), target);
  applyCodeFontSizeToRoot(clampCodeFontSize(readPreference(codeFontSizeKey)), target);
  applyZoomToRoot(parseDesktopZoom(readPreference(zoomKey)), target);
}

export function initializeDesktopTypography() {
  if (typeof window === 'undefined') return;
  const restore = () => {
    reapplyDesktopTypography(document);
    document.dispatchEvent(new Event(typographyChange));
  };
  restore();
  window.addEventListener('storage', (event) => {
    if (
      event.key === null ||
      event.key === fontFamilyKey ||
      event.key === fontVariantKey ||
      event.key === codeFontFamilyKey ||
      event.key === codeFontVariantKey ||
      event.key === fontSizeKey ||
      event.key === contentFontSizeKey ||
      event.key === codeFontSizeKey ||
      event.key === zoomKey
    ) {
      restore();
    }
  });
}

function subscribe(onChange: () => void) {
  document.addEventListener(typographyChange, onChange);
  return () => document.removeEventListener(typographyChange, onChange);
}

function readAppliedFontFamily(): DesktopFontFamily {
  return normalizeFontFamilyChoice(document.documentElement.dataset.desktopFontFamily);
}

function readAppliedFontVariant(): string {
  return parseFontVariant(document.documentElement.dataset.desktopFontVariant).id;
}

function readAppliedCodeFontFamily(): DesktopCodeFontFamily {
  return normalizeCodeFontFamilyChoice(document.documentElement.dataset.desktopCodeFontFamily);
}

function readAppliedCodeFontVariant(): string {
  return parseFontVariant(document.documentElement.dataset.desktopCodeFontVariant).id;
}

function readAppliedUiFontSize(): number {
  return clampUiFontSize(document.documentElement.dataset.desktopFontSize);
}

function readAppliedContentFontSize(): number {
  return clampContentFontSize(document.documentElement.dataset.desktopContentFontSize);
}

function readAppliedCodeFontSize(): number {
  return clampCodeFontSize(document.documentElement.dataset.desktopCodeFontSize);
}

function readAppliedZoom(): number {
  return parseDesktopZoom(document.documentElement.dataset.desktopZoom);
}

export function useDesktopFontFamily(): DesktopFontFamily {
  return useSyncExternalStore(subscribe, readAppliedFontFamily);
}

export function useDesktopFontVariant(): string {
  return useSyncExternalStore(subscribe, readAppliedFontVariant);
}

export function useDesktopCodeFontFamily(): DesktopCodeFontFamily {
  return useSyncExternalStore(subscribe, readAppliedCodeFontFamily);
}

export function useDesktopCodeFontVariant(): string {
  return useSyncExternalStore(subscribe, readAppliedCodeFontVariant);
}

export function useDesktopFontSize(): number {
  return useSyncExternalStore(subscribe, readAppliedUiFontSize);
}

export function useDesktopContentFontSize(): number {
  return useSyncExternalStore(subscribe, readAppliedContentFontSize);
}

export function useDesktopCodeFontSize(): number {
  return useSyncExternalStore(subscribe, readAppliedCodeFontSize);
}

export function useDesktopZoom(): number {
  return useSyncExternalStore(subscribe, readAppliedZoom);
}

export function setDesktopFontFamily(value: string) {
  const family = normalizeFontFamilyChoice(value);
  writePreference(fontFamilyKey, family);
  applyUiFontFamilyToRoot(family, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopFontVariant(value: string) {
  const parsed = parseFontVariant(value);
  writePreference(fontVariantKey, parsed.id);
  applyUiFontVariantToRoot(parsed.id, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopCodeFontFamily(value: string) {
  const family = normalizeCodeFontFamilyChoice(value);
  writePreference(codeFontFamilyKey, family);
  applyCodeFontFamilyToRoot(family, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopCodeFontVariant(value: string) {
  const parsed = parseFontVariant(value);
  writePreference(codeFontVariantKey, parsed.id);
  applyCodeFontVariantToRoot(parsed.id, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopFontSize(value: number | string) {
  const clamped = clampUiFontSize(value);
  writePreference(fontSizeKey, String(clamped));
  applyUiFontSizeToRoot(clamped, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopContentFontSize(value: number | string) {
  const clamped = clampContentFontSize(value);
  writePreference(contentFontSizeKey, String(clamped));
  applyContentFontSizeToRoot(clamped, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopCodeFontSize(value: number | string) {
  const clamped = clampCodeFontSize(value);
  writePreference(codeFontSizeKey, String(clamped));
  applyCodeFontSizeToRoot(clamped, document);
  document.dispatchEvent(new Event(typographyChange));
}

export function setDesktopZoom(percent: number) {
  const clamped = clampDesktopZoom(percent);
  writePreference(zoomKey, String(clamped));
  applyZoomToRoot(clamped, document);
  document.dispatchEvent(new Event(typographyChange));
  document.dispatchEvent(new CustomEvent<number>(desktopZoomActivityEvent, { detail: clamped }));
}

export function zoomInDesktop() {
  setDesktopZoom(stepDesktopZoom(readAppliedZoom(), 1));
}

export function zoomOutDesktop() {
  setDesktopZoom(stepDesktopZoom(readAppliedZoom(), -1));
}

export function resetDesktopZoom() {
  setDesktopZoom(defaultDesktopZoom);
}

export function isDefaultDesktopTypography(state: {
  fontFamily: DesktopFontFamily;
  fontVariant: string;
  codeFontFamily: DesktopCodeFontFamily;
  codeFontVariant: string;
  uiFontSize: number;
  contentFontSize: number;
  codeFontSize: number;
}): boolean {
  return (
    state.fontFamily === defaultDesktopFontFamily &&
    state.fontVariant === defaultFontVariant &&
    state.codeFontFamily === defaultDesktopCodeFontFamily &&
    state.codeFontVariant === defaultFontVariant &&
    state.uiFontSize === defaultUiFontSize &&
    state.contentFontSize === defaultContentFontSize &&
    state.codeFontSize === defaultCodeFontSize
  );
}

export function resetDesktopTypography() {
  writePreference(fontFamilyKey, defaultDesktopFontFamily);
  writePreference(fontVariantKey, defaultFontVariant);
  writePreference(codeFontFamilyKey, defaultDesktopCodeFontFamily);
  writePreference(codeFontVariantKey, defaultFontVariant);
  writePreference(fontSizeKey, String(defaultUiFontSize));
  writePreference(contentFontSizeKey, String(defaultContentFontSize));
  writePreference(codeFontSizeKey, String(defaultCodeFontSize));
  applyUiFontFamilyToRoot(defaultDesktopFontFamily, document);
  applyUiFontVariantToRoot(defaultFontVariant, document);
  applyCodeFontFamilyToRoot(defaultDesktopCodeFontFamily, document);
  applyCodeFontVariantToRoot(defaultFontVariant, document);
  applyUiFontSizeToRoot(defaultUiFontSize, document);
  applyContentFontSizeToRoot(defaultContentFontSize, document);
  applyCodeFontSizeToRoot(defaultCodeFontSize, document);
  document.dispatchEvent(new Event(typographyChange));
}

function parseVariants(raw: unknown): FontVariantOption[] {
  if (!Array.isArray(raw))
    return [{ id: defaultFontVariant, weight: 400, italic: false, label: 'Regular' }];
  const seen = new Set<string>();
  const list: FontVariantOption[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { id?: unknown; label?: unknown };
    if (typeof record.id !== 'string' || typeof record.label !== 'string') continue;
    const parsed = parseFontVariant(record.id);
    if (seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    list.push({ id: parsed.id, weight: parsed.weight, italic: parsed.italic, label: record.label });
  }
  return list.length > 0
    ? list
    : [{ id: defaultFontVariant, weight: 400, italic: false, label: 'Regular' }];
}

let cachedLocalFonts: LocalFontOption[] | null = null;
let inflightLocalFonts: Promise<LocalFontOption[]> | null = null;

export async function loadLocalDesktopFonts(): Promise<LocalFontOption[]> {
  if (cachedLocalFonts) return cachedLocalFonts;
  if (inflightLocalFonts) return inflightLocalFonts;
  inflightLocalFonts = (async () => {
    try {
      if (windowsHost()) {
        const raw = await windowsRequest('windowsListFonts');
        if (!raw) return [];
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) return [];
        const seen = new Set<string>();
        const list: LocalFontOption[] = [];
        for (const item of parsed) {
          if (!item || typeof item !== 'object') continue;
          const record = item as { name?: unknown; zhName?: unknown; variants?: unknown };
          const name = typeof record.name === 'string' ? sanitizeFontName(record.name) : '';
          if (!isUsableTextFont(name) || seen.has(name.toLowerCase())) continue;
          seen.add(name.toLowerCase());
          const zhName =
            typeof record.zhName === 'string' && record.zhName.trim() ? record.zhName.trim() : null;
          list.push({
            ...(zhName ? { name, zhName } : { name }),
            variants: parseVariants(record.variants),
          });
        }
        cachedLocalFonts = list;
        return list;
      }
      const queryLocalFonts = (
        window as unknown as { queryLocalFonts?: () => Promise<Array<{ family?: string }>> }
      ).queryLocalFonts;
      if (typeof queryLocalFonts === 'function') {
        const entries = await queryLocalFonts();
        const seen = new Set<string>();
        const list: LocalFontOption[] = [];
        for (const entry of entries) {
          const name = sanitizeFontName(entry?.family);
          if (!isUsableTextFont(name) || seen.has(name.toLowerCase())) continue;
          seen.add(name.toLowerCase());
          list.push({
            name,
            variants: [{ id: defaultFontVariant, weight: 400, italic: false, label: 'Regular' }],
          });
        }
        list.sort((a, b) => a.name.localeCompare(b.name));
        cachedLocalFonts = list;
        return list;
      }
      return [];
    } catch {
      return [];
    } finally {
      inflightLocalFonts = null;
    }
  })();
  return inflightLocalFonts;
}
