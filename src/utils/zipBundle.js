import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Bundles processed results into a ZIP and triggers download.
 * @param {Array} results - array of { name, jpgBlob, svgString }
 */
export async function downloadZipBundle(results) {
  const zip = new JSZip();

  const jpgFolder = zip.folder('jpg');
  const svgFolder = zip.folder('svg');

  for (const { name, jpgBlob, svgString } of results) {
    jpgFolder.file(`${name}.jpg`, jpgBlob);
    svgFolder.file(`${name}.svg`, svgString);
  }

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
  );

  saveAs(blob, 'patent-assets-bundle.zip');
}
