import type { ImageElement } from '../types/editor';
import type { PixelSelection } from './colorSelection';
import { regionPixels } from './pixelRegion';
import type { Point } from './regionSelection';

// Vision-generated polygon, not a dedicated segmentation model.
export function parseObjectPolygon(raw: string): Point[] {
  const result = JSON.parse(raw);
  if (!Array.isArray(result.polygon) || result.polygon.length < 3 || result.polygon.length > 128) throw new Error('La IA no devolvió un contorno válido.');
  const points: Point[] = result.polygon.map((p: unknown) => {
    if (!Array.isArray(p) || p.length !== 2 || p.some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1000)) throw new Error('Coordenadas de IA inválidas.');
    return {x:p[0]/1000,y:p[1]/1000};
  });
  return points;
}
export async function selectObject(el: ImageElement, description: string, model: string, baseUrl: string, signal: AbortSignal): Promise<PixelSelection> {
  const url = new URL(baseUrl);
  if (url.protocol !== 'http:' || !['localhost','127.0.0.1','[::1]'].includes(url.hostname) || url.username || url.password) throw new Error('La selección IA requiere Ollama local.');
  if (!description.trim() || !model) throw new Error('Indica el objeto y un modelo visual instalado.');
  if (el.cropRect || el.rotation || el.flipX || el.flipY) throw new Error('Desactiva recorte, giro y volteo antes de seleccionar.');
  const img = new Image(); img.crossOrigin='anonymous'; img.src=el.src; await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;
  if (!w || !h || w*h>16_000_000) throw new Error('Límite de 16 megapíxeles.');
  const canvas=document.createElement('canvas'), scale=Math.min(1,1024/Math.max(w,h));
  canvas.width=Math.max(1,Math.round(w*scale)); canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('Canvas no disponible.');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const response=await fetch(`${url.origin}/api/generate`,{method:'POST',headers:{'Content-Type':'application/json'},signal,redirect:'error',body:JSON.stringify({model,stream:false,format:'json',images:[canvas.toDataURL('image/png').split(',')[1]],prompt:`Locate the object described by the user. Return only JSON {"polygon":[[x,y],...]} tracing its outer silhouette clockwise, 3 to 128 vertices, normalized coordinates 0 to 1000 relative to the entire image, origin top left. If absent return {"polygon":[]}. Object description: ${description.slice(0,500)}`,options:{temperature:0}})});
  if(!response.ok) throw new Error(`Ollama HTTP ${response.status}. Comprueba que el modelo admite imágenes.`);
  const data=await response.json();
  const points=parseObjectPolygon(data.response).map(p=>({x:p.x*w,y:p.y*h}));
  const selection=regionPixels(w,h,'lasso',points);
  if(!selection.pixels.some(Boolean)) throw new Error('La IA devolvió una selección vacía.');
  return selection;
}
