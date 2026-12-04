// SVG text to PNG (M2.1): the code the Schematic Editor used for its 300 dpi PNGs, moved here unchanged so the Slides
// page can use it. `pngSize` is pure. `pngOf` and `pngOfPx` need a browser (Image, canvas); a caller may pass its own
// `{ Image, document }` for a test.

export const DPI = 300, MAX_PIXELS = 16000;

/** Pixel size of an SVG whose width and height are in cm (the figure and slide exports), capped at MAX_PIXELS. */
export function pngSize(text, dpi = DPI) {
  const cm = (name) => +new RegExp(`${name}="([\\d.]+)cm"`).exec(text)[1];
  const longest = Math.max(cm("width"), cm("height"));
  if ((longest / 2.54) * dpi > MAX_PIXELS) dpi = (MAX_PIXELS * 2.54) / longest;
  return { w: Math.max(1, Math.round((cm("width") / 2.54) * dpi)), h: Math.max(1, Math.round((cm("height") / 2.54) * dpi)) };
}

/** Pixel size of an SVG whose width and height are in px at 96 per inch (the truth table and K-maps). */
export function pngSizePx(text, scale = 300 / 96) {
  const w = +/width="([\d.]+)"/.exec(text)[1], h = +/height="([\d.]+)"/.exec(text)[1];
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

async function raster(text, { w, h }, env) {
  const img = new (env.Image ?? Image)();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  await img.decode();
  const canvas = (env.document ?? document).createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d").drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not make the PNG"))), "image/png"));
}

/** A PNG blob at 300 dpi of an SVG sized in cm, on a transparent background. */
export const pngOf = (text, env = {}) => raster(text, pngSize(text), env);

/** A PNG blob at 300 dpi of an SVG sized in px (96 per inch). */
export const pngOfPx = (text, scale = 300 / 96, env = {}) => raster(text, pngSizePx(text, scale), env);
