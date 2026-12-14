import { describe, it, expect } from 'vitest';
import { matchingPixels, contiguousPixels } from '../src/services/colorSelection';
describe('matchingPixels', () => {
  const pixels = new Uint8ClampedArray([255,255,255,255, 250,250,250,255, 0,0,0,255, 255,255,255,0]);
  it('matches similar colors but preserves dark and transparent pixels', () => expect([...matchingPixels(pixels,0,10)]).toEqual([1,1,0,0]));
  it('supports exact matching', () => expect([...matchingPixels(pixels,0,0)]).toEqual([1,0,0,0]));
  it('ignores invalid and transparent seeds', () => { expect([...matchingPixels(pixels,-1,10)]).toEqual([0,0,0,0]); expect([...matchingPixels(pixels,3,10)]).toEqual([0,0,0,0]); });
});

describe('contiguousPixels', () => {
  const rgba = (values: number[]) => new Uint8ClampedArray(values.flatMap(v => [v,v,v,255]));
  it('preserves disconnected matching regions', () => expect([...contiguousPixels(rgba([255,0,255,255,0,255]),3,0,0)]).toEqual([1,0,0,1,0,0]));
  it('does not wrap rows or connect diagonals', () => expect([...contiguousPixels(rgba([0,255,255,0]),2,1,0)]).toEqual([0,1,0,0]));
  it('handles invalid seeds', () => expect([...contiguousPixels(rgba([255,255]),2,-1,0)]).toEqual([0,0]));
});
