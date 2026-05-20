import { loadImage } from '../processing/batchRunner';
import { detectEdges } from '../processing/edgeDetect';
import { traceToSvg } from '../processing/svgTrace';
import { renderLayout } from '../processing/layoutRender';
import { STYLE_CONFIG } from './constants';
import { saveAs } from 'file-saver';

/**
 * Processes a single file and downloads the 4000x4000 JPG layout.
 */
export async function downloadSingleJpg(file, name, settings) {
  const { imageData, width, height } = await loadImage(file);
  const edges = detectEdges(imageData, settings);
  const baseName = name.replace(/\.[^.]+$/, '');
  const jpgBlob = await renderLayout(edges, width, height, settings.style, settings.lineThickness, baseName.toUpperCase());
  saveAs(jpgBlob, `${baseName}.jpg`);
}

/**
 * Processes a single file and downloads the 4000x4000 SVG.
 */
export async function downloadSingleSvg(file, name, settings) {
  const config = STYLE_CONFIG[settings.style];
  const { imageData, width, height } = await loadImage(file);
  const edges = detectEdges(imageData, settings);
  const svgString = traceToSvg(edges, width, height, settings.lineThickness, config.lineColor);
  const baseName = name.replace(/\.[^.]+$/, '');
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  saveAs(blob, `${baseName}.svg`);
}
