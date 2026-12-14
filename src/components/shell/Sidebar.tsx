import React from 'react';
import { 
  LayoutTemplate, 
  Shapes, 
  Type, 
  Image as ImageIcon, 
  Sparkles, 
  Palette, 
  Layers as LayersIcon,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle, children }) => {
  const { activeTab, setActiveTab } = useEditorStore();

  interface NavItem {
    id: 'templates' | 'elements' | 'text' | 'images' | 'ai' | 'brand' | 'layers';
    label: string;
    icon: React.ElementType;
    highlight?: boolean;
  }

  const navItems: NavItem[] = [
    { id: 'templates', label: 'Plantillas', icon: LayoutTemplate },
    { id: 'elements', label: 'Elementos', icon: Shapes },
    { id: 'text', label: 'Texto', icon: Type },
    { id: 'images', label: 'Imágenes', icon: ImageIcon },
    { id: 'ai', label: 'IA local', icon: Sparkles, highlight: true },
    { id: 'brand', label: 'Marca', icon: Palette },
    { id: 'layers', label: 'Capas', icon: LayersIcon },
  ];

  return (
    <aside className="flex h-full z-10 select-none">
      {/* Icon Rail */}
      <nav className="w-18 bg-vyra-card border-r border-vyra-border flex flex-col items-center py-3 gap-1.5 flex-shrink-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id && isOpen;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (activeTab === item.id && isOpen) {
                  onToggle();
                } else {
                  setActiveTab(item.id);
                  if (!isOpen) onToggle();
                }
              }}
              title={item.label}
              className={`w-14 py-2.5 flex flex-col items-center justify-center rounded-xl transition-all ${
                isActive
                  ? 'bg-vyra-elevated text-vyra-lavender font-semibold shadow-sm border border-vyra-border'
                  : 'text-vyra-muted hover:text-white hover:bg-vyra-elevated/60'
              }`}
            >
              <div className="relative">
                <Icon size={20} className={item.highlight && !isActive ? 'text-vyra-lavender' : ''} />
                {item.highlight && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-vyra-accent animate-pulse" />
                )}
              </div>
              <span className="text-[10px] mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}

        <div className="mt-auto">
          <button
            onClick={onToggle}
            title={isOpen ? 'Collapse panel' : 'Expand panel'}
            className="p-2 rounded-lg text-vyra-dim hover:text-white hover:bg-vyra-elevated transition-colors"
          >
            {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </nav>

      {/* Slide-out Content Panel */}
      {isOpen && (
        <div className="w-80 bg-vyra-card/95 backdrop-blur-md border-r border-vyra-border flex flex-col h-full overflow-hidden animate-in slide-in-from-left-4 duration-200">
          {children}
        </div>
      )}
    </aside>
  );
};
