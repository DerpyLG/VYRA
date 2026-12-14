import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Download, 
  CheckCircle2, 
  Clock, 
  Cpu, 
  Sparkles 
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useProjectStore } from '../../stores/projectStore';
import { useAIStore } from '../../stores/aiStore';

interface TopBarProps {
  onOpenExport: () => void;
  onOpenModelManager: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenExport, onOpenModelManager }) => {
  const { 
    project, 
    setProjectTitle, 
    zoom, 
    setZoom, 
    resetViewport, 
    undo, 
    redo, 
    past, 
    future, 
    autosaveStatus 
  } = useEditorStore();

  const { openDashboard } = useProjectStore();
  const { comfyConfig, ollamaConfig } = useAIStore();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(project.name);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (titleValue.trim()) {
      setProjectTitle(titleValue.trim());
    } else {
      setTitleValue(project.name);
    }
  };

  const isAIOnline = comfyConfig.connected || ollamaConfig.connected;

  return (
    <header className="h-14 bg-vyra-card border-b border-vyra-border px-4 flex items-center justify-between z-20 select-none">
      {/* Left: Back to Dashboard & Project Title */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={openDashboard}
          title="Back to Dashboard"
          className="flex items-center gap-2 p-1.5 rounded-lg text-vyra-muted hover:text-white hover:bg-vyra-elevated transition-colors"
        >
          <ArrowLeft size={18} />
          <img src="/logo.svg" alt="Vyra" className="w-6 h-6 rounded-md object-contain" />
        </button>

        <div className="h-4 w-[1px] bg-vyra-border" />

        {isEditingTitle ? (
          <input
            type="text"
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()}
            autoFocus
            className="bg-vyra-elevated text-white font-medium text-sm px-2.5 py-1 rounded border border-vyra-accent outline-none"
          />
        ) : (
          <button
            onClick={() => {
              setTitleValue(project.name);
              setIsEditingTitle(true);
            }}
            title="Click to rename"
            className="text-sm font-semibold text-white hover:text-vyra-lavender px-2 py-1 rounded hover:bg-vyra-elevated transition-colors"
          >
            {project.name}
          </button>
        )}

        {/* Autosave status indicator */}
        <div className="flex items-center gap-1.5 text-xs text-vyra-muted pl-2">
          {autosaveStatus === 'saving' ? (
            <>
              <Clock size={12} className="text-yellow-400 animate-spin" />
              <span className="text-yellow-400">Saving...</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={12} className="text-emerald-400" />
              <span className="text-vyra-dim">All changes saved</span>
            </>
          )}
        </div>
      </div>

      {/* Center: History (Undo/Redo) & Zoom */}
      <div className="flex items-center gap-1 bg-vyra-elevated p-1 rounded-lg border border-vyra-border">
        <button
          onClick={undo}
          disabled={past.length === 0}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded text-vyra-muted hover:text-white disabled:opacity-30 disabled:hover:text-vyra-muted transition-colors"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={redo}
          disabled={future.length === 0}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded text-vyra-muted hover:text-white disabled:opacity-30 disabled:hover:text-vyra-muted transition-colors"
        >
          <Redo2 size={16} />
        </button>

        <div className="h-4 w-[1px] bg-vyra-border mx-1" />

        <button
          onClick={() => setZoom(zoom - 0.1)}
          title="Zoom Out"
          className="p-1.5 rounded text-vyra-muted hover:text-white transition-colors"
        >
          <ZoomOut size={16} />
        </button>
        <button
          onClick={resetViewport}
          title="Reset Zoom to 100%"
          className="px-2 text-xs font-mono font-medium text-vyra-text hover:text-white transition-colors"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          onClick={() => setZoom(zoom + 0.1)}
          title="Zoom In"
          className="p-1.5 rounded text-vyra-muted hover:text-white transition-colors"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={resetViewport}
          title="Fit to Screen"
          className="p-1.5 rounded text-vyra-muted hover:text-white transition-colors"
        >
          <Maximize2 size={14} />
        </button>
      </div>

      {/* Right: AI Model Status & Export Button */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenModelManager}
          title="Manage Local AI Models (ComfyUI & Ollama)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text transition-colors"
        >
          <Cpu size={14} className={isAIOnline ? 'text-emerald-400' : 'text-vyra-muted'} />
          <span>Local AI</span>
          <span className={`w-2 h-2 rounded-full ${isAIOnline ? 'bg-emerald-400' : 'bg-yellow-500'}`} />
        </button>

        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 bg-vyra-accent hover:bg-vyra-accentHover text-white px-3.5 py-1.5 rounded-lg text-sm font-semibold shadow-lg shadow-vyra-accent/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Download size={16} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};

