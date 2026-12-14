import { describe, it, expect } from 'vitest';
import { healPixel } from '../src/services/cloneStroke';
describe('healPixel',()=>{
  it('retains destination colour for uniform source and destination',()=>{
    const src=new Uint8ClampedArray(20*4); for(let i=0;i<20;i++) src.set([i<10?40:180,80,90,255],i*4);
    const dst=src.slice(); healPixel(dst,src,20,1,15,4,1); expect([...dst.slice(60,64)]).toEqual([180,80,90,255]);
  });
  it('does not modify transparent destination',()=>{
    const src=new Uint8ClampedArray([10,20,30,0,100,100,100,255]); const dst=src.slice(); healPixel(dst,src,2,1,0,1,1); expect(dst).toEqual(src);
  });
});
