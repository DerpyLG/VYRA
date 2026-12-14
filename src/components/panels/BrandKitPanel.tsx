import React, { useState } from 'react';
import { Palette, Plus, Check } from 'lucide-react';
import { useBrandKitStore } from '../../stores/brandKitStore';
import { DEFAULT_IMAGE_FILTERS } from '../../types/editor';
import { useEditorStore } from '../../stores/editorStore';

export const BrandKitPanel: React.FC = () => {
  const { brandKit, addColor, removeColor, setFonts, removeLogo, profiles, activeId, createProfile, renameProfile, selectProfile, deleteProfile, error: storageError } = useBrandKitStore();
  const { selectedId, updateElement, project, setBackgroundColor } = useEditorStore();
  const [profileName, setProfileName] = useState('');
  const [error, setError] = useState('');
  const [newColor, setNewColor] = useState('#8B5CF6');

  const selectedElement = project.elements.find((el) => el.id === selectedId);

  const handleApplyColor = (color: string) => {
    if (selectedElement?.locked) return;
    if (selectedElement) {
      if (selectedElement.type === 'text') {
        updateElement(selectedElement.id, { fill: color });
      } else if (selectedElement.type === 'rect' || selectedElement.type === 'circle' || selectedElement.type === 'star') {
        updateElement(selectedElement.id, { fill: color });
      }
    } else {
      // If no element selected, apply to background
      setBackgroundColor(color);
    }
  };

  const handleAddColorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^#[0-9a-f]{6}$/i.test(newColor)) { setError('Introduce un color HEX válido.'); return; }
    setError(''); addColor(newColor.toUpperCase());
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Palette size={16} className="text-vyra-lavender" />
          <span>Brand Kit</span>
        </h2>
      </div>

      <section className="mb-6 space-y-2">
        <h3 className="text-xs font-semibold text-white">Identidades de marca</h3>
        <select aria-label="Marca activa" value={activeId} onChange={e => selectProfile(e.target.value)} className="w-full bg-vyra-elevated rounded p-2 text-xs">
          {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input aria-label="Nombre de marca" value={profileName} maxLength={60} onChange={e => setProfileName(e.target.value)} placeholder="Nombre de marca" className="w-full bg-vyra-elevated rounded p-2 text-xs" />
        <div className="flex flex-wrap gap-2 text-xs">
          <button disabled={!profileName.trim() || profiles.length >= 10} onClick={() => createProfile(profileName)} className="bg-vyra-elevated rounded p-2 disabled:opacity-40">Nueva</button>
          <button disabled={!profileName.trim()} onClick={() => renameProfile(profileName)} className="bg-vyra-elevated rounded p-2 disabled:opacity-40">Renombrar</button>
          <button disabled={profiles.length <= 1} onClick={() => {if(window.confirm('¿Eliminar esta identidad de marca?')) deleteProfile();}} className="text-red-400 p-2 disabled:opacity-40">Eliminar</button>
        </div>
        <p className="text-[10px] text-vyra-dim">{profiles.length}/10 marcas · paletas, fuentes y logotipos independientes.</p>
        {storageError && <p role="alert" className="text-xs text-red-400">{storageError}</p>}
      </section>
      {/* Brand Colors */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-white">Brand Palette</h3>
          <span className="text-[10px] text-vyra-dim">Click color to apply</span>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          {brandKit.colors.map((color) => (
            <div key={color} className="relative group">
              <button
                onClick={() => handleApplyColor(color)}
                style={{ backgroundColor: color }}
                title={`Apply ${color}`}
                className="w-full aspect-square rounded-xl border border-white/20 shadow-sm hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
              >
                {selectedElement && (selectedElement as any).fill === color && (
                  <Check size={14} className="text-white drop-shadow-md" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeColor(color);
                }}
                title="Remove color"
                className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px]"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {/* Add Color */}
        <form onSubmit={handleAddColorSubmit} className="flex gap-2">
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(newColor) ? newColor : "#8B5CF6"}
            onChange={(e) => setNewColor(e.target.value)}
            className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-vyra-border"
          />
          <input
            type="text"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            placeholder="#HEX"
            className="flex-1 bg-vyra-elevated text-xs text-white px-2.5 py-1.5 rounded-lg border border-vyra-border outline-none font-mono"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 bg-vyra-elevated hover:bg-vyra-accent hover:text-white text-vyra-text text-xs rounded-lg border border-vyra-border transition-colors flex items-center gap-1"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </form>
      </div>

      <div className="mb-6 space-y-3">
        <h3 className="text-xs font-semibold text-white">Paletas profesionales</h3>
        {[
          ['Editorial', '#172554', '#F8FAFC', '#B45309', '#64748B'],
          ['Naturaleza', '#14532D', '#84CC16', '#F5F5DC', '#78350F'],
          ['Neón', '#101014', '#A78BFA', '#BEF264', '#FFFFFF'],
          ['Minimal', '#18181B', '#FAFAFA', '#A1A1AA', '#D4D4D8'],
        ].map(([name, ...colors]) => <div key={name} className="flex items-center gap-1">
          <span className="text-xs flex-1">{name}</span>
          {colors.map(color => <button key={color} title={`Aplicar ${color}`} onClick={() => handleApplyColor(color)} style={{backgroundColor: color}} className="w-6 h-6 rounded border border-white/20" />)}
          <button title="Guardar paleta" onClick={() => colors.forEach(addColor)} className="p-1"><Plus size={14}/></button>
        </div>)}
      </div>
      <div className="mb-6 space-y-2">
        <h3 className="text-xs font-semibold text-white">Tipografía de marca</h3>
        {(['heading', 'subheading', 'body'] as const).map(role => <div key={role} className="flex gap-2 items-center">
          <select aria-label={role} value={brandKit.fonts[role]} onChange={e => setFonts({...brandKit.fonts, [role]: e.target.value})} className="min-w-0 flex-1 bg-vyra-elevated text-xs rounded p-2">
            {Array.from(new Set([brandKit.fonts[role], 'Arial', 'Georgia', 'Verdana', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Inter', 'Montserrat'])).map(font => <option key={font}>{font}</option>)}
          </select>
          <button disabled={selectedElement?.type !== 'text' || selectedElement.locked} onClick={() => { if (selectedElement?.type === 'text' && !selectedElement.locked) updateElement(selectedElement.id, {fontFamily: brandKit.fonts[role]}); }} className="text-xs disabled:opacity-40">Aplicar</button>
        </div>)}
        {[
          {heading:'Georgia', subheading:'Arial', body:'Arial'},
          {heading:'Verdana', subheading:'Tahoma', body:'Tahoma'},
          {heading:'Trebuchet MS', subheading:'Georgia', body:'Georgia'},
        ].map(fonts => <button key={fonts.heading} onClick={() => setFonts(fonts)} className="block w-full text-left rounded bg-vyra-elevated p-2 text-xs"><span style={{fontFamily:fonts.heading}}>{fonts.heading}</span> / {fonts.body}</button>)}
      </div>
      <div className="mb-6 space-y-2">
        <h3 className="text-xs font-semibold text-white">Logotipos de marca</h3>
        <input aria-label="Importar logotipo" type="file" accept="image/png,image/jpeg,image/webp" className="w-full text-xs" onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
          setError('');
          const targetProfile = useBrandKitStore.getState().activeId;
          try {
            if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 256*1024) throw new Error('Usa PNG, JPEG o WebP de hasta 256 KB.');
            const src = await new Promise<string>((resolve,reject) => {const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(file);});
            const img = new Image(); img.src = src; await img.decode();
            if (useBrandKitStore.getState().activeId !== targetProfile) throw new Error('La marca activa ha cambiado. Vuelve a importar el logotipo.');
            if (useBrandKitStore.getState().brandKit.logos.length >= 8) throw new Error('Máximo de 8 logotipos.');
            useBrandKitStore.getState().addLogo(src);
          } catch (err) {setError(err instanceof Error ? err.message : 'No se pudo importar el logotipo.');}
        }}/>
        <div className="grid grid-cols-2 gap-2">{brandKit.logos.map((src,i) => <div key={i} className="bg-vyra-elevated rounded p-2">
          <img src={src} alt={`Logotipo ${i+1}`} className="w-full h-16 object-contain"/>
          <button className="text-xs mr-2" onClick={async () => {try {
            const img = new Image(); img.src = src; await img.decode();
            const {project, addElement} = useEditorStore.getState();
            const scale = Math.min(1, project.width/2/img.naturalWidth, project.height/2/img.naturalHeight);
            const width = img.naturalWidth*scale, height = img.naturalHeight*scale;
            addElement({id:crypto.randomUUID(), name:'Logotipo de marca', type:'image', src, naturalWidth:img.naturalWidth, naturalHeight:img.naturalHeight, x:(project.width-width)/2, y:(project.height-height)/2, width,height,rotation:0,opacity:1,locked:false,visible:true,filters:{...DEFAULT_IMAGE_FILTERS}});
          } catch {setError('No se pudo insertar el logotipo.');}}}>Insertar</button>
          <button className="text-xs text-red-400" onClick={() => removeLogo(i)}>Quitar</button>
        </div>)}</div>
      </div>
      {error && <p role="alert" className="text-xs text-red-400 mb-3">{error}</p>}
      {/* Guidelines Note */}
      <div className="p-3 bg-vyra-elevated/40 rounded-xl border border-vyra-border text-[11px] text-vyra-dim">
        <p>Colors and styles configured here persist locally across all your projects in Vyra.</p>
      </div>
    </div>
  );
};

