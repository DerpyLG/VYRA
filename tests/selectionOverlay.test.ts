import { describe, it, expect } from 'vitest';
import { boundaryShade, boundaryPixels } from '../src/services/selectionOverlay';
describe('marching ants',()=>{
  it('alternates every boundary pixel between black and white',()=>{
    for(let x=0;x<16;x++) for(let y=0;y<16;y++) expect(boundaryShade(x,y,0)+boundaryShade(x,y,1)).toBe(255);
  });
  it('keeps four-pixel diagonal stripes',()=>{
    expect(Array.from({length:8},(_,x)=>boundaryShade(x,0,0))).toEqual([0,0,0,0,255,255,255,255]);
  });
  it('preserves interior pixels',()=>{
    expect(Array.from(boundaryPixels({width:3,height:3,pixels:new Uint8Array(9).fill(255)}))).toEqual([1,1,1,1,0,1,1,1,1]);
  });
});
