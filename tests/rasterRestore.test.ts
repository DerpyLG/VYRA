import { describe, it, expect } from 'vitest';
import { restorePixels } from '../src/services/rasterErase';
describe('restorePixels', () => {
  it('restores erased pixels without touching opaque pixels', () => {
    const current = new Uint8ClampedArray([0,0,0,0, 9,8,7,255]);
    restorePixels(current,new Uint8ClampedArray([10,20,30,255, 1,2,3,255]),new Uint8ClampedArray([0,0,0,255,0,0,0,255]));
    expect([...current]).toEqual([10,20,30,255,9,8,7,255]);
  });
  it('respects brush weight and original alpha', () => {
    const current = new Uint8ClampedArray([0,0,0,0]);
    restorePixels(current,new Uint8ClampedArray([10,20,30,128]),new Uint8ClampedArray([0,0,0,128]));
    expect([...current]).toEqual([10,20,30,64]);
  });
});
