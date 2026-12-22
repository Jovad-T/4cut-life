import { useEffect, useState, type RefObject } from 'react';

export type UiScalePreference = 'auto' | 'compact' | 'normal' | 'large';

export interface TabletViewportInfo {
  width: number;
  height: number;
  dpr: number;
  orientation: 'landscape' | 'portrait';
  aspectRatio: number;
  isShortHeight: boolean;
  isWideTablet: boolean;
  autoScale: number;
  deviceLabel: string;
}

function computeViewportInfo(): TabletViewportInfo {
  if (typeof window === 'undefined') {
    return {
      width: 1180,
      height: 820,
      dpr: 2,
      orientation: 'landscape',
      aspectRatio: 1.44,
      isShortHeight: false,
      isWideTablet: true,
      autoScale: 1,
      deviceLabel: '태블릿 가로',
    };
  }

  const width = Math.round(window.visualViewport?.width || window.innerWidth);
  const height = Math.round(window.visualViewport?.height || window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const orientation: 'landscape' | 'portrait' = width >= height * 1.05 ? 'landscape' : 'portrait';
  const aspectRatio = Number((width / Math.max(1, height)).toFixed(2));
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  // Automatic optimal UI scale based on screen's shorter & longer dimensions:
  // - Small phones / compact 7-8" tablets: ~0.88 - 0.94
  // - Standard 10-11" tablets (iPad Air 820x1180, Galaxy Tab 800x1280): ~0.96 - 1.02
  // - Large 12.9-14.6" tablets (iPad Pro 13", Galaxy Tab Ultra, desktop): ~1.05 - 1.12
  let autoScale = 1;
  if (minDim < 500) {
    autoScale = 0.88;
  } else if (minDim < 720) {
    autoScale = 0.92;
  } else if (minDim < 860) {
    autoScale = 0.98;
  } else if (minDim < 1050) {
    autoScale = 1.04;
  } else {
    autoScale = 1.08;
  }

  // Slightly tighten vertical spacing on short landscape screens (e.g. 16:10 Galaxy Tab or 720p)
  const isShortHeight = height < 760;
  if (orientation === 'landscape' && isShortHeight) {
    autoScale = Math.min(autoScale, 0.92);
  }

  const isWideTablet = orientation === 'landscape' && width >= 860;

  let deviceLabel = '태블릿';
  if (maxDim < 740) {
    deviceLabel = '스마트폰';
  } else if (aspectRatio >= 1.55 || aspectRatio <= 0.65) {
    deviceLabel = orientation === 'landscape' ? '와이드 태블릿 가로 (16:10)' : '와이드 태블릿 세로';
  } else {
    deviceLabel = orientation === 'landscape' ? '클래식 태블릿 가로 (4:3)' : '클래식 태블릿 세로';
  }

  return {
    width,
    height,
    dpr,
    orientation,
    aspectRatio,
    isShortHeight,
    isWideTablet,
    autoScale,
    deviceLabel,
  };
}

export function useTabletViewport(preference: UiScalePreference = 'auto'): TabletViewportInfo {
  const [info, setInfo] = useState<TabletViewportInfo>(computeViewportInfo);

  useEffect(() => {
    let rafId = 0;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setInfo(computeViewportInfo());
      });
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  // Apply optimal root font-size dynamically so Tailwind rem spacing/typography scales cleanly
  useEffect(() => {
    const manualMultiplier =
      preference === 'compact'
        ? 0.9
        : preference === 'normal'
          ? 1
          : preference === 'large'
            ? 1.08
            : info.autoScale;

    const rootPx = Math.max(13, Math.min(18.5, 16 * manualMultiplier));
    document.documentElement.style.fontSize = `${rootPx.toFixed(2)}px`;

    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [info.autoScale, preference]);

  return info;
}

/**
 * Observes a container element and calculates the exact largest pixel box
 * that preserves `targetAspectRatio` (width / height) without clipping or distortion.
 */
export function useAspectFitBox(
  containerRef: RefObject<HTMLElement | null>,
  targetAspectRatio: number,
  padding = 0
): { width: number; height: number } {
  const [box, setBox] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const recalc = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(0, rect.width - padding * 2);
      const availH = Math.max(0, rect.height - padding * 2);
      if (availW <= 0 || availH <= 0) return;

      let fitW = availW;
      let fitH = fitW / targetAspectRatio;

      if (fitH > availH) {
        fitH = availH;
        fitW = fitH * targetAspectRatio;
      }

      setBox((prev) => {
        const nextW = Math.floor(fitW);
        const nextH = Math.floor(fitH);
        if (prev.width === nextW && prev.height === nextH) return prev;
        return { width: nextW, height: nextH };
      });
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    window.addEventListener('orientationchange', recalc);

    return () => {
      observer.disconnect();
      window.removeEventListener('orientationchange', recalc);
    };
  }, [containerRef, targetAspectRatio, padding]);

  return box;
}
