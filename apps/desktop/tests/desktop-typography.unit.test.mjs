import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  clampCodeFontSize,
  clampContentFontSize,
  clampDesktopZoom,
  clampUiFontSize,
  codeFontPreviewStack,
  defaultCodeFontSize,
  defaultContentFontSize,
  defaultDesktopCodeFontFamily,
  defaultDesktopFontFamily,
  defaultDesktopZoom,
  defaultFontVariant,
  defaultUiFontSize,
  isDefaultDesktopTypography,
  isUsableTextFont,
  maxCodeFontSize,
  maxContentFontSize,
  maxDesktopZoom,
  maxUiFontSize,
  minCodeFontSize,
  minContentFontSize,
  minDesktopZoom,
  minUiFontSize,
  normalizeCodeFontFamilyChoice,
  normalizeFontFamilyChoice,
  parseFontVariant,
  pickFallbackFontVariant,
  presetFontVariants,
  sanitizeFontName,
  setDesktopFontSize,
  setDesktopZoom,
  stepDesktopZoom,
  uiFontPreviewStack,
} from '../dist/renderer/app/desktop-typography.js';

test('normalizeFontFamilyChoice validates UI presets and local fonts', () => {
  assert.equal(normalizeFontFamilyChoice('sans'), 'sans');
  assert.equal(normalizeFontFamilyChoice('serif'), 'serif');
  assert.equal(normalizeFontFamilyChoice('local:Microsoft YaHei'), 'local:Microsoft YaHei');
  assert.equal(normalizeFontFamilyChoice("local:'Inter';"), 'local:Inter');
  assert.equal(normalizeFontFamilyChoice('local:   '), defaultDesktopFontFamily);
  assert.equal(normalizeFontFamilyChoice('custom'), defaultDesktopFontFamily);
  assert.equal(normalizeFontFamilyChoice(null), defaultDesktopFontFamily);
});

test('normalizeCodeFontFamilyChoice validates code presets and local fonts', () => {
  assert.equal(normalizeCodeFontFamilyChoice('cascadia'), 'cascadia');
  assert.equal(normalizeCodeFontFamilyChoice('jetbrains'), 'jetbrains');
  assert.equal(normalizeCodeFontFamilyChoice('fira'), 'fira');
  assert.equal(normalizeCodeFontFamilyChoice('consolas'), 'consolas');
  assert.equal(normalizeCodeFontFamilyChoice('local:JetBrains Mono'), 'local:JetBrains Mono');
  assert.equal(normalizeCodeFontFamilyChoice('custom'), defaultDesktopCodeFontFamily);
  assert.equal(normalizeCodeFontFamilyChoice(undefined), defaultDesktopCodeFontFamily);
});

test('parseFontVariant and pickFallbackFontVariant resolve supported styles cleanly', () => {
  assert.deepEqual(parseFontVariant('700-bold'), {
    id: defaultFontVariant,
    weight: 400,
    italic: false,
  });
  assert.deepEqual(parseFontVariant('100-normal'), {
    id: '100-normal',
    weight: 100,
    italic: false,
  });
  assert.deepEqual(parseFontVariant('700-italic'), { id: '700-italic', weight: 700, italic: true });

  assert.equal(pickFallbackFontVariant('700-normal', presetFontVariants), '700-normal');
  assert.equal(pickFallbackFontVariant('100-normal', presetFontVariants), defaultFontVariant);
  const onlyBold = [{ id: '700-normal', weight: 700, italic: false, label: 'Bold' }];
  assert.equal(pickFallbackFontVariant('400-normal', onlyBold), '700-normal');
  assert.equal(pickFallbackFontVariant('700-normal', []), defaultFontVariant);
});

test('font size clamping enforces bounds and defaults for UI, content, and code', () => {
  assert.equal(clampUiFontSize(15), 15);
  assert.equal(clampUiFontSize('18'), 18);
  assert.equal(clampUiFontSize(4), minUiFontSize);
  assert.equal(clampUiFontSize(99), maxUiFontSize);
  assert.equal(clampUiFontSize('bad'), defaultUiFontSize);
  assert.equal(clampUiFontSize(null), defaultUiFontSize);

  assert.equal(clampContentFontSize(20), 20);
  assert.equal(clampContentFontSize(2), minContentFontSize);
  assert.equal(clampContentFontSize(50), maxContentFontSize);
  assert.equal(clampContentFontSize(null), defaultContentFontSize);

  assert.equal(clampCodeFontSize(13), 13);
  assert.equal(clampCodeFontSize(2), minCodeFontSize);
  assert.equal(clampCodeFontSize(40), maxCodeFontSize);
  assert.equal(clampCodeFontSize(undefined), defaultCodeFontSize);
  assert.equal(clampCodeFontSize(null), defaultCodeFontSize);
});

test('sanitizeFontName strips CSS-breaking characters and collapses whitespace', () => {
  assert.equal(
    sanitizeFontName("  'Microsoft   YaHei'; color: red;  "),
    'Microsoft YaHei color: red',
  );
  assert.equal(sanitizeFontName('JetBrains\n\tMono\\{}'), 'JetBrains Mono');
  assert.equal(sanitizeFontName('A'.repeat(120)).length, 80);
  assert.equal(sanitizeFontName(null), '');
});

test('isUsableTextFont filters out symbol, icon, vertical, and empty fonts', () => {
  assert.equal(isUsableTextFont('Arial'), true);
  assert.equal(isUsableTextFont('Maple Mono NF CN'), true);
  assert.equal(isUsableTextFont('Microsoft YaHei'), true);
  assert.equal(isUsableTextFont('Bookshelf Symbol 7'), false);
  assert.equal(isUsableTextFont('Wingdings 2'), false);
  assert.equal(isUsableTextFont('Webdings'), false);
  assert.equal(isUsableTextFont('Segoe MDL2 Assets'), false);
  assert.equal(isUsableTextFont('Segoe Fluent Icons'), false);
  assert.equal(isUsableTextFont('Segoe UI Emoji'), false);
  assert.equal(isUsableTextFont('@Microsoft YaHei'), false);
  assert.equal(isUsableTextFont(''), false);
});

test('clampDesktopZoom and stepDesktopZoom keep zoom within bounds in 10% steps', () => {
  assert.equal(clampDesktopZoom(Number.NaN), defaultDesktopZoom);
  assert.equal(clampDesktopZoom(50), minDesktopZoom);
  assert.equal(clampDesktopZoom(200), maxDesktopZoom);
  assert.equal(clampDesktopZoom(114), 110);
  assert.equal(clampDesktopZoom(116), 120);

  assert.equal(stepDesktopZoom(100, 1), 110);
  assert.equal(stepDesktopZoom(100, -1), 90);
  assert.equal(stepDesktopZoom(maxDesktopZoom, 1), maxDesktopZoom);
  assert.equal(stepDesktopZoom(minDesktopZoom, -1), minDesktopZoom);
});

test('preview font stacks and isDefaultDesktopTypography detect default vs customized states', () => {
  assert.equal(uiFontPreviewStack('system'), undefined);
  assert.match(uiFontPreviewStack('local:Microsoft YaHei') ?? '', /Microsoft YaHei/);
  assert.match(codeFontPreviewStack('system') ?? '', /monospace/);
  assert.match(codeFontPreviewStack('local:Maple Mono CN') ?? '', /Maple Mono CN/);

  const defaults = {
    fontFamily: defaultDesktopFontFamily,
    fontVariant: defaultFontVariant,
    codeFontFamily: defaultDesktopCodeFontFamily,
    codeFontVariant: defaultFontVariant,
    uiFontSize: defaultUiFontSize,
    contentFontSize: defaultContentFontSize,
    codeFontSize: defaultCodeFontSize,
  };
  assert.equal(isDefaultDesktopTypography(defaults), true);
  assert.equal(isDefaultDesktopTypography({ ...defaults, contentFontSize: 16 }), false);
  assert.equal(
    isDefaultDesktopTypography({ ...defaults, codeFontFamily: 'local:Cascadia Mono' }),
    false,
  );
});

function withMockDom(run, { rejectWindowsZoom = false } = {}) {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const styleProps = new Map();
  const storage = new Map();
  const docTarget = new EventTarget();
  const winTarget = new EventTarget();
  const webviewTarget = new EventTarget();

  const root = {
    dataset: {},
    style: {
      setProperty(name, value) {
        styleProps.set(name, String(value));
      },
      removeProperty(name) {
        styleProps.delete(name);
      },
      getPropertyValue(name) {
        return styleProps.get(name) ?? '';
      },
    },
  };

  globalThis.document = Object.assign(docTarget, { documentElement: root });
  globalThis.window = Object.assign(winTarget, {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, String(value)),
    },
    ...(rejectWindowsZoom
      ? {
          __hhWindowsHost: true,
          chrome: {
            webview: Object.assign(webviewTarget, {
              postMessage(payload) {
                queueMicrotask(() => {
                  const event = new Event('message');
                  event.data = { id: payload.id, error: 'invalid_request' };
                  webviewTarget.dispatchEvent(event);
                });
              },
            }),
          },
        }
      : {}),
  });

  return Promise.resolve()
    .then(() => run({ root, styleProps, storage }))
    .finally(() => {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    });
}

test('changing UI font size leaves content/code sizes independent and chat CSS uses 14px fallback', async () => {
  await withMockDom(({ styleProps }) => {
    setDesktopFontSize(18);
    assert.equal(styleProps.get('--hh-font-size-base'), '18px');
    assert.ok(Number(styleProps.get('--hh-ui-font-scale')) > 1.28);
    assert.equal(styleProps.get('--hh-content-font-size'), undefined);
    assert.equal(styleProps.get('--hh-code-font-size'), undefined);
  });

  const stylesCss = readFileSync(
    new URL('../src/renderer/app/styles.css', import.meta.url),
    'utf8',
  );
  const composerCss = readFileSync(
    new URL('../src/renderer/pages/chat/composer-refinement.css', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(stylesCss, /var\(--hh-content-font-size,\s*var\(--hh-font-size-base\)\)/);
  assert.doesNotMatch(composerCss, /var\(--hh-content-font-size,\s*var\(--hh-font-size-base\)\)/);
  assert.match(stylesCss, /font-size:\s*var\(--hh-content-font-size,\s*14px\)/);
  assert.match(composerCss, /font-size:\s*var\(--hh-content-font-size,\s*14px\)/);
});

test('setDesktopZoom falls back to CSS zoom when windowsSetZoom rejects', async () => {
  await withMockDom(
    async ({ root, styleProps }) => {
      setDesktopZoom(120);
      await new Promise((resolve) => setTimeout(resolve, 10));
      assert.equal(root.dataset.desktopZoom, '120');
      assert.equal(styleProps.get('zoom'), '120%');
    },
    { rejectWindowsZoom: true },
  );
});
