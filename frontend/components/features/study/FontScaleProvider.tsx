"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "prep-font-scale";
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.75;
const STEP = 0.05;

interface FontScaleContextValue {
  scale: number;
  setScale: (scale: number) => void;
  resetScale: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

const FontScaleContext = createContext<FontScaleContextValue | null>(null);

function clampScale(value: number) {
  return Math.round(Math.min(MAX_SCALE, Math.max(MIN_SCALE, value)) * 100) / 100;
}

export function FontScaleProvider({ children }: { children: ReactNode }) {
  const [scale, setScaleState] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = parseFloat(stored);
        if (!Number.isNaN(parsed)) setScaleState(clampScale(parsed));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setScale = useCallback((value: number) => {
    const next = clampScale(value);
    setScaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      /* ignore */
    }
  }, []);

  const resetScale = useCallback(() => setScale(1), [setScale]);
  const zoomIn = useCallback(() => setScale(scale + STEP), [scale, setScale]);
  const zoomOut = useCallback(() => setScale(scale - STEP), [scale, setScale]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setScaleState((current) => {
        const delta = e.deltaY < 0 ? STEP : -STEP;
        const next = clampScale(current + delta);
        try {
          localStorage.setItem(STORAGE_KEY, String(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <FontScaleContext.Provider
      value={{ scale, setScale, resetScale, zoomIn, zoomOut }}
    >
      <div
        ref={containerRef}
        className="study-content-area study-readable min-h-0 flex flex-1 flex-col"
        style={{ "--prep-font-scale": scale } as React.CSSProperties}
      >
        {children}
      </div>
    </FontScaleContext.Provider>
  );
}

export function useFontScale() {
  const ctx = useContext(FontScaleContext);
  if (!ctx) {
    throw new Error("useFontScale must be used within FontScaleProvider");
  }
  return ctx;
}
