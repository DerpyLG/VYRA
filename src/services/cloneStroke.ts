import type { ImageElement } from '../types/editor';
import { imagePoint } from './rasterErase';

export function blendClone(dst: Uint8ClampedArray, src: Uint8ClampedArray, i: number, j: number, weight: number) {
  const a = dst[i+3]*(1-weight), b = src[j+3]*weight;
  for(let c=0;c<3;c++) dst[i+c] = a+b ? (dst[i+c]*a+src[j+c]*b)/(a+b) : 0;
  dst[i+3] = a+b;
}
export async function cloneStroke(el: ImageElement, points: number[], origin: {x:number;y:number}, size:number, opacity:number, hardness:number, flow:number, mode: 'clone' | 'heal' | 'blur-tool' | 'sharpen-tool' = 'clone') {
  if(el.cropRect) throw new Error('Desactiva el recorte antes de clonar.');
  const im = new Image(); im.crossOrigin='anonymous'; im.src=el.src; await im.decode();
  const w=im.naturalWidth,h=im.naturalHeight;
  if(!w || !h || w*h>16_000_000) throw new Error('Imagen demasiado grande para clonar.');
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'); if(!ctx) throw new Error('Lienzo no disponible.');
  ctx.drawImage(im,0,0); const out=ctx.getImageData(0,0,w,h), src=new Uint8ClampedArray(out.data);
  const first=imagePoint(el,points[0],points[1]);
  const dx=Math.round((origin.x-first.x)*w),dy=Math.round((origin.y-first.y)*h);
  const rx=Math.max(.5,size*w/el.width/2),ry=Math.max(.5,size*h/el.height/2);
  const weights=new Float32Array(w*h);
  const stamp=(x:number,y:number)=>{
    const p=imagePoint(el,x,y),cx=p.x*w,cy=p.y*h;
    for(let yy=Math.max(0,Math.floor(cy-ry));yy<Math.min(h,Math.ceil(cy+ry));yy++) for(let xx=Math.max(0,Math.floor(cx-rx));xx<Math.min(w,Math.ceil(cx+rx));xx++) {
      const d=Math.hypot((xx+.5-cx)/rx,(yy+.5-cy)/ry),sx=xx+dx,sy=yy+dy;
      if(d>1||((mode==='clone'||mode==='heal') && (sx<0||sx>=w||sy<0||sy>=h))) continue;
      const k=yy*w+xx, weight=opacity*flow*(d<=hardness?1:(1-d)/Math.max(.001,1-hardness));
      weights[k]=Math.max(weights[k],weight);
    }
  };
  stamp(points[0],points[1]);
  for(let i=2;i<points.length;i+=2){const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,size/6)));for(let j=1;j<=n;j++)stamp(x+dx*j/n,y+dy*j/n);}
  for(let k=0;k<weights.length;k++) if(weights[k]) {
    if(mode==='clone') blendClone(out.data,src,k*4,(k+dy*w+dx)*4,weights[k]);
    else if(mode==='heal') healPixel(out.data,src,w,h,k,k+dy*w+dx,weights[k]);
    else retouchPixel(out.data,src,w,h,k,weights[k],mode==='sharpen-tool');
  }
  ctx.putImageData(out,0,0); return canvas.toDataURL('image/png');
}

// Alpha-weighted neighbourhood avoids dark fringes around transparent pixels.
export function retouchPixel(dst: Uint8ClampedArray, src: Uint8ClampedArray, w:number,h:number,k:number,weight:number,sharpen:boolean) {
  const x=k%w,y=Math.floor(k/w),i=k*4;
  if(!src[i+3]) return;
  let total=0; const sum=[0,0,0];
  for(let yy=Math.max(0,y-2);yy<=Math.min(h-1,y+2);yy++) for(let xx=Math.max(0,x-2);xx<=Math.min(w-1,x+2);xx++) {
    const j=(yy*w+xx)*4,a=src[j+3]; total+=a;
    for(let c=0;c<3;c++) sum[c]+=src[j+c]*a;
  }
  if(!total) return;
  for(let c=0;c<3;c++) dst[i+c]=src[i+c]+weight*(sharpen?1:-1)*(src[i+c]-sum[c]/total);
}

// Transfer source detail while retaining the destination's local colour and alpha.
export function healPixel(dst: Uint8ClampedArray, src: Uint8ClampedArray, w:number,h:number,k:number,j:number,weight:number) {
  if(k<0||j<0||k>=w*h||j>=w*h||!src[k*4+3]||!src[j*4+3]) return;
  const mean=(index:number)=>{
    const x=index%w,y=Math.floor(index/w), sum=[0,0,0]; let total=0;
    for(let yy=Math.max(0,y-3);yy<=Math.min(h-1,y+3);yy++) for(let xx=Math.max(0,x-3);xx<=Math.min(w-1,x+3);xx++) {
      const i=(yy*w+xx)*4,a=src[i+3]; total+=a;
      for(let c=0;c<3;c++) sum[c]+=src[i+c]*a;
    }
    return sum.map(v=>v/total);
  };
  const a=mean(k),b=mean(j),i=k*4;
  for(let c=0;c<3;c++) {
    const corrected=Math.max(0,Math.min(255,src[j*4+c]+a[c]-b[c]));
    dst[i+c]=src[i+c]+(corrected-src[i+c])*weight;
  }
}
