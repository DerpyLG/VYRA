import React, { useState } from 'react';
import { Search, LayoutTemplate, Star } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { useEditorStore } from '../../stores/editorStore';
import { Template } from '../../types/editor';

export const TemplatesPanel: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [favorites, setFavorites] = useState<string[]>(() => { try { const v = JSON.parse(localStorage.getItem('vyra_template_favorites') || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; } });
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [error, setError] = useState('');
  const { loadProject, project } = useEditorStore();

  const allTemplates = storageService.getAllTemplates();

  const categories = ['All', ...Array.from(new Set(allTemplates.map(t => t.category)))];

  const filtered = allTemplates.filter((tpl) => {
    const matchesCat = selectedCategory === 'All' || tpl.category === selectedCategory;
    const matchesSearch =
      tpl.name.toLowerCase().includes(search.toLowerCase()) ||
      tpl.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    return matchesCat && matchesSearch && (!onlyFavorites || favorites.includes(tpl.id));
  });

  const handleApplyTemplate = (template: Template) => {
    setError('');
    const now = Date.now();
    const newProject = { id: crypto.randomUUID(), name: template.name, width: template.width, height: template.height, backgroundColor: template.backgroundColor, createdAt: now, updatedAt: now, elements: JSON.parse(JSON.stringify(template.elements)) };
    storageService.saveProject(project);
    storageService.saveProject(newProject);
    const saved = storageService.getAllProjects();
    if (!saved.some(p => p.id === newProject.id) || !saved.some(p => p.id === project.id) || JSON.stringify(storageService.getProject(project.id)?.elements) !== JSON.stringify(project.elements)) {
      setError('No se pudo guardar el proyecto. Libera espacio antes de abrir una plantilla.');
      return;
    }
    loadProject(newProject);
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <LayoutTemplate size={16} className="text-vyra-lavender" />
          <span>Plantillas</span>
        </h2>
        <span className="text-[11px] text-vyra-dim">{filtered.length} disponibles</span>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-vyra-muted" />
        <input
          type="text"
          placeholder="Buscar plantillas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-vyra-elevated text-xs text-white pl-8 pr-3 py-2 rounded-lg border border-vyra-border focus:border-vyra-accent outline-none"
        />
      </div>

      <button type="button" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(v => !v)} className="text-xs text-vyra-lavender mb-3 text-left">{onlyFavorites ? '★ Solo favoritos' : '☆ Mostrar favoritos'}</button>
      {error && <p role="alert" className="text-red-400 text-xs mb-2">{error}</p>}
      {!filtered.length && <p className="text-xs text-vyra-muted">No hay plantillas que coincidan.</p>}
      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat === 'All' ? 'Todas' : cat}
            onClick={() => setSelectedCategory(cat)}
            className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-vyra-accent text-white font-medium'
                : 'bg-vyra-elevated text-vyra-muted hover:text-white'
            }`}
          >
            {cat === 'All' ? 'Todas' : cat}
          </button>
        ))}
      </div>

      {/* Template Cards Grid */}
      <div className="flex flex-col gap-3">
        {filtered.map((tpl) => (
          <div
            key={tpl.id}

            className="group relative bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent/60 rounded-xl p-3 cursor-pointer transition-all duration-200 overflow-hidden"
          >
            <svg viewBox={`0 0 ${tpl.width} ${tpl.height}`} className="w-full max-h-40 mb-2 rounded" role="img" aria-label={`Vista previa de ${tpl.name}`}>
              <rect width={tpl.width} height={tpl.height} fill={tpl.backgroundColor}/>
              {tpl.elements.filter(e => e.visible).map(e => <g key={e.id} opacity={e.opacity} transform={`translate(${e.x} ${e.y}) rotate(${e.rotation})`}>
                {e.type === 'rect' && <rect width={e.width} height={e.height} fill={e.fill} rx={e.cornerRadius || 0}/>}
                {e.type === 'text' && <text fill={e.fill} fontFamily={e.fontFamily} fontWeight={e.fontWeight} fontSize={e.fontSize}>{e.text.split('\n').map((line,i) => <tspan key={i} x={0} y={e.fontSize*(1+i*e.lineHeight)}>{line}</tspan>)}</text>}
              </g>)}
            </svg>
            <button type="button" aria-label={`Favorito: ${tpl.name}`} aria-pressed={favorites.includes(tpl.id)} onClick={() => { const next = favorites.includes(tpl.id) ? favorites.filter(id => id !== tpl.id) : [...favorites,tpl.id]; setFavorites(next); try { localStorage.setItem('vyra_template_favorites',JSON.stringify(next)); } catch { setError('No se pudieron guardar los favoritos.'); } }} className="text-vyra-lavender mb-2"><Star size={16} fill={favorites.includes(tpl.id) ? 'currentColor' : 'none'}/></button>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xs font-semibold text-white group-hover:text-vyra-lavender transition-colors">
                  {tpl.name}
                </h3>
                <p className="text-[11px] text-vyra-dim mt-0.5">
                  {tpl.width} × {tpl.height} px · {tpl.category}
                </p>
              </div>
              <span className="text-[10px] bg-vyra-card px-2 py-0.5 rounded text-vyra-lavender border border-vyra-border">
                {tpl.elements.length} layers
              </span>
            </div>

            {/* Elements preview pill list */}
            <div className="mt-2.5 flex flex-wrap gap-1">
              {tpl.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="text-[9px] bg-vyra-card/80 text-vyra-muted px-1.5 py-0.5 rounded">
                  #{tag}
                </span>
              ))}
            </div>

            <div className="mt-2 flex items-center justify-end text-[11px] text-vyra-lavender ">
              <button type="button" onClick={() => handleApplyTemplate(tpl)}>Crear proyecto →</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

