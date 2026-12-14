import type { ImageElement } from '../types/editor';
import type { PixelSelection } from './colorSelection';

export function retainSelectedPixels(data: Uint8ClampedArray, pixels: Uint8Array): boolean {
  if(data.length!==pixels.length*4) throw new Error('Dimensiones de selección incorrectas.');
  let visible=false;
  for(let i=0;i<pixels.length;i++) {
    if(!pixels[i]) data.fill(0,i*4,i*4+4);
    else if(data[i*4+3]) visible=true;
  }
  return visible;
}
export async function layerFromSelection(el: ImageElement, s: PixelSelection): Promise<ImageElement> {
  if(el.cropRect || el.locked || !el.visible) throw new Error('Selecciona una imagen visible, desbloqueada y sin recorte.');
  const image=new Image();image.crossOrigin='anonymous';image.src=el.src;await image.decode();
  const {width,height}=s;
  if(width!==image.naturalWidth || height!==image.naturalHeight || width*height>16_000_000 || width*height!==s.pixels.length) throw new Error('Dimensiones de selección incorrectas o límite de 16 megapíxeles.');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas no disponible.');
  ctx.drawImage(image,0,0);
  if(el.maskDataUrl && !el.maskDisabled){
    const mask=new Image();mask.src=el.maskDataUrl;await mask.decode();
    ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,width,height);ctx.globalCompositeOperation='source-over';
  }
  const data=ctx.getImageData(0,0,width,height);
  if(!retainSelectedPixels(data.data,s.pixels))throw new Error('La selección no contiene píxeles visibles.');
  ctx.putImageData(data,0,0);const src=canvas.toDataURL('image/png');
  return {...el,id:crypto.randomUUID(),name:`${el.name} · Selección`,src,originalSrc:src,naturalWidth:width,naturalHeight:height,maskDataUrl:undefined,maskDisabled:undefined,groupId:undefined,groupName:undefined,locked:false};
}
