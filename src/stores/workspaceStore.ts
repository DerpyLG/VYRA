import { create } from 'zustand';
import { ShapeKind } from '../types/editor';

export type WorkspaceLayoutId = 'creative' | 'pro' | 'ai';

export type ToolId =
  | 'move'
  | 'marquee-rect'
  | 'marquee-ellipse'
  | 'lasso'
  | 'magic-wand'
  | 'object-select'
  | 'crop'
  | 'transform'
  | 'eyedropper'
  | 'brush'
  | 'pencil'
  | 'eraser'
  | 'restore-brush'
  | 'mask-hide'
  | 'mask-reveal'
  | 'heal'
  | 'clone'
  | 'bucket'
  | 'gradient'
  | 'blur-tool'
  | 'sharpen-tool'
  | 'pen'
  | 'text'
  | 'shape'
  | 'hand'
  | 'zoom';

export type AssetCategoryTab =
  | 'templates'
  | 'elements'
  | 'images'
  | 'text'
  | 'shapes'
  | 'icons'
  | 'stickers'
  | 'frames'
  | 'textures'
  | 'visuals'
  | 'uploads'
  | 'brand'
  | 'ai-assets';

export type RightInspectorTab =
  | 'properties'
  | 'adjustments'
  | 'effects'
  | 'layers'
  | 'history'
  | 'ai';

export interface GuideLine {
  id: string;
  orientation: 'h' | 'v';
  position: number;
}

export interface SelectionRegion {
  type: 'rect' | 'ellipse' | 'lasso';
  x: number;
  y: number;
  width: number;
  height: number;
  points?: number[];
  inverted?: boolean;
  feather?: number;
}

export interface WorkspacePreferences {
  workspace: WorkspaceLayoutId;
  leftPanelOpen: boolean;
  leftPanelWidth: number;
  rightPanelOpen: boolean;
  rightPanelWidth: number;
  showRulers: boolean;
  showGrid: boolean;
  showGuides: boolean;
  snapToGrid: boolean;
  snapToGuides: boolean;
  gridSize: number;
  uiScale: number;
}

const PREFS_KEY = 'vyra_workspace_prefs';

const DEFAULT_PREFS: WorkspacePreferences = {
  workspace: 'pro',
  leftPanelOpen: true,
  leftPanelWidth: 276,
  rightPanelOpen: true,
  rightPanelWidth: 304,
  showRulers: true,
  showGrid: false,
  showGuides: true,
  snapToGrid: false,
  snapToGuides: true,
  gridSize: 24,
  uiScale: 1,
};

function loadSavedPrefs(): WorkspacePreferences {
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
      }
    }
  } catch {}
  return DEFAULT_PREFS;
}

function savePrefs(prefs: WorkspacePreferences) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {}
}

interface WorkspaceState extends WorkspacePreferences {
  activeTool: ToolId;
  activeAssetTab: AssetCategoryTab;
  activeRightTab: RightInspectorTab;

  // Tool parameters
  foregroundColor: string;
  backgroundColor: string;
  brushSize: number;
  brushHardness: number; // 0 to 1
  brushOpacity: number;  // 0 to 1
  brushFlow: number;     // 0 to 1
  wandContiguous: boolean;
  wandTolerance: number; // 0 to 150
  selectionFeather: number;
  selectionMode: 'new' | 'add' | 'subtract';
  gradientType: 'linear' | 'radial';
  shapeToolKind: ShapeKind;
  cloneSource: { x: number; y: number } | null;

  // Canvas & Navigation
  customGuides: GuideLine[];
  activeSelection: SelectionRegion | null;
  openProjectIds: string[];
  cursorPos: { x: number; y: number } | null;
  isFullscreen: boolean;

  // Modals
  isPreferencesOpen: boolean;
  isShortcutsOpen: boolean;
  isAboutOpen: boolean;
  isDiagnosticsOpen: boolean;
  isImageSizeOpen: boolean;
  isCanvasSizeOpen: boolean;

  // Actions
  setWorkspace: (ws: WorkspaceLayoutId) => void;
  setActiveTool: (tool: ToolId) => void;
  setActiveAssetTab: (tab: AssetCategoryTab) => void;
  setActiveRightTab: (tab: RightInspectorTab) => void;
  toggleLeftPanel: (open?: boolean) => void;
  toggleRightPanel: (open?: boolean) => void;
  setLeftPanelWidth: (w: number) => void;
  setRightPanelWidth: (w: number) => void;

  setForegroundColor: (hex: string) => void;
  setBackgroundColor: (hex: string) => void;
  swapColors: () => void;
  resetColors: () => void;
  setBrushSize: (s: number) => void;
  setBrushHardness: (h: number) => void;
  setBrushOpacity: (o: number) => void;
  setBrushFlow: (f: number) => void;
  setWandContiguous: (value: boolean) => void;
  setWandTolerance: (t: number) => void;
  setSelectionFeather: (f: number) => void;
  setSelectionMode: (m: 'new' | 'add' | 'subtract') => void;
  setGradientType: (t: 'linear' | 'radial') => void;
  setShapeToolKind: (kind: ShapeKind) => void;
  setCloneSource: (pt: { x: number; y: number } | null) => void;

  toggleRulers: () => void;
  toggleGrid: () => void;
  toggleGuides: () => void;
  toggleSnapToGrid: () => void;
  toggleSnapToGuides: () => void;
  setGridSize: (size: number) => void;
  setUiScale: (scale: number) => void;
  addGuide: (orientation: 'h' | 'v', position: number) => void;
  removeGuide: (id: string) => void;
  clearGuides: () => void;

  setActiveSelection: (sel: SelectionRegion | null) => void;
  invertSelection: (canvasW: number, canvasH: number) => void;
  expandSelection: (px: number, canvasW: number, canvasH: number) => void;
  selectAll: (canvasW: number, canvasH: number) => void;

  registerOpenProject: (id: string) => void;
  closeProjectTab: (id: string) => string | null;
  setCursorPos: (pos: { x: number; y: number } | null) => void;
  setIsFullscreen: (fs: boolean) => void;

  setModalOpen: (modal: 'preferences' | 'shortcuts' | 'about' | 'diagnostics' | 'imageSize' | 'canvasSize', open: boolean) => void;
  resetWorkspace: () => void;
}

const initialPrefs = loadSavedPrefs();

const extractPrefs = (s: WorkspaceState): WorkspacePreferences => ({
  workspace: s.workspace,
  leftPanelOpen: s.leftPanelOpen,
  leftPanelWidth: s.leftPanelWidth,
  rightPanelOpen: s.rightPanelOpen,
  rightPanelWidth: s.rightPanelWidth,
  showRulers: s.showRulers,
  showGrid: s.showGrid,
  showGuides: s.showGuides,
  snapToGrid: s.snapToGrid,
  snapToGuides: s.snapToGuides,
  gridSize: s.gridSize,
  uiScale: s.uiScale,
});

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  ...initialPrefs,
  activeTool: 'move',
  activeAssetTab: initialPrefs.workspace === 'ai' ? 'ai-assets' : 'templates',
  activeRightTab: initialPrefs.workspace === 'ai' ? 'ai' : initialPrefs.workspace === 'pro' ? 'layers' : 'properties',

  foregroundColor: '#8B5CF6',
  backgroundColor: '#0B0B0E',
  brushSize: 24,
  brushHardness: 0.8,
  brushOpacity: 1,
  brushFlow: 1,
  wandContiguous: true,
  wandTolerance: 32,
  selectionFeather: 0,
  selectionMode: 'new',
  gradientType: 'linear',
  shapeToolKind: 'rect',
  cloneSource: null,

  customGuides: [],
  activeSelection: null,
  openProjectIds: [],
  cursorPos: null,
  isFullscreen: false,

  isPreferencesOpen: false,
  isShortcutsOpen: false,
  isAboutOpen: false,
  isDiagnosticsOpen: false,
  isImageSizeOpen: false,
  isCanvasSizeOpen: false,

  setWorkspace: (ws) => {
    set((s) => {
      const next: Partial<WorkspaceState> = {
        workspace: ws,
        leftPanelOpen: true,
        rightPanelOpen: true,
        activeAssetTab:
          ws === 'creative' ? 'templates' : ws === 'ai' ? 'ai-assets' : 'images',
        activeRightTab:
          ws === 'creative' ? 'properties' : ws === 'ai' ? 'ai' : 'layers',
      };
      const merged = { ...s, ...next };
      savePrefs(extractPrefs(merged));
      return next;
    });
  },

  setActiveTool: (tool) => set({ activeTool: tool, ...(tool === 'crop' ? { activeRightTab: 'properties' as const, rightPanelOpen: true } : {}) }),
  setActiveAssetTab: (tab) => set({ activeAssetTab: tab, leftPanelOpen: true }),
  setActiveRightTab: (tab) => set({ activeRightTab: tab, rightPanelOpen: true }),

  toggleLeftPanel: (open) =>
    set((s) => {
      const leftPanelOpen = open !== undefined ? open : !s.leftPanelOpen;
      const merged = { ...s, leftPanelOpen };
      savePrefs(extractPrefs(merged));
      return { leftPanelOpen };
    }),

  toggleRightPanel: (open) =>
    set((s) => {
      const rightPanelOpen = open !== undefined ? open : !s.rightPanelOpen;
      const merged = { ...s, rightPanelOpen };
      savePrefs(extractPrefs(merged));
      return { rightPanelOpen };
    }),

  setLeftPanelWidth: (w) =>
    set((s) => {
      const leftPanelWidth = Math.max(220, Math.min(440, w));
      savePrefs(extractPrefs({ ...s, leftPanelWidth }));
      return { leftPanelWidth };
    }),

  setRightPanelWidth: (w) =>
    set((s) => {
      const rightPanelWidth = Math.max(260, Math.min(480, w));
      savePrefs(extractPrefs({ ...s, rightPanelWidth }));
      return { rightPanelWidth };
    }),

  setForegroundColor: (hex) => set({ foregroundColor: hex }),
  setBackgroundColor: (hex) => set({ backgroundColor: hex }),
  swapColors: () =>
    set((s) => ({
      foregroundColor: s.backgroundColor,
      backgroundColor: s.foregroundColor,
    })),
  resetColors: () => set({ foregroundColor: '#FFFFFF', backgroundColor: '#000000' }),

  setBrushSize: (s) => set({ brushSize: Math.max(1, Math.min(300, s)) }),
  setBrushHardness: (h) => set({ brushHardness: Math.max(0, Math.min(1, h)) }),
  setBrushOpacity: (o) => set({ brushOpacity: Math.max(0.05, Math.min(1, o)) }),
  setBrushFlow: (f) => set({ brushFlow: Math.max(0.05, Math.min(1, f)) }),
  setWandContiguous: (value) => set({ wandContiguous: value }),
  setWandTolerance: (t) => set({ wandTolerance: Math.max(0, Math.min(150, t)) }),
  setSelectionFeather: (f) => set({ selectionFeather: Math.max(0, Math.min(60, f)) }),
  setSelectionMode: (m) => set({ selectionMode: m }),
  setGradientType: (t) => set({ gradientType: t }),
  setShapeToolKind: (kind) => set({ shapeToolKind: kind }),
  setCloneSource: (pt) => set({ cloneSource: pt }),

  toggleRulers: () =>
    set((s) => {
      const showRulers = !s.showRulers;
      savePrefs(extractPrefs({ ...s, showRulers }));
      return { showRulers };
    }),
  toggleGrid: () =>
    set((s) => {
      const showGrid = !s.showGrid;
      savePrefs(extractPrefs({ ...s, showGrid }));
      return { showGrid };
    }),
  toggleGuides: () =>
    set((s) => {
      const showGuides = !s.showGuides;
      savePrefs(extractPrefs({ ...s, showGuides }));
      return { showGuides };
    }),
  toggleSnapToGrid: () =>
    set((s) => {
      const snapToGrid = !s.snapToGrid;
      savePrefs(extractPrefs({ ...s, snapToGrid }));
      return { snapToGrid };
    }),
  toggleSnapToGuides: () =>
    set((s) => {
      const snapToGuides = !s.snapToGuides;
      savePrefs(extractPrefs({ ...s, snapToGuides }));
      return { snapToGuides };
    }),
  setGridSize: (size) =>
    set((s) => {
      const gridSize = Math.max(8, Math.min(128, size));
      savePrefs(extractPrefs({ ...s, gridSize }));
      return { gridSize };
    }),
  setUiScale: (scale) =>
    set((s) => {
      const uiScale = Math.max(0.85, Math.min(1.25, scale));
      savePrefs(extractPrefs({ ...s, uiScale }));
      return { uiScale };
    }),

  addGuide: (orientation, position) =>
    set((s) => ({
      customGuides: [
        ...s.customGuides,
        { id: `guide_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, orientation, position: Math.round(position) },
      ],
      showGuides: true,
    })),

  removeGuide: (id) =>
    set((s) => ({ customGuides: s.customGuides.filter((g) => g.id !== id) })),

  clearGuides: () => set({ customGuides: [] }),

  setActiveSelection: (sel) => set({ activeSelection: sel }),

  invertSelection: (canvasW, canvasH) =>
    set((s) => {
      if (!s.activeSelection) {
        return {
          activeSelection: { type: 'rect', x: 0, y: 0, width: canvasW, height: canvasH, inverted: false },
        };
      }
      return {
        activeSelection: { ...s.activeSelection, inverted: !s.activeSelection.inverted },
      };
    }),

  expandSelection: (px, canvasW, canvasH) =>
    set((s) => {
      if (!s.activeSelection) return {};
      const sel = s.activeSelection;
      const nx = Math.max(0, sel.x - px);
      const ny = Math.max(0, sel.y - px);
      const nw = Math.min(canvasW - nx, Math.max(8, sel.width + px * 2));
      const nh = Math.min(canvasH - ny, Math.max(8, sel.height + px * 2));
      return { activeSelection: { ...sel, x: nx, y: ny, width: nw, height: nh } };
    }),

  selectAll: (canvasW, canvasH) =>
    set({
      activeSelection: { type: 'rect', x: 0, y: 0, width: canvasW, height: canvasH, inverted: false },
    }),

  registerOpenProject: (id) =>
    set((s) => ({
      openProjectIds: s.openProjectIds.includes(id) ? s.openProjectIds : [...s.openProjectIds, id],
    })),

  closeProjectTab: (id) => {
    const remaining = get().openProjectIds.filter((pid) => pid !== id);
    set({ openProjectIds: remaining });
    return remaining[0] || null;
  },

  setCursorPos: (pos) => set({ cursorPos: pos }),
  setIsFullscreen: (fs) => set({ isFullscreen: fs }),

  setModalOpen: (modal, open) => {
    const map = {
      preferences: 'isPreferencesOpen',
      shortcuts: 'isShortcutsOpen',
      about: 'isAboutOpen',
      diagnostics: 'isDiagnosticsOpen',
      imageSize: 'isImageSizeOpen',
      canvasSize: 'isCanvasSizeOpen',
    } as const;
    set({ [map[modal]]: open } as any);
  },

  resetWorkspace: () => {
    savePrefs(DEFAULT_PREFS);
    set({
      ...DEFAULT_PREFS,
      activeTool: 'move',
      activeAssetTab: 'templates',
      activeRightTab: 'layers',
    });
  },
}));
