import type { ImageElement } from '../types/editor';

// Four-connected RGBA fill; mark on enqueue to bound queue memory.
export function fillPixels(data: Uint8ClampedArray, width: number, seed: number, color: number[], tolerance: number) {
  const n = data.length / 4;
  if (!Number.isInteger(width) || width < 1 || n % width || !Number.isInteger(seed) || seed < 0 || seed >= n) return;
  const target = Array.from(data.slice(seed*4,seed*4+4));
  const seen = new Uint8Array(n), queue = new Uint32Array(n);
  let head=0, tail=0;
  const limit = Math.max(0,tolerance)**2;
  const add = (i:number) => {
    if(i<0 || i>=n || seen[i]) return;
    seen[i]=1;
    const j=i*4;
    if ((data[j]-target[0])**2+(data[j+1]-target[1])**2+(data[j+2]-target[2])**2+(data[j+3]-target[3])**2 > limit) return;
    queue[tail++]=i;
  };
  add(seed);
  while(head<tail) {
    const i=queue[head++]; data.set(color,i*4);
    if(i%width) add(i-1);
    if(i%width<width-1) add(i+1);
    add(i-width); add(i+width);
  }
}
export async function fillImageRegion(el:ImageElement,x:number,y:number,hex:string,tolerance:number) {
  if(!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Color inválido');
  const image=new Image(); image.crossOrigin='anonymous'; image.src=el.src; await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w || !h || w*h>16_000_000) throw new Error('El relleno admite hasta 16 megapíxeles.');
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('No se puede procesar la imagen.');
  ctx.drawImage(image,0,0); const pixels=ctx.getImageData(0,0,w,h);
  fillPixels(pixels.data,w,Math.floor(y*h)*w+Math.floor(x*w),[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).concat(255),tolerance);
  ctx.putImageData(pixels,0,0); return canvas.toDataURL('image/png');
}
