import { detectEdges } from './edgeDetect';
import { traceToSvg } from './svgTrace';
import { renderLayout } from './layoutRender';
import { STYLE_CONFIG } from '../utils/constants';

/**
 * Loads an image File into an Image element and returns ImageData.
 */
export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = new OffscreenCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, img.width, img.height);
      URL.revokeObjectURL(url);
      // Free OffscreenCanvas memory
      canvas.width = 0;
      canvas.height = 0;
      resolve({ imageData, width: img.width, height: img.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load: ${file.name}`));
    };
    img.src = url;
  });
}

/**
 * Yields control to the browser to keep UI responsive.
 */
function yieldToMain() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Processes all queued files sequentially.
 * @param {Array} queue - array of { id, file, name }
 * @param {object} settings - { style, edgeSensitivity, lineThickness }
 * @param {function} onProgress - called with (id, status) for each file
 * @returns {Promise<Array>} - array of { name, jpgBlob, svgString }
 */
export async function runBatch(queue, settings, onProgress) {
  const results = [];
  const config = STYLE_CONFIG[settings.style];

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    onProgress(item.id, 'processing');

    await yieldToMain();

    // Load image
    const { imageData, width, height } = await loadImage(item.file);

    // Edge detection
    const edges = detectEdges(imageData, settings);
    await yieldToMain();

    // Generate SVG
    const svgString = traceToSvg(edges, width, height, settings.lineThickness, config.lineColor);
    await yieldToMain();

    // Render JPG layout with filename as title
    const baseName = item.name.replace(/\.[^.]+$/, '');
    const jpgBlob = await renderLayout(edges, width, height, settings.style, settings.lineThickness, baseName.toUpperCase());

    results.push({ name: baseName, jpgBlob, svgString });
    onProgress(item.id, 'completed');

    await yieldToMain();
  }

  return results;
}
