import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Stage, Layer, Rect, Transformer, Line, Ellipse, Image as KonvaImage } from 'react-konva';
import Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import { ElementRenderer } from './ElementRenderer';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { regionBounds, containsPoint, Point } from '../../services/regionSelection';
import { colorToLayerMask, previewColorSelection, selectionPreview, invertPixelSelection, applyPixelSelection, PixelSelection } from '../../services/colorSelection';
import { layerFromSelection } from '../../services/selectionLayer';
import { selectObject } from '../../services/objectSelection';
import { useAIStore } from '../../stores/aiStore';
import { selectionOverlay } from '../../services/selectionOverlay';
import { refineAlpha } from '../../services/maskRefinement';
import { imageRegion, combineRegions } from '../../services/pixelRegion';
import { paintLayerMask } from '../../services/layerMask';
import { cloneStroke } from '../../services/cloneStroke';
import { fillImageRegion } from '../../services/bucketFill';
import { imagePoint, eraseStroke } from '../../services/rasterErase';
import { CanvasElement, PathElement, ImageElement, TextElement, ShapeElement } from '../../types/editor';

interface KonvaStageProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const KonvaStage: React.FC<KonvaStageProps> = ({ stageRef }) => {
  const { 
    project, 
    selectedId,
    selectedIds,
    setSelectedIds, 
    setSelectedId, 
    updateElement, 
    deleteSelected 
  } = useEditorStore();

  const activeTool = useWorkspaceStore(s => s.activeTool);
  const foregroundColor = useWorkspaceStore(s => s.foregroundColor);
  const brushSize = useWorkspaceStore(s => s.brushSize);
  const brushOpacity = useWorkspaceStore(s => s.brushOpacity);
  const regionKind = activeTool === 'marquee-rect' ? 'rect' : activeTool === 'marquee-ellipse' ? 'ellipse' : activeTool === 'lasso' ? 'lasso' : null;
  const region = useRef<Point[]>([]);
  const [regionPreview, setRegionPreview] = useState<Point[]>([]);
  const vectorStart = useRef<Point | null>(null);
  const [vectorEnd, setVectorEnd] = useState<Point | null>(null);
  const [penPoints, setPenPoints] = useState<Point[]>([]);
  const finishPen = (closed: boolean) => {
    if (penPoints.length < (closed ? 3 : 2)) return;
    const b = regionBounds(penPoints);
    const el: PathElement = {id:crypto.randomUUID(), name:'Trazado vectorial', type:'path', ...b, width:Math.max(1,b.width), height:Math.max(1,b.height), rotation:0, opacity:brushOpacity, locked:false, visible:true, points:penPoints.flatMap(p=>[p.x-b.x,p.y-b.y]), closed, fill:closed?foregroundColor:'transparent', stroke:foregroundColor, strokeWidth:Math.max(1,brushSize), tension:0};
    useEditorStore.getState().addElement(el,'Crear trazado'); setPenPoints([]);
  };
  const drawing = useRef<number[]>([]);
  const [preview, setPreview] = useState<number[]>([]);
  const maskTool = activeTool === 'mask-hide' || activeTool === 'mask-reveal';
  const cloneOrigin = useRef<{id:string;project:string;page:number;x:number;y:number}|null>(null);
  const retouchTool = activeTool === 'blur-tool' || activeTool === 'sharpen-tool';
  const drawingTool = retouchTool || (activeTool === 'clone' || activeTool === 'heal') || maskTool || activeTool === 'brush' || activeTool === 'pencil' || activeTool === 'eraser' || activeTool === 'restore-brush';
  const eraseBusy = useRef(false);
  const [eraseError, setEraseError] = useState('');
  const [pending, setPending] = useState<{el:ImageElement; projectId:string; page:number; selection:PixelSelection; preview:string}|null>(null);
  const [applying,setApplying]=useState(false);
  const [pixelMode,setPixelMode]=useState(false);
  const validPending = pending && (activeTool==='object-select' || activeTool==='magic-wand' || (regionKind && pixelMode)) && pending.projectId===project.id && pending.page===useEditorStore.getState().currentPageIndex && selectedId===pending.el.id && project.elements.find(el=>el.id===pending.el.id)===pending.el ? pending : null;
  const [objectDescription,setObjectDescription]=useState('');
  const [objectModel,setObjectModel]=useState('qwen2.5vl:3b');
  const [objectBusy,setObjectBusy]=useState(false);
  const objectAbort=useRef<AbortController|null>(null);
  useEffect(()=>()=>objectAbort.current?.abort(),[activeTool,project.id,selectedId]);
  const runObjectSelection=async()=>{
    if(eraseBusy.current)return;
    const store=useEditorStore.getState(), el=store.project.elements.find(e=>e.id===store.selectedId);
    if(!el || el.type!=='image' || el.locked || !el.visible){setEraseError('Selecciona una imagen visible y desbloqueada.');return;}
    const controller=new AbortController(); objectAbort.current=controller;
    const timer=window.setTimeout(()=>controller.abort(),180000);
    eraseBusy.current=true;setObjectBusy(true);setEraseError('');setPending(null);
    try{
      const selection=await selectObject(el,objectDescription,objectModel,useAIStore.getState().ollamaConfig.baseUrl,controller.signal);
      const current=useEditorStore.getState();
      if(!controller.signal.aborted && current.project.id===store.project.id && current.currentPageIndex===store.currentPageIndex && current.selectedId===el.id && current.project.elements.find(e=>e.id===el.id)===el && useWorkspaceStore.getState().activeTool==='object-select')setPending({el,projectId:store.project.id,page:store.currentPageIndex,selection,preview:selectionPreview(selection)});
    }catch(error){setEraseError(controller.signal.aborted?'Selección IA cancelada o tiempo agotado.':String(error));}
    finally{window.clearTimeout(timer);objectAbort.current=null;eraseBusy.current=false;setObjectBusy(false);}
  };
  const [selectionRadius,setSelectionRadius]=useState(3);
  const overlaySelection = validPending && !validPending.el.rotation && !validPending.el.flipX && !validPending.el.flipY && !validPending.el.cropRect ? validPending.selection : null;
  const [antsPhase,setAntsPhase] = useState(0);
  const [reducedMotion,setReducedMotion] = useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReducedMotion(media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);
  const overlayFrames = useMemo(()=>overlaySelection ? [selectionOverlay(overlaySelection,0), ...(reducedMotion ? [] : [selectionOverlay(overlaySelection,1)])] : [],[overlaySelection,reducedMotion]);
  useEffect(()=>{
    setAntsPhase(0);
    if(overlayFrames.length<2)return;
    const timer=window.setInterval(()=>{if(!document.hidden)setAntsPhase(p=>1-p);},220);
    return ()=>window.clearInterval(timer);
  },[overlayFrames]);
  const overlay=overlayFrames[antsPhase] ?? overlayFrames[0];
  const refineSelection=(mode:'expand'|'contract')=>{
    if(!validPending || eraseBusy.current)return;
    const s=validPending.selection;
    const pixels=new Uint8Array(refineAlpha(Uint8ClampedArray.from(s.pixels),s.width,s.height,selectionRadius,mode));
    const selection={...s,pixels};setPending({...validPending,selection,preview:selectionPreview(selection)});
  };
  useEffect(()=>{ if(!validPending && pending) setPending(null); },[validPending,pending]);
  const commitSelection=async(keep:boolean)=>{
    if(!validPending || eraseBusy.current) return;
    const p=validPending; eraseBusy.current=true; setApplying(true);
    try {const maskDataUrl=await applyPixelSelection(p.el,p.selection,keep); const current=useEditorStore.getState();
      if(current.project.id===p.projectId && current.currentPageIndex===p.page && current.selectedId===p.el.id && current.project.elements.find(el=>el.id===p.el.id)===p.el) current.updateElement(p.el.id,{maskDataUrl,maskDisabled:false},'Aplicar selección de píxeles');
      setPending(null);
    } catch(error){setEraseError(String(error));} finally{eraseBusy.current=false;setApplying(false);}
  };
  const copySelectionToLayer=async()=>{
    if(!validPending || eraseBusy.current)return;
    const p=validPending; eraseBusy.current=true;setApplying(true);setEraseError('');
    try {
      const layer=await layerFromSelection(p.el,p.selection);
      const current=useEditorStore.getState();
      if(current.project.id!==p.projectId || current.currentPageIndex!==p.page || current.selectedId!==p.el.id || current.project.elements.find(e=>e.id===p.el.id)!==p.el) return;
      current.addElement(layer,'Crear capa desde selección');setPending(null);
    } catch(error){setEraseError(String(error));} finally{eraseBusy.current=false;setApplying(false);}
  };
  const copyPixels=async(cut:boolean)=>{
    if(!validPending || eraseBusy.current)return;
    const p=validPending;eraseBusy.current=true;setApplying(true);setEraseError('');
    try {
      const layer=await layerFromSelection(p.el,p.selection);
      const maskDataUrl=cut ? await applyPixelSelection(p.el.maskDisabled ? {...p.el,maskDataUrl:undefined} : p.el,p.selection,false) : undefined;
      const current=useEditorStore.getState();
      if(current.project.id!==p.projectId || current.currentPageIndex!==p.page || current.selectedId!==p.el.id || current.project.elements.find(e=>e.id===p.el.id)!==p.el)return;
      if(cut){current.updateElement(p.el.id,{maskDataUrl,maskDisabled:false},'Cortar píxeles');setPending(null);}
      useEditorStore.setState({clipboard:layer});
    }catch(error){setEraseError(String(error));}finally{eraseBusy.current=false;setApplying(false);}
  };
  useEffect(()=>{
    const command=(event:Event)=>{
      if(!validPending)return;
      event.preventDefault();
      void copyPixels((event as CustomEvent).detail==='cut');
    };
    window.addEventListener('vyra-pixel-clipboard',command);
    return ()=>window.removeEventListener('vyra-pixel-clipboard',command);
  });
  const selecting = ['move', 'transform', 'crop'].includes(activeTool);
  useEffect(() => { drawing.current = []; setPreview([]); region.current = []; setRegionPreview([]); vectorStart.current=null; setVectorEnd(null); setPenPoints([]); }, [activeTool, project.id, project.currentPageIndex]);
  const point = () => stageRef.current?.getPointerPosition();
  const startStroke = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if ((activeTool==='shape'||activeTool==='gradient') && e.evt.button===0 && !e.evt.altKey) { const p=point(); if(p){vectorStart.current=p;setVectorEnd(p);} return; }
    if (regionKind && e.evt.button === 0) { const p = point(); if (p) { region.current = [p,p]; setRegionPreview(region.current); } return; }
    if ((activeTool === 'clone' || activeTool === 'heal') && e.evt.altKey && e.evt.button === 0) {
      const store=useEditorStore.getState(), el=store.project.elements.find(item=>item.id===store.selectedId), p=point();
      if (!p || !el || el.type !== 'image' || el.locked || !el.visible || el.cropRect) { setEraseError('Selecciona una imagen sin recorte.'); return; }
      const q=imagePoint(el,p.x,p.y);
      if(q.x<0||q.x>=1||q.y<0||q.y>=1) { setEraseError('El origen debe estar dentro de la imagen.'); return; }
      cloneOrigin.current={...q,id:el.id,project:store.project.id,page:store.currentPageIndex}; setEraseError(''); return;
    }
    if (eraseBusy.current || !drawingTool || e.evt.button !== 0 || e.evt.altKey) return;
    const p = point(); if (!p) return;
    drawing.current = [p.x, p.y, p.x + 0.01, p.y]; setPreview(drawing.current);
  };
  const moveStroke = () => {
    const p = point();
    if (p && vectorStart.current) {setVectorEnd(p);return;}
    if (p && regionKind && region.current.length) { region.current = regionKind === 'lasso' ? [...region.current,p] : [region.current[0],p]; setRegionPreview(region.current); return; }
    if (!p || !drawing.current.length) return;
    drawing.current = [...drawing.current, p.x, p.y]; setPreview(drawing.current);
  };
  const endStroke = (e?: Konva.KonvaEventObject<MouseEvent>) => {
    if (vectorStart.current) {
      const a=vectorStart.current, b=point() || vectorEnd || a; vectorStart.current=null;setVectorEnd(null);
      if(Math.hypot(b.x-a.x,b.y-a.y)<3)return;
      const store=useEditorStore.getState(), settings=useWorkspaceStore.getState();
      const bounds=regionBounds([a,b]);
      const base={id:crypto.randomUUID(),name:'Forma',rotation:0,opacity:settings.brushOpacity,locked:false,visible:true,fill:foregroundColor,stroke:foregroundColor,strokeWidth:0};
      if(activeTool==='gradient') {
        const el=store.project.elements.find(e=>e.id===store.selectedId);
        if(el && (el.locked||!el.visible)){setEraseError('La capa está bloqueada u oculta.');return;}
        if(el && el.type!=='rect'){setEraseError('Selecciona un rectángulo o deselecciona para crear un degradado.');return;}
        const origin=el || bounds;
        if(el?.rotation){setEraseError('El degradado requiere un rectángulo sin rotación.');return;}
        const fillGradient={type:settings.gradientType,colorStops:[{offset:0,color:foregroundColor},{offset:1,color:settings.backgroundColor}],startPoint:{x:a.x-origin.x,y:a.y-origin.y},endPoint:{x:b.x-origin.x,y:b.y-origin.y}};
        if(el)store.updateElement(el.id,{fillGradient},'Aplicar degradado');
        else store.addElement({...base,...bounds,type:'rect',name:'Degradado',fillGradient},'Crear degradado');
      } else {
        const kind=settings.shapeToolKind;
        if(kind==='line'){store.addElement({...base,type:'path',name:'Línea',...bounds,width:Math.max(1,bounds.width),height:Math.max(1,bounds.height),points:[a.x-bounds.x,a.y-bounds.y,b.x-bounds.x,b.y-bounds.y],strokeWidth:Math.max(1,brushSize),tension:0},'Crear línea');return;}
        const centered=['circle','star','hexagon'].includes(kind), size=Math.max(2,Math.min(bounds.width,bounds.height));
        const el:ShapeElement={...base,...bounds,type:kind==='circle'?'circle':kind==='star'?'star':'rect',shapeKind:kind,width:centered?size:Math.max(2,bounds.width),height:centered?size:Math.max(2,bounds.height),x:centered?bounds.x+bounds.width/2:bounds.x,y:centered?bounds.y+bounds.height/2:bounds.y};
        store.addElement(el,'Crear forma');
      }
      return;
    }
    if (regionKind && region.current.length) {
      const points = region.current; region.current = []; setRegionPreview([]);
      const b = regionBounds(points);
      if (b.width < 2 || b.height < 2) return;
      if(pixelMode){
        if(eraseBusy.current) return;
        const store=useEditorStore.getState(), el=store.project.elements.find(item=>item.id===store.selectedId);
        if(!el || el.type!=='image' || el.locked || !el.visible){setEraseError('Selecciona una imagen visible y desbloqueada.');return;}
        const projectId=store.project.id,page=store.currentPageIndex, tool=activeTool;
        const add=e?.evt.shiftKey, subtract=e?.evt.altKey;
        eraseBusy.current=true;setApplying(true);setEraseError('');
        void imageRegion(el,regionKind,points).then(result=>{
          const current=useEditorStore.getState();
          if(current.project.id!==projectId || current.currentPageIndex!==page || current.selectedId!==el.id || current.project.elements.find(item=>item.id===el.id)!==el || useWorkspaceStore.getState().activeTool!==tool)return;
          const selection=validPending && (add||subtract)?combineRegions(validPending.selection,result,!!subtract):result;
          setPending({el,projectId,page,selection,preview:selectionPreview(selection)});
        }).catch(error=>setEraseError(String(error))).finally(()=>{eraseBusy.current=false;setApplying(false);});
        return;
      }
      const hits = project.elements.filter(el => {
        if (!el.visible || el.locked) return false;
        const node = stageRef.current?.findOne('#'+el.id);
        if (!node) return false;
        const r = node.getClientRect({relativeTo: stageRef.current!});
        return containsPoint(regionKind,b,points,{x:r.x+r.width/2,y:r.y+r.height/2});
      }).map(el => el.id);
      const old = useEditorStore.getState().selectedIds;
      setSelectedIds(e?.evt.altKey ? old.filter(id => !hits.includes(id)) : e?.evt.shiftKey ? [...new Set([...old,...hits])] : hits);
      return;
    }
    const points = drawing.current; drawing.current = []; setPreview([]);
    if (!points.length) return;
    if (retouchTool || (activeTool === 'clone' || activeTool === 'heal') || maskTool || activeTool === 'eraser' || activeTool === 'restore-brush') {
      const store = useEditorStore.getState();
      const el = store.project.elements.find(item => item.id === store.selectedId);
      if (!el || el.type !== 'image' || el.locked || !el.visible) { setEraseError('Selecciona una capa de imagen visible y desbloqueada.'); return; }
      const page = store.currentPageIndex, projectId = store.project.id;
      const settings = useWorkspaceStore.getState();
      const origin=cloneOrigin.current;
      if((activeTool==='clone'||activeTool==='heal') && (!origin || origin.id!==el.id || origin.project!==projectId || origin.page!==page)) { setEraseError('Marca el origen con Alt + clic.'); return; }
      eraseBusy.current = true; setEraseError('');
      void (retouchTool ? cloneStroke(el,points,{x:0,y:0},brushSize,brushOpacity,settings.brushHardness,settings.brushFlow,activeTool === 'blur-tool' ? 'blur-tool' : 'sharpen-tool') : (activeTool === 'clone' || activeTool === 'heal') ? cloneStroke(el,points,origin!,brushSize,brushOpacity,settings.brushHardness,settings.brushFlow,activeTool === 'heal' ? 'heal' : 'clone') : maskTool ? paintLayerMask(el, points, brushSize, brushOpacity, settings.brushHardness, settings.brushFlow, activeTool === 'mask-reveal') : eraseStroke(el, points, brushSize, brushOpacity, settings.brushHardness, settings.brushFlow, activeTool === 'restore-brush')).then(src => {
        const current = useEditorStore.getState();
        if (current.project.id === projectId && current.currentPageIndex === page && current.project.elements.find(item => item.id === el.id) === el) current.updateElement(el.id, maskTool ? { maskDataUrl: src, maskDisabled: false } : { src, originalSrc: el.originalSrc || el.src }, retouchTool ? (activeTool === 'blur-tool' ? 'Desenfocar píxeles' : 'Enfocar píxeles') : (activeTool === 'clone' || activeTool === 'heal') ? (activeTool === 'heal' ? 'Corregir píxeles' : 'Clonar píxeles') : maskTool ? 'Pintar máscara' : activeTool === 'restore-brush' ? 'Restaurar píxeles' : 'Borrar píxeles');
      }).catch(error => setEraseError(String(error))).finally(() => { eraseBusy.current = false; });
      return;
    }
    let x = Infinity, y = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) { x = Math.min(x, points[i]); y = Math.min(y, points[i+1]); maxX = Math.max(maxX, points[i]); maxY = Math.max(maxY, points[i+1]); }
    const stroke: PathElement = { id: crypto.randomUUID(), name: activeTool === 'pencil' ? 'Lápiz' : 'Pincel', type: 'path', x, y, width: Math.max(1, maxX-x), height: Math.max(1, maxY-y), rotation: 0, opacity: brushOpacity, locked: false, visible: true, points: points.map((v,i) => v - (i % 2 ? y : x)), fill: 'transparent', stroke: foregroundColor, strokeWidth: brushSize, tension: 0 };
    useEditorStore.getState().addElement(stroke, 'Dibujar trazo');
  };
  const trRef = useRef<Konva.Transformer>(null);

  // Keyboard delete listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if ((e.target as HTMLElement)?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        if (e.key === 'Backspace') e.preventDefault();
        deleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, deleteSelected]);

  // Attach Transformer to selected node
  useEffect(() => {
    if (!trRef.current || !stageRef.current) return;

    if (selectedIds.length === 1 && selectedId && selecting && !project.elements.find(el => el.id === selectedId)?.locked) {
      const selectedNode = stageRef.current.findOne('#' + selectedId);
      if (selectedNode) {
        trRef.current.nodes([selectedNode]);
        trRef.current.getLayer()?.batchDraw();
        return;
      }
    }
    trRef.current.nodes([]);
    trRef.current.getLayer()?.batchDraw();
  }, [selectedId, selectedIds, project.elements, stageRef, selecting]);

  const handleStageClick = (e: any) => {
    if(activeTool==='pen'){const p=point();if(p && !e.evt.altKey && !(e.evt.button>0))setPenPoints(old=>[...old,p]);return;}
    if (activeTool === 'text' || activeTool === 'bucket') {
      if (e.evt.button > 0 || e.evt.altKey || eraseBusy.current) return;
      const p = point(); if (!p || p.x < 0 || p.y < 0 || p.x >= project.width || p.y >= project.height) return;
      const store = useEditorStore.getState(), settings = useWorkspaceStore.getState();
      setEraseError('');
      if (activeTool === 'text') {
        const fontSize = Math.min(48, Math.max(12, Math.floor(project.height / 12)));
        const text: TextElement = { id: crypto.randomUUID(), name: 'Texto', type: 'text', x: p.x, y: p.y, width: Math.min(400, Math.max(1, project.width-p.x)), height: fontSize*1.3, rotation: 0, opacity: 1, locked: false, visible: true, text: 'Escribe aquí', fontSize, fontFamily: 'Arial', fontWeight: 'normal', fill: settings.foregroundColor, align: 'left', lineHeight: 1.2, letterSpacing: 0 };
        store.addElement(text, 'Añadir texto');
        settings.setActiveTool('move'); settings.setActiveRightTab('properties');
        return;
      }
      const el = store.project.elements.find(item => item.id === store.selectedId);
      if (!el) { store.setBackgroundColor(settings.foregroundColor); return; }
      if (el.locked || !el.visible) { setEraseError('Selecciona una capa visible y desbloqueada.'); return; }
      if (el.type !== 'image') {
        if ('fill' in el) store.updateElement(el.id, { fill: settings.foregroundColor, ...('fillGradient' in el ? { fillGradient: undefined } : {}) }, 'Rellenar capa');
        else setEraseError('Esta capa no admite relleno.');
        return;
      }
      const q = imagePoint(el,p.x,p.y);
      if (el.cropRect || q.x < 0 || q.y < 0 || q.x >= 1 || q.y >= 1) { setEraseError('Pulsa dentro de la imagen seleccionada, sin recorte.'); return; }
      eraseBusy.current = true;
      void fillImageRegion(el,q.x,q.y,settings.foregroundColor,settings.wandTolerance).then(src => {
        const current = useEditorStore.getState();
        if (current.project.id === store.project.id && current.currentPageIndex === store.currentPageIndex && current.project.elements.find(item=>item.id===el.id)===el) current.updateElement(el.id,{src,originalSrc:el.originalSrc || el.src},'Rellenar píxeles');
      }).catch(error=>setEraseError(String(error))).finally(()=>{eraseBusy.current=false;});
      return;
    }
    if (activeTool === 'magic-wand') {
      if (eraseBusy.current) return;
      const p = point(); if (!p) return;
      const store = useEditorStore.getState();
      const el = store.project.elements.find(item => item.id === store.selectedId);
      if (!el || el.type !== 'image' || el.locked || !el.visible) { setEraseError('Selecciona una imagen visible y desbloqueada.'); return; }
      const page = store.currentPageIndex, projectId = store.project.id;
      eraseBusy.current = true; setEraseError('');
      if (e.evt.shiftKey || e.evt.altKey) {
        const settings=useWorkspaceStore.getState();
        void colorToLayerMask(el,p.x,p.y,settings.wandTolerance,settings.wandContiguous,e.evt.altKey).then(maskDataUrl => {
          const current=useEditorStore.getState();
          if(current.project.id===projectId && current.currentPageIndex===page && current.project.elements.find(item=>item.id===el.id)===el) current.updateElement(el.id,{maskDataUrl,maskDisabled:false},'Máscara por color');
        }).catch(error=>setEraseError(String(error))).finally(()=>{eraseBusy.current=false;});
        return;
      }
      if(el.cropRect) { setEraseError('Desactiva el recorte antes de eliminar color.'); eraseBusy.current=false; return; }
      void previewColorSelection(el,p.x,p.y,useWorkspaceStore.getState().wandTolerance,useWorkspaceStore.getState().wandContiguous).then(selection=>{
        const current=useEditorStore.getState();
        if(current.project.id===projectId && current.currentPageIndex===page && current.selectedId===el.id && current.project.elements.find(item=>item.id===el.id)===el && useWorkspaceStore.getState().activeTool==='magic-wand') setPending({el,projectId,page,selection,preview:selectionPreview(selection)});
      }).catch(error=>setEraseError(String(error))).finally(()=>{eraseBusy.current=false;});
      return;
    }
    if (activeTool === 'zoom') { const store = useEditorStore.getState(); store.setZoom(store.zoom * (e.evt.shiftKey ? 0.8 : 1.25)); return; }
    if (activeTool === 'eyedropper') {
      const p = point(); if (!p || !stageRef.current) return;
      try { const canvas = stageRef.current.toCanvas({ x: Math.floor(p.x), y: Math.floor(p.y), width: 1, height: 1, pixelRatio: 1 }); const rgb = canvas.getContext('2d')?.getImageData(0,0,1,1).data; if (rgb && rgb[3]) useWorkspaceStore.getState().setForegroundColor('#' + Array.from(rgb.slice(0,3)).map(v => v.toString(16).padStart(2,'0')).join('')); } catch { /* inaccessible image pixels */ }
      return;
    }
    if (!selecting) return;
    // If clicked on stage background, deselect
    if (e.target === e.target.getStage() || e.target.name() === 'canvas-background') {
      setSelectedId(null);
    }
  };

  return (
    <>
    {activeTool==='pen' && <div className="flex gap-3 text-xs text-vyra-lavender">Clic para añadir nodos <button disabled={penPoints.length<2} onClick={()=>finishPen(false)}>Finalizar</button><button disabled={penPoints.length<3} onClick={()=>finishPen(true)}>Cerrar trazado</button><button onClick={()=>setPenPoints([])}>Cancelar</button></div>}
    {activeTool==='gradient' && <div className="text-xs text-vyra-lavender">Arrastra sobre un rectángulo seleccionado o deselecciona para crear uno nuevo.</div>}
    {regionKind && <div className="text-xs text-vyra-lavender"><label><input type="checkbox" checked={pixelMode} disabled={applying} onChange={e=>{setPixelMode(e.target.checked);setPending(null);}}/> Seleccionar píxeles de la imagen activa</label> · Mayús: añadir · Alt: restar</div>}
    {activeTool === 'magic-wand' && <div className="text-xs text-vyra-lavender">Clic: previsualizar · Shift + clic: ocultar con máscara · Alt + clic: conservar con máscara</div>}
    {activeTool==='object-select' && <div className="flex flex-wrap items-center gap-2 text-xs text-vyra-lavender p-2">
      <label>Objeto <input className="bg-black text-white" value={objectDescription} onChange={e=>setObjectDescription(e.target.value)} placeholder="Persona, coche…" maxLength={500}/></label>
      <label>Modelo visual local <input className="bg-black text-white" value={objectModel} onChange={e=>setObjectModel(e.target.value)}/></label>
      <button disabled={objectBusy || !objectDescription.trim()} onClick={()=>void runObjectSelection()}>{objectBusy?'Analizando…':'Seleccionar con IA'}</button>
      {objectBusy && <button onClick={()=>objectAbort.current?.abort()}>Cancelar análisis</button>}
      <span>Contorno aproximado; requiere modelo visual instalado en Ollama.</span>
    </div>}
    {validPending && <div className="flex flex-wrap items-center gap-2 p-2 text-xs bg-black/70 text-white" >
      <img src={validPending.preview} alt="Blanco: píxeles seleccionados" className="w-24 h-16 object-contain" />
      <span>Blanco: selección</span>
      <label>Radio <input type="number" min={1} max={20} value={selectionRadius} onChange={e=>setSelectionRadius(Math.max(1,Math.min(20,Math.round(Number(e.target.value)||1))))} className="w-12 bg-black" /></label>
      <button disabled={applying} onClick={()=>refineSelection('expand')}>Expandir</button>
      <button disabled={applying} onClick={()=>refineSelection('contract')}>Contraer</button>
      <button disabled={applying} onClick={()=>{const selection=invertPixelSelection(validPending.selection);setPending({...validPending,selection,preview:selectionPreview(selection)});}}>Invertir</button>
      <button disabled={applying} onClick={()=>void commitSelection(true)}>Conservar</button>
      <button disabled={applying} onClick={()=>void commitSelection(false)}>Ocultar</button>
      <button disabled={applying} onClick={()=>void copySelectionToLayer()}>Nueva capa</button>
      <button disabled={applying} onClick={()=>void copyPixels(false)}>Copiar píxeles</button>
      <button disabled={applying} onClick={()=>void copyPixels(true)}>Cortar píxeles</button>
      <button disabled={applying} onClick={()=>setPending(null)}>Cancelar</button>
    </div>}
    {eraseError && <div role="alert" className="text-red-400 text-xs">{eraseError}</div>}
    <Stage
      ref={stageRef as any}
      width={project.width}
      height={project.height}
      onMouseDown={startStroke}
      onMouseMove={moveStroke}
      onMouseUp={endStroke}
      onMouseLeave={endStroke}
      onClick={handleStageClick}
      onTap={handleStageClick}
      className="shadow-2xl rounded-sm overflow-hidden"
    >
      {/* Background layer */}
      <Layer>
        <Rect
          name="canvas-background"
          x={0}
          y={0}
          width={project.width}
          height={project.height}
          fill={project.backgroundColor || '#0F0F14'}
        />
      </Layer>

      {/* Main Elements layer */}
      <Layer listening={selecting}>
        {project.elements.map((el) => (
          <ElementRenderer
            key={el.id}
            element={el}
            isSelected={selectedIds.includes(el.id)}
            onSelect={(e) => {
              e.cancelBubble = true;
              if (e.evt.shiftKey) useEditorStore.getState().toggleSelectId(el.id); else setSelectedId(el.id);
            }}
            onChange={(updates: Partial<CanvasElement>) => updateElement(el.id, updates)}
          />
        ))}

        {preview.length > 0 && <Line name="brush-preview" points={preview} stroke={activeTool === 'mask-reveal' || activeTool === 'restore-brush' ? '#A3E635' : activeTool === 'mask-hide' || activeTool === 'eraser' ? '#A78BFA' : foregroundColor} strokeWidth={brushSize} opacity={brushOpacity} lineCap="round" lineJoin="round" listening={false} />}
        {/* Dynamic Transformer Gizmo */}
        <Transformer
          ref={trRef}
          boundBoxFunc={(oldBox, newBox) => {
            // Disallow negative scaling / flip bounds
            if (newBox.width < 10 || newBox.height < 10) {
              return oldBox;
            }
            return newBox;
          }}
          anchorSize={9}
          anchorCornerRadius={2}
          anchorStroke="#8B5CF6"
          anchorFill="#FFFFFF"
          borderStroke="#8B5CF6"
          borderDash={[4, 4]}
          rotateAnchorOffset={24}
        />
      </Layer>
      <Layer listening={false} name="selection-overlay">
        {vectorStart.current && vectorEnd && <Rect {...regionBounds([vectorStart.current,vectorEnd])} stroke={foregroundColor} dash={[5,3]} />}
        {penPoints.length>0 && <Line points={penPoints.flatMap(p=>[p.x,p.y])} stroke={foregroundColor} strokeWidth={2} />}
        {penPoints.map((p,i)=><Rect key={i} x={p.x-3} y={p.y-3} width={6} height={6} fill="#A78BFA" />)}
        {overlay && validPending && !validPending.el.rotation && !validPending.el.flipX && !validPending.el.flipY && <KonvaImage image={overlay} x={validPending.el.x} y={validPending.el.y} width={validPending.el.width} height={validPending.el.height} listening={false} />}

        {selectedIds.length > 1 && project.elements.filter(el => selectedIds.includes(el.id) && el.visible).map(el => <Rect key={el.id} x={el.x} y={el.y} width={el.width} height={el.height} rotation={el.rotation} stroke="#A78BFA" strokeWidth={1} dash={[5,3]} />)}
        {regionPreview.length > 1 && (() => { const b = regionBounds(regionPreview); const style = { stroke: '#A78BFA', strokeWidth: 1, dash: [5,3], fill: 'rgba(139,92,246,0.12)' }; return regionKind === 'ellipse' ? <Ellipse x={b.x+b.width/2} y={b.y+b.height/2} radiusX={b.width/2} radiusY={b.height/2} {...style}/> : regionKind === 'lasso' ? <Line points={regionPreview.flatMap(p => [p.x,p.y])} closed {...style}/> : <Rect {...b} {...style}/>; })()}
      </Layer>
    </Stage>
    </>
  );
};

