import React from 'react';
import { 
  Square, 
  Circle, 
  Star, 
  Minus, 
  Shapes, 
  Triangle, 
  ArrowRight, 
  Hexagon, 
  Image as ImageIcon 
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { ShapeElement, FrameElement } from '../../types/editor';

export const ElementsPanel: React.FC = () => {
  const { addElement, project } = useEditorStore();

  const centerX = Math.round(project.width / 2 - 100);
  const centerY = Math.round(project.height / 2 - 100);

  const handleAddRect = (cornerRadius: number = 0) => {
    const el: ShapeElement = {
      id: 'rect_' + Date.now(),
      name: cornerRadius > 0 ? 'Rounded Box' : 'Rectangle',
      type: 'rect',
      shapeKind: 'rect',
      x: centerX,
      y: centerY,
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#8B5CF6',
      stroke: '#FFFFFF',
      strokeWidth: 0,
      cornerRadius,
      shadowColor: '#000000',
      shadowBlur: 10,
    };
    addElement(el);
  };

  const handleAddCircle = () => {
    const el: ShapeElement = {
      id: 'circle_' + Date.now(),
      name: 'Circle',
      type: 'circle',
      shapeKind: 'circle',
      x: Math.round(project.width / 2),
      y: Math.round(project.height / 2),
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#3B82F6',
      stroke: '#60A5FA',
      strokeWidth: 0,
    };
    addElement(el);
  };

  const handleAddStar = () => {
    const el: ShapeElement = {
      id: 'star_' + Date.now(),
      name: 'Star Badge',
      type: 'star',
      shapeKind: 'star',
      x: Math.round(project.width / 2),
      y: Math.round(project.height / 2),
      width: 160,
      height: 160,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#F59E0B',
      stroke: '#FDE68A',
      strokeWidth: 2,
      numPoints: 5,
      innerRadius: 35,
    };
    addElement(el);
  };

  const handleAddTriangle = () => {
    const el: ShapeElement = {
      id: 'tri_' + Date.now(),
      name: 'Triangle',
      type: 'rect',
      shapeKind: 'triangle',
      x: centerX,
      y: centerY,
      width: 200,
      height: 180,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#10B981',
      stroke: '#34D399',
      strokeWidth: 0,
    };
    addElement(el);
  };

  const handleAddArrow = () => {
    const el: ShapeElement = {
      id: 'arrow_' + Date.now(),
      name: 'Directional Arrow',
      type: 'rect',
      shapeKind: 'arrow',
      x: centerX,
      y: centerY,
      width: 240,
      height: 60,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#EF4444',
      stroke: '#F87171',
      strokeWidth: 8,
    };
    addElement(el);
  };

  const handleAddHexagon = () => {
    const el: ShapeElement = {
      id: 'hex_' + Date.now(),
      name: 'Hexagon Badge',
      type: 'rect',
      shapeKind: 'hexagon',
      x: Math.round(project.width / 2),
      y: Math.round(project.height / 2),
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#6366F1',
      stroke: '#818CF8',
      strokeWidth: 2,
    };
    addElement(el);
  };

  const handleAddLine = () => {
    const el: ShapeElement = {
      id: 'line_' + Date.now(),
      name: 'Divider Line',
      type: 'line',
      shapeKind: 'line',
      x: centerX,
      y: centerY,
      width: 300,
      height: 4,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#EC4899',
      stroke: '#EC4899',
      strokeWidth: 4,
    };
    addElement(el);
  };

  const handleAddFrame = (shape: 'circle' | 'rect') => {
    const el: FrameElement = {
      id: 'frame_' + Date.now(),
      name: shape === 'circle' ? 'Circle Photo Frame' : 'Rect Photo Frame',
      type: 'frame',
      frameShape: shape,
      x: centerX,
      y: centerY,
      width: 240,
      height: 240,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      stroke: '#8B5CF6',
      strokeWidth: 4,
    };
    addElement(el);
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto text-xs">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Shapes size={16} className="text-vyra-lavender" />
          <span>Geometric & Vector Elements</span>
        </h2>
      </div>

      {/* Basic Shapes */}
      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button
          onClick={() => handleAddRect(0)}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Square size={30} className="text-purple-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Rectangle</span>
        </button>

        <button
          onClick={() => handleAddRect(20)}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <div className="w-8 h-8 rounded-xl border-2 border-purple-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Rounded Box</span>
        </button>

        <button
          onClick={handleAddCircle}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Circle size={30} className="text-blue-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Circle</span>
        </button>

        <button
          onClick={handleAddStar}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Star size={30} className="text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Star Badge</span>
        </button>

        <button
          onClick={handleAddTriangle}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Triangle size={30} className="text-emerald-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Triangle</span>
        </button>

        <button
          onClick={handleAddHexagon}
          className="flex flex-col items-center justify-center p-3.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Hexagon size={30} className="text-indigo-400 group-hover:scale-110 transition-transform" />
          <span className="font-medium text-white mt-2">Hexagon</span>
        </button>

        <button
          onClick={handleAddArrow}
          className="col-span-2 flex items-center justify-center gap-2 p-3 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <ArrowRight size={20} className="text-red-400" />
          <span className="font-medium text-white">Callout Arrow</span>
        </button>

        <button
          onClick={handleAddLine}
          className="col-span-2 flex items-center justify-center gap-2 p-2.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all group"
        >
          <Minus size={20} className="text-pink-400" />
          <span className="font-medium text-white">Divider Line</span>
        </button>
      </div>

      {/* Photo Frames (Canva Pro Masking) */}
      <h3 className="text-xs font-semibold text-white mb-2.5 flex items-center gap-2">
        <ImageIcon size={15} className="text-vyra-lavender" />
        <span>Photo Frames & Masks</span>
      </h3>

      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <button
          onClick={() => handleAddFrame('circle')}
          className="flex flex-col items-center justify-center p-3 bg-vyra-elevated hover:bg-vyra-subtle border border-dashed border-vyra-border hover:border-vyra-accent rounded-xl transition-all group"
        >
          <div className="w-10 h-10 rounded-full border-2 border-dashed border-vyra-lavender flex items-center justify-center group-hover:scale-105 transition-transform">
            <ImageIcon size={16} className="text-vyra-dim" />
          </div>
          <span className="text-[11px] font-medium text-white mt-2">Circle Frame</span>
        </button>

        <button
          onClick={() => handleAddFrame('rect')}
          className="flex flex-col items-center justify-center p-3 bg-vyra-elevated hover:bg-vyra-subtle border border-dashed border-vyra-border hover:border-vyra-accent rounded-xl transition-all group"
        >
          <div className="w-10 h-10 rounded-lg border-2 border-dashed border-vyra-lavender flex items-center justify-center group-hover:scale-105 transition-transform">
            <ImageIcon size={16} className="text-vyra-dim" />
          </div>
          <span className="text-[11px] font-medium text-white mt-2">Box Frame</span>
        </button>
      </div>
    </div>
  );
};
