import React, { useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Sparkles, Plus } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useAIStore } from '../../stores/aiStore';
import { ImageElement, DEFAULT_IMAGE_FILTERS } from '../../types/editor';

export const ImagesPanel: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addElement, project } = useEditorStore();
  const { generations } = useAIStore();

  const handleInsertImage = (dataUrl: string, name: string = 'Imported Image') => {
    // Create an image object to read natural dimensions
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      // Scale down if image is larger than canvas
      let width = img.naturalWidth || 400;
      let height = img.naturalHeight || 300;
      const maxAllowedWidth = project.width * 0.8;
      const maxAllowedHeight = project.height * 0.8;

      if (width > maxAllowedWidth || height > maxAllowedHeight) {
        const ratio = Math.min(maxAllowedWidth / width, maxAllowedHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const el: ImageElement = {
        id: 'img_' + Date.now(),
        name,
        type: 'image',
        src: dataUrl,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        x: Math.round(project.width / 2 - width / 2),
        y: Math.round(project.height / 2 - height / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        filters: { ...DEFAULT_IMAGE_FILTERS },
      };
      addElement(el);
    };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          handleInsertImage(event.target.result as string, file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <ImageIcon size={16} className="text-vyra-lavender" />
          <span>Uploads & Images</span>
        </h2>
      </div>

      {/* Upload Drop Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-vyra-border hover:border-vyra-accent/80 bg-vyra-elevated/40 hover:bg-vyra-elevated rounded-xl cursor-pointer transition-all group mb-5"
      >
        <UploadCloud size={32} className="text-vyra-lavender group-hover:scale-110 transition-transform mb-2" />
        <span className="text-xs font-semibold text-white">Upload Media</span>
        <span className="text-[10px] text-vyra-dim mt-0.5">PNG, JPG, WebP, SVG</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Generated AI Assets Section */}
      {generations.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-vyra-lavender mb-2.5">
            <Sparkles size={13} />
            <span>AI Studio Generations</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {generations.map((gen) => (
              <div
                key={gen.id}
                onClick={() => handleInsertImage(gen.imageUrl, 'AI Generation')}
                className="group relative aspect-video bg-vyra-elevated rounded-lg overflow-hidden border border-vyra-border hover:border-vyra-accent cursor-pointer"
              >
                <img src={gen.imageUrl} alt={gen.prompt} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Plus size={18} className="text-white" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Local Sample Images */}
      <div>
        <h3 className="text-xs font-semibold text-vyra-muted mb-2">Sample Assets</h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() =>
              handleInsertImage(
                'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
                'Esports Arena'
              )
            }
            className="group relative aspect-video bg-vyra-elevated rounded-lg overflow-hidden border border-vyra-border hover:border-vyra-accent"
          >
            <img
              src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=70"
              alt="Esports Arena"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] text-white font-medium">
              + Insert
            </div>
          </button>

          <button
            onClick={() =>
              handleInsertImage(
                'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80',
                'Neon Controller'
              )
            }
            className="group relative aspect-video bg-vyra-elevated rounded-lg overflow-hidden border border-vyra-border hover:border-vyra-accent"
          >
            <img
              src="https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=400&q=70"
              alt="Neon Controller"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] text-white font-medium">
              + Insert
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

