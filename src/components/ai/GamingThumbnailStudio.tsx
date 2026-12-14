import React, { useState } from 'react';
import { Gamepad2, Sparkles, Loader2, ArrowRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAIStore } from '../../stores/aiStore';
import { useEditorStore } from '../../stores/editorStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { GamingMood, GamingThumbnailOptions } from '../../types/ai';
import { TextElement, ImageElement, DEFAULT_IMAGE_FILTERS } from '../../types/editor';

export const GamingThumbnailStudio: React.FC = () => {
  const { 
    generateGamingThumbnail, 
    isGenerating, 
    generationProgress, 
    generationStatusText,
    comfyConfig,
    checkAllConnections
  } = useAIStore();
  const { openWizard } = useAISetupStore();
  const { addElement, project, setDimensions } = useEditorStore();

  const [gameTitle, setGameTitle] = useState('Elden Ring');
  const [subject, setSubject] = useState('Terrifying Dragon Boss');
  const [mood, setMood] = useState<GamingMood>('horror');
  const [composition, setComposition] = useState<'subject_right' | 'subject_left' | 'subject_center'>('subject_right');
  const [lighting, setLighting] = useState('Crimson red volumetric fog');
  const [headlineText, setHeadlineText] = useState('HOW TO BEAT');

  const moods: { id: GamingMood; label: string }[] = [
    { id: 'horror', label: 'Horror / Dark' },
    { id: 'cinematic', label: 'Cinematic Epic' },
    { id: 'cyberpunk', label: 'Cyberpunk Neon' },
    { id: 'fantasy', label: 'Mystic Fantasy' },
    { id: 'military', label: 'Tactical War' },
    { id: 'humorous', label: 'Funny / Meme' },
    { id: 'anime', label: 'Anime Visual' },
  ];

  const handleGenerate = async () => {
    const opts: GamingThumbnailOptions = {
      gameTitle,
      subject,
      mood,
      composition,
      lighting,
      aspectRatio: '16:9',
      includeHeadlinePlaceholder: true,
      headlineText,
    };

    const out = await generateGamingThumbnail(opts);
    if (!out) return;

    // Ensure project is 1280x720 for YouTube thumbnail
    if (project.width !== 1280 || project.height !== 720) {
      setDimensions(1280, 720);
    }

    // 1. Add generated artwork as background layer
    const imgEl: ImageElement = {
      id: 'ai_bg_' + Date.now(),
      name: `${gameTitle || 'Game'} AI Background`,
      type: 'image',
      src: out.result.imageUrl,
      naturalWidth: out.result.width,
      naturalHeight: out.result.height,
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      filters: { ...DEFAULT_IMAGE_FILTERS },
    };
    addElement(imgEl);

    // 2. Add high-impact headline text layer in reserved composition space
    if (out.headline) {
      const textX = composition === 'subject_right' ? 80 : composition === 'subject_left' ? 680 : 200;
      const textEl: TextElement = {
        id: 'title_' + Date.now(),
        name: 'Thumbnail Headline',
        type: 'text',
        x: textX,
        y: 160,
        width: 540,
        height: 160,
        rotation: -2,
        opacity: 1,
        locked: false,
        visible: true,
        text: out.headline.toUpperCase(),
        fontSize: 76,
        fontFamily: 'Bebas Neue',
        fontWeight: '900',
        fill: '#FACC15',
        align: 'left',
        lineHeight: 0.95,
        letterSpacing: 2,
        shadowColor: '#000000',
        shadowBlur: 16,
        shadowOffsetX: 6,
        shadowOffsetY: 8,
      };
      addElement(textEl);
    }
  };

  return (
    <div className="flex flex-col gap-3 text-xs">
      {!comfyConfig.connected && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs">
          <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1">
            <AlertTriangle size={15} />
            <span>Motor visual ComfyUI no detectado</span>
          </div>
          <p className="text-vyra-dim text-[11px] mb-2.5 leading-relaxed">
            La generación de miniaturas con IA local requiere que ComfyUI esté ejecutándose en http://127.0.0.1:8188.
          </p>
          <div className="flex gap-2">
            <button
              onClick={openWizard}
              className="flex-1 py-1.5 px-2 bg-vyra-accent hover:bg-vyra-accentHover text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles size={12} />
              <span>Asistente de IA</span>
            </button>
            <button
              onClick={checkAllConnections}
              className="py-1.5 px-2.5 bg-vyra-elevated hover:bg-vyra-subtle text-vyra-text text-[11px] rounded-lg border border-vyra-border transition-colors flex items-center gap-1"
            >
              <RefreshCw size={11} />
              <span>Comprobar</span>
            </button>
          </div>
        </div>
      )}

      {/* Game Title */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1">Game or Universe</label>
        <input
          type="text"
          value={gameTitle}
          onChange={(e) => setGameTitle(e.target.value)}
          placeholder="e.g. Cyberpunk 2077, Minecraft, GTA 6"
          className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-lg border border-vyra-border outline-none focus:border-vyra-accent"
        />
      </div>

      {/* Main Subject */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1">Main Focus Subject</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Glowing Demon Mech, Shocked Streamer"
          className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-lg border border-vyra-border outline-none focus:border-vyra-accent"
        />
      </div>

      {/* Mood Selector */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1">Aesthetic Mood</label>
        <div className="grid grid-cols-2 gap-1.5">
          {moods.map((m) => (
            <button
              key={m.id}
              onClick={() => setMood(m.id)}
              className={`p-2 rounded-lg text-left transition-all ${
                mood === m.id
                  ? 'bg-vyra-accent text-white font-semibold'
                  : 'bg-vyra-elevated text-vyra-muted hover:text-white hover:bg-vyra-subtle'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Composition & Text Space */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1">Composition & Negative Space</label>
        <select
          value={composition}
          onChange={(e: any) => setComposition(e.target.value)}
          className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-lg border border-vyra-border outline-none"
        >
          <option value="subject_right">Subject on Right (Text on Left - Best for YouTube)</option>
          <option value="subject_left">Subject on Left (Text on Right)</option>
          <option value="subject_center">Centered Close-up Focus</option>
        </select>
      </div>

      {/* Headline Text to Overlay */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1">Overlay Headline Text</label>
        <input
          type="text"
          value={headlineText}
          onChange={(e) => setHeadlineText(e.target.value)}
          placeholder="e.g. 100 DAYS SURVIVED"
          className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-lg border border-vyra-border outline-none font-bold tracking-wider"
        />
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={!comfyConfig.connected || isGenerating}
        className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-vyra-accent to-purple-600 hover:from-vyra-accentHover hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg shadow-vyra-accent/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isGenerating ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>{generationProgress}% - Generating...</span>
          </>
        ) : !comfyConfig.connected ? (
          <>
            <AlertTriangle size={15} />
            <span>ComfyUI Desconectado</span>
          </>
        ) : (
          <>
            <Sparkles size={16} />
            <span>Generate & Place on Canvas</span>
          </>
        )}
      </button>

      {isGenerating && (
        <div className="p-2.5 bg-vyra-elevated rounded-lg border border-vyra-border text-[11px] text-vyra-lavender">
          <p className="animate-pulse">{generationStatusText}</p>
        </div>
      )}
    </div>
  );
};

