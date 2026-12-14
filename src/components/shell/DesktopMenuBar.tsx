import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Download,
  Undo2,
  Redo2,
  Cpu,
  FolderOpen,
  FilePlus,
  Save,
  Sparkles,
  CheckCircle2,
  Clock,
  Layout,
  Monitor,
  Layers as LayersIcon,
  Wand2,
} from 'lucide-react';
import Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import { useProjectStore } from '../../stores/projectStore';
import { useWorkspaceStore, WorkspaceLayoutId } from '../../stores/workspaceStore';
import { useAIStore } from '../../stores/aiStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { storageService } from '../../services/storageService';
import { computeAutoCorrectionFilters } from '../../services/imageProcessor';
import { ImageElement, TextElement, ShapeElement } from '../../types/editor';

interface MenuItem {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  badge?: string;
  dividerAfter?: boolean;
  checked?: boolean;
  onClick?: () => void;
}

interface DesktopMenuBarProps {
  stageRef: React.RefObject<Konva.Stage | null>;
  onOpenExport: () => void;
  onOpenModelManager: () => void;
  onImportImage: () => void;
  onNewProject: () => void;
}

export const DesktopMenuBar: React.FC<DesktopMenuBarProps> = ({
  stageRef,
  onOpenExport,
  onOpenModelManager,
  onImportImage,
  onNewProject,
}) => {
  const {
    project,
    selectedId,
    selectedIds,
    setProjectTitle,
    undo,
    redo,
    past,
    future,
    cutSelected,
    copySelected,
    pasteClipboard,
    duplicateElement,
    deleteSelected,
    groupSelected,
    ungroupSelected,
    mergeSelectedLayers,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    toggleLock,
    toggleMask,
    flipHorizontal,
    flipVertical,
    rotateDocument,
    updateElement,
    addElement,
    loadProject,
    saveCurrentProject,
    autosaveStatus,
    zoom,
    setZoom,
    resetViewport,
  } = useEditorStore();

  const { projects, openDashboard, loadProjects } = useProjectStore();
  const {
    workspace,
    setWorkspace,
    setActiveTool,
    setActiveRightTab,
    toggleLeftPanel,
    toggleRightPanel,
    leftPanelOpen,
    rightPanelOpen,
    showRulers,
    showGrid,
    showGuides,
    snapToGrid,
    toggleRulers,
    toggleGrid,
    toggleGuides,
    toggleSnapToGrid,
    selectAll,
    setActiveSelection,
    invertSelection,
    expandSelection,
    openProjectIds,
    registerOpenProject,
    closeProjectTab,
    setModalOpen,
    resetWorkspace,
    isFullscreen,
    setIsFullscreen,
  } = useWorkspaceStore();

  const { comfyConfig, ollamaConfig } = useAIStore();
  const { openWizard } = useAISetupStore();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(project.name);
  const menuBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerOpenProject(project.id);
    loadProjects();
  }, [project.id, registerOpenProject, loadProjects]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedEl = project.elements.find((e) => e.id === selectedId);
  const isImageSelected = selectedEl?.type === 'image';

  const handleToggleFullscreen = async () => {
    try {
      if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
        const { invoke } = await import('@tauri-apps/api/core');
        const next = await invoke<boolean>('toggle_fullscreen');
        setIsFullscreen(next);
        return;
      }
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {}
  };

  const handleSaveAs = () => {
    const copyName = `${project.name} (Copia)`;
    const clone = {
      ...JSON.parse(JSON.stringify(project)),
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: copyName,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    storageService.saveProject(clone);
    loadProject(clone);
    loadProjects();
  };

  const handleAutoCorrect = async () => {
    if (!isImageSelected) return;
    const img = selectedEl as ImageElement;
    const auto = await computeAutoCorrectionFilters(img.src);
    updateElement(
      img.id,
      { filters: { ...img.filters, ...auto } },
      'Corrección automática de color'
    );
    setActiveRightTab('adjustments');
  };

  const applyFilterPresetToImage = (preset: string, label: string) => {
    if (!isImageSelected) {
      setActiveRightTab('adjustments');
      return;
    }
    const img = selectedEl as ImageElement;
    updateElement(
      img.id,
      { filters: { ...img.filters, filterPreset: preset, filterIntensity: 1 } },
      `Filtro: ${label}`
    );
    setActiveRightTab('adjustments');
  };

  const handleAddNewEmptyLayer = () => {
    const rect: ShapeElement = {
      id: `layer_${Date.now()}`,
      name: `Capa ${project.elements.length + 1}`,
      type: 'rect',
      shapeKind: 'rect',
      x: Math.round(project.width / 2 - 120),
      y: Math.round(project.height / 2 - 80),
      width: 240,
      height: 160,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#8B5CF6',
      stroke: '#C4B5FD',
      strokeWidth: 0,
      cornerRadius: 8,
    };
    addElement(rect, 'Nueva capa');
  };

  const menus: Record<string, MenuItem[]> = {
    Archivo: [
      { label: 'Nuevo proyecto...', shortcut: 'Ctrl+N', onClick: onNewProject },
      { label: 'Abrir proyecto...', shortcut: 'Ctrl+O', onClick: openDashboard },
      { label: 'Abrir recientes', onClick: openDashboard, dividerAfter: true },
      { label: 'Importar imágenes...', shortcut: 'Ctrl+I', onClick: onImportImage, dividerAfter: true },
      { label: 'Guardar', shortcut: 'Ctrl+S', onClick: saveCurrentProject },
      { label: 'Guardar como copia...', shortcut: 'Ctrl+Shift+S', onClick: handleSaveAs },
      { label: 'Exportar...', shortcut: 'Ctrl+E', onClick: onOpenExport, dividerAfter: true },
      { label: 'Configuración del documento...', disabled: true, badge: 'Próx.' },
      { label: 'Cerrar proyecto', onClick: openDashboard },
    ],
    Edición: [
      { label: 'Deshacer', shortcut: 'Ctrl+Z', disabled: past.length === 0, onClick: undo },
      { label: 'Rehacer', shortcut: 'Ctrl+Y', disabled: future.length === 0, onClick: redo, dividerAfter: true },
      { label: 'Cortar', shortcut: 'Ctrl+X', disabled: !selectedId, onClick: cutSelected },
      { label: 'Copiar', shortcut: 'Ctrl+C', disabled: !selectedId, onClick: copySelected },
      { label: 'Pegar', shortcut: 'Ctrl+V', onClick: pasteClipboard },
      { label: 'Duplicar', shortcut: 'Ctrl+D', disabled: !selectedId, onClick: () => selectedId && duplicateElement(selectedId) },
      { label: 'Eliminar', shortcut: 'Supr', disabled: selectedIds.length === 0 && !selectedId, onClick: deleteSelected, dividerAfter: true },
      { label: 'Transformación libre', disabled: true, badge: 'Próx.' },
      { label: 'Preferencias...', disabled: true, badge: 'Próx.' },
    ],
    Imagen: [
      { label: 'Tamaño de imagen...', disabled: true, badge: 'Próx.' },
      { label: 'Tamaño del lienzo...', disabled: true, badge: 'Próx.' },
      { label: 'Recortar', disabled: !isImageSelected, onClick: () => { setActiveTool('crop'); setActiveRightTab('properties'); } },
      { label: 'Rotar 90° horario', onClick: () => rotateDocument(90) },
      { label: 'Rotar 90° antihorario', onClick: () => rotateDocument(-90) },
      { label: 'Voltear horizontalmente', disabled: !selectedId, onClick: () => selectedId && flipHorizontal(selectedId) },
      { label: 'Voltear verticalmente', disabled: !selectedId, onClick: () => selectedId && flipVertical(selectedId), dividerAfter: true },
      { label: 'Ajustes de color...', onClick: () => setActiveRightTab('adjustments') },
      { label: 'Corrección automática', disabled: !isImageSelected, onClick: handleAutoCorrect },
      { label: 'Cambiar resolución (Exportar)...', onClick: onOpenExport },
    ],
    Capas: [
      { label: 'Nueva capa', shortcut: 'Ctrl+Shift+N', onClick: handleAddNewEmptyLayer },
      { label: 'Duplicar capa', shortcut: 'Ctrl+J', disabled: !selectedId, onClick: () => selectedId && duplicateElement(selectedId), dividerAfter: true },
      { label: 'Agrupar capas', shortcut: 'Ctrl+G', disabled: selectedIds.length < 2, onClick: groupSelected },
      { label: 'Desagrupar', shortcut: 'Ctrl+Shift+G', disabled: !selectedEl?.groupId, onClick: ungroupSelected },
      { label: 'Combinar seleccionadas', shortcut: 'Ctrl+E', disabled: selectedIds.length < 2, onClick: mergeSelectedLayers, dividerAfter: true },
      { label: 'Traer al frente', disabled: !selectedId, onClick: () => selectedId && bringToFront(selectedId) },
      { label: 'Subir capa', disabled: !selectedId, onClick: () => selectedId && bringForward(selectedId) },
      { label: 'Bajar capa', disabled: !selectedId, onClick: () => selectedId && sendBackward(selectedId) },
      { label: 'Enviar al fondo', disabled: !selectedId, onClick: () => selectedId && sendToBack(selectedId), dividerAfter: true },
      { label: 'Añadir / Alternar máscara', disabled: !selectedId, onClick: () => selectedId && toggleMask(selectedId) },
      { label: 'Modos de fusión...', onClick: () => setActiveRightTab('properties') },
      { label: selectedEl?.locked ? 'Desbloquear capa' : 'Bloquear capa', disabled: !selectedId, onClick: () => selectedId && toggleLock(selectedId) },
    ],
    Selección: [
      { label: 'Seleccionar todo', disabled: true, badge: 'Próx.' },
      { label: 'Deseleccionar', disabled: true, badge: 'Próx.' },
      { label: 'Invertir selección', disabled: true, badge: 'Próx.' },
      { label: 'Selección por color / Varita', disabled: true, badge: 'Próx.' },
      { label: 'Seleccionar sujeto (IA)', disabled: true, badge: 'Próx.' },
      { label: 'Expandir selección (+12px)', disabled: true, badge: 'Próx.' },
    ],
    Filtros: [
      {
        label: 'Desenfoque gaussiano',
        disabled: !isImageSelected,
        onClick: () => {
          if (!isImageSelected) return;
          const img = selectedEl as ImageElement;
          updateElement(img.id, { filters: { ...img.filters, blur: 6 } }, 'Filtro: Desenfoque');
          setActiveRightTab('adjustments');
        },
      },
      {
        label: 'Nitidez / Enfoque',
        disabled: !isImageSelected,
        onClick: () => {
          if (!isImageSelected) return;
          const img = selectedEl as ImageElement;
          updateElement(img.id, { filters: { ...img.filters, sharpness: 4 } }, 'Filtro: Nitidez');
          setActiveRightTab('adjustments');
        },
      },
      {
        label: 'Grano fotográfico',
        disabled: !isImageSelected,
        onClick: () => {
          if (!isImageSelected) return;
          const img = selectedEl as ImageElement;
          updateElement(img.id, { filters: { ...img.filters, grain: 25 } }, 'Filtro: Grano');
          setActiveRightTab('adjustments');
        },
        dividerAfter: true,
      },
      { label: 'Blanco y negro', disabled: !isImageSelected, onClick: () => applyFilterPresetToImage('bw', 'Blanco y negro') },
      { label: 'Cinemático', disabled: !isImageSelected, onClick: () => applyFilterPresetToImage('cinematic', 'Cinemático') },
      { label: 'Vintage', disabled: !isImageSelected, onClick: () => applyFilterPresetToImage('vintage', 'Vintage') },
      { label: 'Sepia', disabled: !isImageSelected, onClick: () => applyFilterPresetToImage('sepia', 'Sepia') },
      { label: 'Neón Glow', disabled: !isImageSelected, onClick: () => applyFilterPresetToImage('neon', 'Neón Glow'), dividerAfter: true },
      { label: 'Distorsión avanzada', disabled: true, badge: 'Próx.' },
    ],
    IA: [
      { label: 'Generar imagen desde texto', onClick: () => setActiveRightTab('ai') },
      { label: 'Relleno generativo (Inpainting)', disabled: true, badge: 'Próx.' },
      { label: 'Expansión generativa (Outpainting)', disabled: true, badge: 'Próx.' },
      { label: 'Eliminar fondo', disabled: true, badge: 'Próx.' },
      { label: 'Sustituir fondo / objetos', disabled: true, badge: 'Próx.' },
      { label: 'Mejorar resolución (Upscale)', disabled: true, badge: 'Próx.' },
      { label: 'Restaurar imagen', disabled: true, badge: 'Próx.' },
      { label: 'Asistente creativo (Ollama)', onClick: () => setActiveRightTab('ai') },
      { label: 'Gestor de modelos y setup IA', onClick: onOpenModelManager },
    ],
    Vista: [
      { label: 'Acercar (+)', shortcut: 'Ctrl++', onClick: () => setZoom(zoom + 0.15) },
      { label: 'Alejar (-)', shortcut: 'Ctrl+-', onClick: () => setZoom(zoom - 0.15) },
      { label: 'Ajustar a pantalla (100%)', shortcut: 'Ctrl+0', onClick: resetViewport, dividerAfter: true },
      { label: 'Reglas', disabled: true, badge: 'Próx.' },
      { label: 'Guías inteligentes', disabled: true, badge: 'Próx.' },
      { label: 'Cuadrícula', shortcut: 'Ctrl+\'', checked: showGrid, onClick: toggleGrid },
      { label: 'Ajuste magnético', disabled: true, badge: 'Próx.' },
      { label: isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa', shortcut: 'F11', onClick: handleToggleFullscreen },
    ],
    Ventana: [
      { label: 'Panel de recursos izquierdo', checked: leftPanelOpen, onClick: () => toggleLeftPanel() },
      { label: 'Panel inspector derecho', checked: rightPanelOpen, onClick: () => toggleRightPanel(), dividerAfter: true },
      { label: 'Espacio: Diseño creativo', checked: workspace === 'creative', onClick: () => setWorkspace('creative') },
      { label: 'Espacio: Edición profesional', checked: workspace === 'pro', onClick: () => setWorkspace('pro') },
      { label: 'Espacio: AI Studio', checked: workspace === 'ai', onClick: () => setWorkspace('ai'), dividerAfter: true },
      { label: 'Restablecer espacio de trabajo', onClick: resetWorkspace },
    ],
    Ayuda: [
      { label: 'Asistente de instalación IA local', onClick: openWizard },
      { label: 'Atajos de teclado...', disabled: true, badge: 'Próx.' },
      { label: 'Diagnóstico del sistema y motores...', disabled: true, badge: 'Próx.' },
      { label: 'Acerca de Vyra...', disabled: true, badge: 'Próx.' },
    ],
  };

  const isAIOnline = comfyConfig.connected || ollamaConfig.connected;

  const workspaceOptions: Array<{ id: WorkspaceLayoutId; label: string; icon: React.ReactNode }> = [
    { id: 'creative', label: 'Diseño', icon: <Layout size={11} /> },
    { id: 'pro', label: 'Edición Pro', icon: <LayersIcon size={11} /> },
    { id: 'ai', label: 'AI Studio', icon: <Wand2 size={11} /> },
  ];

  const openTabs = openProjectIds
    .map((id) => (id === project.id ? project : storageService.getProject(id)))
    .filter(Boolean) as Array<{ id: string; name: string }>;

  return (
    <div ref={menuBarRef} className="bg-[#0E0E13] border-b border-vyra-border select-none z-30">
      {/* Row 1: Desktop Menu Bar + Workspace Switcher + Actions */}
      <div className="h-9 px-2.5 flex items-center justify-between gap-2">
        {/* Left: Logo + File/Edit/... menus */}
        <div className="flex items-center gap-1">
          <button
            onClick={openDashboard}
            title="Inicio / Proyectos"
            className="flex items-center gap-1.5 px-1.5 py-1 rounded hover:bg-vyra-elevated transition-colors mr-1"
          >
            <img src="/logo.svg" alt="Vyra" className="w-5 h-5 object-contain" />
            <span className="text-[11px] font-black tracking-wider text-white hidden sm:inline">VYRA</span>
          </button>

          <div className="h-4 w-[1px] bg-vyra-border mr-1" />

          {Object.keys(menus).map((menuName) => {
            const isOpen = openMenu === menuName;
            return (
              <div key={menuName} className="relative">
                <button
                  onClick={() => setOpenMenu(isOpen ? null : menuName)}
                  onMouseEnter={() => openMenu && setOpenMenu(menuName)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    isOpen
                      ? 'bg-vyra-accent text-white'
                      : 'text-vyra-muted hover:text-white hover:bg-vyra-elevated'
                  }`}
                >
                  {menuName}
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full mt-0.5 w-64 bg-[#15151C] border border-vyra-border rounded-lg shadow-2xl py-1 z-50">
                    {menus[menuName].map((item, idx) => (
                      <React.Fragment key={item.label + idx}>
                        <button
                          disabled={item.disabled}
                          onClick={() => {
                            if (item.disabled) return;
                            item.onClick?.();
                            setOpenMenu(null);
                          }}
                          className={`w-full px-3 py-1.5 flex items-center justify-between text-left text-[11px] transition-colors ${
                            item.disabled
                              ? 'text-vyra-dim/50 cursor-not-allowed'
                              : 'text-vyra-text hover:bg-vyra-accent hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3 text-center text-vyra-lime">
                              {item.checked ? '✓' : ''}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            {item.badge && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-vyra-elevated text-vyra-dim">
                                {item.badge}
                              </span>
                            )}
                            {item.shortcut && (
                              <span className="text-[10px] font-mono opacity-60">{item.shortcut}</span>
                            )}
                          </span>
                        </button>
                        {item.dividerAfter && <div className="my-1 border-t border-vyra-border/70" />}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: History + Workspace Switcher + Local AI + Save + Export */}
        <div className="flex items-center gap-1.5">
          {/* Undo/Redo compact */}
          <div className="flex items-center bg-vyra-card border border-vyra-border rounded px-0.5 py-0.5">
            <button
              onClick={undo}
              disabled={past.length === 0}
              title="Deshacer (Ctrl+Z)"
              className="p-1 rounded text-vyra-muted hover:text-white disabled:opacity-30"
            >
              <Undo2 size={13} />
            </button>
            <button
              onClick={redo}
              disabled={future.length === 0}
              title="Rehacer (Ctrl+Y)"
              className="p-1 rounded text-vyra-muted hover:text-white disabled:opacity-30"
            >
              <Redo2 size={13} />
            </button>
          </div>

          {/* Workspace Switcher */}
          <div className="hidden lg:flex items-center bg-vyra-card border border-vyra-border rounded p-0.5">
            {workspaceOptions.map((ws) => (
              <button
                key={ws.id}
                onClick={() => setWorkspace(ws.id)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                  workspace === ws.id
                    ? 'bg-vyra-accent text-white shadow-sm'
                    : 'text-vyra-muted hover:text-white'
                }`}
              >
                {ws.icon}
                <span>{ws.label}</span>
              </button>
            ))}
          </div>

          {/* Local AI Status Button */}
          <button
            onClick={onOpenModelManager}
            title="Gestor de Modelos IA Locales (Ollama & ComfyUI)"
            className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-medium bg-vyra-card hover:bg-vyra-elevated border border-vyra-border text-vyra-text transition-colors"
          >
            <Cpu size={13} className={isAIOnline ? 'text-vyra-lime' : 'text-vyra-muted'} />
            <span className="hidden md:inline">IA Local</span>
            <span className={`w-1.5 h-1.5 rounded-full ${isAIOnline ? 'bg-vyra-lime' : 'bg-amber-400'}`} />
          </button>

          {/* Export */}
          <button
            onClick={onOpenExport}
            className="flex items-center gap-1.5 bg-vyra-accent hover:bg-vyra-accentHover text-white px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
          >
            <Download size={13} />
            <span>Exportar</span>
          </button>
        </div>
      </div>

      {/* Row 2: Open Project Document Tabs */}
      <div className="h-7 bg-[#0A0A0E] border-t border-vyra-border/60 px-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {openTabs.map((tab) => {
            const isActive = tab.id === project.id;
            return (
              <div
                key={tab.id}
                onClick={() => {
                  if (!isActive) {
                    const p = storageService.getProject(tab.id);
                    if (p) loadProject(p);
                  }
                }}
                className={`group flex items-center gap-2 px-2.5 py-0.5 rounded-t text-[11px] cursor-pointer border-t border-x transition-colors ${
                  isActive
                    ? 'bg-vyra-card border-vyra-border text-white font-medium'
                    : 'bg-transparent border-transparent text-vyra-dim hover:text-vyra-text hover:bg-vyra-card/40'
                }`}
              >
                {isActive && isEditingTitle ? (
                  <input
                    type="text"
                    value={titleValue}
                    onChange={(e) => setTitleValue(e.target.value)}
                    onBlur={() => {
                      setIsEditingTitle(false);
                      if (titleValue.trim()) setProjectTitle(titleValue.trim());
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setIsEditingTitle(false);
                        if (titleValue.trim()) setProjectTitle(titleValue.trim());
                      }
                    }}
                    autoFocus
                    className="bg-vyra-elevated text-white text-[11px] px-1 rounded border border-vyra-accent outline-none w-32"
                  />
                ) : (
                  <span
                    onDoubleClick={() => {
                      if (isActive) {
                        setTitleValue(project.name);
                        setIsEditingTitle(true);
                      }
                    }}
                    title="Doble clic para renombrar"
                    className="truncate max-w-[160px]"
                  >
                    {tab.name}
                  </span>
                )}
                <span className="text-[9px] text-vyra-dim font-mono">
                  {isActive ? `${project.width}×${project.height}` : ''}
                </span>
                {openTabs.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextId = closeProjectTab(tab.id);
                      if (isActive && nextId) {
                        const nextProj = storageService.getProject(nextId);
                        if (nextProj) loadProject(nextProj);
                      }
                    }}
                    className="text-[10px] text-vyra-dim hover:text-white opacity-0 group-hover:opacity-100"
                    title="Cerrar pestaña"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={onNewProject}
            title="Nuevo documento"
            className="px-1.5 py-0.5 text-vyra-dim hover:text-white text-xs rounded hover:bg-vyra-elevated"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-vyra-dim pr-1">
          {autosaveStatus === 'saving' ? (
            <span className="flex items-center gap-1 text-amber-400">
              <Clock size={10} className="animate-spin" /> Guardando...
            </span>
          ) : (
            <span className="flex items-center gap-1 text-vyra-dim">
              <CheckCircle2 size={10} className="text-vyra-lime" /> Guardado local
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
