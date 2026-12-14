import Konva from 'konva';
import { Project, CanvasElement, TextElement, ShapeElement, ImageElement } from '../types/editor';

export interface ExportOptions {
  format: 'png' | 'jpeg' | 'webp' | 'svg';
  scale: number;
  quality?: number; // 0.1 to 1.0
  includeBackground: boolean;
  filename: string;
}

function cleanDataUrl(stage: Konva.Stage, options: Parameters<Konva.Stage['toDataURL']>[0], omitBackground = false): string {
  const nodes = [...stage.find('.selection-overlay'), ...stage.find('Transformer'), ...stage.find('.brush-preview'), ...(omitBackground ? stage.find('.canvas-background') : [])];
  const visibility = nodes.map(node => node.visible());
  try { nodes.forEach(node => node.hide()); return stage.toDataURL(options); }
  finally { nodes.forEach((node,i) => node.visible(visibility[i])); stage.batchDraw(); }
}

export const exportService = {
  captureCanvas(stage: Konva.Stage, scale: number, omitBackground: boolean): HTMLCanvasElement {
    const w=Math.round(stage.width()*scale), h=Math.round(stage.height()*scale);
    if (!Number.isFinite(scale) || w<1 || h<1 || w>16384 || h>16384 || w*h>64000000) throw new Error('Output exceeds safety limit');
    const nodes=[...stage.find('.selection-overlay'),...stage.find('Transformer'),...stage.find('.brush-preview'),...(omitBackground?stage.find('.canvas-background'):[])];
    const visibility=nodes.map(n=>n.visible());
    try { nodes.forEach(n=>n.hide()); return stage.toCanvas({pixelRatio:scale}); } finally { nodes.forEach((n,i)=>n.visible(visibility[i])); stage.batchDraw(); }
  },
  // Export a Konva Stage to file
  async exportStage(
    stage: Konva.Stage, 
    options: ExportOptions, 
    project?: Project
  ): Promise<string> {
    const { format, scale, quality = 0.95, filename } = options;
    const safeFilename = filename.trim().replace(/[<>:\x22/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '') || 'vyra_design';
    const omitBackground = !options.includeBackground || !!project?.transparentBackground;

    // 1. SVG Vector Export
    if (format === 'svg' && project) {
      const svgContent = this.generateSvgXml(project, !omitBackground);
      const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.download = `${safeFilename}.svg`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return url;
    }

    // 2. Raster Export (PNG, JPEG, WebP)
    const mimeType = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';

    const width = Math.round(stage.width() * scale), height = Math.round(stage.height() * scale);
    if (!Number.isFinite(scale) || scale <= 0 || width < 1 || height < 1 || width > 16384 || height > 16384 || width * height > 64000000) throw new Error('Output exceeds the 64 megapixel / 16384 px safety limit.');
    let dataUrl = cleanDataUrl(stage, {
      pixelRatio: scale,
      mimeType: mimeType,
      quality: quality,
    }, omitBackground);
    if (format === 'jpeg' && omitBackground) {
      const img = new Image();
      img.src = cleanDataUrl(stage, { pixelRatio: scale, mimeType: 'image/png' }, true);
      await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height); ctx.drawImage(img, 0, 0);
      dataUrl = canvas.toDataURL(mimeType, quality);
    }
    if (!dataUrl.startsWith(`data:${mimeType};`)) throw new Error('The requested image format is not supported by this runtime.');

    const link = document.createElement('a');
    link.download = `${safeFilename}_${scale}x.${format}`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return dataUrl;
  },

  // Genuine SVG XML Generator
  generateSvgXml(project: Project, includeBackground = !project.transparentBackground): string {
    const { width, height, backgroundColor, elements } = project;
    if (elements.some(el => el.visible && el.type === 'image' && el.maskDataUrl && !el.maskDisabled)) throw new Error('SVG todavía no admite máscaras rasterizadas. Exporta como PNG o WebP.');

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n`;
    if (includeBackground && backgroundColor) {
      svg += `  <rect width="${width}" height="${height}" fill="${backgroundColor}" />\n`;
    }

    for (const el of elements) {
      if (!el.visible) continue;

      const transform = el.rotation ? ` transform="rotate(${el.rotation} ${el.x + el.width / 2} ${el.y + el.height / 2})"` : '';
      const opacity = el.opacity < 1 ? ` opacity="${el.opacity}"` : '';

      if (el.type === 'rect') {
        const s = el as ShapeElement;
        const rx = s.cornerRadius ? ` rx="${s.cornerRadius}"` : '';
        svg += `  <rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" fill="${s.fill}" stroke="${s.stroke || 'none'}" stroke-width="${s.strokeWidth || 0}"${rx}${transform}${opacity} />\n`;
      } else if (el.type === 'circle') {
        const s = el as ShapeElement;
        const cx = s.x;
        const cy = s.y;
        const r = s.width / 2;
        svg += `  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${s.fill}" stroke="${s.stroke || 'none'}" stroke-width="${s.strokeWidth || 0}"${transform}${opacity} />\n`;
      } else if (el.type === 'text') {
        const t = el as TextElement;
        const textContent = t.textTransform === 'uppercase' ? t.text.toUpperCase() : t.text;
        svg += `  <text x="${t.x}" y="${t.y + t.fontSize}" font-family="${t.fontFamily}" font-size="${t.fontSize}" font-weight="${t.fontWeight}" fill="${t.fill}"${transform}${opacity}>${textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>\n`;
      } else if (el.type === 'image') {
        const img = el as ImageElement;
        svg += `  <image href="${img.src}" x="${img.x}" y="${img.y}" width="${img.width}" height="${img.height}" preserveAspectRatio="none"${transform}${opacity} />\n`;
      }
    }

    svg += `</svg>`;
    return svg;
  },

  // Thumbnail generator
  getStageThumbnail(stage: Konva.Stage): string {
    try {
      const width = stage.width();
      const height = stage.height();
      const maxDim = 320;
      const scale = Math.min(maxDim / width, maxDim / height, 1);

      return cleanDataUrl(stage, {
        pixelRatio: scale,
        mimeType: 'image/jpeg',
        quality: 0.7,
      });
    } catch {
      return '';
    }
  },
};
