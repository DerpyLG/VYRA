import React, { useState } from 'react';
import {
  MousePointer2,
  SquareDashed,
  CircleDashed,
  Lasso,
  Wand2,
  ScanSearch,
  Crop,
  Move3d,
  Pipette,
  Paintbrush,
  Pencil,
  Eraser,
  Bandage,
  Stamp,
  PaintBucket,
  Blend,
  Droplet,
  Triangle,
  PenTool,
  Type,
  Shapes,
  Hand,
  ZoomIn,
  ArrowLeftRight,
} from 'lucide-react';
import { useWorkspaceStore, ToolId } from '../../stores/workspaceStore';

interface ToolItem {
  id: ToolId;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
}

interface ToolGroup {
  primary: ToolItem;
  children?: ToolItem[];
  dividerAfter?: boolean;
}

const AVAILABLE = new Set<ToolId>(['gradient','pen','shape','bucket','text','object-select','heal','blur-tool','sharpen-tool','clone', 'magic-wand', 'marquee-rect', 'marquee-ellipse', 'lasso', 'move', 'transform', 'crop', 'eyedropper', 'brush', 'pencil', 'eraser', 'restore-brush', 'mask-hide', 'mask-reveal', 'hand', 'zoom']);

const TOOL_GROUPS: ToolGroup[] = [
  {
    primary: { id: 'move', label: 'Mover / Seleccionar', shortcut: 'V', icon: <MousePointer2 size={15} /> },
    children: [
      { id: 'move', label: 'Mover', shortcut: 'V', icon: <MousePointer2 size={14} /> },
      { id: 'transform', label: 'Transformación libre', shortcut: 'T', icon: <Move3d size={14} /> },
    ],
  },
  {
    primary: { id: 'marquee-rect', label: 'Seleccionar capas: rectángulo / elipse', shortcut: 'M', icon: <SquareDashed size={15} /> },
    children: [
      { id: 'marquee-rect', label: 'Selección rectangular', shortcut: 'M', icon: <SquareDashed size={14} /> },
      { id: 'marquee-ellipse', label: 'Selección elíptica', shortcut: 'M', icon: <CircleDashed size={14} /> },
    ],
  },
  {
    primary: { id: 'lasso', label: 'Seleccionar capas: lazo libre', shortcut: 'L', icon: <Lasso size={15} /> },
  },
  {
    primary: { id: 'magic-wand', label: 'Seleccionar color', shortcut: 'W', icon: <Wand2 size={15} /> },
    children: [
      { id: 'magic-wand', label: 'Seleccionar color (contiguo o global)', shortcut: 'W', icon: <Wand2 size={14} /> },
      { id: 'object-select', label: 'Selección de objetos IA', shortcut: 'Q', icon: <ScanSearch size={14} /> },
    ],
    dividerAfter: true,
  },
  {
    primary: { id: 'crop', label: 'Recortar', shortcut: 'C', icon: <Crop size={15} /> },
  },
  {
    primary: { id: 'eyedropper', label: 'Cuentagotas', shortcut: 'I', icon: <Pipette size={15} /> },
    dividerAfter: true,
  },
  {
    primary: { id: 'brush', label: 'Pincel / Lápiz', shortcut: 'B', icon: <Paintbrush size={15} /> },
    children: [
      { id: 'brush', label: 'Pincel básico', shortcut: 'B', icon: <Paintbrush size={14} /> },
      { id: 'pencil', label: 'Lápiz', shortcut: 'N', icon: <Pencil size={14} /> },
    ],
  },
  {
    primary: { id: 'eraser', label: 'Borrador', shortcut: 'E', icon: <Eraser size={15} /> },
    children: [{ id: 'eraser', label: 'Borrador', shortcut: 'E', icon: <Eraser size={14} /> }, { id: 'restore-brush', label: 'Restaurar píxeles', icon: <Paintbrush size={14} /> }, { id: 'mask-hide', label: 'Máscara: ocultar', icon: <Paintbrush size={14} /> }, { id: 'mask-reveal', label: 'Máscara: revelar', icon: <Paintbrush size={14} /> }],
  },
  {
    primary: { id: 'heal', label: 'Pincel corrector / Clonar', shortcut: 'J', icon: <Bandage size={15} /> },
    children: [
      { id: 'heal', label: 'Pincel corrector', shortcut: 'J', icon: <Bandage size={14} /> },
      { id: 'clone', label: 'Tampón de clonar (Alt+Clic origen)', shortcut: 'S', icon: <Stamp size={14} /> },
    ],
  },
  {
    primary: { id: 'bucket', label: 'Relleno / Degradado', shortcut: 'G', icon: <PaintBucket size={15} /> },
    children: [
      { id: 'bucket', label: 'Bote de pintura (Relleno)', shortcut: 'G', icon: <PaintBucket size={14} /> },
      { id: 'gradient', label: 'Degradado lineal / radial', shortcut: 'G', icon: <Blend size={14} /> },
    ],
  },
  {
    primary: { id: 'blur-tool', label: 'Desenfoque / Enfoque', icon: <Droplet size={15} /> },
    children: [
      { id: 'blur-tool', label: 'Pincel de desenfoque', icon: <Droplet size={14} /> },
      { id: 'sharpen-tool', label: 'Pincel de enfoque / nitidez', icon: <Triangle size={14} /> },
    ],
    dividerAfter: true,
  },
  {
    primary: { id: 'pen', label: 'Pluma vectorial', shortcut: 'P', icon: <PenTool size={15} /> },
  },
  {
    primary: { id: 'text', label: 'Texto', shortcut: 'X', icon: <Type size={15} /> },
  },
  {
    primary: { id: 'shape', label: 'Formas vectoriales', shortcut: 'U', icon: <Shapes size={15} /> },
    dividerAfter: true,
  },
  {
    primary: { id: 'hand', label: 'Mano (Desplazar lienzo)', shortcut: 'H', icon: <Hand size={15} /> },
  },
  {
    primary: { id: 'zoom', label: 'Zoom', shortcut: 'Z', icon: <ZoomIn size={15} /> },
  },
];

export const ToolRail: React.FC = () => {
  const {
    activeTool,
    setActiveTool,
    foregroundColor,
    backgroundColor,
    setForegroundColor,
    setBackgroundColor,
    swapColors,
    resetColors,
  } = useWorkspaceStore();

  const [openFlyoutIdx, setOpenFlyoutIdx] = useState<number | null>(null);

  return (
    <aside className="w-11 bg-[#111116] border-r border-vyra-border flex flex-col items-center py-1.5 select-none z-20 flex-shrink-0">
      <div className="flex flex-col items-center gap-0.5 w-full px-1 overflow-y-auto scrollbar-none flex-1">
        {TOOL_GROUPS.map((group, idx) => {
          const matchedChild = group.children?.find((c) => c.id === activeTool);
          const displayTool = matchedChild || group.primary;
          const isActive =
            activeTool === group.primary.id ||
            Boolean(group.children?.some((c) => c.id === activeTool));

          return (
            <React.Fragment key={group.primary.id}>
              <div className="relative w-full flex justify-center">
                <button
                  onClick={() => {
                    if (AVAILABLE.has(displayTool.id)) setActiveTool(displayTool.id);
                    setOpenFlyoutIdx(null);
                  }}
                  onContextMenu={(e) => {
                    if (group.children) {
                      e.preventDefault();
                      setOpenFlyoutIdx(openFlyoutIdx === idx ? null : idx);
                    }
                  }}
                  aria-disabled={!AVAILABLE.has(displayTool.id)}
                  title={`${AVAILABLE.has(displayTool.id) ? displayTool.label : displayTool.label + " (pendiente)"}${displayTool.shortcut ? ` (${displayTool.shortcut})` : ''}${group.children ? ' · Clic derecho para más' : ''}`}
                  className={`relative w-8 h-7 rounded flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-vyra-accent text-white shadow-sm shadow-vyra-accent/40'
                      : 'text-vyra-muted hover:text-white hover:bg-vyra-elevated'
                  }`}
                >
                  {displayTool.icon}
                  {group.children && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenFlyoutIdx(openFlyoutIdx === idx ? null : idx);
                      }}
                      className="absolute bottom-0.5 right-0.5 w-0 h-0 border-l-[4px] border-l-transparent border-b-[4px] border-b-current opacity-70"
                    />
                  )}
                </button>

                {openFlyoutIdx === idx && group.children && (
                  <div className="fixed left-12 top-24 w-52 bg-[#16161E] border border-vyra-border rounded-lg shadow-2xl py-1 z-50">
                    {group.children.map((child) => (
                      <button
                        key={child.id}
                        disabled={!AVAILABLE.has(child.id)}
                        onClick={() => {
                          if (AVAILABLE.has(child.id)) setActiveTool(child.id);
                          setOpenFlyoutIdx(null);
                        }}
                        className={`w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] transition-colors ${
                          activeTool === child.id
                            ? 'bg-vyra-accent text-white font-semibold'
                            : 'text-vyra-text hover:bg-vyra-elevated'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {child.icon}
                          <span>{child.label}{!AVAILABLE.has(child.id) && " · Pendiente"}</span>
                        </span>
                        {child.shortcut && (
                          <span className="text-[10px] font-mono opacity-60">{child.shortcut}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {group.dividerAfter && (
                <div className="w-6 h-[1px] bg-vyra-border/80 my-1 flex-shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Foreground & Secondary Color Swatches */}
      <div className="pt-2 pb-1 border-t border-vyra-border/80 w-full flex flex-col items-center gap-1.5 flex-shrink-0">
        <div className="relative w-8 h-8">
          <input
            type="color"
            value={backgroundColor}
            onChange={(e) => setBackgroundColor(e.target.value)}
            title={`Color secundario (${backgroundColor})`}
            className="absolute bottom-0 right-0 w-5 h-5 rounded border border-vyra-border cursor-pointer bg-transparent p-0"
          />
          <input
            type="color"
            value={foregroundColor}
            onChange={(e) => setForegroundColor(e.target.value)}
            title={`Color frontal (${foregroundColor})`}
            className="absolute top-0 left-0 w-5 h-5 rounded border-2 border-white/80 cursor-pointer bg-transparent p-0 shadow-md z-10"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={swapColors}
            title="Intercambiar colores"
            className="p-0.5 text-vyra-dim hover:text-white rounded hover:bg-vyra-elevated"
          >
            <ArrowLeftRight size={10} />
          </button>
          <button
            onClick={resetColors}
            title="Colores por defecto"
            className="text-[9px] font-mono text-vyra-dim hover:text-white px-1 rounded hover:bg-vyra-elevated"
          >
            B/N
          </button>
        </div>
      </div>
    </aside>
  );
};
