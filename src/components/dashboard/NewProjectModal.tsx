import React, { useState } from 'react';
import { X, Plus, Sparkles, Layers } from 'lucide-react';
import { DIMENSION_PRESETS } from '../../constants/presets';
import { useProjectStore } from '../../stores/projectStore';
import { useEditorStore } from '../../stores/editorStore';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [selectedPresetId, setSelectedPresetId] = useState('youtube-thumbnail');

  const { createNewProject } = useProjectStore();
  const { loadProject } = useEditorStore();

  if (!isOpen) return null;

  const handleSelectPreset = (preset: typeof DIMENSION_PRESETS[0]) => {
    setSelectedPresetId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    if (!name) setName(preset.name);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const proj = createNewProject(name || 'Untitled Design', width, height);
    loadProject(proj);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-vyra-card border border-vyra-border rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-vyra-muted hover:text-white hover:bg-vyra-elevated"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-xl bg-vyra-accent/10 border border-vyra-accent/30 text-vyra-lavender">
            <Plus size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Create New Design</h2>
            <p className="text-xs text-vyra-dim">Choose a preset format or specify custom dimensions</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-4 text-xs">
          {/* Project Name */}
          <div>
            <label className="block text-vyra-muted font-medium mb-1">Project Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. YouTube Gaming Thumbnail #1"
              className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-xl border border-vyra-border outline-none focus:border-vyra-accent"
            />
          </div>

          {/* Quick Presets */}
          <div>
            <label className="block text-vyra-muted font-medium mb-1.5">Preset Formats</label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {DIMENSION_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                    selectedPresetId === preset.id
                      ? 'bg-vyra-elevated border-vyra-accent text-white shadow-sm'
                      : 'bg-vyra-elevated/40 hover:bg-vyra-elevated border-vyra-border text-vyra-muted hover:text-white'
                  }`}
                >
                  <p className="font-semibold text-xs text-white">{preset.name}</p>
                  <p className="text-[10px] text-vyra-dim mt-0.5">
                    {preset.width} × {preset.height} px ({preset.aspectRatio})
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Dimensions */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-vyra-border">
            <div>
              <span className="text-[10px] text-vyra-dim">Width (px)</span>
              <input
                type="number"
                min="100"
                max="8000"
                value={width}
                onChange={(e) => {
                  setWidth(Number(e.target.value));
                  setSelectedPresetId('custom');
                }}
                className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-xl border border-vyra-border outline-none font-mono"
              />
            </div>
            <div>
              <span className="text-[10px] text-vyra-dim">Height (px)</span>
              <input
                type="number"
                min="100"
                max="8000"
                value={height}
                onChange={(e) => {
                  setHeight(Number(e.target.value));
                  setSelectedPresetId('custom');
                }}
                className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-xl border border-vyra-border outline-none font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-2 w-full py-3 bg-vyra-accent hover:bg-vyra-accentHover text-white rounded-xl font-bold text-sm shadow-xl shadow-vyra-accent/20 transition-all"
          >
            Create Canvas ({width} × {height})
          </button>
        </form>
      </div>
    </div>
  );
};

