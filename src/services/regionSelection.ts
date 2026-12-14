export type Point = { x: number; y: number };
export type Bounds = Point & { width: number; height: number };
export function regionBounds(points: Point[]): Bounds {
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
// Layer selection uses the centre of each rendered bounding box, not pixel masks.
export function containsPoint(kind: 'rect' | 'ellipse' | 'lasso', b: Bounds, points: Point[], p: Point): boolean {
  if (b.width <= 0 || b.height <= 0) return false;
  if (kind === 'rect') return p.x >= b.x && p.x <= b.x+b.width && p.y >= b.y && p.y <= b.y+b.height;
  if (kind === 'ellipse') return ((p.x-b.x-b.width/2)/(b.width/2))**2 + ((p.y-b.y-b.height/2)/(b.height/2))**2 <= 1;
  let inside = false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const a=points[i], c=points[j];
    if ((a.y>p.y)!==(c.y>p.y) && p.x < (c.x-a.x)*(p.y-a.y)/(c.y-a.y)+a.x) inside=!inside;
  }
  return inside;
}
