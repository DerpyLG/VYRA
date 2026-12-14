import type { PixelSelection } from './colorSelection';
// Transparent overlay with alternating boundary pixels and a subtle selected-area tint.
export function boundaryPixels(s: PixelSelection): Uint8Array {
  const {width:w,height:h,pixels:p}=s, out=new Uint8Array(p.length);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=y*w+x;
    if(p[i] && (x===0 || y===0 || x===w-1 || y===h-1 || !p[i-1] || !p[i+1] || !p[i-w] || !p[i+w])) out[i]=1;
  }
  return out;
}
export function boundaryShade(x:number,y:number,phase:number):number {
  return (((x+y+phase*4)>>2)&1) ? 255 : 0;
}
export function selectionOverlay(s:PixelSelection, phase = 0):HTMLCanvasElement {
  const canvas=document.createElement('canvas');canvas.width=s.width;canvas.height=s.height;
  const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(s.width,s.height), edges=boundaryPixels(s);
  for(let i=0;i<s.pixels.length;i++) if(s.pixels[i]) {
    const j=i*4, x=i%s.width,y=Math.floor(i/s.width);
    if(edges[i]) {const v=boundaryShade(x,y,phase);data.data.set([v,v,v,255],j);}
    else data.data.set([167,139,250,45],j);
  }
  ctx.putImageData(data,0,0);return canvas;
}
