import { DEFAULTS } from '../utils/constants';

/**
 * Converts a binary edge map into a clean SVG with smooth bezier curves.
 * Pipeline: contour tracing → Douglas-Peucker simplification → Catmull-Rom bezier fitting
 *
 * SVG artboard is always 4000x4000, transparent background.
 */
export function traceToSvg(edges, srcWidth, srcHeight, lineThickness = 2, lineColor = '#000000') {
  const OUT = DEFAULTS.outputSize;

  // 1. Extract ordered contours by chain-following edge pixels
  const contours = traceContours(edges, srcWidth, srcHeight);

  // 2. Scale + offset to fit 4000x4000
  const padding = 200;
  const available = OUT - padding * 2;
  const scale = Math.min(available / srcWidth, available / srcHeight);
  const offsetX = (OUT - srcWidth * scale) / 2;
  const offsetY = (OUT - srcHeight * scale) / 2;

  // 3. Simplify each contour and convert to smooth SVG path
  const epsilon = 1.5; // source-pixel tolerance for simplification
  const pathElements = [];

  for (const contour of contours) {
    const simplified = douglasPeucker(contour, epsilon);
    if (simplified.length < 2) continue;

    // Scale to output coordinates
    const scaled = simplified.map(([x, y]) => [
      offsetX + x * scale,
      offsetY + y * scale,
    ]);

    // Convert to smooth bezier SVG path
    const d = pointsToSmoothPath(scaled);
    pathElements.push(
      `    <path d="${d}" fill="none" stroke="${lineColor}" stroke-width="${lineThickness}" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OUT} ${OUT}" width="${OUT}" height="${OUT}">
  <g id="contours">
${pathElements.join('\n')}
  </g>
</svg>`;
}

/* ═══════════════════════════════════════════════
   Contour Tracing — chain-follow connected edge pixels
   ═══════════════════════════════════════════════ */

function traceContours(edges, w, h) {
  const visited = new Uint8Array(w * h);
  const contours = [];

  // 8-connectivity direction vectors
  const dx = [1, 1, 0, -1, -1, -1, 0, 1];
  const dy = [0, 1, 1,  1,  0, -1, -1, -1];
  // Search priority: straight, slight turns, then wider turns (never reverse)
  const searchOffsets = [0, 1, -1, 2, -2, 3, -3];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (edges[y * w + x] !== 255 || visited[y * w + x]) continue;

      const points = [];
      let cx = x, cy = y, lastDir = 0;

      // Pick initial direction toward first unvisited neighbor
      for (let d = 0; d < 8; d++) {
        const nx = cx + dx[d], ny = cy + dy[d];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h &&
            edges[ny * w + nx] === 255 && !visited[ny * w + nx]) {
          lastDir = d;
          break;
        }
      }

      // Walk the chain
      while (true) {
        visited[cy * w + cx] = 1;
        points.push([cx, cy]);

        let found = false;
        for (const off of searchOffsets) {
          const dir = ((lastDir + off) % 8 + 8) % 8;
          const nx = cx + dx[dir], ny = cy + dy[dir];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          if (edges[ny * w + nx] === 255 && !visited[ny * w + nx]) {
            cx = nx; cy = ny; lastDir = dir;
            found = true;
            break;
          }
        }
        if (!found) break;
      }

      // Noise filter: skip very short fragments
      if (points.length >= 6) {
        contours.push(points);
      }
    }
  }

  return contours;
}

/* ═══════════════════════════════════════════════
   Douglas-Peucker Path Simplification
   Removes ~80-90% of points while preserving shape
   ═══════════════════════════════════════════════ */

function douglasPeucker(points, epsilon) {
  if (points.length <= 2) return points;

  let maxDist = 0, maxIdx = 0;
  const start = points[0], end = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = ptLineDist(points[i], start, end);
    if (d > maxDist) { maxDist = d; maxIdx = i; }
  }

  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, maxIdx + 1), epsilon);
    const right = douglasPeucker(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

function ptLineDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/* ═══════════════════════════════════════════════
   Catmull-Rom → Cubic Bezier Curve Fitting
   Converts simplified points into smooth C curves
   ═══════════════════════════════════════════════ */

function pointsToSmoothPath(pts) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M${n(pts[0][0])},${n(pts[0][1])}`;
  if (pts.length === 2) {
    return `M${n(pts[0][0])},${n(pts[0][1])}L${n(pts[1][0])},${n(pts[1][1])}`;
  }

  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    // Catmull-Rom → cubic bezier control points
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += `C${n(cp1x)},${n(cp1y)} ${n(cp2x)},${n(cp2y)} ${n(p2[0])},${n(p2[1])}`;
  }

  return d;
}

/** Round to 1 decimal for compact SVG output */
function n(v) { return Math.round(v * 10) / 10; }
