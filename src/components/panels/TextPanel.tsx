import React from 'react';
import { Type, Sparkles } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { TextElement } from '../../types/editor';

export const TextPanel: React.FC = () => {
  const { addElement, project } = useEditorStore();

  const centerX = Math.round(project.width / 2 - 200);
  const centerY = Math.round(project.height / 2 - 40);

  const handleAddText = (preset: Partial<TextElement>) => {
    const el: TextElement = {
      id: 'text_' + Date.now(),
      name: preset.text?.substring(0, 16) || 'Text Layer',
      type: 'text',
      x: centerX,
      y: centerY,
      width: 400,
      height: 80,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      text: preset.text || 'Add a heading',
      fontSize: preset.fontSize || 48,
      fontFamily: preset.fontFamily || 'Bebas Neue',
      fontWeight: preset.fontWeight || 'bold',
      fontStyle: preset.fontStyle || 'normal',
      fill: preset.fill || '#FFFFFF',
      align: preset.align || 'center',
      lineHeight: preset.lineHeight || 1.1,
      letterSpacing: preset.letterSpacing || 1,
      shadowColor: preset.shadowColor,
      shadowBlur: preset.shadowBlur,
      shadowOffsetX: preset.shadowOffsetX,
      shadowOffsetY: preset.shadowOffsetY,
    };
    addElement(el);
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Type size={16} className="text-vyra-lavender" />
          <span>Typography & Text</span>
        </h2>
      </div>

      {/* Basic Text Hierarchy */}
      <div className="flex flex-col gap-2.5 mb-6">
        <button
          onClick={() =>
            handleAddText({
              text: 'ADD A HEADING',
              fontSize: 68,
              fontFamily: 'Bebas Neue',
              fontWeight: 'bold',
              fill: '#FFFFFF',
            })
          }
          className="w-full text-left py-3 px-4 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all"
        >
          <span className="text-2xl font-black font-['Bebas_Neue'] tracking-wider text-white">Add a heading</span>
        </button>

        <button
          onClick={() =>
            handleAddText({
              text: 'Add a Subheading',
              fontSize: 32,
              fontFamily: 'Inter',
              fontWeight: '700',
              fill: '#E5E7EB',
            })
          }
          className="w-full text-left py-2.5 px-4 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all"
        >
          <span className="text-base font-bold text-gray-200">Add a subheading</span>
        </button>

        <button
          onClick={() =>
            handleAddText({
              text: 'Add body text describing your project in detail.',
              fontSize: 20,
              fontFamily: 'Inter',
              fontWeight: 'normal',
              fill: '#9CA3AF',
              align: 'left',
            })
          }
          className="w-full text-left py-2 px-4 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl transition-all"
        >
          <span className="text-xs text-gray-400">Add a little bit of body text</span>
        </button>
      </div>

      {/* Styled Font Combinations */}
      <div className="flex items-center gap-1.5 mb-3 text-xs font-semibold text-vyra-lavender">
        <Sparkles size={14} />
        <span>Curated Font Styles</span>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          onClick={() =>
            handleAddText({
              text: 'GAMING LEGEND',
              fontSize: 72,
              fontFamily: 'Bebas Neue',
              fontWeight: '900',
              fill: '#FACC15',
              shadowColor: '#000000',
              shadowBlur: 14,
              shadowOffsetX: 4,
              shadowOffsetY: 6,
              letterSpacing: 2,
            })
          }
          className="p-3 bg-gradient-to-r from-yellow-950/40 to-vyra-elevated border border-yellow-700/40 rounded-xl hover:border-yellow-500 transition-all text-left"
        >
          <span className="text-xl font-black text-yellow-400 tracking-wider font-['Bebas_Neue']">GAMING LEGEND</span>
          <p className="text-[10px] text-vyra-dim mt-0.5">High-impact YouTube thumbnail header</p>
        </button>

        <button
          onClick={() =>
            handleAddText({
              text: 'CYBERPUNK 2026',
              fontSize: 56,
              fontFamily: 'Montserrat',
              fontWeight: '900',
              fill: '#06B6D4',
              shadowColor: '#0891B2',
              shadowBlur: 20,
              shadowOffsetX: 0,
              shadowOffsetY: 0,
              letterSpacing: 3,
            })
          }
          className="p-3 bg-gradient-to-r from-cyan-950/40 to-vyra-elevated border border-cyan-700/40 rounded-xl hover:border-cyan-400 transition-all text-left"
        >
          <span className="text-lg font-black text-cyan-400 tracking-widest font-['Montserrat']">CYBERPUNK 2026</span>
          <p className="text-[10px] text-vyra-dim mt-0.5">Neon glowing aesthetic for streams</p>
        </button>

        <button
          onClick={() =>
            handleAddText({
              text: 'Minimal Editorial',
              fontSize: 42,
              fontFamily: 'Playfair Display',
              fontWeight: 'normal',
              fontStyle: 'italic',
              fill: '#F3F4F6',
              letterSpacing: 0,
            })
          }
          className="p-3 bg-vyra-elevated border border-vyra-border rounded-xl hover:border-vyra-lavender transition-all text-left"
        >
          <span className="text-lg italic font-serif text-gray-100">Minimal Editorial</span>
          <p className="text-[10px] text-vyra-dim mt-0.5">Sophisticated magazine & portfolio typography</p>
        </button>
      </div>
    </div>
  );
};

