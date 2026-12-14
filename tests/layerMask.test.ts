import { describe, it, expect } from 'vitest';
import { maskAlpha, invertAlpha } from '../src/services/layerMask';
describe('layer mask', () => {
  it('converts luminance and alpha', () => { expect(maskAlpha(255,255,255,128)).toBe(128); expect(maskAlpha(0,0,0,255)).toBe(0); });
  it('inverts alpha without changing dimensions', () => { const d=new Uint8ClampedArray([0,0,0,0,255,255,255,255]); invertAlpha(d); expect([...d]).toEqual([255,255,255,255,255,255,255,0]); });
});
