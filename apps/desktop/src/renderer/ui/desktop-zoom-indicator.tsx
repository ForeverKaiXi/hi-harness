import './desktop-zoom-indicator.css';
import { useEffect, useRef, useState } from 'react';
import {
  desktopZoomActivityEvent,
  maxDesktopZoom,
  minDesktopZoom,
  resetDesktopZoom,
  useDesktopZoom,
  zoomInDesktop,
  zoomOutDesktop,
} from '../app/desktop-typography.js';
import { t } from '../i18n/locale.js';

const hideDelayMs = 1800;

function isZoomInKey(event: KeyboardEvent) {
  return (
    event.key === '+' || event.key === '=' || event.code === 'Equal' || event.code === 'NumpadAdd'
  );
}

function isZoomOutKey(event: KeyboardEvent) {
  return (
    event.key === '-' ||
    event.key === '_' ||
    event.code === 'Minus' ||
    event.code === 'NumpadSubtract'
  );
}

function isZoomResetKey(event: KeyboardEvent) {
  return event.key === '0' || event.code === 'Digit0' || event.code === 'Numpad0';
}

export function DesktopZoomIndicator() {
  const zoom = useDesktopZoom();
  const [visible, setVisible] = useState(false);
  const [pinned, setPinned] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const activitySeq = useRef(0);
  const [activityTick, setActivityTick] = useState(0);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented) return;
      if (isZoomInKey(event)) {
        event.preventDefault();
        zoomInDesktop();
      } else if (isZoomOutKey(event)) {
        event.preventDefault();
        zoomOutDesktop();
      } else if (isZoomResetKey(event)) {
        event.preventDefault();
        resetDesktopZoom();
      }
    }
    function onWheel(event: WheelEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented) return;
      if (event.deltaY === 0) return;
      event.preventDefault();
      if (event.deltaY < 0) zoomInDesktop();
      else zoomOutDesktop();
    }
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('wheel', onWheel, { capture: true });
    };
  }, []);

  useEffect(() => {
    function onActivity() {
      activitySeq.current += 1;
      setActivityTick(activitySeq.current);
      setVisible(true);
    }
    document.addEventListener(desktopZoomActivityEvent, onActivity);
    return () => document.removeEventListener(desktopZoomActivityEvent, onActivity);
  }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!visible || pinned) return;
    timerRef.current = setTimeout(() => setVisible(false), hideDelayMs);
    return () => clearTimeout(timerRef.current);
  }, [visible, pinned, activityTick]);

  useEffect(() => {
    const element = popoverRef.current as
      | (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void })
      | null;
    if (!element || typeof element.showPopover !== 'function') return;
    try {
      if (visible) {
        if (element.matches(':popover-open')) element.hidePopover?.();
        element.showPopover();
      } else if (element.matches(':popover-open')) {
        element.hidePopover?.();
      }
    } catch {
      /* Ignore top-layer transition errors if element is detached. */
    }
  }, [visible, activityTick]);

  return (
    <div
      ref={popoverRef}
      popover="manual"
      hidden={!visible}
      className="desktop-zoom-indicator"
      role="status"
      aria-live="polite"
      aria-label={t('desktop.zoom.indicator')}
      onMouseEnter={() => setPinned(true)}
      onMouseLeave={() => setPinned(false)}
      onFocusCapture={() => setPinned(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPinned(false);
      }}
    >
      <button
        type="button"
        className="desktop-zoom-btn"
        aria-label={t('desktop.zoom.zoomOut')}
        disabled={zoom <= minDesktopZoom}
        onClick={() => zoomOutDesktop()}
      >
        -
      </button>
      <span className="desktop-zoom-value">{zoom}%</span>
      <button
        type="button"
        className="desktop-zoom-btn"
        aria-label={t('desktop.zoom.zoomIn')}
        disabled={zoom >= maxDesktopZoom}
        onClick={() => zoomInDesktop()}
      >
        +
      </button>
      {zoom !== 100 && (
        <button type="button" className="desktop-zoom-reset" onClick={() => resetDesktopZoom()}>
          {t('desktop.zoom.reset')}
        </button>
      )}
    </div>
  );
}
