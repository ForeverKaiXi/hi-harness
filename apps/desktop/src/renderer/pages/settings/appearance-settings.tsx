import { Radio } from '@heroui/react/radio';
import { RadioGroup } from '@heroui/react/radio-group';
import { Label } from '@heroui/react/label';
import { Icon } from '../../ui/components.js';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  desktopAccentChoices,
  desktopAccents,
  setDesktopAccent,
  setDesktopColorMode,
  useDesktopAccent,
  useDesktopColorMode,
} from '../../app/desktop-color-mode.js';
import {
  codeFontPreviewStack,
  desktopCodeFontPresets,
  desktopFontPresets,
  isDefaultDesktopTypography,
  loadLocalDesktopFonts,
  maxCodeFontSize,
  maxContentFontSize,
  maxUiFontSize,
  minCodeFontSize,
  minContentFontSize,
  minUiFontSize,
  pickFallbackFontVariant,
  presetFontVariants,
  resetDesktopTypography,
  setDesktopCodeFontFamily,
  setDesktopCodeFontSize,
  setDesktopCodeFontVariant,
  setDesktopContentFontSize,
  setDesktopFontFamily,
  setDesktopFontSize,
  setDesktopFontVariant,
  uiFontPreviewStack,
  useDesktopCodeFontFamily,
  useDesktopCodeFontSize,
  useDesktopCodeFontVariant,
  useDesktopContentFontSize,
  useDesktopFontFamily,
  useDesktopFontSize,
  useDesktopFontVariant,
  type FontVariantOption,
  type LocalFontOption,
} from '../../app/desktop-typography.js';
import { desktopLanguage, t } from '../../i18n/locale.js';
import { FontFamilyPicker, type FontPickerOption } from './font-family-picker.js';
import { SettingsFormRow } from './settings-form-row.js';
import { UiSelect } from '../../ui/ui-select.js';
import { UiSwitch } from '../../ui/ui-switch.js';

function FontSizeStepper({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange(next: number): void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function commit(raw: string) {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed) && raw.trim() !== '') {
      const clamped = Math.min(max, Math.max(min, Math.round(parsed)));
      onChange(clamped);
      setDraft(String(clamped));
    } else {
      setDraft(String(value));
    }
  }

  return (
    <div className="appearance-size-stepper">
      <button
        type="button"
        className="appearance-size-step"
        aria-label={`${label} · ${t('settings.appearance.decreaseFontSize')}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      <label className="appearance-size-input-wrap">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          className="appearance-size-input"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          value={draft}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D+/g, '').slice(0, 2);
            if (!digits) {
              setDraft('');
              return;
            }
            const parsed = Number(digits);
            if (parsed > max) {
              setDraft(String(max));
              onChange(max);
              return;
            }
            setDraft(digits);
            if (parsed >= min) {
              onChange(parsed);
            }
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              commit(draft);
              event.currentTarget.blur();
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              onChange(Math.min(max, value + 1));
            } else if (event.key === 'ArrowDown') {
              event.preventDefault();
              onChange(Math.max(min, value - 1));
            }
          }}
        />
        <span className="appearance-size-unit" aria-hidden="true">
          px
        </span>
      </label>
      <button
        type="button"
        className="appearance-size-step"
        aria-label={`${label} · ${t('settings.appearance.increaseFontSize')}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path
            d="M6 2.5v7M2.5 6h7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}

function buildFontOptions(
  presets: readonly { value: string; label: string }[],
  localFonts: readonly LocalFontOption[],
  currentValue: string,
  language: string,
  previewFor: (value: string) => string | undefined,
): FontPickerOption[] {
  const options: FontPickerOption[] = presets.map((preset) => ({
    ...preset,
    previewFont: previewFor(preset.value),
  }));
  const seen = new Set(options.map((option) => option.value));
  let addedLocal = false;
  for (const font of localFonts) {
    const value = `local:${font.name}`;
    if (seen.has(value)) continue;
    seen.add(value);
    const label =
      language === 'zh-CN' && font.zhName && font.zhName !== font.name
        ? `${font.zhName} (${font.name})`
        : font.name;
    options.push({
      value,
      label,
      searchText: font.zhName ? `${font.name} ${font.zhName}` : font.name,
      previewFont: previewFor(value),
      ...(!addedLocal ? { separatorBefore: true } : {}),
    });
    addedLocal = true;
  }
  if (currentValue.startsWith('local:') && !seen.has(currentValue)) {
    options.push({
      value: currentValue,
      label: currentValue.slice('local:'.length),
      previewFont: previewFor(currentValue),
      ...(!addedLocal ? { separatorBefore: true } : {}),
    });
  }
  return options;
}

function resolveFontVariants(
  choice: string,
  localFonts: readonly LocalFontOption[],
): readonly FontVariantOption[] {
  if (choice.startsWith('local:')) {
    const name = choice.slice('local:'.length).toLowerCase();
    const matched = localFonts.find((font) => font.name.toLowerCase() === name);
    if (matched && matched.variants.length > 0) return matched.variants;
  }
  return presetFontVariants;
}

export function AppearanceSettings() {
  const mode = useDesktopColorMode();
  const labelId = useId();
  const accentId = useId();
  const fontFamilyId = useId();
  const codeFontFamilyId = useId();
  const uiFontSizeId = useId();
  const contentFontSizeId = useId();
  const codeFontSizeId = useId();

  const accent = useDesktopAccent();
  const fontFamily = useDesktopFontFamily();
  const fontVariant = useDesktopFontVariant();
  const codeFontFamily = useDesktopCodeFontFamily();
  const codeFontVariant = useDesktopCodeFontVariant();
  const uiFontSize = useDesktopFontSize();
  const contentFontSize = useDesktopContentFontSize();
  const codeFontSize = useDesktopCodeFontSize();

  const [localFonts, setLocalFonts] = useState<LocalFontOption[]>([]);
  useEffect(() => {
    let active = true;
    void loadLocalDesktopFonts().then((fonts) => {
      if (active) setLocalFonts(fonts);
    });
    return () => {
      active = false;
    };
  }, []);

  const language = desktopLanguage();
  const fontFamilyOptions = useMemo(
    () =>
      buildFontOptions(
        desktopFontPresets.map((choice) => ({
          value: choice,
          label: t(`settings.appearance.fontFamily.${choice}`),
        })),
        localFonts,
        fontFamily,
        language,
        uiFontPreviewStack,
      ),
    [localFonts, fontFamily, language],
  );

  const codeFontFamilyOptions = useMemo(
    () =>
      buildFontOptions(
        desktopCodeFontPresets.map((choice) => ({
          value: choice,
          label: t(`settings.appearance.codeFontFamily.${choice}`),
        })),
        localFonts,
        codeFontFamily,
        language,
        codeFontPreviewStack,
      ),
    [localFonts, codeFontFamily, language],
  );

  const uiVariants = useMemo(
    () => resolveFontVariants(fontFamily, localFonts),
    [fontFamily, localFonts],
  );
  const codeVariants = useMemo(
    () => resolveFontVariants(codeFontFamily, localFonts),
    [codeFontFamily, localFonts],
  );

  const effectiveUiVariant = pickFallbackFontVariant(fontVariant, uiVariants);
  const effectiveCodeVariant = pickFallbackFontVariant(codeFontVariant, codeVariants);

  useEffect(() => {
    if (localFonts.length === 0) return;
    if (effectiveUiVariant !== fontVariant) setDesktopFontVariant(effectiveUiVariant);
    if (effectiveCodeVariant !== codeFontVariant) setDesktopCodeFontVariant(effectiveCodeVariant);
  }, [localFonts.length, effectiveUiVariant, fontVariant, effectiveCodeVariant, codeFontVariant]);

  const isTypographyDefault = isDefaultDesktopTypography({
    fontFamily,
    fontVariant: effectiveUiVariant,
    codeFontFamily,
    codeFontVariant: effectiveCodeVariant,
    uiFontSize,
    contentFontSize,
    codeFontSize,
  });

  return (
    <>
      <SettingsFormRow
        className="appearance-settings"
        label={t('settings.appearance.darkMode')}
        labelId={labelId}
        action={
          <UiSwitch
            checked={mode === 'dark'}
            aria-labelledby={labelId}
            onClick={() => setDesktopColorMode(mode === 'dark' ? 'light' : 'dark')}
          />
        }
      />
      <SettingsFormRow
        labelId={accentId}
        label={t('settings.appearance.accent')}
        action={
          <RadioGroup
            aria-labelledby={accentId}
            orientation="horizontal"
            value={accent}
            onChange={setDesktopAccent}
            className="appearance-accents"
          >
            {desktopAccentChoices.map((choice) => (
              <Radio key={choice} value={choice}>
                <Radio.Content
                  className="appearance-swatch"
                  data-ui-tooltip={t(`settings.appearance.accent.${choice}`)}
                  style={{
                    backgroundColor: `var(--${desktopAccents[choice][0]})`,
                    color: `var(--${desktopAccents[choice][1]})`,
                  }}
                >
                  <Label className="visually-hidden">
                    {t(`settings.appearance.accent.${choice}`)}
                  </Label>
                  {accent === choice && <Icon name="check" />}
                </Radio.Content>
              </Radio>
            ))}
          </RadioGroup>
        }
      />
      <SettingsFormRow
        labelId={fontFamilyId}
        label={t('settings.appearance.uiFontFamily')}
        action={
          <div className="appearance-font-controls">
            <FontFamilyPicker
              id={fontFamilyId}
              label={t('settings.appearance.uiFontFamily')}
              value={fontFamily}
              options={fontFamilyOptions}
              onChange={(next) => {
                setDesktopFontFamily(next);
                const nextVariants = resolveFontVariants(next, localFonts);
                const nextVariant = pickFallbackFontVariant(fontVariant, nextVariants);
                if (nextVariant !== fontVariant) setDesktopFontVariant(nextVariant);
              }}
            />
            <UiSelect
              label={t('settings.appearance.fontStyle')}
              appearance="compact"
              className="appearance-font-variant-select"
              value={effectiveUiVariant}
              disabled={uiVariants.length <= 1}
              options={uiVariants.map((variant) => ({
                value: variant.id,
                label: variant.label,
              }))}
              onChange={setDesktopFontVariant}
            />
          </div>
        }
      />
      <SettingsFormRow
        labelId={codeFontFamilyId}
        label={t('settings.appearance.codeFontFamily')}
        action={
          <div className="appearance-font-controls">
            <FontFamilyPicker
              id={codeFontFamilyId}
              label={t('settings.appearance.codeFontFamily')}
              value={codeFontFamily}
              options={codeFontFamilyOptions}
              onChange={(next) => {
                setDesktopCodeFontFamily(next);
                const nextVariants = resolveFontVariants(next, localFonts);
                const nextVariant = pickFallbackFontVariant(codeFontVariant, nextVariants);
                if (nextVariant !== codeFontVariant) setDesktopCodeFontVariant(nextVariant);
              }}
            />
            <UiSelect
              label={t('settings.appearance.codeFontStyle')}
              appearance="compact"
              className="appearance-font-variant-select"
              value={effectiveCodeVariant}
              disabled={codeVariants.length <= 1}
              options={codeVariants.map((variant) => ({
                value: variant.id,
                label: variant.label,
              }))}
              onChange={setDesktopCodeFontVariant}
            />
          </div>
        }
      />
      <SettingsFormRow
        labelId={uiFontSizeId}
        label={t('settings.appearance.uiFontSize')}
        action={
          <FontSizeStepper
            id={uiFontSizeId}
            label={t('settings.appearance.uiFontSize')}
            value={uiFontSize}
            min={minUiFontSize}
            max={maxUiFontSize}
            onChange={setDesktopFontSize}
          />
        }
      />
      <SettingsFormRow
        labelId={contentFontSizeId}
        label={t('settings.appearance.contentFontSize')}
        action={
          <FontSizeStepper
            id={contentFontSizeId}
            label={t('settings.appearance.contentFontSize')}
            value={contentFontSize}
            min={minContentFontSize}
            max={maxContentFontSize}
            onChange={setDesktopContentFontSize}
          />
        }
      />
      <SettingsFormRow
        labelId={codeFontSizeId}
        label={t('settings.appearance.codeFontSize')}
        action={
          <FontSizeStepper
            id={codeFontSizeId}
            label={t('settings.appearance.codeFontSize')}
            value={codeFontSize}
            min={minCodeFontSize}
            max={maxCodeFontSize}
            onChange={setDesktopCodeFontSize}
          />
        }
      />
      <SettingsFormRow
        label={t('settings.appearance.typographyReset')}
        action={
          <button
            type="button"
            className="appearance-reset"
            disabled={isTypographyDefault}
            onClick={() => resetDesktopTypography()}
          >
            {t('settings.appearance.reset')}
          </button>
        }
      />
    </>
  );
}
