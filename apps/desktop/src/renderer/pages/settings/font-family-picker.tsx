import * as Popover from '@radix-ui/react-popover';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../i18n/locale.js';
import { Icon } from '../../ui/components.js';
import { UiSearchField } from '../../ui/ui-search-field.js';

export type FontPickerOption = {
  value: string;
  label: string;
  searchText?: string | undefined;
  previewFont?: string | undefined;
  separatorBefore?: boolean;
};

export function FontFamilyPicker({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id?: string;
  label: string;
  value: string;
  options: readonly FontPickerOption[];
  onChange(value: string): void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [portalContainer, setPortalContainer] = useState<Element | null>(null);

  const selected = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    let firstLocalMarked = false;
    const matches: FontPickerOption[] = [];
    for (const option of options) {
      const hay =
        `${option.label} ${option.searchText ?? ''} ${option.value.replace(/^local:/, '')}`.toLowerCase();
      if (!hay.includes(normalized)) continue;
      const isLocal = option.value.startsWith('local:');
      if (isLocal && !firstLocalMarked && matches.length > 0) {
        matches.push({ ...option, separatorBefore: true });
        firstLocalMarked = true;
      } else {
        if (isLocal) firstLocalMarked = true;
        matches.push({ ...option, separatorBefore: false });
      }
    }
    return matches;
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const selectedIndex = filtered.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, filtered, value]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      searchRef.current?.focus();
      const selectedEl = listRef.current?.querySelector<HTMLElement>('[data-state="checked"]');
      selectedEl?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[data-highlighted]')?.scrollIntoView({
      block: 'nearest',
    });
  }, [open, activeIndex]);

  function selectOption(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setQuery('');
          setPortalContainer(triggerRef.current?.closest('dialog') ?? null);
        }
      }}
    >
      <Popover.Trigger asChild>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="ui-select ui-select-compact-trigger font-picker-trigger"
          data-field-variant="secondary"
          data-state={open ? 'open' : 'closed'}
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          data-ui-tooltip={`${label} · ${selected?.label ?? value}`}
        >
          <span className="ui-select-value">{selected?.label ?? value}</span>
          <Icon name="chevron" />
        </button>
      </Popover.Trigger>
      <Popover.Portal container={portalContainer}>
        <Popover.Content
          className="ui-select-menu font-picker-menu"
          align="end"
          side="bottom"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchRef.current?.focus();
          }}
        >
          <div className="font-picker-search">
            <UiSearchField
              ref={searchRef}
              className="font-picker-search-field"
              ariaLabel={t('settings.appearance.searchFonts')}
              placeholder={t('settings.appearance.searchFonts')}
              value={query}
              onChange={setQuery}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setActiveIndex((index) =>
                    filtered.length === 0 ? 0 : (index + 1) % filtered.length,
                  );
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setActiveIndex((index) =>
                    filtered.length === 0 ? 0 : (index - 1 + filtered.length) % filtered.length,
                  );
                } else if (event.key === 'Enter') {
                  const target = filtered[activeIndex] ?? filtered[0];
                  if (target) {
                    event.preventDefault();
                    selectOption(target.value);
                  }
                }
              }}
            />
          </div>
          <div
            ref={listRef}
            className="font-picker-list"
            role="listbox"
            aria-label={label}
            onWheel={(event) => event.stopPropagation()}
          >
            {filtered.length === 0 ? (
              <div className="font-picker-empty">{t('settings.appearance.noMatchingFonts')}</div>
            ) : (
              filtered.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === activeIndex;
                return (
                  <Fragment key={option.value}>
                    {option.separatorBefore && (
                      <div className="ui-select-separator" role="separator" />
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-state={isSelected ? 'checked' : 'unchecked'}
                      data-highlighted={isHighlighted ? '' : undefined}
                      className="ui-select-option font-picker-option"
                      style={option.previewFont ? { fontFamily: option.previewFont } : undefined}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectOption(option.value)}
                    >
                      <span className="ui-select-option-text">{option.label}</span>
                      <span className="ui-select-indicator" aria-hidden="true">
                        {isSelected && <Icon name="check" />}
                      </span>
                    </button>
                  </Fragment>
                );
              })
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
