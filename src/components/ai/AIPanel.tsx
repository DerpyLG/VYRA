import React, { useState } from 'react';
import { 
  Sparkles, 
  Gamepad2, 
  MessageSquare, 
  History, 
  Cpu, 
  Send, 
  Copy, 
  Check, 
  Loader2,
  AlertTriangle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { useAIStore } from '../../stores/aiStore';
import { useEditorStore } from '../../stores/editorStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { GamingThumbnailStudio } from './GamingThumbnailStudio';
import { ImageElement, DEFAULT_IMAGE_FILTERS } from '../../types/editor';

export const AIPanel: React.FC = () => {
  const [subTab, setSubTab] = useState<'gaming' | 'image' | 'copy' | 'history'>('gaming');

  // Text-to-image general
  const [prompt, setPrompt] = useState('Cyberpunk street samurai with glowing katana in rainy neon city');
  const [aspect, setAspect] = useState<'16:9' | '9:16' | '1:1'>('16:9');

  // Copywriting
  const [copyPrompt, setCopyPrompt] = useState('Suggest 5 high-CTR YouTube titles for an Elden Ring boss fight tutorial');
  const [copyOutput, setCopyOutput] = useState('');
  const [isCopyGenerating, setIsCopyGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const { 
    comfyConfig, 
    ollamaConfig, 
    generateImage, 
    generateTextCopy, 
    isGenerating, 
    generationProgress, 
    generations,
    checkAllConnections,
    setOllamaBaseUrl
  } = useAIStore();

  const { openWizard } = useAISetupStore();
  const { addElement, project } = useEditorStore();

  const handleGeneralGenerate = async () => {
    if (!comfyConfig.connected) return;
    const width = aspect === '9:16' ? 1080 : aspect === '1:1' ? 1080 : 1280;
    const height = aspect === '9:16' ? 1920 : aspect === '1:1' ? 1080 : 720;
    const res = await generateImage(prompt, width, height);
    if (res) {
      const el: ImageElement = {
        id: 'img_ai_' + Date.now(),
        name: 'AI: ' + prompt.substring(0, 15),
        type: 'image',
        src: res.imageUrl,
        naturalWidth: res.width,
        naturalHeight: res.height,
        x: Math.round(project.width / 2 - res.width / 4),
        y: Math.round(project.height / 2 - res.height / 4),
        width: Math.round(res.width / 2),
        height: Math.round(res.height / 2),
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        filters: { ...DEFAULT_IMAGE_FILTERS },
      };
      addElement(el);
    }
  };

  const handleRunCopy = async () => {
    if (!ollamaConfig.connected) return;
    setIsCopyGenerating(true);
    const out = await generateTextCopy(copyPrompt);
    setCopyOutput(out);
    setIsCopyGenerating(false);
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(copyOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Sparkles size={16} className="text-vyra-lavender" />
          <span>Local AI Studio</span>
        </h2>
        <div className="flex items-center gap-2 text-[10px]">
          <span 
            title={comfyConfig.connected ? 'ComfyUI Conectado' : 'ComfyUI Desconectado'}
            className="flex items-center gap-1 text-vyra-dim"
          >
            <span className={`w-2 h-2 rounded-full ${comfyConfig.connected ? 'bg-emerald-400' : 'bg-red-500'}`} />
            <span>{comfyConfig.connected ? 'ComfyUI OK' : 'Sin ComfyUI'}</span>
          </span>
          <span className="text-vyra-border">|</span>
          <span 
            title={ollamaConfig.connected ? `Ollama Conectado (${ollamaConfig.models.length} modelos)` : 'Ollama Desconectado'}
            className="flex items-center gap-1 text-vyra-dim"
          >
            <span className={`w-2 h-2 rounded-full ${ollamaConfig.connected ? 'bg-emerald-400' : 'bg-red-500'}`} />
            <span>{ollamaConfig.connected ? `${ollamaConfig.models.length} LLMs` : 'Sin Ollama'}</span>
          </span>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-vyra-elevated p-1 rounded-xl mb-4 border border-vyra-border text-xs">
        <button
          onClick={() => setSubTab('gaming')}
          className={`py-1.5 rounded-lg font-medium transition-all ${
            subTab === 'gaming' ? 'bg-vyra-accent text-white shadow-sm' : 'text-vyra-muted hover:text-white'
          }`}
        >
          Gaming
        </button>
        <button
          onClick={() => setSubTab('image')}
          className={`py-1.5 rounded-lg font-medium transition-all ${
            subTab === 'image' ? 'bg-vyra-accent text-white shadow-sm' : 'text-vyra-muted hover:text-white'
          }`}
        >
          Image
        </button>
        <button
          onClick={() => setSubTab('copy')}
          className={`py-1.5 rounded-lg font-medium transition-all ${
            subTab === 'copy' ? 'bg-vyra-accent text-white shadow-sm' : 'text-vyra-muted hover:text-white'
          }`}
        >
          Ollama
        </button>
        <button
          onClick={() => setSubTab('history')}
          className={`py-1.5 rounded-lg font-medium transition-all ${
            subTab === 'history' ? 'bg-vyra-accent text-white shadow-sm' : 'text-vyra-muted hover:text-white'
          }`}
        >
          History
        </button>
      </div>

      {/* Tab: Gaming Thumbnail Studio */}
      {subTab === 'gaming' && <GamingThumbnailStudio />}

      {/* Tab: General Image Gen */}
      {subTab === 'image' && (
        <div className="flex flex-col gap-3 text-xs">
          {!comfyConfig.connected && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs">
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1">
                <AlertTriangle size={15} />
                <span>Motor visual ComfyUI no detectado</span>
              </div>
              <p className="text-vyra-dim text-[11px] mb-2.5 leading-relaxed">
                Para generar imágenes mediante IA local, inicia ComfyUI en el puerto 8188 o descárgalo mediante el Asistente.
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

          <div>
            <label className="block text-vyra-muted font-medium mb-1">Prompt</label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your visual..."
              className="w-full bg-vyra-elevated text-white p-2.5 rounded-lg border border-vyra-border outline-none focus:border-vyra-accent resize-none"
            />
          </div>

          <div>
            <label className="block text-vyra-muted font-medium mb-1">Aspect Ratio</label>
            <div className="grid grid-cols-3 gap-2">
              {(['16:9', '9:16', '1:1'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setAspect(r)}
                  className={`py-2 rounded-lg font-semibold transition-all ${
                    aspect === r ? 'bg-vyra-accent text-white' : 'bg-vyra-elevated text-vyra-muted hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGeneralGenerate}
            disabled={!comfyConfig.connected || isGenerating}
            className="w-full mt-2 py-2.5 bg-vyra-accent hover:bg-vyra-accentHover text-white rounded-xl font-semibold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Generating {generationProgress}%...</span>
              </>
            ) : !comfyConfig.connected ? (
              <>
                <AlertTriangle size={15} />
                <span>ComfyUI Desconectado</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Generate & Place</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Tab: Ollama Copywriter */}
      {subTab === 'copy' && (
        <div className="flex flex-col gap-3 text-xs">
          {!ollamaConfig.connected ? (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs">
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1">
                <AlertTriangle size={15} />
                <span>Ollama no detectado</span>
              </div>
              <p className="text-vyra-dim text-[11px] mb-2.5 leading-relaxed">
                El redactor de textos y títulos requiere Ollama en segundo plano (http://127.0.0.1:11434).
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
          ) : ollamaConfig.models.length === 0 ? (
            <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-xs">
              <div className="flex items-center gap-1.5 text-yellow-400 font-semibold mb-1">
                <AlertTriangle size={15} />
                <span>Sin modelos de lenguaje instalados</span>
              </div>
              <p className="text-vyra-dim text-[11px] mb-2.5 leading-relaxed">
                Ollama está conectado pero no tiene ningún modelo descargado. Descarga Llama 3 o pulsa en el Asistente.
              </p>
              <button
                onClick={openWizard}
                className="w-full py-1.5 px-2 bg-vyra-accent hover:bg-vyra-accentHover text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <Sparkles size={12} />
                <span>Ver modelos en Asistente</span>
              </button>
            </div>
          ) : (
            <div>
              <label className="block text-vyra-muted font-medium mb-1">Modelo LLM Activo</label>
              <select
                value={ollamaConfig.selectedModel}
                onChange={(e) => useAIStore.setState((s) => ({ ollamaConfig: { ...s.ollamaConfig, selectedModel: e.target.value } }))}
                className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-lg border border-vyra-border outline-none font-mono text-xs"
              >
                {ollamaConfig.models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-vyra-muted font-medium mb-1">Ask Local Assistant</label>
            <textarea
              rows={3}
              value={copyPrompt}
              onChange={(e) => setCopyPrompt(e.target.value)}
              placeholder="Ask for headline suggestions, prompt expansion, color palettes..."
              className="w-full bg-vyra-elevated text-white p-2.5 rounded-lg border border-vyra-border outline-none focus:border-vyra-accent resize-none"
            />
          </div>

          <button
            onClick={handleRunCopy}
            disabled={!ollamaConfig.connected || ollamaConfig.models.length === 0 || isCopyGenerating}
            className="w-full py-2.5 bg-vyra-elevated hover:bg-vyra-accent hover:text-white text-vyra-text border border-vyra-border rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCopyGenerating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : !ollamaConfig.connected ? (
              <AlertTriangle size={15} />
            ) : (
              <Send size={15} />
            )}
            <span>
              {!ollamaConfig.connected 
                ? 'Ollama Desconectado' 
                : ollamaConfig.models.length === 0 
                ? 'Sin modelos descargados' 
                : 'Generate Copy / Suggestions'}
            </span>
          </button>

          {copyOutput && (
            <div className="relative mt-2 p-3 bg-vyra-elevated rounded-xl border border-vyra-border">
              <button
                onClick={handleCopyText}
                className="absolute top-2.5 right-2.5 p-1 bg-vyra-card hover:bg-vyra-subtle rounded text-vyra-muted hover:text-white"
                title="Copy to clipboard"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
              <pre className="font-sans text-xs text-vyra-text whitespace-pre-wrap pr-6">{copyOutput}</pre>
            </div>
          )}
        </div>
      )}

      {/* Tab: History */}
      {subTab === 'history' && (
        <div className="flex flex-col gap-2">
          {generations.length === 0 ? (
            <div className="p-8 text-center text-vyra-dim text-xs">
              <History size={28} className="mx-auto mb-2 opacity-30" />
              <p>No generations yet.</p>
            </div>
          ) : (
            generations.map((gen) => (
              <div
                key={gen.id}
                onClick={() => {
                  const el: ImageElement = {
                    id: 'img_' + Date.now(),
                    name: 'History Image',
                    type: 'image',
                    src: gen.imageUrl,
                    naturalWidth: gen.width,
                    naturalHeight: gen.height,
                    x: Math.round(project.width / 4),
                    y: Math.round(project.height / 4),
                    width: Math.round(project.width / 2),
                    height: Math.round(project.height / 2),
                    rotation: 0,
                    opacity: 1,
                    locked: false,
                    visible: true,
                    filters: { ...DEFAULT_IMAGE_FILTERS },
                  };
                  addElement(el);
                }}
                className="group p-2 bg-vyra-elevated hover:bg-vyra-subtle rounded-xl border border-vyra-border cursor-pointer flex gap-3 items-center"
              >
                <img src={gen.imageUrl} alt={gen.prompt} className="w-16 h-12 object-cover rounded-lg" />
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs text-white truncate font-medium">{gen.prompt}</p>
                  <p className="text-[10px] text-vyra-dim">Click to add to canvas</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

