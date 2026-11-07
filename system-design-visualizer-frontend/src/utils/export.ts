// Turns the on-screen canvas into a downloadable image. We use the
// `html-to-image` library, which takes any DOM element and rasterizes
// (PNG) or serializes (SVG) it — we don't have to draw anything ourselves.

import { toPng, toSvg } from 'html-to-image';

// `filename` is what the downloaded file will be called; `dataUrl` is the
// base64-encoded image string that html-to-image already produced for us.
function downloadImage(filename: string, dataUrl: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

// `element` is the DOM node to capture — in App.tsx we pass a ref to the
// react-flow wrapper div, so we export exactly what's visible on the canvas.
export async function exportAsPng(element: HTMLElement, filename: string) {
  const dataUrl = await toPng(element, { backgroundColor: '#FAFAF8', pixelRatio: 2 });
  downloadImage(filename, dataUrl);
}

export async function exportAsSvg(element: HTMLElement, filename: string) {
  const dataUrl = await toSvg(element, { backgroundColor: '#FAFAF8' });
  downloadImage(filename, dataUrl);
}
