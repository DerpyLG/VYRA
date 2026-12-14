import type { ImageElement } from '../types/editor';
import type { PixelSelection } from './colorSelection';
import { imagePoint } from './rasterErase';
import { containsPoint, regionBounds, Point } from './regionSelection';
export function regionPixels(width:number,height:number,kind:'rect'|'ellipse'|'lasso',points:Point[]):PixelSelection {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16_000_000) throw new Error('Límite de 16 megapíxeles.');
  const pixels=new Uint8Array(width*height), b=regionBounds(points);
  for(let y=Math.max(0,Math.floor(b.y));y<Math.min(height,Math.ceil(b.y+b.height));y++)
    for(let x=Math.max(0,Math.floor(b.x));x<Math.min(width,Math.ceil(b.x+b.width));x++)
      if(containsPoint(kind,b,points,{x:x+.5,y:y+.5})) pixels[y*width+x]=1;
  return {width,height,pixels};
}
export function combineRegions(a:PixelSelection,b:PixelSelection,subtract:boolean):PixelSelection {
  if(a.width!==b.width||a.height!==b.height) throw new Error('Dimensiones incompatibles.');
  return {...a,pixels:a.pixels.map((v,i)=>subtract?(v&&!b.pixels[i]?1:0):(v||b.pixels[i]?1:0))};
}
export async function imageRegion(el:ImageElement,kind:'rect'|'ellipse'|'lasso',points:Point[]):Promise<PixelSelection>{
  if(el.cropRect||el.rotation||el.flipX||el.flipY) throw new Error('La selección geométrica requiere una imagen sin recorte, giro ni volteo.');
  const image=new Image(); image.crossOrigin='anonymous'; image.src=el.src; await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  return regionPixels(w,h,kind,points.map(p=>{const q=imagePoint(el,p.x,p.y);return {x:q.x*w,y:q.y*h};}));
}
