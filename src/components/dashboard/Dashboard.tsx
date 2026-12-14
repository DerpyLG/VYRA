import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Youtube, 
  Smartphone, 
  Instagram, 
  Tv, 
  Layers, 
  Trash2, 
  Copy, 
  Sparkles, 
  Clock, 
  FolderOpen, 
  Cpu, 
  Star 
} from 'lucide-react';
import { useProjectStore } from '../../stores/projectStore';
import { useEditorStore } from '../../stores/editorStore';
import { useAISetupStore } from '../../stores/aiSetupStore';
import { storageService } from '../../services/storageService';
import { NewProjectModal } from './NewProjectModal';
import { ModelManagerModal } from '../ai/ModelManagerModal';
import { FirstRunWizardModal } from '../ai/FirstRunWizardModal';
import { Template } from '../../types/editor';

export const Dashboard: React.FC = () => {
  const { 
    projects, 
    loadProjects, 
    createNewProject, 
    duplicateProject, 
    deleteProject, 
    closeDashboard 
  } = useProjectStore();

  const { loadProject } = useEditorStore();
  const { openWizard } = useAISetupStore();

  const [search, setSearch] = useState('');
  const [filterFavorite, setFilterFavorite] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isModelManagerOpen, setIsModelManagerOpen] = useState(false);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const allTemplates = storageService.getAllTemplates();

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesFav = !filterFavorite || p.isFavorite;
    return matchesSearch && matchesFav;
  });

  const handleOpenProject = (id: string) => {
    const proj = storageService.getProject(id);
    if (proj) {
      loadProject(proj);
      closeDashboard();
    }
  };

  const handleToggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const proj = storageService.getProject(id);
    if (proj) {
      proj.isFavorite = !proj.isFavorite;
      storageService.saveProject(proj);
      loadProjects();
    }
  };

  const handleOpenTemplate = (template: Template) => {
    const newProj = createNewProject(
      template.name,
      template.width,
      template.height,
      template.backgroundColor
    );
    newProj.elements = JSON.parse(JSON.stringify(template.elements));
    storageService.saveProject(newProj);
    loadProject(newProj);
    closeDashboard();
  };

  const handleQuickCreate = (name: string, w: number, h: number) => {
    const p = createNewProject(name, w, h);
    loadProject(p);
    closeDashboard();
  };

  return (
    <div className="min-h-screen bg-vyra-bg text-vyra-text flex flex-col overflow-y-auto select-none">
      {/* Top Navigation */}
      <header className="h-16 border-b border-vyra-border px-8 flex items-center justify-between bg-vyra-card/70 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <img 
            src="/logo.svg" 
            alt="Vyra Logo" 
            className="w-9 h-9 rounded-xl shadow-lg shadow-vyra-accent/20 object-contain" 
          />
          <div>
            <h1 className="text-base font-black tracking-wider text-white">VYRA</h1>
            <p className="text-[10px] text-vyra-dim -mt-0.5 tracking-tight">AI DESIGN STUDIO</p>
          </div>
        </div>

        {/* Global Search */}
        <div className="relative w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-vyra-muted" />
          <input
            type="text"
            placeholder="Search your designs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-vyra-elevated text-xs text-white pl-9 pr-4 py-2 rounded-xl border border-vyra-border focus:border-vyra-accent outline-none"
          />
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={openWizard}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-purple-900/40 to-vyra-elevated hover:from-purple-900/60 border border-vyra-accent/40 text-vyra-lavender transition-all"
          >
            <Sparkles size={14} />
            <span>AI Setup Wizard</span>
          </button>

          <button
            onClick={() => setIsModelManagerOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-text hover:text-white transition-colors"
          >
            <Cpu size={15} className="text-vyra-lavender" />
            <span>Local AI Status</span>
          </button>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-vyra-accent hover:bg-vyra-accentHover text-white shadow-lg shadow-vyra-accent/25 transition-all"
          >
            <Plus size={16} />
            <span>Create Design</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-8 flex flex-col gap-10">
        {/* Hero Banner with Tagline */}
        <section className="relative overflow-hidden rounded-3xl p-8 bg-gradient-to-r from-purple-950/40 via-vyra-card to-vyra-elevated border border-vyra-border/80 shadow-2xl">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold text-vyra-lavender uppercase tracking-widest bg-vyra-accent/20 px-3 py-1 rounded-full border border-vyra-accent/30 inline-block mb-3">
              Independent · Open-Source · Local AI
            </span>
            <h2 className="text-3xl font-black text-white tracking-tight leading-tight">
              “Your creativity. Your rules.”
            </h2>
            <p className="text-sm text-vyra-muted mt-2 leading-relaxed">
              Design high-CTR YouTube thumbnails, TikTok covers, multi-page slide decks, and stream graphics without monthly fees. 
              Powered by local ComfyUI and Ollama models running right on your machine.
            </p>
          </div>

          {/* Quick Preset Buttons */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-5 gap-3 mt-8">
            <button
              onClick={() => handleQuickCreate('YouTube Thumbnail', 1280, 720)}
              className="flex items-center gap-3 p-3.5 bg-vyra-card/90 hover:bg-vyra-elevated border border-vyra-border hover:border-red-500/60 rounded-2xl transition-all group text-left"
            >
              <div className="p-2 rounded-xl bg-red-500/10 text-red-400 group-hover:scale-110 transition-transform">
                <Youtube size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">YouTube</p>
                <p className="text-[10px] text-vyra-dim">1280 × 720</p>
              </div>
            </button>

            <button
              onClick={() => handleQuickCreate('TikTok Cover', 1080, 1920)}
              className="flex items-center gap-3 p-3.5 bg-vyra-card/90 hover:bg-vyra-elevated border border-vyra-border hover:border-cyan-500/60 rounded-2xl transition-all group text-left"
            >
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 group-hover:scale-110 transition-transform">
                <Smartphone size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">TikTok / Reel</p>
                <p className="text-[10px] text-vyra-dim">1080 × 1920</p>
              </div>
            </button>

            <button
              onClick={() => handleQuickCreate('Instagram Post', 1080, 1080)}
              className="flex items-center gap-3 p-3.5 bg-vyra-card/90 hover:bg-vyra-elevated border border-vyra-border hover:border-pink-500/60 rounded-2xl transition-all group text-left"
            >
              <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400 group-hover:scale-110 transition-transform">
                <Instagram size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Instagram</p>
                <p className="text-[10px] text-vyra-dim">1080 × 1080</p>
              </div>
            </button>

            <button
              onClick={() => handleQuickCreate('Twitch Banner', 1200, 480)}
              className="flex items-center gap-3 p-3.5 bg-vyra-card/90 hover:bg-vyra-elevated border border-vyra-border hover:border-purple-500/60 rounded-2xl transition-all group text-left"
            >
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                <Tv size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Twitch Banner</p>
                <p className="text-[10px] text-vyra-dim">1200 × 480</p>
              </div>
            </button>

            <button
              onClick={() => setIsNewModalOpen(true)}
              className="flex items-center gap-3 p-3.5 bg-vyra-card/90 hover:bg-vyra-elevated border border-vyra-border hover:border-vyra-accent rounded-2xl transition-all group text-left"
            >
              <div className="p-2 rounded-xl bg-vyra-accent/10 text-vyra-lavender group-hover:scale-110 transition-transform">
                <Plus size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Custom Size</p>
                <p className="text-[10px] text-vyra-dim">Any dimensions</p>
              </div>
            </button>
          </div>
        </section>

        {/* Recent Projects Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FolderOpen size={18} className="text-vyra-lavender" />
                <span>Recent Designs</span>
              </h3>

              {/* Favorites Filter Toggle */}
              <div className="flex items-center bg-vyra-elevated p-1 rounded-xl border border-vyra-border text-xs">
                <button
                  onClick={() => setFilterFavorite(false)}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                    !filterFavorite ? 'bg-vyra-accent text-white' : 'text-vyra-muted hover:text-white'
                  }`}
                >
                  All ({projects.length})
                </button>
                <button
                  onClick={() => setFilterFavorite(true)}
                  className={`px-3 py-1 rounded-lg font-medium flex items-center gap-1 transition-colors ${
                    filterFavorite ? 'bg-vyra-accent text-white' : 'text-vyra-muted hover:text-white'
                  }`}
                >
                  <Star size={12} className="text-amber-400" />
                  <span>Favorites</span>
                </button>
              </div>
            </div>

            <span className="text-xs text-vyra-dim">{filteredProjects.length} designs shown</span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-12 bg-vyra-card/60 rounded-2xl border border-vyra-border text-center flex flex-col items-center justify-center">
              <Layers size={36} className="text-vyra-dim mb-3 opacity-40" />
              <h4 className="text-sm font-semibold text-white">No designs found</h4>
              <p className="text-xs text-vyra-muted mt-1 max-w-sm">
                Get started by creating a new design from custom dimensions or launching an editable template below.
              </p>
              <button
                onClick={() => setIsNewModalOpen(true)}
                className="mt-4 px-4 py-2 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-xs font-semibold rounded-xl text-white transition-colors"
              >
                + New Canvas
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => handleOpenProject(proj.id)}
                  className="group bg-vyra-card hover:bg-vyra-elevated border border-vyra-border hover:border-vyra-accent/60 rounded-2xl p-3.5 cursor-pointer transition-all duration-200 flex flex-col justify-between relative"
                >
                  {/* Canvas Preview Area */}
                  <div
                    style={{ backgroundColor: proj.backgroundColor || '#0F0F14' }}
                    className="w-full aspect-video rounded-xl mb-3 flex items-center justify-center border border-vyra-border/60 overflow-hidden relative"
                  >
                    <span className="text-xs font-mono text-vyra-dim font-medium">
                      {proj.width} × {proj.height}
                    </span>
                    <span className="absolute bottom-2 right-2 text-[10px] bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-gray-300">
                      {proj.pages ? `${proj.pages.length} pages` : `${proj.elements.length} layers`}
                    </span>

                    {/* Star Favorite Button */}
                    <button
                      onClick={(e) => handleToggleFavorite(e, proj.id)}
                      className={`absolute top-2 right-2 p-1.5 rounded-lg backdrop-blur-md transition-all ${
                        proj.isFavorite
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-black/40 text-gray-400 hover:text-white'
                      }`}
                    >
                      <Star size={14} className={proj.isFavorite ? 'fill-amber-400' : ''} />
                    </button>
                  </div>

                  {/* Title & Metadata */}
                  <div>
                    <h4 className="text-sm font-semibold text-white truncate group-hover:text-vyra-lavender transition-colors">
                      {proj.name}
                    </h4>
                    <p className="text-[11px] text-vyra-dim mt-0.5 flex items-center gap-1">
                      <Clock size={11} />
                      <span>{new Date(proj.updatedAt).toLocaleDateString()}</span>
                    </p>
                  </div>

                  {/* Action buttons */}
                  <div
                    className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-vyra-border/60"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => duplicateProject(proj.id)}
                      title="Duplicate project"
                      className="p-1.5 text-vyra-dim hover:text-white rounded-lg hover:bg-vyra-subtle transition-colors"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      onClick={() => deleteProject(proj.id)}
                      title="Delete project"
                      className="p-1.5 text-vyra-dim hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Featured Template Starters */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles size={18} className="text-vyra-lavender" />
              <span>Editable Template Presets</span>
            </h3>
            <span className="text-xs text-vyra-dim">{allTemplates.length} presets</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {allTemplates.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => handleOpenTemplate(tpl)}
                className="group bg-vyra-card hover:bg-vyra-elevated border border-vyra-border hover:border-vyra-accent/60 rounded-2xl p-3.5 cursor-pointer transition-all duration-200 flex flex-col justify-between"
              >
                <div
                  style={{ backgroundColor: tpl.backgroundColor || '#0A0A12' }}
                  className="w-full aspect-video rounded-xl mb-3 flex flex-col items-center justify-center border border-vyra-border/60 p-2 text-center"
                >
                  <p className="text-xs font-bold text-white tracking-wide truncate max-w-full">
                    {tpl.elements[1]?.type === 'text' ? (tpl.elements[1] as any).text.substring(0, 20) : tpl.name}
                  </p>
                  <span className="text-[10px] text-vyra-dim mt-1">
                    {tpl.width} × {tpl.height}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-white truncate group-hover:text-vyra-lavender">
                    {tpl.name}
                  </h4>
                  <p className="text-[10px] text-vyra-dim mt-0.5">{tpl.category}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-vyra-border/60 flex items-center justify-between text-[11px] text-vyra-lavender font-medium">
                  <span>Use Template</span>
                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Modals */}
      <NewProjectModal isOpen={isNewModalOpen} onClose={() => setIsNewModalOpen(false)} />
      <ModelManagerModal isOpen={isModelManagerOpen} onClose={() => setIsModelManagerOpen(false)} />
      <FirstRunWizardModal />
    </div>
  );
};
