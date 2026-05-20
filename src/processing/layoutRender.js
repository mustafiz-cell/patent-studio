import { STYLE_CONFIG, DEFAULTS } from '../utils/constants';

/**
 * Renders a 4000×4000 professional blueprint/patent layout.
 * Includes: major/minor grid, double border, zone markers, tick marks,
 * header, edge drawing, FIG. 1 label, engineering title block.
 */
export async function renderLayout(edges, srcWidth, srcHeight, styleKey, lineThickness = 2, title = 'TECHNICAL DRAWING') {
  const OUT = DEFAULTS.outputSize;
  const config = STYLE_CONFIG[styleKey];

  const canvas = new OffscreenCanvas(OUT, OUT);
  const ctx = canvas.getContext('2d');

  const margin = 60;
  const innerW = OUT - margin * 2;
  const innerH = OUT - margin * 2;
  const inset = 14;

  // ── 1. Background ──
  ctx.fillStyle = config.bg;
  ctx.fillRect(0, 0, OUT, OUT);

  // ── 2. Minor grid ──
  ctx.strokeStyle = config.gridColor;
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= OUT; i += config.gridSpacing) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, OUT); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(OUT, i); ctx.stroke();
  }

  // ── 3. Major grid (every 5th line) ──
  const majorSpacing = config.gridSpacing * 5;
  ctx.strokeStyle = config.majorGridColor;
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= OUT; i += majorSpacing) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, OUT); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(OUT, i); ctx.stroke();
  }

  // ── 4. Double border frame ──
  ctx.strokeStyle = config.lineColor;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 3;
  ctx.strokeRect(margin, margin, innerW, innerH);
  ctx.lineWidth = 1;
  ctx.strokeRect(margin + inset, margin + inset, innerW - inset * 2, innerH - inset * 2);
  ctx.globalAlpha = 1;

  // ── 5. Tick marks on border at major grid intersections ──
  ctx.strokeStyle = config.lineColor;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 1;
  const tickLen = 10;
  for (let i = majorSpacing; i < OUT; i += majorSpacing) {
    if (i <= margin || i >= OUT - margin) continue;
    ctx.beginPath(); ctx.moveTo(i, margin); ctx.lineTo(i, margin + tickLen); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, OUT - margin); ctx.lineTo(i, OUT - margin - tickLen); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(margin, i); ctx.lineTo(margin + tickLen, i); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(OUT - margin, i); ctx.lineTo(OUT - margin - tickLen, i); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // ── 6. Zone reference markers (A-H along sides, 1-8 along top/bottom) ──
  const zones = 8;
  const zoneLetters = 'ABCDEFGH';
  ctx.font = '24px Inter, sans-serif';
  ctx.fillStyle = config.lineColor;
  ctx.globalAlpha = 0.25;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < zones; i++) {
    const y = margin + (innerH / zones) * (i + 0.5);
    ctx.fillText(zoneLetters[i], margin / 2, y);
    ctx.fillText(zoneLetters[i], OUT - margin / 2, y);
  }
  for (let i = 0; i < zones; i++) {
    const x = margin + (innerW / zones) * (i + 0.5);
    ctx.fillText(String(i + 1), x, margin / 2);
    ctx.fillText(String(i + 1), x, OUT - margin / 2);
  }
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';

  // ── 7. Header text ──
  ctx.font = config.headerFont;
  ctx.fillStyle = config.headerColor;
  ctx.textAlign = 'center';
  ctx.fillText(config.headerText, OUT / 2, margin + inset + 55);

  // ── 8. Draw edges (shifted up for FIG label + title block) ──
  const padLeft = 220, padRight = 220;
  const padTop = 180;
  const padBottom = 400;
  const availW = OUT - padLeft - padRight;
  const availH = OUT - padTop - padBottom;
  const scale = Math.min(availW / srcWidth, availH / srcHeight);
  const offsetX = padLeft + (availW - srcWidth * scale) / 2;
  const offsetY = padTop + (availH - srcHeight * scale) / 2;

  const edgeImageData = new ImageData(srcWidth, srcHeight);
  for (let i = 0; i < srcWidth * srcHeight; i++) {
    if (edges[i] === 255) {
      edgeImageData.data[i * 4] = 255;
      edgeImageData.data[i * 4 + 1] = 255;
      edgeImageData.data[i * 4 + 2] = 255;
      edgeImageData.data[i * 4 + 3] = 255;
    }
  }

  const tempCanvas = new OffscreenCanvas(srcWidth, srcHeight);
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.putImageData(edgeImageData, 0, 0);
  tempCtx.globalCompositeOperation = 'source-in';
  tempCtx.fillStyle = config.lineColor;
  tempCtx.fillRect(0, 0, srcWidth, srcHeight);

  ctx.drawImage(tempCanvas, offsetX, offsetY, srcWidth * scale, srcHeight * scale);
  tempCanvas.width = 0; tempCanvas.height = 0;

  // ── 9. FIG. 1 label ──
  const figY = OUT - padBottom + 90;
  ctx.save();
  ctx.font = 'italic 42px Georgia, serif';
  ctx.fillStyle = config.lineColor;
  ctx.globalAlpha = 0.5;
  ctx.textAlign = 'center';
  ctx.fillText('FIG. 1', OUT / 2, figY);
  ctx.restore();

  // ── 10. Engineering title block ──
  const blockH = 110;
  const blockX = margin + inset;
  const blockY = OUT - margin - inset - blockH;
  const blockW = innerW - inset * 2;
  const divX = blockX + blockW * 0.55;
  const hDivY = blockY + blockH * 0.55;

  ctx.save();
  ctx.strokeStyle = config.lineColor;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  ctx.strokeRect(blockX, blockY, blockW, blockH);
  ctx.beginPath(); ctx.moveTo(divX, blockY); ctx.lineTo(divX, blockY + blockH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(divX, hDivY); ctx.lineTo(blockX + blockW, hDivY); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = config.lineColor;
  ctx.textAlign = 'left';

  ctx.globalAlpha = 0.3;
  ctx.font = '22px Inter, sans-serif';
  ctx.fillText('DRAWING TITLE', blockX + 24, blockY + 32);
  ctx.globalAlpha = 0.55;
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(title, blockX + 24, blockY + 72);

  ctx.globalAlpha = 0.3;
  ctx.font = '22px Inter, sans-serif';
  ctx.fillText('SCALE: NOT TO SCALE', divX + 24, blockY + 32);
  ctx.fillText(`SIZE: ${OUT} \u00D7 ${OUT} px`, divX + 24, blockY + 54);

  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  ctx.fillText('SHEET 1 OF 1', divX + 24, hDivY + 32);
  ctx.textAlign = 'right';
  ctx.fillText(`DATE: ${dateStr}`, blockX + blockW - 24, hDivY + 32);
  ctx.restore();

  // ── Export ──
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: DEFAULTS.jpegQuality });
  canvas.width = 0; canvas.height = 0;
  return blob;
}
