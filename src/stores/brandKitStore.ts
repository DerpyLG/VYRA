import { create } from 'zustand';
import { BrandKit } from '../types/editor';
import { storageService } from '../services/storageService';

interface BrandProfile { id: string; name: string; kit: BrandKit }
interface Profiles { profiles: BrandProfile[]; activeId: string }
const KEY = 'vyra-brand-profiles-v1';
const emptyKit = (): BrandKit => ({colors: [], logos: [], fonts: {heading:'Arial',subheading:'Arial',body:'Arial'}});
function load(): Profiles {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null') as Profiles | null;
    if (data && Array.isArray(data.profiles) && data.profiles.length && data.profiles.every(p => typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.kit?.colors) && Array.isArray(p.kit?.logos) && p.kit?.fonts) && data.profiles.some(p => p.id === data.activeId)) return data;
  } catch { /* preserve legacy fallback */ }
  return {profiles:[{id:'default',name:'Mi marca',kit:storageService.getBrandKit()}],activeId:'default'};
}
interface BrandKitState extends Profiles {
  brandKit: BrandKit;
  error: string;
  createProfile: (name:string) => void;
  renameProfile: (name:string) => void;
  selectProfile: (id:string) => void;
  deleteProfile: () => void;
  addColor: (color:string) => void;
  removeColor: (color:string) => void;
  setFonts: (fonts:BrandKit['fonts']) => void;
  addLogo: (dataUrl:string) => void;
  removeLogo: (index:number) => void;
}
export const useBrandKitStore = create<BrandKitState>((set,get) => {
  const initial = load();
  const commit = (data:Profiles) => {
    try { localStorage.setItem(KEY,JSON.stringify(data)); }
    catch { set({error:'No hay espacio suficiente para guardar las marcas. El cambio no se ha aplicado.'}); return; }
    set({...data,brandKit:data.profiles.find(p=>p.id===data.activeId)!.kit,error:''});
  };
  const update = (kit:BrandKit) => {const {profiles,activeId}=get(); commit({activeId,profiles:profiles.map(p=>p.id===activeId?{...p,kit}:p)});};
  const validName = (name:string) => name.trim().slice(0,60);
  return {...initial,brandKit:initial.profiles.find(p=>p.id===initial.activeId)!.kit,error:'',
    createProfile(name) {const {profiles}=get(); name=validName(name); if(!name || profiles.length>=10) {set({error:'Introduce un nombre y no superes 10 marcas.'});return;} const id=crypto.randomUUID();commit({profiles:[...profiles,{id,name,kit:emptyKit()}],activeId:id});},
    renameProfile(name) {const {profiles,activeId}=get();name=validName(name);if(!name)return;commit({activeId,profiles:profiles.map(p=>p.id===activeId?{...p,name}:p)});},
    selectProfile(id) {const {profiles}=get();if(profiles.some(p=>p.id===id))commit({profiles,activeId:id});},
    deleteProfile() {const {profiles,activeId}=get();if(profiles.length<=1)return;const remaining=profiles.filter(p=>p.id!==activeId);commit({profiles:remaining,activeId:remaining[0].id});},
    addColor(color) {const {brandKit}=get();if(/^#[0-9a-f]{6}$/i.test(color)&&!brandKit.colors.includes(color))update({...brandKit,colors:[...brandKit.colors,color]});},
    removeColor(color) {const {brandKit}=get();update({...brandKit,colors:brandKit.colors.filter(c=>c!==color)});},
    setFonts(fonts) {update({...get().brandKit,fonts});},
    addLogo(dataUrl) {const {brandKit}=get();if(brandKit.logos.length<8)update({...brandKit,logos:[...brandKit.logos,dataUrl]});},
    removeLogo(index) {const {brandKit}=get();update({...brandKit,logos:brandKit.logos.filter((_,i)=>i!==index)});},
  };
});
