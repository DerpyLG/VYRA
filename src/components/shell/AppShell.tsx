import React, { useRef, useState, useEffect } from 'react';
import Konva from 'konva';
import { useProjectStore } from '../../stores/projectStore';
import { useEditorStore } from '../../stores/editorStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { DesktopMenuBar } from './DesktopMenuBar';
import { StatusBar } from './StatusBar';
import { NewProjectModal } from '../dashboard/NewProjectModal';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ToolRail } from './ToolRail';
import { Sidebar } from './Sidebar';
import { CanvasArea } from '../editor/CanvasArea';
import { PageNavigator } from '../editor/PageNavigator';
import { PropertiesPanel } from '../editor/PropertiesPanel';
import { ExportModal } from '../export/ExportModal';
import { ModelManagerModal } from '../ai/ModelManagerModal';
import { FirstRunWizardModal } from '../ai/FirstRunWizardModal';
import { Dashboard } from '../dashboard/Dashboard';

import { TemplatesPanel } from '../panels/TemplatesPanel';
import { ElementsPanel } from '../panels/ElementsPanel';
import { TextPanel } from '../panels/TextPanel';
import { ImagesPanel } from '../panels/ImagesPanel';
import { BrandKitPanel } from '../panels/BrandKitPanel';
import { LayersPanel } from '../editor/LayersPanel';
import { AIPanel } from '../ai/AIPanel';

export const AppShell: React.FC = () => {
  const { isDashboardOpen } = useProjectStore();
  const { 
    activeTab, 
    copySelected,
    cutSelected, 
    pasteClipboard, 
    undo, 
    redo 
  } = useEditorStore();

  const { isFirstRunDismissed, openWizard } = useAISetupStore();

  const { brushHardness, brushFlow, setBrushHardness, setBrushFlow, activeTool, brushSize, brushOpacity, setBrushSize, setBrushOpacity, leftPanelOpen, toggleLeftPanel, rightPanelOpen, rightPanelWidth, activeRightTab, setActiveRightTab, workspace } = useWorkspaceStore();
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  useEffect(() => {
    useEditorStore.getState().setActiveTab(workspace === 'creative' ? 'templates' : workspace === 'ai' ? 'ai' : 'images');
  }, [workspace]);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isModelManagerOpen, setIsModelManagerOpen] = useState(false);

  const stageRef = useRef<Konva.Stage | null>(null);

  // Keyboard shortcuts (Ctrl+C, Ctrl+V, Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isDashboardOpen || (e.target as HTMLElement)?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const tools = { g: 'bucket', p: 'pen', u: 'shape', x: 'text', v: 'move', t: 'transform', b: 'brush', n: 'pencil', e: 'eraser', s: 'clone', j: 'heal', w: 'magic-wand', q: 'object-select', h: 'hand', z: 'zoom', i: 'eyedropper', c: 'crop', m: 'marquee-rect', l: 'lasso' } as const;
        const key = e.key.toLowerCase() as keyof typeof tools;
        if (tools[key]) { e.preventDefault(); useWorkspaceStore.getState().setActiveTool(key === 'g' && e.shiftKey ? 'gradient' : tools[key]); }
        if (e.key === 'Escape') { useWorkspaceStore.getState().setActiveTool('move'); useEditorStore.getState().setSelectedId(null); }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        cutSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteClipboard();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [copySelected, cutSelected, pasteClipboard, undo, redo, isDashboardOpen]);

  // First run auto prompt (if never completed/dismissed)
  useEffect(() => {
    if (!isFirstRunDismissed) {
      const timer = setTimeout(() => {
        openWizard();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isFirstRunDismissed, openWizard]);

  // If dashboard is open, render dashboard screen
  if (isDashboardOpen) {
    return <Dashboard />;
  }

  const renderActiveFlyoutPanel = () => {
    switch (activeTab) {
      case 'templates':
        return <TemplatesPanel />;
      case 'elements':
        return <ElementsPanel />;
      case 'text':
        return <TextPanel />;
      case 'images':
        return <ImagesPanel />;
      case 'ai':
        return <AIPanel />;
      case 'brand':
        return <BrandKitPanel />;
      case 'layers':
        return <LayersPanel />;
      default:
        return null;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-vyra-bg text-vyra-text overflow-hidden select-none">
      {/* Top Navigation & Toolbar */}
      <DesktopMenuBar
        stageRef={stageRef}
        onNewProject={() => setIsNewProjectOpen(true)}
        onImportImage={() => { useEditorStore.getState().setActiveTab('images'); toggleLeftPanel(true); }} 
        onOpenExport={() => setIsExportOpen(true)}
        onOpenModelManager={() => setIsModelManagerOpen(true)}
      />

      {['brush', 'pencil','eraser','restore-brush','mask-hide','mask-reveal','clone','heal','blur-tool','sharpen-tool'].includes(activeTool) && <div className="flex items-center gap-4 px-3 py-2 text-xs border-b border-vyra-border">
        <span>{({'brush':'Pincel básico','pencil':'Lápiz','eraser':'Borrador','restore-brush':'Restaurar','mask-hide':'Máscara: ocultar','mask-reveal':'Máscara: revelar','blur-tool':'Desenfoque localizado','sharpen-tool':'Nitidez localizada','heal':'Corrector (Alt + clic para origen)','clone':'Clonar (Alt + clic para origen)'} as Record<string,string>)[activeTool]}</span>
        <label>Tamaño <input type="range" min={2} max={160} value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} /> {brushSize}px</label>
        <label>Opacidad <input type="range" min={0.05} max={1} step={0.05} value={brushOpacity} onChange={e => setBrushOpacity(Number(e.target.value))} /> {Math.round(brushOpacity * 100)}%</label>
        {['eraser','restore-brush','mask-hide','mask-reveal','clone','heal','blur-tool','sharpen-tool'].includes(activeTool) && <><label>Dureza <input type="range" min={0} max={1} step={0.05} value={brushHardness} onChange={e=>setBrushHardness(Number(e.target.value))}/></label><label>Flujo <input type="range" min={0.05} max={1} step={0.05} value={brushFlow} onChange={e=>setBrushFlow(Number(e.target.value))}/></label></>}
      </div>}
      {['marquee-rect','marquee-ellipse','lasso'].includes(activeTool) && <div className="px-3 py-2 text-xs border-b border-vyra-border">Selección de capas o píxeles · Mayús: añadir · Alt: restar</div>}
      {/* Main Studio Work Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <ToolRail />
        {/* Left Navigation & Flyout Panel */}
        <Sidebar isOpen={leftPanelOpen} onToggle={() => toggleLeftPanel()}>
          {renderActiveFlyoutPanel()}
        </Sidebar>

        {/* Central Design Canvas + Bottom Page Navigator */}
        <div className="flex flex-col flex-1 h-full overflow-hidden">
          <CanvasArea stageRef={stageRef} />
          <PageNavigator />
        </div>

        {/* Right Contextual Properties Inspector */}
        {rightPanelOpen && <aside style={{ width: rightPanelWidth }} className="flex flex-col shrink-0 min-h-0 bg-vyra-card border-l border-vyra-border">
          <nav className="flex flex-wrap gap-1 p-2 border-b border-vyra-border" aria-label="Inspector">
            {([['properties', 'Propiedades'], ['adjustments', 'Ajustes'], ['layers', 'Capas'], ['ai', 'IA']] as const).map(([id, label]) => (
              <button key={id} onClick={() => setActiveRightTab(id)} aria-pressed={activeRightTab === id} className={`px-2 py-1 text-xs rounded ${activeRightTab === id ? 'bg-vyra-accent text-white' : 'text-vyra-muted hover:bg-vyra-elevated'}`}>{label}</button>
            ))}
          </nav>
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeRightTab === 'layers' ? <LayersPanel /> : activeRightTab === 'ai' ? <AIPanel /> : <PropertiesPanel />}
          </div>
        </aside>}
      </div>

      <StatusBar onOpenModelManager={() => setIsModelManagerOpen(true)} />
      <NewProjectModal isOpen={isNewProjectOpen} onClose={() => setIsNewProjectOpen(false)} />
      {/* Modals */}
      <ExportModal 
        isOpen={isExportOpen} 
        onClose={() => setIsExportOpen(false)} 
        stageRef={stageRef} 
      />

      <ModelManagerModal 
        isOpen={isModelManagerOpen} 
        onClose={() => setIsModelManagerOpen(false)} 
      />

      <FirstRunWizardModal />
    </div>
  );
};
