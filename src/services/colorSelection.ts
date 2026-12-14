import type { ImageElement } from '../types/editor';
import { imagePoint } from './rasterErase';

// RGB Euclidean distance, ignoring already transparent pixels.
export function matchingPixels(data: Uint8ClampedArray, seed: number, tolerance: number): Uint8Array {
  const mask = new Uint8Array(data.length / 4);
  if (!Number.isInteger(seed) || seed < 0 || seed >= mask.length || !data[seed*4+3]) return mask;
  const r=data[seed*4], g=data[seed*4+1], b=data[seed*4+2];
  const limit=Math.max(0, Math.min(442,tolerance)) ** 2;
  for(let i=0;i<mask.length;i++) {
    const j=i*4;
    if(data[j+3] && (data[j]-r)**2+(data[j+1]-g)**2+(data[j+2]-b)**2 <= limit) mask[i]=1;
  }
  return mask;
}
// Four-connected flood fill; each pixel is queued at most once.
export function contiguousPixels(data: Uint8ClampedArray, width: number, seed: number, tolerance: number): Uint8Array {
  const eligible = matchingPixels(data, seed, tolerance);
  const result = new Uint8Array(eligible.length);
  if (!Number.isInteger(width) || width <= 0 || eligible.length % width || !eligible[seed]) return result;
  const queue = new Uint32Array(eligible.length);
  let head = 0, tail = 0;
  const add = (i: number) => {
    if (i >= 0 && i < eligible.length && eligible[i] && !result[i]) {
      result[i] = 1; queue[tail++] = i;
    }
  };
  add(seed);
  while (head < tail) {
    const i = queue[head++];
    if (i % width > 0) add(i - 1);
    if (i % width < width - 1) add(i + 1);
    add(i - width); add(i + width);
  }
  return result;
}
export async function removeMatchingColor(el: ImageElement, x: number, y: number, tolerance: number, contiguous = false): Promise<{src:string; count:number}> {
  const image=new Image(); image.crossOrigin='anonymous'; image.src=el.src; await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w || !h || w*h>16_000_000) throw new Error('La selección por color admite hasta 16 megapíxeles.');
  const p=imagePoint(el,x,y), px=Math.floor(p.x*w), py=Math.floor(p.y*h);
  if(px<0 || py<0 || px>=w || py>=h) throw new Error('Pulsa dentro de la imagen seleccionada.');
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('No se puede procesar la imagen.');
  ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,w,h);
  const mask=contiguous ? contiguousPixels(pixels.data,w,py*w+px,tolerance) : matchingPixels(pixels.data,py*w+px,tolerance); let count=0;
  for(let i=0;i<mask.length;i++) if(mask[i]) { pixels.data[i*4+3]=0; count++; }
  if(!count) return {src:el.src,count};
  ctx.putImageData(pixels,0,0); return {src:canvas.toDataURL('image/png'),count};
}

// Convert a color match into visibility, intersecting with any existing mask.
export function selectionVisibility(selection: Uint8Array, existing: Uint8ClampedArray, keep: boolean) {
  if (existing.length !== selection.length * 4) throw new Error('Dimensiones de máscara incompatibles.');
  for (let i=0;i<selection.length;i++) {
    const j=i*4;
    existing[j]=existing[j+1]=existing[j+2]=255;
    if (Boolean(selection[i]) !== keep) existing[j+3]=0;
  }
  return existing;
}
export async function colorToLayerMask(el: ImageElement, x:number, y:number, tolerance:number, contiguous:boolean, keep:boolean) {
  if (el.cropRect) throw new Error('Desactiva el recorte antes de seleccionar por color.');
  const image=new Image(); image.crossOrigin='anonymous'; image.src=el.src; await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  if (!w || !h || w*h>16_000_000) throw new Error('Límite de 16 megapíxeles.');
  const p=imagePoint(el,x,y), px=Math.floor(p.x*w), py=Math.floor(p.y*h);
  if(px<0 || py<0 || px>=w || py>=h) throw new Error('Pulsa dentro de la imagen.');
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('Canvas no disponible.');
  ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,w,h);
  const seed=py*w+px;
  if(!pixels.data[seed*4+3]) throw new Error('Selecciona un píxel no transparente.');
  const selection=contiguous ? contiguousPixels(pixels.data,w,seed,tolerance) : matchingPixels(pixels.data,seed,tolerance);
  ctx.clearRect(0,0,w,h);
  if(el.maskDataUrl) { const mask=new Image(); mask.src=el.maskDataUrl; await mask.decode(); ctx.drawImage(mask,0,0,w,h); }
  else { ctx.fillStyle='white'; ctx.fillRect(0,0,w,h); }
  const output=ctx.getImageData(0,0,w,h);
  selectionVisibility(selection,output.data,keep);
  ctx.putImageData(output,0,0); return canvas.toDataURL('image/png');
}

export interface PixelSelection { width:number; height:number; pixels:Uint8Array }
export function invertPixelSelection(s:PixelSelection):PixelSelection {
  return {...s,pixels:s.pixels.map(v=>v?0:1)};
}
export async function previewColorSelection(el:ImageElement,x:number,y:number,tolerance:number,contiguous:boolean):Promise<PixelSelection> {
  if(el.cropRect) throw new Error('Desactiva el recorte antes de seleccionar.');
  const image=new Image(); image.crossOrigin='anonymous'; image.src=el.src; await image.decode();
  const width=image.naturalWidth,height=image.naturalHeight;
  if(!width || !height || width*height>16_000_000) throw new Error('Límite de 16 megapíxeles.');
  const p=imagePoint(el,x,y), px=Math.floor(p.x*width),py=Math.floor(p.y*height);
  if(px<0||py<0||px>=width||py>=height) throw new Error('Pulsa dentro de la imagen.');
  const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d')!; ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,width,height).data, seed=py*width+px;
  if(!data[seed*4+3]) throw new Error('Selecciona un píxel no transparente.');
  return {width,height,pixels:contiguous?contiguousPixels(data,width,seed,tolerance):matchingPixels(data,seed,tolerance)};
}
export function selectionPreview(s:PixelSelection):string {
  const canvas=document.createElement('canvas'); canvas.width=s.width; canvas.height=s.height;
  const ctx=canvas.getContext('2d')!, data=ctx.createImageData(s.width,s.height);
  for(let i=0;i<s.pixels.length;i++){ const j=i*4; data.data[j]=data.data[j+1]=data.data[j+2]=s.pixels[i]?255:0; data.data[j+3]=255; }
  ctx.putImageData(data,0,0); return canvas.toDataURL('image/png');
}
export async function applyPixelSelection(el:ImageElement,s:PixelSelection,keep:boolean):Promise<string> {
  const canvas=document.createElement('canvas'); canvas.width=s.width; canvas.height=s.height;
  const ctx=canvas.getContext('2d')!;
  if(el.maskDataUrl){const mask=new Image(); mask.src=el.maskDataUrl; await mask.decode(); ctx.drawImage(mask,0,0,s.width,s.height);}
  else {ctx.fillStyle='white';ctx.fillRect(0,0,s.width,s.height);}
  const data=ctx.getImageData(0,0,s.width,s.height); selectionVisibility(s.pixels,data.data,keep); ctx.putImageData(data,0,0); return canvas.toDataURL('image/png');
}
