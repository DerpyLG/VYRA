import React from 'react';
import { Plus, Copy, Trash2, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';

export const PageNavigator: React.FC = () => {
  const { 
    project, 
    currentPageIndex, 
    switchPage, 
    addPage, 
    duplicatePage, 
    deletePage 
  } = useEditorStore();

  const pages = project.pages || [
    { id: 'page_1', name: 'Page 1', elements: project.elements }
  ];

  return (
    <div className="h-12 bg-vyra-card/90 backdrop-blur-md border-t border-vyra-border px-4 flex items-center justify-between select-none z-10 text-xs">
      {/* Left: Page Counter & Switcher */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => switchPage(Math.max(0, currentPageIndex - 1))}
          disabled={currentPageIndex === 0}
          className="p-1.5 rounded-lg text-vyra-muted hover:text-white disabled:opacity-30 disabled:hover:text-vyra-muted transition-colors"
          title="Previous Page"
        >
          <ChevronLeft size={16} />
        </button>

        <span className="font-semibold text-white">
          Page {currentPageIndex + 1} of {pages.length}
        </span>

        <button
          onClick={() => switchPage(Math.min(pages.length - 1, currentPageIndex + 1))}
          disabled={currentPageIndex === pages.length - 1}
          className="p-1.5 rounded-lg text-vyra-muted hover:text-white disabled:opacity-30 disabled:hover:text-vyra-muted transition-colors"
          title="Next Page"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Center: Page Pills List */}
      <div className="flex items-center gap-2 overflow-x-auto max-w-xl py-1">
        {pages.map((p, idx) => {
          const isActive = idx === currentPageIndex;
          return (
            <div
              key={p.id}
              onClick={() => switchPage(idx)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border cursor-pointer transition-all ${
                isActive
                  ? 'bg-vyra-elevated border-vyra-accent text-white font-bold shadow-sm'
                  : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
              }`}
            >
              <span>{p.name || `Page ${idx + 1}`}</span>
              <span className="text-[10px] text-vyra-dim">({p.elements.length})</span>

              {isActive && (
                <div className="flex items-center gap-1 ml-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => duplicatePage(idx)}
                    title="Duplicate Page"
                    className="p-0.5 hover:text-vyra-lavender text-vyra-dim transition-colors"
                  >
                    <Copy size={12} />
                  </button>
                  {pages.length > 1 && (
                    <button
                      onClick={() => deletePage(idx)}
                      title="Delete Page"
                      className="p-0.5 hover:text-red-400 text-vyra-dim transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Right: Add Page Action */}
      <button
        onClick={addPage}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border hover:border-vyra-accent text-white font-semibold rounded-xl text-xs transition-all shadow-sm"
      >
        <Plus size={14} className="text-vyra-lavender" />
        <span>Add Page</span>
      </button>
    </div>
  );
};

