import { importLayerMask, invertLayerMask, refineLayerMask } from '../../services/layerMask';
import React from 'react';
import { 
  Layers, 
  Eye, 
  EyeOff, 
  Lock, 
  Unlock, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Type, 
  Square, 
  Circle, 
  Star, 
  Minus, 
  Image as ImageIcon 
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { CanvasElement } from '../../types/editor';

export const LayersPanel: React.FC = () => {
  const { 
    project, 
    selectedId, 
    setSelectedId, 
    toggleVisibility, 
    toggleLock, 
    deleteElement, 
    bringForward, 
    sendBackward, renameElement 
  } = useEditorStore();

  const [radius, setRadius] = React.useState(3);
  const [maskError, setMaskError] = React.useState('');
  const editMask = async (el: CanvasElement, operation: () => Promise<string>) => {
    setMaskError('');
    const before = useEditorStore.getState();
    try {
      const maskDataUrl = await operation();
      const current = useEditorStore.getState();
      if (current.project.id === before.project.id && current.currentPageIndex === before.currentPageIndex && current.project.elements.find(e => e.id === el.id) === el && !el.locked) {
        current.updateElement(el.id, { maskDataUrl, maskDisabled: false }, 'Editar máscara');
      }
    } catch (error) { setMaskError(String(error)); }
  };
  const getElementIcon = (type: CanvasElement['type']) => {
    switch (type) {
      case 'text':
        return <Type size={14} className="text-yellow-400" />;
      case 'rect':
        return <Square size={14} className="text-purple-400" />;
      case 'circle':
        return <Circle size={14} className="text-blue-400" />;
      case 'star':
        return <Star size={14} className="text-amber-400" />;
      case 'line':
        return <Minus size={14} className="text-pink-400" />;
      case 'image':
        return <ImageIcon size={14} className="text-emerald-400" />;
    }
  };

  // Render elements in descending Z-index order (top-most first)
  const reversedElements = [...project.elements].reverse();

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Layers size={16} className="text-vyra-lavender" />
          <span>Capas</span>
        </h2>
        <span className="text-[11px] text-vyra-dim">{project.elements.length} capas</span>
      </div>

      {maskError && <p role="alert" className="text-xs text-red-400">{maskError}</p>}
      {project.elements.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 text-center text-vyra-dim">
          <Layers size={32} className="mb-2 opacity-30" />
          <p className="text-xs">Sin capas.</p>
          <p className="text-[11px] mt-1 text-vyra-dim">Añade texto, formas o imágenes desde el panel izquierdo.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {reversedElements.map((el) => {
            const isSelected = el.id === selectedId;
            return (
              <div
                key={el.id}
                onClick={() => setSelectedId(el.id)}
                className={`flex flex-wrap items-center justify-between p-2 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-vyra-elevated border-vyra-accent text-white shadow-sm'
                    : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="flex-shrink-0">{getElementIcon(el.type)}</div>
                  <span title="Doble clic para renombrar" onDoubleClick={(e) => { e.stopPropagation(); const name = window.prompt('Nombre de capa', el.name); if (name?.trim()) renameElement(el.id, name); }} className="text-xs font-medium truncate max-w-[100px]">
                    {el.name}
                  </span>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  {/* Reorder buttons */}
                  <button
                    onClick={() => bringForward(el.id)}
                    title="Move Layer Up"
                    className="p-1 hover:text-white text-vyra-dim transition-colors"
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    onClick={() => sendBackward(el.id)}
                    title="Move Layer Down"
                    className="p-1 hover:text-white text-vyra-dim transition-colors"
                  >
                    <ChevronDown size={13} />
                  </button>

                  {/* Lock Toggle */}
                  <button
                    onClick={() => toggleLock(el.id)}
                    title={el.locked ? 'Unlock Layer' : 'Lock Layer'}
                    className={`p-1 transition-colors ${el.locked ? 'text-amber-400' : 'text-vyra-dim hover:text-white'}`}
                  >
                    {el.locked ? <Lock size={13} /> : <Unlock size={13} />}
                  </button>

                  {/* Visibility Toggle */}
                  <button
                    onClick={() => toggleVisibility(el.id)}
                    title={el.visible ? 'Hide Layer' : 'Show Layer'}
                    className={`p-1 transition-colors ${!el.visible ? 'text-vyra-dim opacity-40' : 'text-vyra-dim hover:text-white'}`}
                  >
                    {el.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => deleteElement(el.id)}
                    title="Delete Layer"
                    className="p-1 text-vyra-dim hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                {isSelected && el.type === 'image' && <div className="w-full flex flex-wrap gap-2 text-[11px] mt-2" onClick={e => e.stopPropagation()}>
                  <label className={el.locked ? 'opacity-40' : 'cursor-pointer text-vyra-lavender'}>Importar máscara
                    <input type="file" accept="image/*" disabled={el.locked} className="sr-only" onChange={e => { const file=e.target.files?.[0]; e.target.value=''; if(file) void editMask(el, () => importLayerMask(file)); }} />
                  </label>
                  {el.maskDataUrl && <>
                    <img src={el.maskDataUrl} alt="Máscara" className="w-6 h-6 bg-black object-contain" />
                    <button disabled={el.locked} onClick={() => useEditorStore.getState().updateElement(el.id,{maskDisabled:!el.maskDisabled},'Activar/desactivar máscara')}>{el.maskDisabled ? 'Activar' : 'Desactivar'}</button>
                    <button disabled={el.locked} onClick={() => void editMask(el, () => invertLayerMask(el.maskDataUrl!))}>Invertir</button>
                    <details className="w-full">
                      <summary className="cursor-pointer text-vyra-lavender">Refinar bordes</summary>
                      <img src={el.maskDataUrl} alt="Vista de máscara" className="w-full max-h-40 bg-black object-contain" />
                      <label className="flex items-center gap-2">Radio {radius} px<input aria-label="Radio de máscara" type="range" min={1} max={20} value={radius} onChange={e=>setRadius(Number(e.target.value))} /></label>
                      <div className="flex flex-wrap gap-2">
                        {(['expand','contract','feather'] as const).map((mode,i)=><button key={mode} disabled={el.locked} onClick={()=>void editMask(el,()=>refineLayerMask(el.maskDataUrl!,radius,mode))}>{['Expandir','Contraer','Suavizar'][i]}</button>)}
                      </div>
                    </details>
                    <button disabled={el.locked} onClick={() => useEditorStore.getState().updateElement(el.id,{maskDataUrl:undefined,maskDisabled:false},'Eliminar máscara')}>Quitar</button>
                  </>}
                </div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

