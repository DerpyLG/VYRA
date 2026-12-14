import React, { useState } from 'react';
import { 
  Sliders, 
  Trash2, 
  Copy, 
  Lock, 
  Unlock, 
  ArrowUp, 
  ArrowDown, 
  ChevronsUp, 
  ChevronsDown, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignHorizontalDistributeCenter, 
  AlignVerticalDistributeCenter, 
  Type, 
  Layers, 
  FlipHorizontal, 
  FlipVertical,
  Crop,
  Image as ImageIcon,
  Blend,
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { TextElement, ShapeElement, ImageElement, FrameElement } from '../../types/editor';
import { ImageAdjustmentsPanel } from './ImageAdjustmentsPanel';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { CropTool } from './CropTool';

export const PropertiesPanel: React.FC = () => {
  const { 
    project, 
    selectedId, 
    updateElement, 
    deleteElement, 
    duplicateElement, 
    toggleLock, 
    bringForward, 
    sendBackward, 
    bringToFront, 
    sendToBack, 
    alignSelected, 
    flipHorizontal, 
    flipVertical, 
    setBackgroundColor, 
    setDimensions,
  } = useEditorStore();

  const [isCropOpen, setIsCropOpen] = useState(false);
  const [imageTab, setImageTab] = useState<'adjustments' | 'crop' | 'blend'>('adjustments');

  const activeTool = useWorkspaceStore(s => s.activeTool);
  const rightTab = useWorkspaceStore(s => s.activeRightTab);
  React.useEffect(() => {
    if (activeTool === 'crop') setImageTab('crop');
    else if (rightTab === 'adjustments') setImageTab('adjustments');
  }, [activeTool, rightTab]);
  const selectedElement = project.elements.find((el) => el.id === selectedId);

  const availableFonts = [
    { label: 'Bebas Neue (Display)', value: 'Bebas Neue' },
    { label: 'Inter (Clean Sans)', value: 'Inter' },
    { label: 'Montserrat (Modern)', value: 'Montserrat' },
    { label: 'Oswald (Condensed)', value: 'Oswald' },
    { label: 'Playfair Display (Serif)', value: 'Playfair Display' },
    { label: 'Roboto Mono (Monospace)', value: 'Roboto Mono' },
  ];

  if (!selectedElement) {
    return (
      <aside className="w-full bg-vyra-card border-l border-vyra-border h-full p-4 overflow-y-auto select-none text-xs">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Sliders size={16} className="text-vyra-lavender" />
          <span>Canvas Properties</span>
        </h2>

        {/* Canvas Dimensions */}
        <div className="mb-4">
          <label className="block text-vyra-muted font-medium mb-1.5">Canvas Size (px)</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-vyra-dim">Width</span>
              <input
                type="number"
                value={project.width}
                onChange={(e) => setDimensions(Number(e.target.value) || 100, project.height)}
                className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
              />
            </div>
            <div>
              <span className="text-[10px] text-vyra-dim">Height</span>
              <input
                type="number"
                value={project.height}
                onChange={(e) => setDimensions(project.width, Number(e.target.value) || 100)}
                className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Canvas Background Color */}
        <div className="mb-6">
          <label className="block text-vyra-muted font-medium mb-1.5">Background Color</label>
          <div className="flex items-center gap-2.5">
            <input
              type="color"
              value={project.backgroundColor || '#0F0F14'}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-vyra-border"
            />
            <input
              type="text"
              value={project.backgroundColor || '#0F0F14'}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="flex-1 bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono uppercase"
            />
          </div>
        </div>

        <div className="p-3 bg-vyra-elevated/40 rounded-xl border border-vyra-border text-vyra-dim text-[11px]">
          <p>Click on any element on the canvas to inspect and edit its position, typography, colors, and effects.</p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-full bg-vyra-card border-l border-vyra-border h-full p-4 overflow-y-auto select-none text-xs flex flex-col gap-4">
      {/* Header with Layer Name & Quick Actions */}
      <div className="flex items-center justify-between pb-3 border-b border-vyra-border">
        <div className="overflow-hidden">
          <h2 className="text-sm font-semibold text-white truncate max-w-[140px]">{selectedElement.name}</h2>
          <span className="text-[10px] text-vyra-dim uppercase font-mono">{selectedElement.type}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => duplicateElement(selectedElement.id)}
            title="Duplicate Layer"
            className="p-1.5 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg text-vyra-muted hover:text-white"
          >
            <Copy size={13} />
          </button>
          <button
            onClick={() => toggleLock(selectedElement.id)}
            title={selectedElement.locked ? 'Unlock' : 'Lock'}
            className={`p-1.5 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg ${
              selectedElement.locked ? 'text-amber-400' : 'text-vyra-muted hover:text-white'
            }`}
          >
            {selectedElement.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
          <button
            onClick={() => deleteElement(selectedElement.id)}
            title="Delete Layer"
            className="p-1.5 bg-vyra-elevated hover:bg-red-500/20 rounded-lg text-vyra-muted hover:text-red-400"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Alignment to Canvas */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1.5">Canvas Alignment</label>
        <div className="grid grid-cols-6 gap-1 bg-vyra-elevated p-1 rounded-lg border border-vyra-border">
          <button
            onClick={() => alignSelected('left')}
            title="Align Left"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            L
          </button>
          <button
            onClick={() => alignSelected('center')}
            title="Align Horizontal Center"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            C
          </button>
          <button
            onClick={() => alignSelected('right')}
            title="Align Right"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            R
          </button>
          <button
            onClick={() => alignSelected('top')}
            title="Align Top"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            T
          </button>
          <button
            onClick={() => alignSelected('middle')}
            title="Align Vertical Middle"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            M
          </button>
          <button
            onClick={() => alignSelected('bottom')}
            title="Align Bottom"
            className="p-1.5 flex items-center justify-center rounded hover:bg-vyra-subtle text-vyra-text"
          >
            B
          </button>
        </div>
      </div>

      {/* Geometry: Position & Size */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1.5">Geometry & Flip</label>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <span className="text-[10px] text-vyra-dim">X Position</span>
            <input
              type="number"
              value={selectedElement.x}
              onChange={(e) => updateElement(selectedElement.id, { x: Number(e.target.value) || 0 })}
              className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Y Position</span>
            <input
              type="number"
              value={selectedElement.y}
              onChange={(e) => updateElement(selectedElement.id, { y: Number(e.target.value) || 0 })}
              className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Width</span>
            <input
              type="number"
              value={selectedElement.width}
              onChange={(e) => updateElement(selectedElement.id, { width: Math.max(10, Number(e.target.value) || 10) })}
              className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Height</span>
            <input
              type="number"
              value={selectedElement.height}
              onChange={(e) => updateElement(selectedElement.id, { height: Math.max(10, Number(e.target.value) || 10) })}
              className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => flipHorizontal(selectedElement.id)}
            className="flex-1 py-1.5 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg border border-vyra-border flex items-center justify-center gap-1.5 text-vyra-text"
          >
            <FlipHorizontal size={13} />
            <span>Flip H</span>
          </button>
          <button
            onClick={() => flipVertical(selectedElement.id)}
            className="flex-1 py-1.5 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg border border-vyra-border flex items-center justify-center gap-1.5 text-vyra-text"
          >
            <FlipVertical size={13} />
            <span>Flip V</span>
          </button>
        </div>
      </div>

      {/* Opacity Slider */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <span className="text-vyra-muted font-medium">Opacity</span>
          <span className="font-mono text-vyra-dim">{Math.round(selectedElement.opacity * 100)}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={selectedElement.opacity}
          onChange={(e) => updateElement(selectedElement.id, { opacity: Number(e.target.value) })}
          className="w-full accent-vyra-accent cursor-pointer"
        />
      </div>

      {/* Contextual: TEXT Properties */}
      {selectedElement.type === 'text' && (() => {
        const textEl = selectedElement as TextElement;
        return (
          <div className="flex flex-col gap-3 pt-2 border-t border-vyra-border">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Type size={14} className="text-vyra-lavender" />
              <span>Typography & Effects</span>
            </span>

            {/* Text Content */}
            <div>
              <span className="text-[10px] text-vyra-dim">Content</span>
              <textarea
                rows={2}
                value={textEl.text}
                onChange={(e) => updateElement(textEl.id, { text: e.target.value })}
                className="w-full bg-vyra-elevated text-white p-2 rounded-lg border border-vyra-border outline-none resize-none font-medium"
              />
            </div>

            {/* Text Transform Pill Buttons */}
            <div className="flex gap-1.5">
              {(['none', 'uppercase', 'lowercase'] as const).map((tt) => (
                <button
                  key={tt}
                  onClick={() => updateElement(textEl.id, { textTransform: tt })}
                  className={`flex-1 py-1 rounded capitalize text-[10px] transition-colors ${
                    (textEl.textTransform || 'none') === tt
                      ? 'bg-vyra-accent text-white font-bold'
                      : 'bg-vyra-elevated text-vyra-muted hover:text-white'
                  }`}
                >
                  {tt}
                </button>
              ))}
            </div>

            {/* Font Family */}
            <div>
              <span className="text-[10px] text-vyra-dim">Font Family</span>
              <select
                value={textEl.fontFamily}
                onChange={(e) => updateElement(textEl.id, { fontFamily: e.target.value })}
                className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none"
              >
                {availableFonts.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>

            {/* Font Size & Color */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-vyra-dim">Size (px)</span>
                <input
                  type="number"
                  value={textEl.fontSize}
                  onChange={(e) => updateElement(textEl.id, { fontSize: Number(e.target.value) || 12 })}
                  className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
                />
              </div>
              <div>
                <span className="text-[10px] text-vyra-dim">Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={textEl.fill}
                    onChange={(e) => updateElement(textEl.id, { fill: e.target.value })}
                    className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-vyra-border"
                  />
                  <input
                    type="text"
                    value={textEl.fill}
                    onChange={(e) => updateElement(textEl.id, { fill: e.target.value })}
                    className="flex-1 bg-vyra-elevated text-white px-2 py-1 rounded border border-vyra-border font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>

            {/* Text Outline Stroke */}
            <div>
              <span className="text-[10px] text-vyra-dim">Text Outline Stroke</span>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={textEl.strokeWidth || 0}
                  onChange={(e) => updateElement(textEl.id, { strokeWidth: Number(e.target.value) || 0 })}
                  placeholder="Width (px)"
                  className="w-full bg-vyra-elevated text-white px-2 py-1 rounded border border-vyra-border font-mono"
                />
                <input
                  type="color"
                  value={textEl.stroke || '#000000'}
                  onChange={(e) => updateElement(textEl.id, { stroke: e.target.value })}
                  className="w-full h-8 rounded bg-transparent cursor-pointer border border-vyra-border"
                />
              </div>
            </div>

            {/* Alignment */}
            <div className="grid grid-cols-3 gap-1 bg-vyra-elevated p-1 rounded-lg border border-vyra-border">
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => updateElement(textEl.id, { align: a })}
                  className={`py-1 flex items-center justify-center rounded transition-colors ${
                    textEl.align === a ? 'bg-vyra-accent text-white' : 'text-vyra-muted hover:text-white'
                  }`}
                >
                  {a === 'left' && <AlignLeft size={14} />}
                  {a === 'center' && <AlignCenter size={14} />}
                  {a === 'right' && <AlignRight size={14} />}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Contextual: SHAPE Properties */}
      {['rect', 'circle', 'star', 'line'].includes(selectedElement.type) && (() => {
        const shapeEl = selectedElement as ShapeElement;
        return (
          <div className="flex flex-col gap-3 pt-2 border-t border-vyra-border">
            <span className="text-xs font-semibold text-white">Fill & Stroke</span>

            {/* Fill Color */}
            <div>
              <span className="text-[10px] text-vyra-dim">Fill</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={shapeEl.fill || '#8B5CF6'}
                  onChange={(e) => updateElement(shapeEl.id, { fill: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-vyra-border"
                />
                <input
                  type="text"
                  value={shapeEl.fill || '#8B5CF6'}
                  onChange={(e) => updateElement(shapeEl.id, { fill: e.target.value })}
                  className="flex-1 bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border font-mono uppercase"
                />
              </div>
            </div>

            {/* Stroke Color & Width */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-vyra-dim">Stroke Width</span>
                <input
                  type="number"
                  min="0"
                  max="40"
                  value={shapeEl.strokeWidth || 0}
                  onChange={(e) => updateElement(shapeEl.id, { strokeWidth: Number(e.target.value) || 0 })}
                  className="w-full bg-vyra-elevated text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
                />
              </div>
              <div>
                <span className="text-[10px] text-vyra-dim">Stroke Color</span>
                <input
                  type="color"
                  value={shapeEl.stroke || '#FFFFFF'}
                  onChange={(e) => updateElement(shapeEl.id, { stroke: e.target.value })}
                  className="w-full h-8 rounded bg-transparent cursor-pointer border border-vyra-border"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Contextual: IMAGE Properties — full kit */}
      {selectedElement.type === 'image' && (() => {
        const imgEl = selectedElement as ImageElement;
        const imageTabs = [
          { id: 'adjustments' as const, label: 'Adjust', icon: <Sliders size={12} /> },
          { id: 'crop' as const, label: 'Crop', icon: <Crop size={12} /> },
        ];
        return (
          <div className="flex flex-col gap-3 pt-2 border-t border-vyra-border">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ImageIcon size={14} className="text-vyra-lavender" />
              <span>Image Editing</span>
            </span>

            {/* Sub-tab switcher */}
            <div className="flex gap-1 bg-vyra-elevated rounded-lg p-1 border border-vyra-border">
              {imageTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setImageTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[10px] font-semibold transition-all ${
                    imageTab === tab.id
                      ? 'bg-vyra-accent text-white'
                      : 'text-vyra-dim hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Sub-panel content */}
            {imageTab === 'adjustments' && (
              <ImageAdjustmentsPanel element={imgEl} />
            )}
            {imageTab === 'crop' && (
              <CropTool
                element={imgEl}
                stageScale={1}
                onDone={() => { setImageTab('adjustments'); useWorkspaceStore.getState().setActiveTool('move'); }}
              />
            )}
          </div>
        );
      })()}

      {/* Contextual: FRAME Properties */}
      {selectedElement.type === 'frame' && (() => {
        const frameEl = selectedElement as FrameElement;
        return (
          <div className="flex flex-col gap-3 pt-2 border-t border-vyra-border">
            <span className="text-xs font-semibold text-white">Photo Frame Mask</span>
            <div>
              <span className="text-[10px] text-vyra-dim">Border Color</span>
              <input
                type="color"
                value={frameEl.stroke || '#8B5CF6'}
                onChange={(e) => updateElement(frameEl.id, { stroke: e.target.value })}
                className="w-full h-8 rounded bg-transparent cursor-pointer border border-vyra-border"
              />
            </div>
            <div>
              <span className="text-[10px] text-vyra-dim">Border Thickness</span>
              <input
                type="number"
                min="0"
                max="20"
                value={frameEl.strokeWidth || 4}
                onChange={(e) => updateElement(frameEl.id, { strokeWidth: Number(e.target.value) || 0 })}
                className="w-full bg-vyra-elevated text-white px-2 py-1 rounded border border-vyra-border"
              />
            </div>
          </div>
        );
      })()}

      {/* Layer Arrange */}
      <div className="pt-2 border-t border-vyra-border">
        <label className="block text-vyra-muted font-medium mb-1.5 flex items-center gap-1.5">
          <Layers size={13} />
          <span>Layer Arrange</span>
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            onClick={() => bringToFront(selectedElement.id)}
            title="Bring to Front"
            className="p-2 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg flex items-center justify-center text-vyra-text hover:text-white"
          >
            <ChevronsUp size={15} />
          </button>
          <button
            onClick={() => bringForward(selectedElement.id)}
            title="Bring Forward"
            className="p-2 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg flex items-center justify-center text-vyra-text hover:text-white"
          >
            <ArrowUp size={15} />
          </button>
          <button
            onClick={() => sendBackward(selectedElement.id)}
            title="Send Backward"
            className="p-2 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg flex items-center justify-center text-vyra-text hover:text-white"
          >
            <ArrowDown size={15} />
          </button>
          <button
            onClick={() => sendToBack(selectedElement.id)}
            title="Send to Back"
            className="p-2 bg-vyra-elevated hover:bg-vyra-subtle rounded-lg flex items-center justify-center text-vyra-text hover:text-white"
          >
            <ChevronsDown size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
};
