// Still Point's water surface: a damped wave equation on a grid. Pure; no DOM.
/** A flat field: height and velocity per cell, and a spare buffer that stepField swaps in. */
export function createField(columns = 128, rows = 80) {
  return {
    columns, rows,
    height: new Float32Array(columns * rows),
    velocity: new Float32Array(columns * rows),
    next: new Float32Array(columns * rows),
  };
}

/** Raise a smooth bump at x, y (0 to 1). Height is capped at 1.5. */
export function disturb(field, x, y) {
  const cx = 1 + x * (field.columns - 3);
  const cy = 1 + y * (field.rows - 3);
  const radius = 4;
  for (let row = Math.max(1, Math.floor(cy - radius)); row <= Math.min(field.rows - 2, Math.ceil(cy + radius)); row++) {
    for (let col = Math.max(1, Math.floor(cx - radius)); col <= Math.min(field.columns - 2, Math.ceil(cx + radius)); col++) {
      const distance = (col - cx) ** 2 + (row - cy) ** 2;
      const index = row * field.columns + col;
      field.height[index] = Math.min(1.5, field.height[index] + 0.65 * Math.exp(-distance / 3));
    }
  }
}

/**
 * One time step in place. Damping is stronger in the five cells next to an edge, so waves fade there instead of
 * reflecting. Returns the largest height or velocity: near zero, the page can stop drawing.
 */
export function stepField(field) {
  const { columns, rows, height, velocity, next } = field;
  let activity = 0;
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < columns - 1; x++) {
      const i = y * columns + x;
      const laplacian = height[i - 1] + height[i + 1] + height[i - columns] + height[i + columns] - 4 * height[i];
      const edge = Math.min(x, y, columns - 1 - x, rows - 1 - y);
      velocity[i] = (velocity[i] + 0.42 * laplacian) * (edge < 5 ? 0.985 : 0.997);
      next[i] = height[i] + velocity[i];
      activity = Math.max(activity, Math.abs(next[i]), Math.abs(velocity[i]));
    }
  }
  field.height = next;
  field.next = height;
  return activity;
}

/** The height at x, y (0 to 1), interpolated between the four nearest cells. */
export function sampleField(field, x, y) {
  const gx = Math.max(0, Math.min(1, x)) * (field.columns - 1);
  const gy = Math.max(0, Math.min(1, y)) * (field.rows - 1);
  const left = Math.floor(gx), top = Math.floor(gy);
  const right = Math.min(left + 1, field.columns - 1), bottom = Math.min(top + 1, field.rows - 1);
  const fx = gx - left, fy = gy - top;
  const a = field.height[top * field.columns + left], b = field.height[top * field.columns + right];
  const c = field.height[bottom * field.columns + left], d = field.height[bottom * field.columns + right];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** Flatten the field in place. */
export function clearField(field) {
  field.height.fill(0);
  field.next.fill(0);
  field.velocity.fill(0);
}
