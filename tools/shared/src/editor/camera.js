// The shared camera: centre, scale, pan, zoom, fit. DOM-light: it reads the canvas size and the pointer position
// through the <svg> it is given and writes the viewBox. World units are the tool's: the camera works in the svg's own
// user units (the schematic's modules), and `toWorld` returns them; a tool maps to its own grid on top.

export const MIN_SCALE = 0.004, MAX_SCALE = 1;   // units per screen pixel
export const WHEEL_FACTOR = 1.15;

/**
 * createCamera(svg, { onApply, scale, margin })
 *  onApply(box, cam): called after every change (the tool resizes its paper and grid rects, updates a zoom readout).
 *  scale: starting units per pixel. margin: units added around a fitted box (both sides together).
 */
export function createCamera(svg, { onApply, scale = 0.05, margin = 4 } = {}) {
  const cam = { cx: 0, cy: 0, scale };
  const box = () => {
    const r = svg.getBoundingClientRect();
    const w = Math.max(r.width, 1) * cam.scale, h = Math.max(r.height, 1) * cam.scale;
    return { x: cam.cx - w / 2, y: cam.cy - h / 2, w, h };
  };
  function applyCamera() {
    const b = box();
    svg.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`);
    onApply?.(b, cam);
  }
  /** A pointer event's position in world units. */
  function toWorld(evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const m = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [m.x, m.y];
  }
  /** Zoom by a factor (above 1 zooms out), keeping the point under `evt` fixed; with no event, about the centre. */
  function zoomAt(factor, evt) {
    const before = evt ? toWorld(evt) : [cam.cx, cam.cy];
    cam.scale = Math.min(Math.max(cam.scale * factor, MIN_SCALE), MAX_SCALE);
    applyCamera();
    if (evt) {
      const after = toWorld(evt);
      cam.cx += before[0] - after[0]; cam.cy += before[1] - after[1];
      applyCamera();
    }
  }
  function panBy(dxPx, dyPx) { cam.cx -= dxPx * cam.scale; cam.cy -= dyPx * cam.scale; applyCamera(); }

  let fitBox = null, fitCam = null, fitOpts = {};   // the last fit, so a camera still at it can be fitted again when the canvas's room changes
  const isFitted = () => !!fitCam && cam.cx === fitCam.cx && cam.cy === fitCam.cy && cam.scale === fitCam.scale;
  /**
   * Fit a box {min:[x,y], max:[x,y]} (world units). opts.cover: an element (or a function returning a rect) lying over the
   * canvas, such as a flyout; the fit uses only what it leaves clear. A cover wider than 70% of the canvas is ignored.
   */
  function fit(b, opts = fitOpts) {
    fitBox = b; fitOpts = opts;
    const r = svg.getBoundingClientRect();
    const w = b.max[0] - b.min[0] + margin, h = b.max[1] - b.min[1] + margin;
    const cover = opts?.cover;
    const pane = (typeof cover === "function" ? cover() : cover?.getBoundingClientRect?.()) ?? null;
    let covered = pane?.width ? Math.max(0, Math.min(pane.right, r.right) - r.left) : 0, coveredRight = 0;
    if (pane?.width && pane.left > r.left + r.width / 2) { covered = 0; coveredRight = Math.max(0, r.right - Math.max(pane.left, r.left)); }
    if (covered + coveredRight > r.width * 0.7) covered = coveredRight = 0;
    cam.scale = Math.max(w / Math.max(r.width - covered - coveredRight, 1), h / Math.max(r.height, 1));
    cam.cx = (b.min[0] + b.max[0]) / 2 - ((covered - coveredRight) / 2) * cam.scale; cam.cy = (b.min[1] + b.max[1]) / 2;
    fitCam = { cx: cam.cx, cy: cam.cy, scale: cam.scale };
    applyCamera();
  }
  const refit = () => fit(fitBox);
  return { cam, box, applyCamera, toWorld, zoomAt, panBy, fit, isFitted, refit };
}
