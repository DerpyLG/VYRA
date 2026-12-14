import React, { useRef, useState } from 'react';
import Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { KonvaStage } from './KonvaStage';

interface CanvasAreaProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const CanvasArea: React.FC<CanvasAreaProps> = ({ stageRef }) => {
  const { project, zoom, setZoom, pan, setPan } = useEditorStore();
  const activeTool = useWorkspaceStore(s => s.activeTool);
  const showGrid = useWorkspaceStore(s => s.showGrid);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  // Handle Pan via Middle Mouse or Spacebar drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || activeTool === 'hand' || (e.target as HTMLElement).tagName === 'DIV') {
      setIsPanning(true);
      setStartPos({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - startPos.x, y: e.clientY - startPos.y });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom(zoom * zoomFactor);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      className={`relative flex-1 min-h-0 bg-vyra-bg overflow-hidden flex items-center justify-center select-none ${
        isPanning || activeTool === 'hand' ? 'cursor-grab active:cursor-grabbing' : activeTool === 'zoom' ? 'cursor-zoom-in' : ['brush','pencil','eraser','restore-brush','mask-hide','mask-reveal','eyedropper','magic-wand','bucket','text','gradient','pen','shape'].includes(activeTool) ? 'cursor-crosshair' : 'cursor-default'
      }`}
    >
      {/* Dimension Label Pill */}
      <div className="absolute top-4 left-4 z-10 bg-vyra-card/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-vyra-border text-xs text-vyra-dim flex items-center gap-2 pointer-events-none">
        <span className="font-mono text-vyra-text font-medium">
          {project.width} × {project.height} px
        </span>
        <span>·</span>
        <span>{Math.round(zoom * 100)}%</span>
      </div>

      {/* Grid Canvas Backdrop */}
      {showGrid && <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, #8B5CF6 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />}

      {/* Scaled & Panned Canvas Document Stage */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: isPanning ? 'none' : 'transform 0.05s ease-out',
        }}
        className="relative shadow-[0_0_60px_rgba(0,0,0,0.8)] border border-vyra-border/60"
      >
        <KonvaStage stageRef={stageRef} />
      </div>
    </div>
  );
};

