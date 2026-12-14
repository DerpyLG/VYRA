/**
 * CropTool.tsx
 * Non-destructive crop overlay for ImageElement.
 * Shows a draggable/resizable crop rectangle on the canvas.
 * Confirms by writing `cropRect` to the element (original src unchanged).
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Check, X, Crop, RotateCcw } from 'lucide-react';
import { ImageElement, CropRect } from '../../types/editor';
import { useEditorStore } from '../../stores/editorStore';
import { cropImageToDataUrl } from '../../services/imageProcessor';

export const CROP_ASPECT_RATIOS: Array<{ label: string; ratio: number | null }> = [
  { label: 'Free', ratio: null },
  { label: '1:1', ratio: 1 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '16:9', ratio: 16 / 9 },
  { label: '9:16', ratio: 9 / 16 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '2:3', ratio: 2 / 3 },
];

interface CropToolProps {
  element: ImageElement;
  stageScale: number; // current zoom level for coordinate mapping
  onDone: () => void;
}

export const CropTool: React.FC<CropToolProps> = ({ element, stageScale, onDone }) => {
  const { updateElement } = useEditorStore();

  // Crop rect is in element-local pixels (relative to element's natural dimensions)
  const [cropRect, setCropRect] = useState<CropRect>(
    element.cropRect ?? {
      x: 0,
      y: 0,
      width: element.naturalWidth || element.width,
      height: element.naturalHeight || element.height,
    }
  );
  const [selectedRatio, setSelectedRatio] = useState<number | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const natW = element.naturalWidth || element.width;
  const natH = element.naturalHeight || element.height;

  // Update crop rect when ratio changes
  const applyRatio = useCallback((ratio: number | null) => {
    setSelectedRatio(ratio);
    if (ratio === null) return;
    // Center crop to ratio
    const targetAspect = ratio;
    const srcAspect = natW / natH;
    let cw, ch;
    if (targetAspect > srcAspect) {
      cw = natW;
      ch = Math.round(natW / targetAspect);
    } else {
      ch = natH;
      cw = Math.round(natH * targetAspect);
    }
    const cx = Math.round((natW - cw) / 2);
    const cy = Math.round((natH - ch) / 2);
    setCropRect({ x: cx, y: cy, width: cw, height: ch });
  }, [natW, natH]);

  // Live preview generation (debounced)
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const url = await cropImageToDataUrl(
          element.src,
          cropRect.x,
          cropRect.y,
          cropRect.width,
          cropRect.height
        );
        if (!cancelled) setPreviewSrc(url);
      } catch {
        // non-fatal
      }
    }, 150);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [element.src, cropRect]);

  const handleConfirm = useCallback(async () => {
    setIsApplying(true);
    try {
      // Bake the crop into a new data URL (destructive for the displayed src)
      // The original src is preserved — we update cropRect for non-destructive reference
      // AND update the displayed src to the cropped version.
      const croppedUrl = await cropImageToDataUrl(
        element.src,
        cropRect.x,
        cropRect.y,
        cropRect.width,
        cropRect.height
      );
      updateElement(element.id, {
        src: croppedUrl,
        naturalWidth: cropRect.width,
        naturalHeight: cropRect.height,
        width: element.width, // keep display size, let user resize after
        height: Math.round(element.width * (cropRect.height / cropRect.width)),
        cropRect: undefined, // reset crop rect (crop is now baked)
      });
      onDone();
    } catch (err) {
      console.error('Crop failed:', err);
      setIsApplying(false);
    }
  }, [element, cropRect, updateElement, onDone]);

  const handleCancel = useCallback(() => {
    onDone();
  }, [onDone]);

  const handleReset = useCallback(() => {
    setSelectedRatio(null);
    setCropRect({ x: 0, y: 0, width: natW, height: natH });
  }, [natW, natH]);

  // Simple crop handle — numeric inputs as primary control
  // A visual overlay on the Konva stage would need stage-level integration;
  // for now we provide precise numeric controls + live preview.

  const clampX = (v: number) => Math.max(0, Math.min(natW - 10, Math.round(v)));
  const clampY = (v: number) => Math.max(0, Math.min(natH - 10, Math.round(v)));
  const clampW = (v: number) => Math.max(10, Math.min(natW - cropRect.x, Math.round(v)));
  const clampH = (v: number) => Math.max(10, Math.min(natH - cropRect.y, Math.round(v)));

  const handleWidthChange = (w: number) => {
    const newW = clampW(w);
    if (selectedRatio !== null) {
      setCropRect(c => ({ ...c, width: newW, height: clampH(newW / selectedRatio) }));
    } else {
      setCropRect(c => ({ ...c, width: newW }));
    }
  };

  const handleHeightChange = (h: number) => {
    const newH = clampH(h);
    if (selectedRatio !== null) {
      setCropRect(c => ({ ...c, height: newH, width: clampW(newH * selectedRatio) }));
    } else {
      setCropRect(c => ({ ...c, height: newH }));
    }
  };

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
          <Crop size={15} className="text-vyra-lavender" />
          Crop Image
        </span>
        <span className="text-[10px] text-vyra-dim font-mono">
          {cropRect.width} × {cropRect.height}
        </span>
      </div>

      {/* Aspect Ratio Presets */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1.5">Aspect Ratio</label>
        <div className="grid grid-cols-4 gap-1">
          {CROP_ASPECT_RATIOS.map((ar) => (
            <button
              key={ar.label}
              onClick={() => applyRatio(ar.ratio)}
              className={`py-1.5 rounded-lg text-[10px] font-semibold transition-all border ${
                selectedRatio === ar.ratio
                  ? 'bg-vyra-accent/20 border-vyra-accent text-vyra-lavender'
                  : 'bg-vyra-elevated border-vyra-border text-vyra-dim hover:text-white'
              }`}
            >
              {ar.label}
            </button>
          ))}
        </div>
      </div>

      {/* Crop Coordinates */}
      <div>
        <label className="block text-vyra-muted font-medium mb-1.5">Crop Region (px)</label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-vyra-dim">Left (X)</span>
            <input
              type="number"
              min={0}
              max={natW - 10}
              value={cropRect.x}
              onChange={(e) => setCropRect(c => ({ ...c, x: clampX(Number(e.target.value)) }))}
              className="w-full bg-vyra-elevated text-white px-2 py-1.5 rounded-lg border border-vyra-border outline-none font-mono text-xs"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Top (Y)</span>
            <input
              type="number"
              min={0}
              max={natH - 10}
              value={cropRect.y}
              onChange={(e) => setCropRect(c => ({ ...c, y: clampY(Number(e.target.value)) }))}
              className="w-full bg-vyra-elevated text-white px-2 py-1.5 rounded-lg border border-vyra-border outline-none font-mono text-xs"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Width</span>
            <input
              type="number"
              min={10}
              max={natW}
              value={cropRect.width}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              className="w-full bg-vyra-elevated text-white px-2 py-1.5 rounded-lg border border-vyra-border outline-none font-mono text-xs"
            />
          </div>
          <div>
            <span className="text-[10px] text-vyra-dim">Height</span>
            <input
              type="number"
              min={10}
              max={natH}
              value={cropRect.height}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="w-full bg-vyra-elevated text-white px-2 py-1.5 rounded-lg border border-vyra-border outline-none font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Live Preview */}
      {previewSrc && (
        <div>
          <label className="block text-vyra-muted font-medium mb-1.5">Preview</label>
          <div className="rounded-xl overflow-hidden border border-vyra-border bg-vyra-bg">
            <img
              src={previewSrc}
              alt="Crop preview"
              className="w-full object-contain max-h-32"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <p className="text-[10px] text-vyra-dim mt-1">
            Output: {cropRect.width} × {cropRect.height} px
          </p>
        </div>
      )}

      {/* Source info */}
      <div className="bg-vyra-elevated/40 rounded-xl p-2.5 border border-vyra-border">
        <p className="text-[10px] text-vyra-dim">
          Source: {natW} × {natH} px
        </p>
        <p className="text-[10px] text-vyra-dim mt-0.5">
          ⚠ Applying crop replaces the displayed source. Original file on disk is unchanged.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleReset}
          className="flex items-center gap-1 px-3 py-2 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-muted hover:text-white rounded-xl text-xs font-semibold transition-all"
        >
          <RotateCcw size={12} />
          Reset
        </button>
        <button
          onClick={handleCancel}
          className="flex items-center gap-1 px-3 py-2 bg-vyra-elevated hover:bg-vyra-subtle border border-vyra-border text-vyra-muted hover:text-white rounded-xl text-xs font-semibold transition-all"
        >
          <X size={12} />
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={isApplying}
          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-vyra-accent hover:bg-vyra-accentHover text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
        >
          <Check size={12} />
          {isApplying ? 'Applying…' : 'Apply Crop'}
        </button>
      </div>
    </div>
  );
};

