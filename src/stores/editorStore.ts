import { create } from 'zustand';
import {
  CanvasElement,
  Project,
  Page,
  DEFAULT_IMAGE_FILTERS,
  ImageElement,
  LayerMask,
} from '../types/editor';
import { storageService } from '../services/storageService';

export interface HistoryLogEntry {
  id: string;
  label: string;
  timestamp: number;
  elements: CanvasElement[];
}

export interface EditorState {
  project: Project;
  selectedId: string | null;
  selectedIds: string[];
  currentPageIndex: number;

  clipboard: CanvasElement | null;

  zoom: number;
  pan: { x: number; y: number };

  activeTab: 'templates' | 'elements' | 'text' | 'images' | 'ai' | 'brand' | 'layers';

  // History stack (kept compatible with past/future + named entries)
  past: CanvasElement[][];
  future: CanvasElement[][];
  historyEntries: HistoryLogEntry[];
  futureEntries: HistoryLogEntry[];

  autosaveStatus: 'saved' | 'saving' | 'unsaved';

  // Actions
  setActiveTab: (tab: EditorState['activeTab']) => void;
  setSelectedId: (id: string | null) => void;
  setSelectedIds: (ids: string[]) => void;
  toggleSelectId: (id: string) => void;
  addElement: (element: CanvasElement, historyLabel?: string) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>, historyLabel?: string) => void;
  updateElementsBatch: (updatesList: Array<{ id: string; updates: Partial<CanvasElement> }>, historyLabel?: string) => void;
  deleteElement: (id: string) => void;
  deleteSelected: () => void;
  duplicateElement: (id: string) => void;
  renameElement: (id: string, name: string) => void;
  reorderElements: (fromIndex: number, toIndex: number) => void;

  // Clipboard, Grouping & Alignment
  copySelected: () => void;
  cutSelected: () => void;
  pasteClipboard: () => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  mergeSelectedLayers: () => void;
  alignSelected: (direction: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  distributeSelected: (axis: 'horizontal' | 'vertical') => void;
  flipHorizontal: (id: string) => void;
  flipVertical: (id: string) => void;

  // Masks
  toggleMask: (id: string, shape?: 'rect' | 'ellipse') => void;
  invertMask: (id: string) => void;
  removeMask: (id: string) => void;

  // Multi-Page Management
  addPage: () => void;
  duplicatePage: (index: number) => void;
  deletePage: (index: number) => void;
  switchPage: (index: number) => void;

  // Layer hierarchy
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  toggleLock: (id: string) => void;
  toggleVisibility: (id: string) => void;

  // Viewport
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  resetViewport: () => void;

  // Undo / Redo / History Jump
  undo: () => void;
  redo: () => void;
  jumpToHistoryIndex: (index: number) => void;

  // Project configuration
  loadProject: (project: Project) => void;
  setDimensions: (width: number, height: number) => void;
  resizeImageDocument: (width: number, height: number, scaleContent: boolean) => void;
  rotateDocument: (degrees: 90 | -90 | 180) => void;
  setBackgroundColor: (color: string) => void;
  setTransparentBackground: (transparent: boolean) => void;
  setProjectTitle: (title: string) => void;
  saveCurrentProject: () => void;
}

const DEFAULT_PROJECT: Project = {
  id: 'proj_default',
  name: 'Untitled Design',
  width: 1280,
  height: 720,
  backgroundColor: '#0F0F14',
  transparentBackground: false,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  elements: [],
  pages: [
    {
      id: 'page_1',
      name: 'Page 1',
      elements: [],
    },
  ],
  currentPageIndex: 0,
};

const MAX_HISTORY = 50;

const cloneElements = (els: CanvasElement[]): CanvasElement[] => JSON.parse(JSON.stringify(els));

const recordHistory = (past: CanvasElement[][], current: CanvasElement[]): CanvasElement[][] => {
  const newPast = [...past, cloneElements(current)];
  if (newPast.length > MAX_HISTORY) newPast.shift();
  return newPast;
};

const makeHistoryEntry = (label: string, els: CanvasElement[]): HistoryLogEntry => ({
  id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  label,
  timestamp: Date.now(),
  elements: cloneElements(els),
});

const normalizeProjectPages = (project: Project): Project => {
  if (!project.pages || project.pages.length === 0) {
    return {
      ...project,
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          elements: project.elements || [],
          backgroundColor: project.backgroundColor,
        },
      ],
      currentPageIndex: 0,
    };
  }
  return project;
};

const migrateElement = (el: CanvasElement): CanvasElement => {
  if (el.type === 'image') {
    const img = el as ImageElement;
    return {
      ...img,
      originalSrc: img.originalSrc || img.src,
      filters: { ...DEFAULT_IMAGE_FILTERS, ...(img.filters ?? {}) },
    };
  }
  return el;
};

const migrateElements = (elements: CanvasElement[]): CanvasElement[] =>
  elements.map(migrateElement);

function syncCurrentPage(project: Project, currentPageIndex: number, newElements: CanvasElement[]): Project {
  const updatedPages = [...(project.pages || [])];
  if (updatedPages[currentPageIndex]) {
    updatedPages[currentPageIndex] = {
      ...updatedPages[currentPageIndex],
      elements: newElements,
    };
  }
  return {
    ...project,
    elements: newElements,
    pages: updatedPages,
    updatedAt: Date.now(),
  };
}

export const useEditorStore = create<EditorState>((set, get) => ({
  project: DEFAULT_PROJECT,
  selectedId: null,
  selectedIds: [],
  currentPageIndex: 0,
  clipboard: null,
  zoom: 1,
  pan: { x: 0, y: 0 },
  activeTab: 'templates',
  past: [],
  future: [],
  historyEntries: [],
  futureEntries: [],
  autosaveStatus: 'saved',

  setActiveTab: (tab) => set({ activeTab: tab }),

  setSelectedId: (id) => {
    if (!id) {
      set({ selectedId: null, selectedIds: [] });
      return;
    }
    // If element belongs to a group, select all members of the group unless single-selected via layers
    const el = get().project.elements.find((e) => e.id === id);
    if (el?.groupId) {
      const groupMembers = get().project.elements.filter((e) => e.groupId === el.groupId).map((e) => e.id);
      set({ selectedId: id, selectedIds: groupMembers });
    } else {
      set({ selectedId: id, selectedIds: [id] });
    }
  },

  setSelectedIds: (ids) => {
    set({
      selectedIds: ids,
      selectedId: ids[0] || null,
    });
  },

  toggleSelectId: (id) => {
    const current = get().selectedIds;
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    set({
      selectedIds: next,
      selectedId: next[0] || null,
    });
  },

  addElement: (element, historyLabel) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(historyLabel || `Añadir: ${element.name}`, project.elements)].slice(-MAX_HISTORY);
    const newElements = [...project.elements, migrateElement(element)];
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      selectedId: element.id,
      selectedIds: [element.id],
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  updateElement: (id, updates, historyLabel) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const target = project.elements.find((e) => e.id === id);
    if (!target) return;

    const newPast = recordHistory(past, project.elements);
    const label = historyLabel || `Editar: ${target.name}`;
    const newEntries = [...historyEntries, makeHistoryEntry(label, project.elements)].slice(-MAX_HISTORY);

    const newElements = project.elements.map((el) => (el.id === id ? ({ ...el, ...updates } as CanvasElement) : el));
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  updateElementsBatch: (updatesList, historyLabel = 'Transformar selección') => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const map = new Map(updatesList.map((u) => [u.id, u.updates]));
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(historyLabel, project.elements)].slice(-MAX_HISTORY);

    const newElements = project.elements.map((el) =>
      map.has(el.id) ? ({ ...el, ...map.get(el.id) } as CanvasElement) : el
    );
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  deleteElement: (id) => {
    const { project, past, historyEntries, selectedId, selectedIds, currentPageIndex } = get();
    const target = project.elements.find((e) => e.id === id);
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(`Eliminar: ${target?.name || 'Capa'}`, project.elements)].slice(-MAX_HISTORY);
    const newElements = project.elements.filter((el) => el.id !== id);
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    const nextIds = selectedIds.filter((x) => x !== id);
    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      selectedId: selectedId === id ? (nextIds[0] || null) : selectedId,
      selectedIds: nextIds,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  deleteSelected: () => {
    const { selectedIds, selectedId, project, past, historyEntries, currentPageIndex } = get();
    const idsToDelete = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
    if (idsToDelete.length === 0) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(`Eliminar (${idsToDelete.length})`, project.elements)].slice(-MAX_HISTORY);
    const newElements = project.elements.filter((el) => !idsToDelete.includes(el.id));
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      selectedId: null,
      selectedIds: [],
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  duplicateElement: (id) => {
    const { project } = get();
    const target = project.elements.find((el) => el.id === id);
    if (!target) return;

    const copy: CanvasElement = {
      ...JSON.parse(JSON.stringify(target)),
      id: 'el_' + Date.now() + Math.random().toString(36).substring(2, 6),
      name: `${target.name} (Copy)`,
      x: target.x + 25,
      y: target.y + 25,
      groupId: undefined,
      groupName: undefined,
    };
    get().addElement(copy, `Duplicar: ${target.name}`);
  },

  renameElement: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    get().updateElement(id, { name: trimmed }, `Renombrar capa`);
  },

  reorderElements: (fromIndex, toIndex) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Reordenar capas', project.elements)].slice(-MAX_HISTORY);

    const newElements = [...project.elements];
    const [moved] = newElements.splice(fromIndex, 1);
    newElements.splice(toIndex, 0, moved);
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  copySelected: () => {
    if (!window.dispatchEvent(new CustomEvent("vyra-pixel-clipboard", {cancelable:true,detail:"copy"}))) return;
    const { project, selectedId } = get();
    if (!selectedId) return;
    const target = project.elements.find((el) => el.id === selectedId);
    if (target) {
      set({ clipboard: JSON.parse(JSON.stringify(target)) });
    }
  },

  cutSelected: () => {
    if (!window.dispatchEvent(new CustomEvent("vyra-pixel-clipboard", {cancelable:true,detail:"cut"}))) return;
    const { selectedId } = get();
    if (!selectedId) return;
    const target = get().project.elements.find(el => el.id === selectedId);
    if (!target || target.locked) return;
    set({clipboard: JSON.parse(JSON.stringify(target))});
    get().deleteElement(selectedId);
  },

  pasteClipboard: () => {
    const { clipboard } = get();
    if (!clipboard) return;
    const pasted: CanvasElement = {
      ...JSON.parse(JSON.stringify(clipboard)),
      id: 'el_' + Date.now() + Math.random().toString(36).substring(2, 6),
      x: clipboard.x + 25,
      y: clipboard.y + 25,
    };
    get().addElement(pasted, `Pegar: ${pasted.name}`);
  },

  groupSelected: () => {
    const { selectedIds, project, past, historyEntries, currentPageIndex } = get();
    if (selectedIds.length < 2) return;

    const groupId = `grp_${Date.now()}`;
    const groupName = `Grupo (${selectedIds.length})`;
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Agrupar capas', project.elements)].slice(-MAX_HISTORY);

    const newElements = project.elements.map((el) =>
      selectedIds.includes(el.id) ? { ...el, groupId, groupName } : el
    );
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  ungroupSelected: () => {
    const { selectedIds, selectedId, project, past, historyEntries, currentPageIndex } = get();
    const targetEl = project.elements.find((e) => e.id === selectedId);
    const groupIdsToClear = new Set<string>();
    if (targetEl?.groupId) groupIdsToClear.add(targetEl.groupId);
    project.elements.forEach((e) => {
      if (selectedIds.includes(e.id) && e.groupId) groupIdsToClear.add(e.groupId);
    });
    if (groupIdsToClear.size === 0) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Desagrupar capas', project.elements)].slice(-MAX_HISTORY);
    const newElements = project.elements.map((el) =>
      el.groupId && groupIdsToClear.has(el.groupId)
        ? { ...el, groupId: undefined, groupName: undefined }
        : el
    );
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  mergeSelectedLayers: () => {
    const { selectedIds, project, past, historyEntries, currentPageIndex } = get();
    if (selectedIds.length < 2) return;
    const targets = project.elements.filter((el) => selectedIds.includes(el.id));
    if (targets.length < 2) return;

    // Bounding box of selected elements
    const minX = Math.min(...targets.map((t) => t.x));
    const minY = Math.min(...targets.map((t) => t.y));
    const maxX = Math.max(...targets.map((t) => t.x + t.width));
    const maxY = Math.max(...targets.map((t) => t.y + t.height));
    const w = Math.max(10, Math.round(maxX - minX));
    const h = Math.max(10, Math.round(maxY - minY));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      for (const el of targets) {
        ctx.save();
        ctx.globalAlpha = el.opacity;
        const rx = el.x - minX;
        const ry = el.y - minY;
        if (el.type === 'rect') {
          ctx.fillStyle = (el as any).fill || '#8B5CF6';
          ctx.fillRect(rx, ry, el.width, el.height);
        } else if (el.type === 'circle') {
          ctx.fillStyle = (el as any).fill || '#3B82F6';
          ctx.beginPath();
          ctx.arc(rx, ry, el.width / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (el.type === 'text') {
          const t = el as any;
          ctx.fillStyle = t.fill || '#FFFFFF';
          ctx.font = `${t.fontWeight || 'bold'} ${t.fontSize || 32}px ${t.fontFamily || 'Inter'}`;
          ctx.fillText(t.text || '', rx, ry + (t.fontSize || 32));
        }
        ctx.restore();
      }
    }

    const merged: ImageElement = {
      id: `merged_${Date.now()}`,
      name: 'Capa combinada',
      type: 'image',
      src: canvas.toDataURL('image/png'),
      originalSrc: canvas.toDataURL('image/png'),
      naturalWidth: w,
      naturalHeight: h,
      x: minX,
      y: minY,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      filters: { ...DEFAULT_IMAGE_FILTERS },
    };

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Combinar capas', project.elements)].slice(-MAX_HISTORY);
    const remaining = project.elements.filter((el) => !selectedIds.includes(el.id));
    const newElements = [...remaining, merged];
    const updatedProject = syncCurrentPage(project, currentPageIndex, newElements);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updatedProject,
      selectedId: merged.id,
      selectedIds: [merged.id],
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  alignSelected: (direction) => {
    const { project, selectedId, selectedIds, updateElement, updateElementsBatch } = get();
    const ids = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
    if (ids.length === 0) return;

    const batch: Array<{ id: string; updates: Partial<CanvasElement> }> = [];
    for (const id of ids) {
      const el = project.elements.find((e) => e.id === id);
      if (!el) continue;
      switch (direction) {
        case 'left': batch.push({ id, updates: { x: 0 } }); break;
        case 'center': batch.push({ id, updates: { x: Math.round(project.width / 2 - el.width / 2) } }); break;
        case 'right': batch.push({ id, updates: { x: Math.round(project.width - el.width) } }); break;
        case 'top': batch.push({ id, updates: { y: 0 } }); break;
        case 'middle': batch.push({ id, updates: { y: Math.round(project.height / 2 - el.height / 2) } }); break;
        case 'bottom': batch.push({ id, updates: { y: Math.round(project.height - el.height) } }); break;
      }
    }

    if (batch.length === 1) {
      updateElement(batch[0].id, batch[0].updates, `Alinear (${direction})`);
    } else if (batch.length > 1) {
      updateElementsBatch(batch, `Alinear selección (${direction})`);
    }
  },

  distributeSelected: (axis) => {
    const { project, selectedIds, updateElementsBatch } = get();
    if (selectedIds.length < 3) return;
    const items = project.elements.filter((e) => selectedIds.includes(e.id));
    if (items.length < 3) return;

    if (axis === 'horizontal') {
      const sorted = [...items].sort((a, b) => a.x - b.x);
      const firstX = sorted[0].x;
      const lastRight = sorted[sorted.length - 1].x + sorted[sorted.length - 1].width;
      const totalWidths = sorted.reduce((acc, el) => acc + el.width, 0);
      const gap = (lastRight - firstX - totalWidths) / (sorted.length - 1);
      let cursor = firstX;
      const batch = sorted.map((el) => {
        const res = { id: el.id, updates: { x: Math.round(cursor) } };
        cursor += el.width + gap;
        return res;
      });
      updateElementsBatch(batch, 'Distribuir horizontalmente');
    } else {
      const sorted = [...items].sort((a, b) => a.y - b.y);
      const firstY = sorted[0].y;
      const lastBottom = sorted[sorted.length - 1].y + sorted[sorted.length - 1].height;
      const totalHeights = sorted.reduce((acc, el) => acc + el.height, 0);
      const gap = (lastBottom - firstY - totalHeights) / (sorted.length - 1);
      let cursor = firstY;
      const batch = sorted.map((el) => {
        const res = { id: el.id, updates: { y: Math.round(cursor) } };
        cursor += el.height + gap;
        return res;
      });
      updateElementsBatch(batch, 'Distribuir verticalmente');
    }
  },

  flipHorizontal: (id) => {
    const { project, updateElement } = get();
    const el = project.elements.find((e) => e.id === id);
    if (el) {
      updateElement(id, { flipX: !el.flipX }, `Voltear horizontal: ${el.name}`);
    }
  },

  flipVertical: (id) => {
    const { project, updateElement } = get();
    const el = project.elements.find((e) => e.id === id);
    if (el) {
      updateElement(id, { flipY: !el.flipY }, `Voltear vertical: ${el.name}`);
    }
  },

  toggleMask: (id, shape = 'rect') => {
    const { project, updateElement } = get();
    const el = project.elements.find((e) => e.id === id);
    if (!el) return;
    if (!el.mask) {
      const mask: LayerMask = { enabled: true, inverted: false, shape };
      updateElement(id, { mask }, `Crear máscara: ${el.name}`);
    } else {
      updateElement(id, { mask: { ...el.mask, enabled: !el.mask.enabled } }, `Alternar máscara: ${el.name}`);
    }
  },

  invertMask: (id) => {
    const { project, updateElement } = get();
    const el = project.elements.find((e) => e.id === id);
    if (!el?.mask) return;
    updateElement(id, { mask: { ...el.mask, inverted: !el.mask.inverted } }, `Invertir máscara: ${el.name}`);
  },

  removeMask: (id) => {
    const { project, updateElement } = get();
    const el = project.elements.find((e) => e.id === id);
    if (!el) return;
    updateElement(id, { mask: undefined }, `Eliminar máscara: ${el.name}`);
  },

  // Multi-Page Management
  addPage: () => {
    const { project } = get();
    const pages = project.pages || [];
    const newPageNum = pages.length + 1;
    const newPage: Page = {
      id: 'page_' + Date.now(),
      name: `Page ${newPageNum}`,
      elements: [],
      backgroundColor: project.backgroundColor,
    };

    const updatedPages = [...pages, newPage];
    const newIndex = updatedPages.length - 1;

    set({
      project: { ...project, pages: updatedPages, elements: [] },
      currentPageIndex: newIndex,
      selectedId: null,
      selectedIds: [],
      past: [],
      future: [],
      historyEntries: [],
      futureEntries: [],
    });
    get().saveCurrentProject();
  },

  duplicatePage: (index) => {
    const { project } = get();
    const pages = project.pages || [];
    const target = pages[index];
    if (!target) return;

    const copy: Page = {
      id: 'page_' + Date.now(),
      name: `${target.name} (Copy)`,
      elements: cloneElements(target.elements),
      backgroundColor: target.backgroundColor,
    };

    const updatedPages = [...pages];
    updatedPages.splice(index + 1, 0, copy);

    set({
      project: { ...project, pages: updatedPages, elements: copy.elements },
      currentPageIndex: index + 1,
      selectedId: null,
      selectedIds: [],
      past: [],
      future: [],
      historyEntries: [],
      futureEntries: [],
    });
    get().saveCurrentProject();
  },

  deletePage: (index) => {
    const { project, currentPageIndex } = get();
    const pages = project.pages || [];
    if (pages.length <= 1) return;

    const updatedPages = pages.filter((_, i) => i !== index);
    const newIndex = Math.min(currentPageIndex, updatedPages.length - 1);

    set({
      project: { ...project, pages: updatedPages, elements: updatedPages[newIndex].elements },
      currentPageIndex: newIndex,
      selectedId: null,
      selectedIds: [],
      past: [],
      future: [],
      historyEntries: [],
      futureEntries: [],
    });
    get().saveCurrentProject();
  },

  switchPage: (index) => {
    const { project, currentPageIndex } = get();
    const pages = project.pages || [];
    if (index === currentPageIndex || !pages[index]) return;

    const updatedPages = [...pages];
    if (updatedPages[currentPageIndex]) {
      updatedPages[currentPageIndex] = {
        ...updatedPages[currentPageIndex],
        elements: project.elements,
      };
    }

    set({
      project: { ...project, pages: updatedPages, elements: updatedPages[index].elements || [] },
      currentPageIndex: index,
      selectedId: null,
      selectedIds: [],
      past: [],
      future: [],
      historyEntries: [],
      futureEntries: [],
    });
  },

  // Layer ordering
  bringForward: (id) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const idx = project.elements.findIndex((el) => el.id === id);
    if (idx === -1 || idx === project.elements.length - 1) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Subir capa', project.elements)].slice(-MAX_HISTORY);
    const newElements = [...project.elements];
    [newElements[idx], newElements[idx + 1]] = [newElements[idx + 1], newElements[idx]];

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: syncCurrentPage(project, currentPageIndex, newElements),
    });
    get().saveCurrentProject();
  },

  sendBackward: (id) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const idx = project.elements.findIndex((el) => el.id === id);
    if (idx <= 0) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Bajar capa', project.elements)].slice(-MAX_HISTORY);
    const newElements = [...project.elements];
    [newElements[idx], newElements[idx - 1]] = [newElements[idx - 1], newElements[idx]];

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: syncCurrentPage(project, currentPageIndex, newElements),
    });
    get().saveCurrentProject();
  },

  bringToFront: (id) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const idx = project.elements.findIndex((el) => el.id === id);
    if (idx === -1 || idx === project.elements.length - 1) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Traer al frente', project.elements)].slice(-MAX_HISTORY);
    const newElements = [...project.elements];
    const [target] = newElements.splice(idx, 1);
    newElements.push(target);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: syncCurrentPage(project, currentPageIndex, newElements),
    });
    get().saveCurrentProject();
  },

  sendToBack: (id) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const idx = project.elements.findIndex((el) => el.id === id);
    if (idx <= 0) return;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry('Enviar al fondo', project.elements)].slice(-MAX_HISTORY);
    const newElements = [...project.elements];
    const [target] = newElements.splice(idx, 1);
    newElements.unshift(target);

    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: syncCurrentPage(project, currentPageIndex, newElements),
    });
    get().saveCurrentProject();
  },

  toggleLock: (id) => {
    const el = get().project.elements.find((e) => e.id === id);
    if (el) get().updateElement(id, { locked: !el.locked }, el.locked ? 'Desbloquear capa' : 'Bloquear capa');
  },

  toggleVisibility: (id) => {
    const el = get().project.elements.find((e) => e.id === id);
    if (el) get().updateElement(id, { visible: !el.visible }, el.visible ? 'Ocultar capa' : 'Mostrar capa');
  },

  // Viewport
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(5, zoom)) }),
  setPan: (pan) => set({ pan }),
  resetViewport: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  // Undo / Redo
  undo: () => {
    const { past, future, historyEntries, futureEntries, project, currentPageIndex } = get();
    if (past.length === 0) return;

    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    const newFuture = [project.elements, ...future];

    const lastEntry = historyEntries[historyEntries.length - 1];
    const newEntries = historyEntries.slice(0, -1);
    const newFutureEntries = lastEntry
      ? [makeHistoryEntry(lastEntry.label, project.elements), ...futureEntries]
      : futureEntries;

    set({
      past: newPast,
      future: newFuture,
      historyEntries: newEntries,
      futureEntries: newFutureEntries,
      project: syncCurrentPage(project, currentPageIndex, previous),
    });
    get().saveCurrentProject();
  },

  redo: () => {
    const { past, future, historyEntries, futureEntries, project, currentPageIndex } = get();
    if (future.length === 0) return;

    const next = future[0];
    const newFuture = future.slice(1);
    const newPast = [...past, project.elements];

    const nextEntry = futureEntries[0];
    const newFutureEntries = futureEntries.slice(1);
    const newEntries = nextEntry
      ? [...historyEntries, makeHistoryEntry(nextEntry.label, project.elements)]
      : historyEntries;

    set({
      past: newPast,
      future: newFuture,
      historyEntries: newEntries,
      futureEntries: newFutureEntries,
      project: syncCurrentPage(project, currentPageIndex, next),
    });
    get().saveCurrentProject();
  },

  jumpToHistoryIndex: (index) => {
    const { historyEntries, project, currentPageIndex } = get();
    if (index < 0 || index >= historyEntries.length) return;
    const targetState = historyEntries[index].elements;
    const newPast = historyEntries.slice(0, index).map((e) => cloneElements(e.elements));
    const newFuture = [
      ...historyEntries.slice(index + 1).map((e) => cloneElements(e.elements)),
      cloneElements(project.elements),
    ];

    set({
      past: newPast,
      future: newFuture,
      historyEntries: historyEntries.slice(0, index),
      futureEntries: historyEntries.slice(index + 1),
      project: syncCurrentPage(project, currentPageIndex, cloneElements(targetState)),
    });
    get().saveCurrentProject();
  },

  // Project management
  loadProject: (project) => {
    const normalized = normalizeProjectPages(project);
    const migratedElements = migrateElements(normalized.elements);
    const migratedPages = normalized.pages?.map((p) => ({
      ...p,
      elements: migrateElements(p.elements),
    }));
    set({
      project: { ...normalized, elements: migratedElements, pages: migratedPages },
      selectedId: null,
      selectedIds: [],
      currentPageIndex: 0,
      past: [],
      future: [],
      historyEntries: [],
      futureEntries: [],
      autosaveStatus: 'saved',
    });
  },

  setDimensions: (width, height) => {
    const { project } = get();
    set({
      project: { ...project, width, height, updatedAt: Date.now() },
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  resizeImageDocument: (newWidth, newHeight, scaleContent) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const w = Math.max(32, Math.round(newWidth));
    const h = Math.max(32, Math.round(newHeight));
    const sx = w / project.width;
    const sy = h / project.height;

    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(scaleContent ? `Redimensionar imagen (${w}×${h})` : `Tamaño lienzo (${w}×${h})`, project.elements)].slice(-MAX_HISTORY);

    const newElements = scaleContent
      ? project.elements.map((el) => ({
          ...el,
          x: Math.round(el.x * sx),
          y: Math.round(el.y * sy),
          width: Math.max(10, Math.round(el.width * sx)),
          height: Math.max(10, Math.round(el.height * sy)),
          ...(el.type === 'text' ? { fontSize: Math.max(8, Math.round((el as any).fontSize * ((sx + sy) / 2))) } : {}),
        }))
      : project.elements;

    const updated = syncCurrentPage({ ...project, width: w, height: h }, currentPageIndex, newElements);
    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updated,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  rotateDocument: (degrees) => {
    const { project, past, historyEntries, currentPageIndex } = get();
    const newPast = recordHistory(past, project.elements);
    const newEntries = [...historyEntries, makeHistoryEntry(`Rotar documento ${degrees}°`, project.elements)].slice(-MAX_HISTORY);
    const swapDims = Math.abs(degrees) === 90;
    const newW = swapDims ? project.height : project.width;
    const newH = swapDims ? project.width : project.height;

    const newElements = project.elements.map((el) => {
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      let ncx = cx, ncy = cy;
      if (degrees === 90) {
        ncx = project.height - cy;
        ncy = cx;
      } else if (degrees === -90) {
        ncx = cy;
        ncy = project.width - cx;
      } else {
        ncx = project.width - cx;
        ncy = project.height - cy;
      }
      return {
        ...el,
        x: Math.round(ncx - el.width / 2),
        y: Math.round(ncy - el.height / 2),
        rotation: (el.rotation + degrees + 360) % 360,
      };
    });

    const updated = syncCurrentPage({ ...project, width: newW, height: newH }, currentPageIndex, newElements);
    set({
      past: newPast,
      future: [],
      historyEntries: newEntries,
      futureEntries: [],
      project: updated,
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  setBackgroundColor: (color) => {
    const { project } = get();
    set({
      project: { ...project, backgroundColor: color, transparentBackground: false, updatedAt: Date.now() },
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  setTransparentBackground: (transparent) => {
    const { project } = get();
    set({
      project: { ...project, transparentBackground: transparent, updatedAt: Date.now() },
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  setProjectTitle: (title) => {
    const { project } = get();
    set({
      project: { ...project, name: title, updatedAt: Date.now() },
      autosaveStatus: 'unsaved',
    });
    get().saveCurrentProject();
  },

  saveCurrentProject: () => {
    set({ autosaveStatus: 'saving' });
    const { project } = get();
    storageService.saveProject(project);
    setTimeout(() => {
      set({ autosaveStatus: 'saved' });
    }, 300);
  },
}));
