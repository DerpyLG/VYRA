import { describe,it,expect } from 'vitest';
import { refineAlpha } from '../src/services/maskRefinement';
describe('mask refinement',()=>{
 it('expands visibility',()=>expect([...refineAlpha(new Uint8ClampedArray([0,255,0]),3,1,1,'expand')]).toEqual([255,255,255]));
 it('contracts visibility',()=>expect([...refineAlpha(new Uint8ClampedArray([255,0,255]),3,1,1,'contract')]).toEqual([0,0,0]));
 it('feathers edges',()=>expect([...refineAlpha(new Uint8ClampedArray([0,255,0]),3,1,1,'feather')]).toEqual([85,85,85]));
});
