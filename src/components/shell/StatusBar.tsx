import React from 'react';
import {
  Maximize2,
  Minimize2,
  Cpu,
  CheckCircle2,
  Clock,
  ZoomIn,
  ZoomOut,
  Loader2,
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useAIStore } from '../../stores/aiStore';

interface StatusBarProps {
  onOpenModelManager: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({ onOpenModelManager }) => {
  const { project, selectedId, selectedIds, zoom, setZoom, resetViewport, autosaveStatus } = useEditorStore();
  const { cursorPos, isFullscreen, setIsFullscreen } = useWorkspaceStore();
  const { comfyConfig, ollamaConfig, isGenerating, generationProgress, generationStatusText } = useAIStore();

  const selectedEl = project.elements.find((e) => e.id === selectedId);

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

  return (
    <footer className="h-7 bg-[#0B0B0F] border-t border-vyra-border px-3 flex items-center justify-between text-[10px] text-vyra-muted select-none z-20 flex-shrink-0">
      {/* Left: Document Dimensions + Selection Info + Cursor */}
      <div className="flex items-center gap-3 overflow-hidden">
        <span className="font-mono text-vyra-text font-medium whitespace-nowrap">
          {project.width} × {project.height} px
        </span>

        <div className="h-3 w-[1px] bg-vyra-border" />

        {selectedIds.length > 1 ? (
          <span className="text-vyra-lavender font-medium whitespace-nowrap">
            {selectedIds.length} capas seleccionadas
          </span>
        ) : selectedEl ? (
          <span className="truncate max-w-[260px] text-vyra-text whitespace-nowrap">
            {selectedEl.name}{' '}
            <span className="font-mono text-vyra-dim">
              ({selectedEl.x}, {selectedEl.y} · {selectedEl.width}×{selectedEl.height})
            </span>
          </span>
        ) : (
          <span className="text-vyra-dim whitespace-nowrap">
            {project.elements.length} {project.elements.length === 1 ? 'capa' : 'capas'}
          </span>
        )}

        {cursorPos && (
          <>
            <div className="h-3 w-[1px] bg-vyra-border hidden sm:block" />
            <span className="font-mono text-vyra-dim hidden sm:inline">
              X:{Math.round(cursorPos.x)} Y:{Math.round(cursorPos.y)}
            </span>
          </>
        )}
      </div>

      {/* Center: Active AI Operation Progress (if running) */}
      {isGenerating && (
        <div className="flex items-center gap-2 px-3 py-0.5 rounded bg-vyra-accent/15 border border-vyra-accent/30 text-vyra-lavender">
          <Loader2 size={11} className="animate-spin" />
          <span className="truncate max-w-[220px]">{generationStatusText || 'Procesando IA...'}</span>
          <span className="font-mono font-bold">{generationProgress}%</span>
        </div>
      )}

      {/* Right: Autosave + AI Engines + Zoom + Fullscreen */}
      <div className="flex items-center gap-3">
        {/* Save status */}
        <span className="hidden md:flex items-center gap-1 whitespace-nowrap">
          {autosaveStatus === 'saving' ? (
            <>
              <Clock size={10} className="text-amber-400 animate-spin" />
              <span className="text-amber-400">Guardando</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={10} className="text-vyra-lime" />
              <span className="text-vyra-dim">Guardado</span>
            </>
          )}
        </span>

        <div className="h-3 w-[1px] bg-vyra-border hidden md:block" />

        {/* AI Engine Status */}
        <button
          onClick={onOpenModelManager}
          title="Ver estado de motores locales Ollama y ComfyUI"
          className="flex items-center gap-2 hover:text-white transition-colors"
        >
          <span className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${ollamaConfig.connected ? 'bg-vyra-lime' : 'bg-vyra-dim'}`} />
            <span>Ollama</span>
          </span>
          <span className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${comfyConfig.connected ? 'bg-vyra-lime' : 'bg-vyra-dim'}`} />
            <span>ComfyUI</span>
          </span>
        </button>

        <div className="h-3 w-[1px] bg-vyra-border" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom(zoom - 0.1)}
            title="Alejar"
            className="p-0.5 hover:text-white rounded"
          >
            <ZoomOut size={11} />
          </button>
          <input
            type="range"
            min={0.15}
            max={4}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-16 accent-vyra-accent h-1 hidden sm:block"
          />
          <button
            onClick={resetViewport}
            title="Restablecer zoom a 100%"
            className="font-mono text-vyra-text hover:text-white px-1"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom(zoom + 0.1)}
            title="Acercar"
            className="p-0.5 hover:text-white rounded"
          >
            <ZoomIn size={11} />
          </button>
        </div>

        <button
          onClick={handleToggleFullscreen}
          title="Pantalla completa (F11)"
          className="p-0.5 hover:text-white rounded transition-colors"
        >
          {isFullscreen ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
        </button>
      </div>
    </footer>
  );
};
