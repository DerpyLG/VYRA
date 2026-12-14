import React, { useState } from 'react';
import { X, Download, Image as ImageIcon, Sparkles, Check } from 'lucide-react';
import Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import { makePdf, makeTiff } from '../../services/printExport';
import { exportService } from '../../services/exportService';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, stageRef }) => {
  const { project } = useEditorStore();

  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp' | 'svg' | 'pdf' | 'tiff' | 'avif'>('png');
  const [dpi, setDpi] = useState(300);
  const [bleed, setBleed] = useState(0);
  const [marks, setMarks] = useState(false);
  const [preview, setPreview] = useState('');
  const [scale, setScale] = useState<number>(1);
  const [quality, setQuality] = useState(0.95);
  const [includeBackground, setIncludeBackground] = useState(true);
  const [filename, setFilename] = useState(project.name || 'vyra_design');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const [error, setError] = useState('');
  React.useEffect(() => { if (isOpen) { setFilename(project.name || 'vyra_design'); setIncludeBackground(!project.transparentBackground); setError(''); setExportSuccess(false); } }, [isOpen, project.id]);
  if (!isOpen) return null;

  const outWidth = Math.round(project.width * scale);
  const outHeight = Math.round(project.height * scale);

  const handleExport = async () => {
    if (!stageRef.current) return;
    setError('');
    setIsExporting(true);
    setExportSuccess(false);

    try {
      if (format === 'pdf' || format === 'tiff' || format === 'avif') {
        const canvas = exportService.captureCanvas(stageRef.current, scale, !includeBackground || !!project.transparentBackground);
        const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas unavailable');
        let blob: Blob;
        if (format === 'pdf') {
          ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
          const jpeg = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('JPEG encoding failed')), 'image/jpeg',quality));
          blob = makePdf([{bytes:new Uint8Array(await jpeg.arrayBuffer()),width:canvas.width,height:canvas.height}],dpi,bleed,marks);
        } else if (format === 'tiff') blob = makeTiff(ctx.getImageData(0,0,canvas.width,canvas.height),dpi);
        else blob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?.type==='image/avif'?resolve(b):reject(new Error('AVIF encoder unavailable in this runtime')), 'image/avif',quality));
        const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=(filename.trim().replace(/[^a-zA-Z0-9 _.-]/g,'_')||'vyra_design')+'.'+format; a.click(); setTimeout(()=>URL.revokeObjectURL(url),30000);
      } else await exportService.exportStage(stageRef.current, {
        format,
        scale,
        quality,
        includeBackground,
        filename,
      }, project);

      setExportSuccess(true);
      setTimeout(() => {
        setIsExporting(false);
        onClose();
      }, 900);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-vyra-card border border-vyra-border rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-vyra-muted hover:text-white hover:bg-vyra-elevated"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-xl bg-vyra-accent/10 border border-vyra-accent/30 text-vyra-lavender">
            <Download size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Export Design</h2>
            <p className="text-xs text-vyra-dim">Download high-resolution image or vector file</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 text-xs">
          {/* Filename */}
          <div>
            <label className="block text-vyra-muted font-medium mb-1">File Name</label>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="w-full bg-vyra-elevated text-white px-3 py-2 rounded-xl border border-vyra-border outline-none focus:border-vyra-accent"
            />
          </div>

          {/* Format Selection (PNG, JPEG, WebP, SVG) */}
          <div>
            <label className="block text-vyra-muted font-medium mb-1.5">File Format</label>
            <div className="grid grid-cols-4 gap-2">
              {(['png', 'jpeg', 'webp', 'svg', 'pdf', 'tiff', 'avif'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={`py-2 rounded-xl uppercase font-bold text-xs tracking-wider transition-all ${
                    format === fmt
                      ? 'bg-vyra-accent text-white shadow-md'
                      : 'bg-vyra-elevated text-vyra-muted hover:text-white border border-vyra-border'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Resolution Multiplier (for raster formats) */}
          {format !== 'svg' && (
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-vyra-muted font-medium">Output Resolution</label>
                <span className="font-mono text-vyra-lavender">
                  {outWidth} × {outHeight} px
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { s: 1 as const, label: '1x Standard' },
                  { s: 2 as const, label: '2x High-DPI' },
                  { s: 3 as const, label: '3x Ultra-HD' },
                ].map(({ s, label }) => (
                  <button
                    key={s}
                    onClick={() => setScale(s)}
                    className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                      scale === s
                        ? 'bg-vyra-elevated border-2 border-vyra-accent text-white'
                        : 'bg-vyra-elevated/60 text-vyra-dim hover:text-white border border-vyra-border'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="block mt-2 text-vyra-muted">Custom scale (0.25–8×)
                <input type="number" min="0.25" max="8" step="0.25" value={scale} onChange={e => setScale(Number(e.target.value))} className="ml-2 w-24 bg-vyra-elevated rounded p-1 text-white" />
              </label>
            </div>
          )}

          {/* Quality Slider (for JPEG / WebP) */}
          {(format === 'jpeg' || format === 'webp' || format === 'avif' || format === 'pdf') && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-vyra-muted font-medium">Compression Quality</span>
                <span className="font-mono text-vyra-dim">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-vyra-accent cursor-pointer"
              />
            </div>
          )}

          {/* Transparent Background Checkbox (PNG) */}
          {format !== 'jpeg' && (
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                type="checkbox"
                checked={!includeBackground || !!project.transparentBackground}
                disabled={!!project.transparentBackground}
                onChange={(e) => setIncludeBackground(!e.target.checked)}
                className="accent-vyra-accent w-4 h-4 rounded"
              />
              <span className="text-vyra-text">Transparent background (omit canvas background fill)</span>
            </label>
          )}

          {format === 'jpeg' && project.transparentBackground && <p className="text-vyra-muted">Transparent areas will be white in JPEG.</p>}
          {(format === 'pdf' || format === 'tiff') && <div className="space-y-2"><label>DPI <input type="number" min="36" max="1200" value={dpi} onChange={e=>setDpi(Number(e.target.value))} className="bg-vyra-elevated p-1 w-24" /></label>{format === 'pdf' && <><label className="block">Blank bleed margin (mm) <input type="number" min="0" max="20" value={bleed} onChange={e=>setBleed(Number(e.target.value))} className="bg-vyra-elevated p-1 w-20" /></label><label className="block"><input type="checkbox" checked={marks} onChange={e=>setMarks(e.target.checked)} /> Crop marks</label><p>Current page · RGB raster PDF · bleed margin does not extend artwork.</p></>}</div>}
          <button onClick={()=>{try { if(stageRef.current) setPreview(exportService.captureCanvas(stageRef.current,Math.min(1,320/Math.max(project.width,project.height)),!includeBackground||!!project.transparentBackground).toDataURL()); } catch(e){setError(String(e));}}} className="bg-vyra-elevated rounded p-2">Refresh preview</button>
          {preview && <img src={preview} alt="Export preview" className="max-h-40 object-contain" />}
          {error && <p role="alert" className="text-red-400">{error}</p>}
          {/* Action button */}
          <button
            onClick={handleExport}
            disabled={isExporting || ((format === 'pdf' || format === 'tiff') && (!Number.isFinite(dpi) || dpi < 36 || dpi > 1200)) || (format !== 'svg' && (!Number.isFinite(scale) || scale < 0.25 || scale > 8 || outWidth > 16384 || outHeight > 16384 || outWidth * outHeight > 64000000))}
            className="mt-3 w-full py-3 bg-gradient-to-r from-vyra-accent to-purple-600 hover:from-vyra-accentHover hover:to-purple-700 text-white rounded-xl font-bold text-sm shadow-xl shadow-vyra-accent/20 transition-all flex items-center justify-center gap-2"
          >
            {exportSuccess ? (
              <>
                <Check size={18} className="text-emerald-400" />
                <span>Export Complete!</span>
              </>
            ) : (
              <>
                <Download size={18} />
                <span>
                  {format === 'svg'
                    ? 'Download Scalable Vector (SVG)'
                    : `Download ${format.toUpperCase()} (${outWidth}×${outHeight})`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
