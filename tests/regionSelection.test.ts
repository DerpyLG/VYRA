import { describe, it, expect } from 'vitest';
import { containsPoint, regionBounds } from '../src/services/regionSelection';
describe('layer region selection', () => {
  const points = [{x:10,y:10},{x:0,y:0}];
  const bounds = regionBounds(points);
  it('normalizes reverse drag', () => expect(bounds).toEqual({x:0,y:0,width:10,height:10}));
  it('distinguishes rectangle and ellipse corners', () => {
    expect(containsPoint('rect',bounds,points,{x:0,y:0})).toBe(true);
    expect(containsPoint('ellipse',bounds,points,{x:0,y:0})).toBe(false);
    expect(containsPoint('ellipse',bounds,points,{x:5,y:5})).toBe(true);
  });
  it('selects inside a polygon only', () => {
    const triangle=[{x:0,y:0},{x:10,y:0},{x:0,y:10}];
    expect(containsPoint('lasso',bounds,triangle,{x:2,y:2})).toBe(true);
    expect(containsPoint('lasso',bounds,triangle,{x:8,y:8})).toBe(false);
  });
});
