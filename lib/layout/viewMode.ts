'use client';

import { useState, useEffect } from 'react';

export type ViewMode = 'list' | 'grid';

const VIEW_MODE_STORAGE_KEY = 'rankcity_card_view_mode';

let globalViewMode: ViewMode = 'list';
const listeners = new Set<(mode: ViewMode) => void>();

export function setGlobalViewMode(mode: ViewMode) {
  globalViewMode = mode;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {}
  }
  listeners.forEach((listener) => listener(mode));
}

export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  // Always initialize identically on SSR and client first pass to prevent hydration mismatch
  const [mode, setMode] = useState<ViewMode>('list');

  useEffect(() => {
    // Sync with storage on mount
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === 'grid' || saved === 'list') {
        setMode(saved);
        globalViewMode = saved;
      }
    } catch {}

    const handleUpdate = (newMode: ViewMode) => setMode(newMode);
    listeners.add(handleUpdate);
    return () => {
      listeners.delete(handleUpdate);
    };
  }, []);

  const updateMode = (newMode: ViewMode) => {
    setGlobalViewMode(newMode);
  };

  return [mode, updateMode];
}

