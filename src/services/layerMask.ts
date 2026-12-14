import { refineAlpha, type MaskRefinement } from "./maskRefinement";
import type { ImageElement } from '../types/editor';
import { imagePoint } from './rasterErase';
// A mask is a PNG whose alpha represents visibility (white/opaque = visible).
export function maskAlpha(r: number, g: number, b: number, a: number): number {
  return Math.round((0.2126*r + 0.7152*g + 0.0722*b)*a/255);
}
export function invertAlpha(data: Uint8ClampedArray) {
  for (let i=0;i<data.length;i+=4) { data[i]=255; data[i+1]=255; data[i+2]=255; data[i+3]=255-data[i+3]; }
}
function canvasFor(w: number,h: number) {
  if (!w || !h || w*h>16_000_000) throw new Error('Máscara: límite de 16 megapíxeles.');
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'); if (!ctx) throw new Error('Canvas no disponible');
  return {canvas,ctx};
}
async function load(src: string) { const image=new Image(); image.src=src; await image.decode(); return image; }
export async function importLayerMask(file: File) {
  const url=URL.createObjectURL(file);
  try {
    const image=await load(url); const {canvas,ctx}=canvasFor(image.naturalWidth,image.naturalHeight);
    ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    for(let i=0;i<pixels.data.length;i+=4) { const d=pixels.data; d[i+3]=maskAlpha(d[i],d[i+1],d[i+2],d[i+3]); d[i]=d[i+1]=d[i+2]=255; }
    ctx.putImageData(pixels,0,0); return canvas.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
export async function invertLayerMask(src: string) {
  const image=await load(src); const {canvas,ctx}=canvasFor(image.naturalWidth,image.naturalHeight);
  ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  invertAlpha(pixels.data); ctx.putImageData(pixels,0,0); return canvas.toDataURL('image/png');
}
export function compositeLayerMask(image: HTMLImageElement, mask: HTMLImageElement) {
  const {canvas,ctx}=canvasFor(image.naturalWidth,image.naturalHeight);
  ctx.drawImage(image,0,0); ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(mask,0,0,canvas.width,canvas.height); return canvas;
}

export async function paintLayerMask(el: ImageElement, points: number[], size: number, opacity: number, hardness: number, flow: number, reveal: boolean) {
  if (el.cropRect) throw new Error('Desactiva el recorte antes de pintar la máscara.');
  const image = await load(el.src);
  const {canvas,ctx} = canvasFor(image.naturalWidth,image.naturalHeight);
  if (el.maskDataUrl) ctx.drawImage(await load(el.maskDataUrl),0,0,canvas.width,canvas.height);
  else { ctx.fillStyle='white'; ctx.fillRect(0,0,canvas.width,canvas.height); }
  ctx.scale(canvas.width/el.width,canvas.height/el.height);
  ctx.globalCompositeOperation = reveal ? 'source-over' : 'destination-out';
  const r=size/2;
  const stamp=(x:number,y:number)=>{
    const p=imagePoint(el,x,y), px=p.x*el.width, py=p.y*el.height;
    const g=ctx.createRadialGradient(px,py,r*Math.min(hardness,.999),px,py,r);
    g.addColorStop(0,`rgba(255,255,255,${opacity*flow})`); g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g; ctx.fillRect(px-r,py-r,size,size);
  };
  stamp(points[0],points[1]);
  for(let i=2;i<points.length;i+=2){
    const dx=points[i]-points[i-2],dy=points[i+1]-points[i-1];
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,r/3)));
    for(let j=1;j<=n;j++) stamp(points[i-2]+dx*j/n,points[i-1]+dy*j/n);
  }
  return canvas.toDataURL('image/png');
}

export async function refineLayerMask(src: string, radius: number, mode: MaskRefinement) {
  const image=await load(src); const {canvas,ctx}=canvasFor(image.naturalWidth,image.naturalHeight);
  ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  const alpha=new Uint8ClampedArray(canvas.width*canvas.height);
  for(let i=0;i<alpha.length;i++) alpha[i]=pixels.data[i*4+3];
  const refined=refineAlpha(alpha,canvas.width,canvas.height,radius,mode);
  for(let i=0;i<alpha.length;i++){pixels.data.fill(255,i*4,i*4+3);pixels.data[i*4+3]=refined[i];}
  ctx.putImageData(pixels,0,0);return canvas.toDataURL('image/png');
}
