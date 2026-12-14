import { describe,it,expect } from 'vitest';
import { fillPixels } from '../src/services/bucketFill';
describe('bucket fill',()=>{
 it('fills only connected matching pixels',()=>{
  const p=new Uint8ClampedArray([0,0,0,255,255,255,255,255,0,0,0,255]);
  fillPixels(p,3,0,[255,0,0,255],0);
  expect(Array.from(p)).toEqual([255,0,0,255,255,255,255,255,0,0,0,255]);
 });
 it('fills transparent pixels without crossing opaque boundaries',()=>{
  const p=new Uint8ClampedArray([0,0,0,0,0,0,0,255]);
  fillPixels(p,2,0,[255,0,0,255],0);
  expect(Array.from(p)).toEqual([255,0,0,255,0,0,0,255]);
 });
});
