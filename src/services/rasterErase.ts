import type { ImageElement } from '../types/editor';

// Convert document coordinates to the untransformed image's normalized coordinates.
export function imagePoint(el: ImageElement, x: number, y: number) {
  const angle = -el.rotation * Math.PI / 180;
  const dx = x - el.x - (el.flipX ? el.width : 0);
  const dy = y - el.y - (el.flipY ? el.height : 0);
  return { x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / el.width * (el.flipX ? -1 : 1), y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / el.height * (el.flipY ? -1 : 1) };
}

export async function eraseStroke(el: ImageElement, points: number[], size: number, opacity: number, hardness: number, flow: number, restore = false): Promise<string> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = el.src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  if (!canvas.width || !canvas.height || canvas.width * canvas.height > (restore ? 16_000_000 : 64_000_000)) throw new Error('Imagen demasiado grande para el borrador');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se puede editar la imagen');
  ctx.drawImage(image, 0, 0);
  ctx.scale(canvas.width / el.width, canvas.height / el.height);
  ctx.globalCompositeOperation = 'destination-out';
  const mask = restore ? document.createElement('canvas') : canvas;
  if (restore) { mask.width = canvas.width; mask.height = canvas.height; }
  const brush = restore ? mask.getContext('2d')! : ctx;
  if (restore) brush.scale(canvas.width / el.width, canvas.height / el.height);
  const radius = size / 2;
  const stamp = (x: number, y: number) => {
    const p = imagePoint(el, x, y); const px = p.x * el.width, py = p.y * el.height;
    const gradient = brush.createRadialGradient(px, py, radius * Math.min(hardness, .999), px, py, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${opacity * flow})`); gradient.addColorStop(1, 'rgba(0,0,0,0)');
    brush.fillStyle = gradient; brush.fillRect(px-radius, py-radius, size, size);
  };
  stamp(points[0], points[1]);
  for (let i=2;i<points.length;i+=2) {
    const dx=points[i]-points[i-2], dy=points[i+1]-points[i-1];
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,radius/3)));
    for(let j=1;j<=n;j++) stamp(points[i-2]+dx*j/n,points[i-1]+dy*j/n);
  }
  if (restore) {
    if (!el.originalSrc) throw new Error('No hay imagen original disponible.');
    const original = new Image(); original.crossOrigin = 'anonymous'; original.src = el.originalSrc; await original.decode();
    if (original.naturalWidth !== canvas.width || original.naturalHeight !== canvas.height) throw new Error('La imagen original tiene dimensiones diferentes.');
    ctx.resetTransform(); ctx.globalCompositeOperation = 'source-over';
    const current = ctx.getImageData(0,0,canvas.width,canvas.height);
    const source = mask.getContext('2d')!;
    const weights = source.getImageData(0,0,canvas.width,canvas.height);
    source.resetTransform(); source.clearRect(0,0,canvas.width,canvas.height); source.drawImage(original,0,0);
    const pixels = source.getImageData(0,0,canvas.width,canvas.height);
    restorePixels(current.data, pixels.data, weights.data);
    ctx.putImageData(current,0,0);
  }
  return canvas.toDataURL('image/png');
}

// Restore only missing alpha, preserving existing opaque pixels and original transparency.
export function restorePixels(current: Uint8ClampedArray, original: Uint8ClampedArray, weights: Uint8ClampedArray) {
  for (let i=0;i<current.length;i+=4) {
    const a=current[i+3], delta=Math.max(0,original[i+3]-a)*weights[i+3]/255;
    if (!delta) continue;
    for(let c=0;c<3;c++) current[i+c]=(current[i+c]*a+original[i+c]*delta)/(a+delta);
    current[i+3]=a+delta;
  }
}
