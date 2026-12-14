/**
 * presetsStore.ts
 * Zustand store for user-saved image filter presets.
 * Persists to localStorage. Supports save, rename, delete, and apply.
 */

import { create } from 'zustand';
import { ImageFilters, DEFAULT_IMAGE_FILTERS } from '../types/editor';

export interface SavedPreset {
  id: string;
  name: string;
  filters: Partial<ImageFilters>;
  createdAt: number;
}

interface PresetsState {
  presets: SavedPreset[];
  savePreset: (name: string, filters: Partial<ImageFilters>) => string;
  renamePreset: (id: string, name: string) => void;
  deletePreset: (id: string) => void;
  loadPresetsFromStorage: () => void;
  persistToStorage: () => void;
}

const STORAGE_KEY = 'vyra_image_presets';

export const usePresetsStore = create<PresetsState>((set, get) => ({
  presets: [],

  savePreset: (name: string, filters: Partial<ImageFilters>) => {
    const id = `preset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const preset: SavedPreset = {
      id,
      name: name.trim() || `Preset ${get().presets.length + 1}`,
      filters: { ...filters },
      createdAt: Date.now(),
    };
    set((s) => ({ presets: [preset, ...s.presets] }));
    get().persistToStorage();
    return id;
  },

  renamePreset: (id: string, name: string) => {
    set((s) => ({
      presets: s.presets.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)),
    }));
    get().persistToStorage();
  },

  deletePreset: (id: string) => {
    set((s) => ({ presets: s.presets.filter((p) => p.id !== id) }));
    get().persistToStorage();
  },

  loadPresetsFromStorage: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const presets = JSON.parse(raw) as SavedPreset[];
        set({ presets });
      }
    } catch {
      // non-fatal
    }
  },

  persistToStorage: () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(get().presets));
    } catch {
      // non-fatal
    }
  },
}));

