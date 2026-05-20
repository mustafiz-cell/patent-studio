/**
 * Full image-to-edge processing pipeline:
 * grayscale → shadows → brightness → contrast → gamma → box blur → Sobel → binary threshold
 *
 * @param {ImageData} imageData - source RGBA image data
 * @param {object}    settings  - processing parameters
 * @returns {Uint8Array} binary edge map (0 or 255 per pixel)
 */
export function detectEdges(imageData, settings = {}) {
  const {
    shadows = 0,
    brightness = 12,
    contrast = 13,
    gamma = 1.0,
    blur = 1,
    edgeSensitivity = 128,
  } = settings;

  const { width, height, data } = imageData;
  const len = width * height;

  // ── 1. Convert to grayscale (float for adjustment precision) ──
  const gray = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }

  // ── 2. Shadows: lift or crush dark regions ──
  if (shadows !== 0) {
    const f = shadows / 100;
    for (let i = 0; i < len; i++) {
      const darkness = Math.max(0, 1 - (gray[i] / 255) * 2); // 1 at black, 0 at mid+
      gray[i] = clampF(gray[i] + f * darkness * 80);
    }
  }

  // ── 3. Brightness ──
  if (brightness !== 0) {
    const adj = brightness * 2.55; // map ±100 → ±255
    for (let i = 0; i < len; i++) {
      gray[i] = clampF(gray[i] + adj);
    }
  }

  // ── 4. Contrast (standard formula) ──
  if (contrast !== 0) {
    const f = (259 * (contrast + 255)) / (255 * (259 - contrast));
    for (let i = 0; i < len; i++) {
      gray[i] = clampF(f * (gray[i] - 128) + 128);
    }
  }

  // ── 5. Gamma correction ──
  if (gamma !== 1.0) {
    const inv = 1 / gamma;
    for (let i = 0; i < len; i++) {
      gray[i] = 255 * Math.pow(gray[i] / 255, inv);
    }
  }

  // ── 6. Quantize to Uint8 for blur + Sobel ──
  const q = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    q[i] = Math.round(clampF(gray[i]));
  }

  // ── 7. Pre-filter smoothing: 2-pass box blur ≈ Gaussian ──
  let smoothed = q;
  const r = Math.round(blur);
  if (r > 0) {
    smoothed = boxBlur(smoothed, width, height, r);
    smoothed = boxBlur(smoothed, width, height, r);
  }

  // ── 8. Sobel edge detection → binary threshold ──
  const edges = new Uint8Array(len);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const gx =
        -smoothed[(y-1)*width+(x-1)] + smoothed[(y-1)*width+(x+1)] +
        -2*smoothed[y*width+(x-1)]   + 2*smoothed[y*width+(x+1)] +
        -smoothed[(y+1)*width+(x-1)] + smoothed[(y+1)*width+(x+1)];
      const gy =
        -smoothed[(y-1)*width+(x-1)] - 2*smoothed[(y-1)*width+x] - smoothed[(y-1)*width+(x+1)] +
         smoothed[(y+1)*width+(x-1)] + 2*smoothed[(y+1)*width+x] + smoothed[(y+1)*width+(x+1)];
      edges[idx] = Math.sqrt(gx * gx + gy * gy) > edgeSensitivity ? 255 : 0;
    }
  }

  return edges;
}

/** Clamp float to 0-255 */
function clampF(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

/**
 * Separable box blur — O(n) per pixel via sliding-window accumulator.
 */
function boxBlur(src, w, h, r) {
  const tmp = new Uint8Array(w * h);
  const dst = new Uint8Array(w * h);
  const k = 2 * r + 1;

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let kx = -r; kx <= r; kx++) sum += src[y * w + Math.min(Math.max(kx, 0), w - 1)];
    tmp[y * w] = Math.round(sum / k);
    for (let x = 1; x < w; x++) {
      sum += src[y * w + Math.min(x + r, w - 1)] - src[y * w + Math.max(x - r - 1, 0)];
      tmp[y * w + x] = Math.round(sum / k);
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let ky = -r; ky <= r; ky++) sum += tmp[Math.min(Math.max(ky, 0), h - 1) * w + x];
    dst[x] = Math.round(sum / k);
    for (let y = 1; y < h; y++) {
      sum += tmp[Math.min(y + r, h - 1) * w + x] - tmp[Math.max(y - r - 1, 0) * w + x];
      dst[y * w + x] = Math.round(sum / k);
    }
  }

  return dst;
}
