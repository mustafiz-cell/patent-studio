import { useEffect, useRef, useState } from 'react';
import { STYLE_CONFIG } from '../utils/constants';
import { detectEdges } from '../processing/edgeDetect';

const MAX_PREVIEW_DIM = 800;
const ZOOM_PRESETS = [0.25, 0.5, 1, 2];

export default function PreviewPanel({ activeItem, settings }) {
  const canvasRef = useRef(null);
  const viewportRef = useRef(null);
  const imageDataRef = useRef(null);
  const imageDimsRef = useRef({ width: 0, height: 0 });
  const [imageLoaded, setImageLoaded] = useState(0);
  const [zoom, setZoom] = useState('fit');
  const [renderSize, setRenderSize] = useState(500);

  // ── Load image when activeItem changes ──
  useEffect(() => {
    imageDataRef.current = null;
    imageDimsRef.current = { width: 0, height: 0 };

    if (!activeItem) {
      const c = canvasRef.current;
      if (c) { c.width = 0; c.height = 0; }
      return;
    }

    let cancelled = false;
    const url = URL.createObjectURL(activeItem.file);
    const img = new Image();

    img.onload = () => {
      if (cancelled) { URL.revokeObjectURL(url); return; }
      let pw = img.width, ph = img.height;
      if (pw > MAX_PREVIEW_DIM || ph > MAX_PREVIEW_DIM) {
        const r = Math.min(MAX_PREVIEW_DIM / pw, MAX_PREVIEW_DIM / ph);
        pw = Math.round(pw * r);
        ph = Math.round(ph * r);
      }
      const off = document.createElement('canvas');
      off.width = pw; off.height = ph;
      const ctx = off.getContext('2d');
      ctx.drawImage(img, 0, 0, pw, ph);
      imageDataRef.current = ctx.getImageData(0, 0, pw, ph);
      imageDimsRef.current = { width: pw, height: ph };
      URL.revokeObjectURL(url);
      off.width = 0; off.height = 0;
      setImageLoaded(prev => prev + 1);
    };

    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;

    return () => { cancelled = true; URL.revokeObjectURL(url); };
  }, [activeItem?.id]);

  // ── Re-render on settings/image/zoom change (debounced) ──
  useEffect(() => {
    if (!imageDataRef.current || !canvasRef.current || !viewportRef.current) return;

    const timer = setTimeout(() => {
      const vp = viewportRef.current;
      const baseSize = Math.min(vp.clientWidth - 32, vp.clientHeight - 32, 600);
      const base = Math.max(baseSize, 200);
      const size = zoom === 'fit' ? base : Math.round(base * zoom);
      setRenderSize(size);
      renderPreview(canvasRef.current, size, imageDataRef.current, imageDimsRef.current, settings);
    }, 50);

    return () => clearTimeout(timer);
  }, [imageLoaded, zoom, settings]);

  const config = STYLE_CONFIG[settings.style];

  // ── Empty state ──
  if (!activeItem) {
    return (
      <div className="flex-1 flex flex-col h-full gap-3">
        <div className="zoom-bar">
          <span className="text-[11px] text-zinc-500 font-medium">Zoom</span>
          {ZOOM_PRESETS.map(z => (
            <button key={z} className="zoom-btn" disabled>{z * 100}%</button>
          ))}
          <button className="zoom-btn active" disabled>Fit</button>
        </div>
        <div className="preview-viewport flex-1">
          <div className="text-center">
            <div className="text-5xl mb-4 opacity-15">📐</div>
            <p className="text-zinc-500 text-sm">Upload images to preview</p>
            <p className="text-zinc-600 text-xs mt-1">Click any item in the queue to preview it</p>
          </div>
        </div>
      </div>
    );
  }

  const canvasDisplayStyle = zoom === 'fit'
    ? { display: 'block', maxWidth: '100%', maxHeight: '100%', margin: 'auto' }
    : { display: 'block', width: renderSize, height: renderSize };

  return (
    <div className="flex-1 flex flex-col h-full gap-3">
      {/* ── Zoom toolbar ── */}
      <div className="zoom-bar">
        <span className="text-[11px] text-zinc-500 font-medium mr-1">Zoom</span>
        {ZOOM_PRESETS.map(z => (
          <button
            key={z}
            className={`zoom-btn ${zoom === z ? 'active' : ''}`}
            onClick={() => setZoom(z)}
          >
            {z * 100}%
          </button>
        ))}
        <button
          className={`zoom-btn ${zoom === 'fit' ? 'active' : ''}`}
          onClick={() => setZoom('fit')}
        >
          Fit
        </button>
        <span className="ml-auto text-[11px] text-zinc-600 truncate max-w-40">{activeItem.name}</span>
      </div>

      {/* ── Preview viewport ── */}
      <div
        className="preview-viewport flex-1"
        ref={viewportRef}
        style={{ overflow: zoom === 'fit' ? 'hidden' : 'auto' }}
      >
        <canvas ref={canvasRef} className="rounded-lg" style={canvasDisplayStyle} />
      </div>

      {/* ── Footer info ── */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] text-zinc-600">{config.label}</span>
        <span className="text-[11px] text-zinc-600">Output: 4000×4000 JPG + SVG</span>
      </div>
    </div>
  );
}

/**
 * Renders the live preview canvas matching the enhanced blueprint layout.
 * Major/minor grid, double border, zone markers, tick marks, edges.
 */
function renderPreview(canvas, size, imageData, dims, settings) {
  const config = STYLE_CONFIG[settings.style];
  const { width: srcW, height: srcH } = dims;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const margin = size * 0.015;
  const inset = size * 0.004;

  // 1. Background
  ctx.fillStyle = config.bg;
  ctx.fillRect(0, 0, size, size);

  // 2. Minor grid
  const gs = (config.gridSpacing / 4000) * size;
  if (gs > 2) {
    ctx.strokeStyle = config.gridColor;
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= size; i += gs) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
  }

  // 3. Major grid (every 5th line)
  const mgs = gs * 5;
  if (mgs > 5) {
    ctx.strokeStyle = config.majorGridColor || config.gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i += mgs) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
  }

  // 4. Double border frame
  ctx.strokeStyle = config.lineColor;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, margin, size - margin * 2, size - margin * 2);
  ctx.lineWidth = 0.5;
  ctx.strokeRect(margin + inset, margin + inset, size - (margin + inset) * 2, size - (margin + inset) * 2);
  ctx.globalAlpha = 1;

  // 5. Zone markers (A-H left/right, 1-8 top/bottom)
  const innerH = size - margin * 2;
  const innerW = size - margin * 2;
  const zones = 8;
  const zoneLetters = 'ABCDEFGH';
  const zfs = Math.max(6, Math.round(size * 0.014));
  ctx.font = `${zfs}px Inter, sans-serif`;
  ctx.fillStyle = config.lineColor;
  ctx.globalAlpha = 0.2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < zones; i++) {
    const y = margin + (innerH / zones) * (i + 0.5);
    ctx.fillText(zoneLetters[i], margin / 2, y);
    ctx.fillText(zoneLetters[i], size - margin / 2, y);
    const x = margin + (innerW / zones) * (i + 0.5);
    ctx.fillText(String(i + 1), x, margin / 2);
    ctx.fillText(String(i + 1), x, size - margin / 2);
  }
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';

  // 6. Header
  const fs = Math.round(size * 0.018);
  const ff = config.headerFont.replace(/^\d+px\s*/, '');
  ctx.font = `${fs}px ${ff}`;
  ctx.fillStyle = config.headerColor;
  ctx.textAlign = 'center';
  ctx.fillText(config.headerText, size / 2, margin + inset + fs + 4);

  // 7. Edge detection
  const edges = detectEdges(imageData, settings);

  // 8. Render binary edges
  const padTop = size * 0.05;
  const padBottom = size * 0.1;
  const padLR = size * 0.06;
  const availW = size - padLR * 2;
  const availH = size - padTop - padBottom;
  const scale = Math.min(availW / srcW, availH / srcH);
  const ox = padLR + (availW - srcW * scale) / 2;
  const oy = padTop + (availH - srcH * scale) / 2;

  const ec = document.createElement('canvas');
  ec.width = srcW; ec.height = srcH;
  const ectx = ec.getContext('2d');
  const eid = ectx.createImageData(srcW, srcH);

  for (let i = 0; i < srcW * srcH; i++) {
    if (edges[i] === 255) {
      eid.data[i * 4] = 255;
      eid.data[i * 4 + 1] = 255;
      eid.data[i * 4 + 2] = 255;
      eid.data[i * 4 + 3] = 255;
    }
  }
  ectx.putImageData(eid, 0, 0);
  ectx.globalCompositeOperation = 'source-in';
  ectx.fillStyle = config.lineColor;
  ectx.fillRect(0, 0, srcW, srcH);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ec, ox, oy, srcW * scale, srcH * scale);
  ctx.imageSmoothingEnabled = true;

  // 9. FIG. 1 label
  const figFs = Math.round(size * 0.016);
  ctx.save();
  ctx.font = `italic ${figFs}px Georgia, serif`;
  ctx.fillStyle = config.lineColor;
  ctx.globalAlpha = 0.4;
  ctx.textAlign = 'center';
  ctx.fillText('FIG. 1', size / 2, size - padBottom + figFs + 4);
  ctx.restore();

  // Cleanup
  ec.width = 0; ec.height = 0;
}
