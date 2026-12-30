// One mapping drives the raster, probe anchors, brush and pointer coordinates.
/** The mapping for a stage of w by h pixels: split for two worlds, turned a quarter when tall, cropped unless `fit`. */
export function camera(w, h, split, fit) {
  const stacked = split && h > w;
  const width = w / (split && !stacked ? 2 : 1), height = h / (stacked ? 2 : 1);
  const turn = height > width * 1.35;
  const size = Math.max(
    1,
    fit ? Math.min(width, height) : Math.max(width, height),
  );
  const left = (width - size) / 2, top = (height - size) / 2;
  const clamp = (a, max) => Math.max(0, Math.min(max, a));
  return {
    width,
    height,
    size,
    left,
    top,
    turn,
    origin: (col) => stacked ? [0, col * height] : [col * width, 0],
    project: (
      x,
      y,
    ) => [left + size * (turn ? 1 - y : x), top + size * (turn ? x : y)],
    pick(x, y, n) {
      const col = split ? +(stacked ? y >= height : x >= width) : 0;
      let u = (x - (stacked ? 0 : col * width) - left) / size;
      let v = (y - (stacked ? col * height : 0) - top) / size;
      return {
        col,
        inside: u >= 0 && u <= 1 && v >= 0 && v <= 1,
        x: clamp(Math.floor(n * (turn ? v : u)), n - 1),
        y: clamp(Math.floor(n * (turn ? 1 - u : v)), n - 1),
      };
    },
  };
}
/** The camera of the page's stage as it is now. */
export function viewport($, split) {
  let stage = $("stage"),
    fit = $("fit").getAttribute("aria-pressed") === "true";
  return camera(stage.clientWidth, stage.clientHeight, split, fit);
}
