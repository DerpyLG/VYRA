import { visualAssets, visualAssetUrl, VisualAsset } from '../../services/visualLibrary';
import React, { useState } from 'react';
import {
  LayoutTemplate,
  Shapes,
  Image as ImageIcon,
  Type,
  Smile,
  Frame,
  Grid,
  UploadCloud,
  Palette,
  Sparkles,
  Search,
  Star,
  ChevronLeft,
  ChevronRight,
  Layers,
  Award,
  Flame,
  Zap,
  Crown,
  Heart,
  Shield,
  Target,
  Rocket,
  Camera,
  Music,
  Play,
} from 'lucide-react';
import { useWorkspaceStore, AssetCategoryTab } from '../../stores/workspaceStore';
import { useEditorStore } from '../../stores/editorStore';
import { useAIStore } from '../../stores/aiStore';
import { TemplatesPanel } from './TemplatesPanel';
import { ElementsPanel } from './ElementsPanel';
import { TextPanel } from './TextPanel';
import { ImagesPanel } from './ImagesPanel';
import { BrandKitPanel } from './BrandKitPanel';
import {
  ImageElement,
  ShapeElement,
  TextElement,
  FrameElement,
  DEFAULT_IMAGE_FILTERS,
} from '../../types/editor';

const CATEGORIES: Array<{ id: AssetCategoryTab; label: string; icon: React.ReactNode }> = [
  { id: 'templates', label: 'Plantillas', icon: <LayoutTemplate size={15} /> },
  { id: 'elements', label: 'Elementos', icon: <Layers size={15} /> },
  { id: 'text', label: 'Texto', icon: <Type size={15} /> },
  { id: 'shapes', label: 'Formas', icon: <Shapes size={15} /> },
  { id: 'icons', label: 'Iconos', icon: <Award size={15} /> },
  { id: 'stickers', label: 'Stickers', icon: <Smile size={15} /> },
  { id: 'frames', label: 'Marcos', icon: <Frame size={15} /> },
  { id: 'visuals', label: 'Gráficos', icon: <ImageIcon size={15} /> },
  { id: 'textures', label: 'Texturas', icon: <Grid size={15} /> },
  { id: 'images', label: 'Imágenes', icon: <ImageIcon size={15} /> },
  { id: 'uploads', label: 'Importados', icon: <UploadCloud size={15} /> },
  { id: 'brand', label: 'Kit Marca', icon: <Palette size={15} /> },
  { id: 'ai-assets', label: 'Recursos IA', icon: <Sparkles size={15} /> },
];

const ICON_ITEMS = [
  { id: 'flame', label: 'Fuego', category: 'Decoración', color: '#F97316', svg: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>' },
  { id: 'zap', label: 'Rayo', category: 'Decoración', color: '#FACC15', svg: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
  { id: 'crown', label: 'Corona', category: 'Decoración', color: '#EAB308', svg: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>' },
  { id: 'heart', label: 'Corazón', category: 'Decoración', color: '#EF4444', svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
  { id: 'shield', label: 'Escudo', category: 'Decoración', color: '#8B5CF6', svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>' },
  { id: 'target', label: 'Objetivo', category: 'Decoración', color: '#84CC16', svg: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>' },
  { id: 'rocket', label: 'Cohete', category: 'Decoración', color: '#06B6D4', svg: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' },
  { id: 'play', label: 'Play', category: 'Decoración', color: '#EC4899', svg: '<polygon points="6 3 20 12 6 21 6 3"/>' },
  {"id": "mail", "label": "Correo", "category": "Empresa", "color": "#C4B5FD", "svg": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 6 9 7 9-7\"/>"},
  {"id": "chart", "label": "Gráfico", "category": "Empresa", "color": "#C4B5FD", "svg": "<path d=\"M3 3v18h18M7 17v-5m5 5V8m5 9V4\"/>"},
  {"id": "briefcase", "label": "Maletín", "category": "Empresa", "color": "#C4B5FD", "svg": "<rect x=\"3\" y=\"7\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M8 7V3h8v4M3 12h18\"/>"},
  {"id": "calendar", "label": "Calendario", "category": "Empresa", "color": "#C4B5FD", "svg": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 2v6m10-6v6M3 11h18\"/>"},
  {"id": "mic", "label": "Micrófono", "category": "Streaming", "color": "#C4B5FD", "svg": "<rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/><path d=\"M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8\"/>"},
  {"id": "camera", "label": "Cámara", "category": "Streaming", "color": "#C4B5FD", "svg": "<rect x=\"2\" y=\"6\" width=\"20\" height=\"15\" rx=\"2\"/><circle cx=\"12\" cy=\"13\" r=\"4\"/><path d=\"m7 6 2-3h6l2 3\"/>"},
  {"id": "headphones", "label": "Auriculares", "category": "Streaming", "color": "#C4B5FD", "svg": "<path d=\"M3 14v-3a9 9 0 0 1 18 0v3\"/><rect x=\"3\" y=\"12\" width=\"5\" height=\"8\" rx=\"2\"/><rect x=\"16\" y=\"12\" width=\"5\" height=\"8\" rx=\"2\"/>"},
  {"id": "gamepad", "label": "Mando", "category": "Streaming", "color": "#C4B5FD", "svg": "<rect x=\"2\" y=\"7\" width=\"20\" height=\"12\" rx=\"5\"/><path d=\"M7 10v6m-3-3h6m6-2h.1m3 4h.1\"/>"},
  {"id": "pin", "label": "Ubicación", "category": "Social", "color": "#C4B5FD", "svg": "<path d=\"M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z\"/><circle cx=\"12\" cy=\"9\" r=\"3\"/>"},
  {"id": "chat", "label": "Mensaje", "category": "Social", "color": "#C4B5FD", "svg": "<path d=\"M3 3h18v14H9l-6 5Z\"/><path d=\"M7 8h10M7 12h7\"/>"},
  {"id": "share", "label": "Compartir", "category": "Social", "color": "#C4B5FD", "svg": "<circle cx=\"5\" cy=\"12\" r=\"3\"/><circle cx=\"19\" cy=\"5\" r=\"3\"/><circle cx=\"19\" cy=\"19\" r=\"3\"/><path d=\"m8 11 8-5M8 13l8 5\"/>"},
  {"id": "link", "label": "Enlace", "category": "Social", "color": "#C4B5FD", "svg": "<path d=\"m10 14 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0\" transform=\"translate(1 0)\"/>"},
];

const STICKER_ITEMS = [
  { id: 'stk-new', text: 'NEW!', bg: '#84CC16', fg: '#0B0B0E' },
  { id: 'stk-pro', text: 'PRO KIT', bg: '#8B5CF6', fg: '#FFFFFF' },
  { id: 'stk-live', text: 'LIVE', bg: '#EF4444', fg: '#FFFFFF' },
  { id: 'stk-100', text: '100% LOCAL', bg: '#06B6D4', fg: '#0B0B0E' },
  { id: 'stk-op', text: 'OP BUILD', bg: '#FACC15', fg: '#0B0B0E' },
  { id: 'stk-vip', text: 'ULTRA 4K', bg: '#EC4899', fg: '#FFFFFF' },
];

const TEXTURE_ITEMS = [
  { id: 'tex-grid', name: 'Cuadrícula Técnica', kind: 'grid' as const },
  { id: 'tex-dots', name: 'Semitono Puntos', kind: 'dots' as const },
  { id: 'tex-scan', name: 'Líneas CRT', kind: 'scanlines' as const },
  { id: 'tex-diag', name: 'Rayas Diagonales', kind: 'diagonal' as const },
];

function svgToDataUrl(inner: string, color: string, size: number = 256): string {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
}

function generateTextureDataUrl(kind: 'grid' | 'dots' | 'scanlines' | 'diagonal', w: number = 640, h: number = 360): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.fillStyle = 'rgba(255,255,255,0.25)';

  if (kind === 'grid') {
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  } else if (kind === 'dots') {
    for (let y = 12; y < h; y += 20) {
      for (let x = 12; x < w; x += 20) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (kind === 'scanlines') {
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
  } else if (kind === 'diagonal') {
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    }
  }
  return canvas.toDataURL('image/png');
}

export const CreativeAssetsPanel: React.FC = () => {
  const {
    activeAssetTab,
    setActiveAssetTab,
    leftPanelOpen,
    toggleLeftPanel,
    leftPanelWidth,
    setLeftPanelWidth,
  } = useWorkspaceStore();

  const { addElement, project } = useEditorStore();
  const { generations } = useAIStore();

  const [assetSearch, setAssetSearch] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { const value = JSON.parse(localStorage.getItem('vyra.assetFavorites') || '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []; } catch { return []; }
  });
  React.useEffect(() => { try { localStorage.setItem('vyra.assetFavorites', JSON.stringify(favorites)); } catch { /* storage unavailable */ } }, [favorites]);
  const [visualCategory, setVisualCategory] = useState('Todos');
  const [recent, setRecent] = useState<string[]>(() => { try { const v = JSON.parse(localStorage.getItem('vyra.visualRecent') || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 20) : []; } catch { return []; } });
  React.useEffect(() => { try { localStorage.setItem('vyra.visualRecent', JSON.stringify(recent)); } catch {} }, [recent]);
  const insertVisual = (asset: VisualAsset) => {
    const src = visualAssetUrl(asset);
    const width = Math.min(project.width * .8, project.height * .8 * 320 / 180, 640);
    const height = width * 180 / 320;
    addElement({ id: crypto.randomUUID(), name: asset.name, type: 'image', src, originalSrc: src, naturalWidth: 320, naturalHeight: 180, x: (project.width-width)/2, y: (project.height-height)/2, width, height, rotation: 0, opacity: 1, locked: false, visible: true, filters: {...DEFAULT_IMAGE_FILTERS} }, 'Insertar gráfico');
    setRecent(r => [asset.id, ...r.filter(id => id !== asset.id)].slice(0,20));
  };
  const [iconCategory, setIconCategory] = useState('Todos');
  const [iconColor, setIconColor] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const toggleFav = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  };

  const handleDragStart = (e: React.DragEvent, payload: Record<string, any>) => {
    e.dataTransfer.setData('application/vyra-asset', JSON.stringify(payload));
  };

  const insertIcon = (item: typeof ICON_ITEMS[number]) => {
    const src = svgToDataUrl(item.svg, iconColor || item.color, 256);
    const el: ImageElement = {
      id: `icon_${crypto.randomUUID()}`,
      name: `Icono: ${item.label}`,
      type: 'image',
      src,
      originalSrc: src,
      naturalWidth: 256,
      naturalHeight: 256,
      x: Math.round(project.width / 2 - 64),
      y: Math.round(project.height / 2 - 64),
      width: 128,
      height: 128,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      filters: { ...DEFAULT_IMAGE_FILTERS },
    };
    addElement(el, `Insertar icono ${item.label}`);
  };

  const insertSticker = (stk: typeof STICKER_ITEMS[number]) => {
    const el: TextElement = {
      id: `stk_${Date.now()}`,
      name: `Sticker: ${stk.text}`,
      type: 'text',
      x: Math.round(project.width / 2 - 110),
      y: Math.round(project.height / 2 - 28),
      width: 220,
      height: 52,
      rotation: -4,
      opacity: 1,
      locked: false,
      visible: true,
      text: stk.text,
      fontSize: 34,
      fontFamily: 'Bebas Neue',
      fontWeight: '900',
      fill: stk.fg,
      align: 'center',
      lineHeight: 1.1,
      letterSpacing: 2,
      backgroundColor: stk.bg,
      backgroundCornerRadius: 10,
      backgroundPadding: 10,
    };
    addElement(el, `Insertar sticker ${stk.text}`);
  };

  const insertTexture = (tex: typeof TEXTURE_ITEMS[number]) => {
    const src = generateTextureDataUrl(tex.kind, project.width, project.height);
    const el: ImageElement = {
      id: `tex_${Date.now()}`,
      name: `Textura: ${tex.name}`,
      type: 'image',
      src,
      originalSrc: src,
      naturalWidth: project.width,
      naturalHeight: project.height,
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      rotation: 0,
      opacity: 0.45,
      locked: false,
      visible: true,
      blendMode: 'overlay',
      filters: { ...DEFAULT_IMAGE_FILTERS },
    };
    addElement(el, `Añadir textura ${tex.name}`);
  };

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = leftPanelWidth;
    const onMove = (ev: MouseEvent) => setLeftPanelWidth(startW + (ev.clientX - startX));
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderCategoryContent = () => {
    switch (activeAssetTab) {
      case 'templates':
        return <TemplatesPanel />;
      case 'elements':
      case 'shapes':
      case 'frames':
        return <ElementsPanel />;
      case 'text':
        return <TextPanel />;
      case 'uploads':
      case 'images':
        return <ImagesPanel />;
      case 'brand':
        return <BrandKitPanel />;
      case 'icons': {
        const list = ICON_ITEMS.filter((it) => {
          const mSearch = it.label.toLowerCase().includes(assetSearch.toLowerCase());
          const mFav = !onlyFavorites || favorites.includes(it.id);
          return mSearch && mFav && (iconCategory === 'Todos' || it.category === iconCategory);
        });
        return (
          <div className="p-3 flex flex-col gap-2.5 overflow-y-auto h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Iconos Vectoriales</span>
              <span className="text-[10px] text-vyra-dim">{list.length}</span>
            </div>
            <div className="flex gap-2 items-center">
              <select aria-label="Categoría de iconos" value={iconCategory} onChange={e => setIconCategory(e.target.value)} className="min-w-0 flex-1 bg-vyra-elevated text-white rounded p-1 text-xs">
                {['Todos', 'Empresa', 'Streaming', 'Social', 'Decoración'].map(c => <option key={c}>{c}</option>)}
              </select>
              <input aria-label="Color de iconos" type="color" value={iconColor || '#C4B5FD'} onChange={e => setIconColor(e.target.value)} />
              <button onClick={() => setIconColor('')} title="Restaurar colores originales">↺</button>
            </div>
            {!list.length && <p className="text-xs text-vyra-dim">No hay iconos que coincidan.</p>}
            <div className="grid grid-cols-3 gap-2">
              {list.map((it) => (
                <div
                  key={it.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, { kind: 'icon', item: { ...it, color: iconColor || it.color } })}
                  onClick={() => insertIcon(it)}
                  className="relative group p-2.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent rounded-lg cursor-pointer flex flex-col items-center gap-1"
                >
                  <button
                    onClick={(e) => toggleFav(it.id, e)}
                    className={`absolute top-1 right-1 opacity-0 group-hover:opacity-100 ${favorites.includes(it.id) ? 'opacity-100 text-amber-400' : 'text-vyra-dim'}`}
                  >
                    <Star size={10} className={favorites.includes(it.id) ? 'fill-amber-400' : ''} />
                  </button>
                  <img src={svgToDataUrl(it.svg, iconColor || it.color, 64)} alt={it.label} className="w-7 h-7" />
                  <span className="text-[10px] text-vyra-muted">{it.label}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }
      case 'stickers': {
        const list = STICKER_ITEMS.filter((s) =>
          s.text.toLowerCase().includes(assetSearch.toLowerCase()) && (!onlyFavorites || favorites.includes(s.id))
        );
        return (
          <div className="p-3 flex flex-col gap-2.5 overflow-y-auto h-full">
            <span className="text-xs font-semibold text-white">Stickers y Badges</span>
            <div className="grid grid-cols-2 gap-2">
              {list.map((stk) => (
                <div key={stk.id} className="relative group"><button
                  draggable
                  onDragStart={(e) => handleDragStart(e, { kind: 'sticker', sticker: stk })}
                  onClick={() => insertSticker(stk)}
                  style={{ backgroundColor: stk.bg, color: stk.fg }}
                  className="w-full py-2.5 px-2 rounded-lg font-black text-xs tracking-wider shadow hover:scale-[1.03] transition-transform"
                >
                  {stk.text}
                </button><button aria-label={`Favorito ${stk.text}`} aria-pressed={favorites.includes(stk.id)} onClick={e => toggleFav(stk.id, e)} className="absolute right-0 top-0 bg-vyra-card rounded p-1 text-amber-400"><Star size={10} fill={favorites.includes(stk.id) ? "currentColor" : "none"}/></button></div>
              ))}
            </div>
          </div>
        );
      }
      case 'visuals': {
        const list = visualAssets.filter(a => (visualCategory === 'Todos' || (visualCategory === 'Recientes' ? recent.includes(a.id) : a.category === visualCategory)) && (!onlyFavorites || favorites.includes(a.id)) && `${a.name} ${a.category}`.toLowerCase().includes(assetSearch.toLowerCase()));
        if (visualCategory === 'Recientes') list.sort((a,b) => recent.indexOf(a.id)-recent.indexOf(b.id));
        return <div className="p-3 flex flex-col gap-3 overflow-y-auto h-full">
          <label className="text-xs text-white">Biblioteca gráfica · {list.length} recursos</label>
          <select aria-label="Categoría gráfica" value={visualCategory} onChange={e => setVisualCategory(e.target.value)} className="bg-vyra-elevated text-white text-xs p-2 rounded">{['Todos','Fondos','Ilustraciones','Decoración','Streaming','Recientes'].map(c => <option key={c}>{c}</option>)}</select>
          {!list.length && <p className="text-xs text-vyra-dim">No hay recursos que coincidan.</p>}
          <div className="grid grid-cols-2 gap-2">{list.map(a => <div key={a.id} className="relative border border-vyra-border rounded overflow-hidden">
            <button onClick={() => insertVisual(a)} className="w-full text-left hover:bg-vyra-elevated"><img src={visualAssetUrl(a)} alt={a.name} className="w-full aspect-video object-contain bg-[#24242b]"/><span className="block p-2 text-[10px] text-white">{a.name}</span></button>
            <button aria-label={`Favorito ${a.name}`} aria-pressed={favorites.includes(a.id)} onClick={e => toggleFav(a.id,e)} className="absolute top-1 right-1 p-1 rounded bg-vyra-card text-amber-400"><Star size={12} fill={favorites.includes(a.id) ? 'currentColor' : 'none'}/></button>
          </div>)}</div>
        </div>;
      }
      case 'textures': {
        return (
          <div className="p-3 flex flex-col gap-2.5 overflow-y-auto h-full">
            <span className="text-xs font-semibold text-white">Texturas y Overlays</span>
            <p className="text-[10px] text-vyra-dim">Se insertan como capa superior en modo Superponer.</p>
            <div className="flex flex-col gap-2">
              {TEXTURE_ITEMS.map((tex) => (
                <button
                  key={tex.id}
                  onClick={() => insertTexture(tex)}
                  className="p-2.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent rounded-lg text-left flex items-center justify-between text-xs text-white"
                >
                  <span>{tex.name}</span>
                  <span className="text-[10px] text-vyra-lavender">+ Aplicar</span>
                </button>
              ))}
            </div>
          </div>
        );
      }
      case 'ai-assets': {
        return (
          <div className="p-3 flex flex-col gap-2.5 overflow-y-auto h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Sparkles size={13} className="text-vyra-lavender" />
                Recursos Generados por IA
              </span>
              <span className="text-[10px] text-vyra-dim">{generations.length}</span>
            </div>
            {generations.length === 0 ? (
              <div className="p-6 text-center text-[11px] text-vyra-dim bg-vyra-elevated/40 rounded-lg border border-vyra-border">
                Genera imágenes en el panel derecho <strong className="text-white">Vyra AI</strong> para reutilizarlas aquí como recursos.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {generations.map((g) => (
                  <div
                    key={g.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, { kind: 'image', src: g.imageUrl, width: g.width, height: g.height, name: g.prompt.slice(0, 18) })}
                    onClick={() => {
                      const el: ImageElement = {
                        id: `ai_${Date.now()}`,
                        name: g.prompt.slice(0, 18),
                        type: 'image',
                        src: g.imageUrl,
                        originalSrc: g.imageUrl,
                        naturalWidth: g.width,
                        naturalHeight: g.height,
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
                      addElement(el, 'Insertar recurso IA');
                    }}
                    className="bg-vyra-elevated border border-vyra-border hover:border-vyra-accent rounded-lg overflow-hidden cursor-pointer"
                  >
                    <img src={g.imageUrl} alt={g.prompt} className="w-full h-20 object-cover" />
                    <p className="text-[10px] text-vyra-muted p-1.5 truncate">{g.prompt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }
      default:
        return <TemplatesPanel />;
    }
  };

  return (
    <div className="flex h-full z-10 select-none flex-shrink-0">
      {/* Compact Category Strip */}
      <div className="w-14 bg-[#101015] border-r border-vyra-border flex flex-col items-center py-2 gap-1 overflow-y-auto scrollbar-none">
        {CATEGORIES.map((cat) => {
          const isActive = activeAssetTab === cat.id && leftPanelOpen;
          return (
            <button
              key={cat.id}
              onClick={() => {
                if (activeAssetTab === cat.id && leftPanelOpen) {
                  toggleLeftPanel(false);
                } else {
                  setActiveAssetTab(cat.id);
                }
              }}
              title={cat.label}
              className={`w-12 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'bg-vyra-elevated text-vyra-lavender border border-vyra-accent/50'
                  : 'text-vyra-dim hover:text-white hover:bg-vyra-elevated/50'
              }`}
            >
              {cat.icon}
              <span className="text-[9px] leading-tight truncate max-w-[44px]">{cat.label}</span>
            </button>
          );
        })}

        <button
          onClick={() => toggleLeftPanel()}
          title={leftPanelOpen ? 'Contraer panel de recursos' : 'Expandir panel de recursos'}
          className="mt-auto p-1.5 rounded text-vyra-dim hover:text-white hover:bg-vyra-elevated"
        >
          {leftPanelOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {/* Expandable + Resizable Asset Drawer */}
      {leftPanelOpen && (
        <div
          style={{ width: leftPanelWidth }}
          className="relative bg-vyra-card border-r border-vyra-border flex flex-col h-full overflow-hidden"
        >
          {/* Global Asset Search + Favorites Filter */}
          {['icons', 'stickers', 'visuals'].includes(activeAssetTab) && (
            <div className="p-2.5 border-b border-vyra-border flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-vyra-dim" />
                <input
                  type="text"
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder="Buscar recursos..."
                  className="w-full bg-vyra-elevated text-[11px] text-white pl-7 pr-2 py-1 rounded border border-vyra-border outline-none focus:border-vyra-accent"
                />
              </div>
              <button
                onClick={() => setOnlyFavorites(!onlyFavorites)}
                title="Solo favoritos"
                className={`p-1.5 rounded border ${
                  onlyFavorites
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                    : 'bg-vyra-elevated border-vyra-border text-vyra-dim hover:text-white'
                }`}
              >
                <Star size={12} />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-hidden">{renderCategoryContent()}</div>

          {/* Drag Resize Handle */}
          <div
            onMouseDown={startResize}
            title="Arrastrar para redimensionar panel"
            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-vyra-accent/60 transition-colors"
          />
        </div>
      )}
    </div>
  );
};
