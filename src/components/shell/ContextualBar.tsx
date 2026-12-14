import React from 'react';
import {
  FlipHorizontal,
  FlipVertical,
  Crop,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyCenter,
  Sparkles,
  Square,
  Circle,
  Triangle,
  Star,
  ArrowRight,
  Hexagon,
  Minus,
  Trash2,
  RotateCcw,
  Grid,
  Check,
  X,
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { TextElement, ShapeElement, ImageElement, ShapeKind } from '../../types/editor';
import { computeAutoCorrectionFilters } from '../../services/imageProcessor';

export const ContextualBar: React.FC = () => {
  const {
    project,
    selectedId,
    updateElement,
    alignSelected,
    flipHorizontal,
    flipVertical,
    setBackgroundColor,
    setTransparentBackground,
    zoom,
    setZoom,
    resetViewport,
  } = useEditorStore();

  const {
    activeTool,
    setActiveTool,
    setActiveRightTab,
    brushSize,
    brushHardness,
    brushOpacity,
    brushFlow,
    foregroundColor,
    backgroundColor,
    setBrushSize,
    setBrushHardness,
    setBrushOpacity,
    setBrushFlow,
    setForegroundColor,
    wandContiguous,
    setWandContiguous,
    wandTolerance,
    setWandTolerance,
    selectionFeather,
    setSelectionFeather,
    selectionMode,
    setSelectionMode,
    activeSelection,
    setActiveSelection,
    invertSelection,
    selectAll,
    gradientType,
    setGradientType,
    shapeToolKind,
    setShapeToolKind,
    cloneSource,
  } = useWorkspaceStore();

  const selectedElement = project.elements.find((e) => e.id === selectedId);

  const isBrushLike = ['brush', 'pencil', 'eraser', 'restore-brush', 'heal', 'clone', 'blur-tool', 'sharpen-tool'].includes(activeTool);
  const isSelectionTool = ['marquee-rect', 'marquee-ellipse', 'lasso', 'object-select'].includes(activeTool);

  // 1. Brush / Retouch Tool Context
  if (isBrushLike) {
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-4 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px] whitespace-nowrap">
          {activeTool === 'brush' && 'Pincel'}
          {activeTool === 'pencil' && 'Lápiz'}
          {activeTool === 'eraser' && 'Borrador'}
          {activeTool === 'restore-brush' && 'Restaurar píxeles'}
          {activeTool === 'heal' && 'Pincel Corrector'}
          {activeTool === 'clone' && 'Tampón de Clonar'}
          {activeTool === 'blur-tool' && 'Desenfoque'}
          {activeTool === 'sharpen-tool' && 'Enfoque'}
        </span>

        <div className="h-4 w-[1px] bg-vyra-border" />

        <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
          <span>Tamaño</span>
          <input
            type="range"
            min={2}
            max={160}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-20 accent-vyra-accent h-1"
          />
          <span className="font-mono text-white w-8">{brushSize}px</span>
        </label>

        {activeTool !== 'pencil' && (
          <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
            <span>Dureza</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={brushHardness}
              onChange={(e) => setBrushHardness(Number(e.target.value))}
              className="w-16 accent-vyra-accent h-1"
            />
            <span className="font-mono text-white w-8">{Math.round(brushHardness * 100)}%</span>
          </label>
        )}

        <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
          <span>Opacidad</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={brushOpacity}
            onChange={(e) => setBrushOpacity(Number(e.target.value))}
            className="w-16 accent-vyra-accent h-1"
          />
          <span className="font-mono text-white w-8">{Math.round(brushOpacity * 100)}%</span>
        </label>

        <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
          <span>Flujo</span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={brushFlow}
            onChange={(e) => setBrushFlow(Number(e.target.value))}
            className="w-14 accent-vyra-accent h-1"
          />
          <span className="font-mono text-white w-8">{Math.round(brushFlow * 100)}%</span>
        </label>

        {(activeTool === 'brush' || activeTool === 'pencil') && (
          <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
            <span>Color</span>
            <input
              type="color"
              value={foregroundColor}
              onChange={(e) => setForegroundColor(e.target.value)}
              className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
            />
          </label>
        )}

        {(activeTool === 'clone' || activeTool === 'heal') && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-vyra-elevated border border-vyra-border text-vyra-muted whitespace-nowrap">
            {cloneSource
              ? `Origen: (${Math.round(cloneSource.x)}, ${Math.round(cloneSource.y)}) · Alt+Clic para cambiar`
              : 'Alt+Clic sobre la imagen para fijar punto origen'}
          </span>
        )}
      </div>
    );
  }

  // 2. Bucket / Gradient Context
  if (activeTool === 'bucket' || activeTool === 'gradient') {
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-4 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px]">
          {activeTool === 'bucket' ? 'Bote de Pintura' : 'Degradado'}
        </span>
        <div className="h-4 w-[1px] bg-vyra-border" />

        {activeTool === 'bucket' ? (
          <label className="flex items-center gap-1.5 text-vyra-muted">
            <span>Tolerancia</span>
            <input
              type="range"
              min={1}
              max={150}
              value={wandTolerance}
              onChange={(e) => setWandTolerance(Number(e.target.value))}
              className="w-20 accent-vyra-accent h-1"
            />
            <span className="font-mono text-white">{wandTolerance}</span>
          </label>
        ) : (
          <div className="flex items-center gap-1 bg-vyra-elevated p-0.5 rounded border border-vyra-border">
            {(['linear', 'radial'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setGradientType(t)}
                className={`px-2 py-0.5 rounded text-[10px] capitalize ${
                  gradientType === t ? 'bg-vyra-accent text-white font-semibold' : 'text-vyra-muted hover:text-white'
                }`}
              >
                {t === 'linear' ? 'Lineal' : 'Radial'}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 text-vyra-muted">
          <span>Color 1</span>
          <input
            type="color"
            value={foregroundColor}
            onChange={(e) => setForegroundColor(e.target.value)}
            className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
          />
          {activeTool === 'gradient' && (
            <>
              <span>→ Color 2</span>
              <input type="color" value={backgroundColor} onChange={e=>setBackgroundColor(e.target.value)} className="w-5 h-5 rounded border border-vyra-border" />
            </>
          )}
        </div>

        <label className="flex items-center gap-1.5 text-vyra-muted">
          <span>Opacidad</span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={brushOpacity}
            onChange={(e) => setBrushOpacity(Number(e.target.value))}
            className="w-16 accent-vyra-accent h-1"
          />
          <span className="font-mono text-white">{Math.round(brushOpacity * 100)}%</span>
        </label>
      </div>
    );
  }

  if (activeTool === 'magic-wand') return (
    <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-3 text-xs">
      <span>Seleccionar color · Pulsa sobre la imagen seleccionada</span>
      <label><input type="checkbox" checked={wandContiguous} onChange={e => setWandContiguous(e.target.checked)} /> Contiguo</label>
      <label>Tolerancia <input type="range" min={0} max={150} value={wandTolerance} onChange={e => setWandTolerance(Number(e.target.value))} /> {wandTolerance}</label>
    </div>
  );
  // 3. Selection Tools Context
  if (isSelectionTool) {
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-3 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px] whitespace-nowrap">
          Selección
        </span>
        <div className="h-4 w-[1px] bg-vyra-border" />

        <div className="flex items-center gap-0.5 bg-vyra-elevated p-0.5 rounded border border-vyra-border">
          {([
            { id: 'new', label: 'Nueva' },
            { id: 'add', label: 'Añadir' },
            { id: 'subtract', label: 'Restar' },
          ] as const).map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectionMode(m.id)}
              className={`px-2 py-0.5 rounded text-[10px] ${
                selectionMode === m.id ? 'bg-vyra-accent text-white font-semibold' : 'text-vyra-muted hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {(activeTool === 'object-select') && (
          <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
            <span>Tolerancia</span>
            <input
              type="range"
              min={1}
              max={150}
              value={wandTolerance}
              onChange={(e) => setWandTolerance(Number(e.target.value))}
              className="w-16 accent-vyra-accent h-1"
            />
            <span className="font-mono text-white">{wandTolerance}</span>
          </label>
        )}

        <label className="flex items-center gap-1.5 text-vyra-muted whitespace-nowrap">
          <span>Suavizado</span>
          <input
            type="number"
            min={0}
            max={60}
            value={selectionFeather}
            onChange={(e) => setSelectionFeather(Number(e.target.value) || 0)}
            className="w-12 bg-vyra-elevated text-white px-1.5 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
          />
          <span>px</span>
        </label>

        <button
          onClick={() => selectAll(project.width, project.height)}
          className="px-2 py-0.5 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text text-[10px]"
        >
          Todo
        </button>
        <button
          onClick={() => invertSelection(project.width, project.height)}
          className="px-2 py-0.5 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text text-[10px]"
        >
          Invertir
        </button>
        {activeSelection && (
          <button
            onClick={() => setActiveSelection(null)}
            className="px-2 py-0.5 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-[10px]"
          >
            Deseleccionar ({activeSelection.width}×{activeSelection.height})
          </button>
        )}
      </div>
    );
  }

  // 4. Shape Drawing Tool Context
  if (activeTool === 'shape') {
    const shapes: Array<{ kind: ShapeKind; label: string; icon: React.ReactNode }> = [
      { kind: 'rect', label: 'Rectángulo', icon: <Square size={12} /> },
      { kind: 'circle', label: 'Elipse / Círculo', icon: <Circle size={12} /> },
      { kind: 'triangle', label: 'Triángulo', icon: <Triangle size={12} /> },
      { kind: 'star', label: 'Estrella', icon: <Star size={12} /> },
      { kind: 'hexagon', label: 'Polígono', icon: <Hexagon size={12} /> },
      { kind: 'arrow', label: 'Flecha', icon: <ArrowRight size={12} /> },
      { kind: 'line', label: 'Línea', icon: <Minus size={12} /> },
    ];
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-3 text-[11px] select-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px]">Forma</span>
        <div className="h-4 w-[1px] bg-vyra-border" />
        <div className="flex items-center gap-1">
          {shapes.map((s) => (
            <button
              key={s.kind}
              onClick={() => setShapeToolKind(s.kind)}
              title={s.label}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] border transition-colors ${
                shapeToolKind === s.kind
                  ? 'bg-vyra-accent border-vyra-accent text-white font-semibold'
                  : 'bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
              }`}
            >
              {s.icon}
              <span className="hidden md:inline">{s.label}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-vyra-muted ml-2">
          <span>Relleno</span>
          <input
            type="color"
            value={foregroundColor}
            onChange={(e) => setForegroundColor(e.target.value)}
            className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
          />
        </label>
        <span className="text-[10px] text-vyra-dim">Arrastra en el lienzo para dibujar</span>
      </div>
    );
  }

  // 5. Text Element Context
  if (selectedElement?.type === 'text') {
    const textEl = selectedElement as TextElement;
    const fonts = ['Bebas Neue', 'Inter', 'Montserrat', 'Oswald', 'Playfair Display', 'Roboto Mono'];
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-2.5 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px]">Texto</span>
        <div className="h-4 w-[1px] bg-vyra-border" />

        <select
          value={textEl.fontFamily}
          onChange={(e) => updateElement(textEl.id, { fontFamily: e.target.value }, 'Cambiar fuente')}
          className="bg-vyra-elevated text-white px-2 py-0.5 rounded border border-vyra-border text-[11px] outline-none"
        >
          {fonts.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>

        <input
          type="number"
          min={8}
          max={400}
          value={textEl.fontSize}
          onChange={(e) => updateElement(textEl.id, { fontSize: Number(e.target.value) || 12 }, 'Tamaño de texto')}
          className="w-14 bg-vyra-elevated text-white px-1.5 py-0.5 rounded border border-vyra-border font-mono text-[11px]"
          title="Tamaño (px)"
        />

        <button
          onClick={() => updateElement(textEl.id, { fontWeight: textEl.fontWeight === 'bold' || textEl.fontWeight === '900' ? 'normal' : 'bold' })}
          className={`px-2 py-0.5 rounded font-bold border ${
            textEl.fontWeight === 'bold' || textEl.fontWeight === '900'
              ? 'bg-vyra-accent border-vyra-accent text-white'
              : 'bg-vyra-elevated border-vyra-border text-vyra-muted'
          }`}
          title="Negrita"
        >
          B
        </button>

        <input
          type="color"
          value={textEl.fill}
          onChange={(e) => updateElement(textEl.id, { fill: e.target.value }, 'Color de texto')}
          title="Color de texto"
          className="w-6 h-6 rounded border border-vyra-border bg-transparent cursor-pointer"
        />

        <div className="flex items-center bg-vyra-elevated rounded border border-vyra-border p-0.5">
          <button onClick={() => updateElement(textEl.id, { align: 'left' })} className={`p-1 rounded ${textEl.align === 'left' ? 'bg-vyra-accent text-white' : 'text-vyra-muted'}`}>
            <AlignLeft size={12} />
          </button>
          <button onClick={() => updateElement(textEl.id, { align: 'center' })} className={`p-1 rounded ${textEl.align === 'center' ? 'bg-vyra-accent text-white' : 'text-vyra-muted'}`}>
            <AlignCenter size={12} />
          </button>
          <button onClick={() => updateElement(textEl.id, { align: 'right' })} className={`p-1 rounded ${textEl.align === 'right' ? 'bg-vyra-accent text-white' : 'text-vyra-muted'}`}>
            <AlignRight size={12} />
          </button>
        </div>

        <label className="flex items-center gap-1 text-vyra-muted whitespace-nowrap">
          <span>Interlineado</span>
          <input
            type="number"
            step={0.1}
            min={0.6}
            max={3}
            value={textEl.lineHeight}
            onChange={(e) => updateElement(textEl.id, { lineHeight: Number(e.target.value) || 1 })}
            className="w-12 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
          />
        </label>

        <label className="flex items-center gap-1 text-vyra-muted whitespace-nowrap">
          <span>Espaciado</span>
          <input
            type="number"
            min={-10}
            max={50}
            value={textEl.letterSpacing}
            onChange={(e) => updateElement(textEl.id, { letterSpacing: Number(e.target.value) || 0 })}
            className="w-12 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
          />
        </label>

        <label className="flex items-center gap-1 text-vyra-muted whitespace-nowrap">
          <span>Contorno</span>
          <input
            type="number"
            min={0}
            max={20}
            value={textEl.strokeWidth || 0}
            onChange={(e) => updateElement(textEl.id, { strokeWidth: Number(e.target.value) || 0 })}
            className="w-11 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
          />
        </label>
      </div>
    );
  }

  // 6. Image Element Context
  if (selectedElement?.type === 'image') {
    const imgEl = selectedElement as ImageElement;
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-2.5 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px] whitespace-nowrap">Imagen</span>
        <div className="h-4 w-[1px] bg-vyra-border" />

        <div className="flex items-center gap-1 font-mono text-[10px] text-vyra-muted">
          <span>X</span>
          <input type="number" value={imgEl.x} onChange={(e) => updateElement(imgEl.id, { x: Number(e.target.value) || 0 })} className="w-12 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border" />
          <span>Y</span>
          <input type="number" value={imgEl.y} onChange={(e) => updateElement(imgEl.id, { y: Number(e.target.value) || 0 })} className="w-12 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border" />
          <span>W</span>
          <input type="number" value={imgEl.width} onChange={(e) => updateElement(imgEl.id, { width: Math.max(10, Number(e.target.value) || 10) })} className="w-14 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border" />
          <span>H</span>
          <input type="number" value={imgEl.height} onChange={(e) => updateElement(imgEl.id, { height: Math.max(10, Number(e.target.value) || 10) })} className="w-14 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border" />
          <span>°</span>
          <input type="number" value={imgEl.rotation} onChange={(e) => updateElement(imgEl.id, { rotation: Number(e.target.value) || 0 })} className="w-11 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border" />
        </div>

        <label className="flex items-center gap-1 text-vyra-muted whitespace-nowrap">
          <span>Opacidad</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={imgEl.opacity}
            onChange={(e) => updateElement(imgEl.id, { opacity: Number(e.target.value) })}
            className="w-14 accent-vyra-accent h-1"
          />
        </label>

        <button
          onClick={() => {
            setActiveTool('crop');
            setActiveRightTab('properties');
          }}
          className="flex items-center gap-1 px-2 py-0.5 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-white text-[10px]"
        >
          <Crop size={11} />
          <span>Recortar</span>
        </button>

        <button onClick={() => flipHorizontal(imgEl.id)} title="Voltear horizontal" className="p-1 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text">
          <FlipHorizontal size={12} />
        </button>
        <button onClick={() => flipVertical(imgEl.id)} title="Voltear vertical" className="p-1 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text">
          <FlipVertical size={12} />
        </button>
        <button onClick={() => alignSelected('center')} title="Centrar horizontal" className="p-1 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text">
          <AlignCenter size={12} />
        </button>
        <button onClick={() => alignSelected('middle')} title="Centrar vertical" className="p-1 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text">
          <AlignVerticalJustifyCenter size={12} />
        </button>

        <button
          onClick={async () => {
            const auto = await computeAutoCorrectionFilters(imgEl.src);
            updateElement(imgEl.id, { filters: { ...imgEl.filters, ...auto } }, 'Corrección automática');
          }}
          className="flex items-center gap-1 px-2 py-0.5 rounded bg-vyra-lime/15 hover:bg-vyra-lime/25 border border-vyra-lime/40 text-vyra-lime text-[10px] font-medium whitespace-nowrap"
        >
          <Sparkles size={11} />
          <span>Auto-Corregir</span>
        </button>
      </div>
    );
  }

  // 7. Shape Element Context
  if (selectedElement && ['rect', 'circle', 'star', 'line', 'path'].includes(selectedElement.type)) {
    const shapeEl = selectedElement as ShapeElement;
    return (
      <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center gap-3 text-[11px] select-none overflow-x-auto scrollbar-none">
        <span className="font-semibold text-vyra-lavender uppercase tracking-wider text-[10px]">Forma</span>
        <div className="h-4 w-[1px] bg-vyra-border" />

        <label className="flex items-center gap-1 text-vyra-muted">
          <span>Relleno</span>
          <input
            type="color"
            value={shapeEl.fill || '#8B5CF6'}
            onChange={(e) => updateElement(shapeEl.id, { fill: e.target.value, fillGradient: undefined })}
            className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
          />
        </label>

        <label className="flex items-center gap-1 text-vyra-muted">
          <span>Contorno</span>
          <input
            type="color"
            value={shapeEl.stroke || '#FFFFFF'}
            onChange={(e) => updateElement(shapeEl.id, { stroke: e.target.value })}
            className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
          />
          <input
            type="number"
            min={0}
            max={40}
            value={shapeEl.strokeWidth || 0}
            onChange={(e) => updateElement(shapeEl.id, { strokeWidth: Number(e.target.value) || 0 })}
            className="w-11 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
          />
        </label>

        {shapeEl.type === 'rect' && (
          <label className="flex items-center gap-1 text-vyra-muted">
            <span>Radio</span>
            <input
              type="number"
              min={0}
              max={200}
              value={shapeEl.cornerRadius || 0}
              onChange={(e) => updateElement(shapeEl.id, { cornerRadius: Number(e.target.value) || 0 })}
              className="w-12 bg-vyra-elevated text-white px-1 py-0.5 rounded border border-vyra-border font-mono text-[10px]"
            />
          </label>
        )}

        <button
          onClick={() =>
            updateElement(shapeEl.id, {
              fillGradient: shapeEl.fillGradient
                ? undefined
                : {
                    type: 'linear',
                    colorStops: [
                      { offset: 0, color: shapeEl.fill || '#8B5CF6' },
                      { offset: 1, color: '#84CC16' },
                    ],
                  },
            }, 'Degradado en forma')
          }
          className={`px-2 py-0.5 rounded text-[10px] border ${
            shapeEl.fillGradient
              ? 'bg-vyra-accent border-vyra-accent text-white font-semibold'
              : 'bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
          }`}
        >
          Degradado
        </button>

        <label className="flex items-center gap-1 text-vyra-muted">
          <span>Opacidad</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={shapeEl.opacity}
            onChange={(e) => updateElement(shapeEl.id, { opacity: Number(e.target.value) })}
            className="w-16 accent-vyra-accent h-1"
          />
        </label>
      </div>
    );
  }

  // 8. Default Canvas Context (nothing selected)
  return (
    <div className="h-9 bg-[#121218] border-b border-vyra-border px-3 flex items-center justify-between text-[11px] select-none overflow-x-auto scrollbar-none">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-vyra-muted uppercase tracking-wider text-[10px]">Lienzo</span>
        <div className="h-4 w-[1px] bg-vyra-border" />
        <span className="font-mono text-vyra-text">{project.width} × {project.height} px</span>

        <label className="flex items-center gap-1.5 text-vyra-muted">
          <span>Fondo</span>
          <input
            type="color"
            value={project.backgroundColor || '#0F0F14'}
            onChange={(e) => setBackgroundColor(e.target.value)}
            className="w-5 h-5 rounded border border-vyra-border bg-transparent cursor-pointer"
          />
        </label>

        <button
          onClick={() => setTransparentBackground(!project.transparentBackground)}
          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border ${
            project.transparentBackground
              ? 'bg-vyra-accent/20 border-vyra-accent text-vyra-lavender font-semibold'
              : 'bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
          }`}
        >
          <Grid size={11} />
          <span>Transparente</span>
        </button>
      </div>

      <div className="flex items-center gap-2 text-[10px] text-vyra-dim">
        <span>Zoom: {Math.round(zoom * 100)}%</span>
        <button
          onClick={resetViewport}
          className="px-2 py-0.5 rounded bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text"
        >
          Ajustar 100%
        </button>
      </div>
    </div>
  );
};
