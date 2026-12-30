// Draws one probe on the field: its dial, phase vector and recent voltage.
const tau = Math.PI * 2;
// Phase increases counterclockwise. All distances are in CSS pixels.
export function drawProbe(
  ctx,
  x,
  y,
  j,
  sample,
  history,
  id,
  ink,
  light,
  dark,
  box,
  font,
  selected,
) {
  const { width, height } = box;
  if (!sample || x < 0 || y < 0 || x > width || y > height) return;
  const small = width < 560 || height < 380;
  const radius = small ? 15 : 19;
  const side = x > width - 110 ? -1 : x < 110 ? 1 : j ? -1 : 1;
  const up = y < 57 ? 1 : -1;
  const length = small ? 37 : 64;
  const live = Number.isFinite(sample.phi);
  const angle = -sample.phi;
  ctx.save();
  ctx.translate(x, y);
  function arc(r, a, b, style, weight, alpha = 1) {
    ctx.beginPath();
    ctx.arc(0, 0, r, a, b);
    ctx.strokeStyle = style;
    ctx.lineWidth = weight;
    ctx.globalAlpha = alpha;
    ctx.stroke();
  }
  function dot(x, y, r, style) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = style;
    ctx.fill();
  }
  ctx.globalAlpha = .77;
  dot(0, 0, radius + 2, dark);
  arc(radius, 0, tau, ink, 1.2, .68);
  for (let i = 0; i < 4; i++) {
    arc(
      radius + 4,
      i * tau / 4 - .17,
      i * tau / 4 + .17,
      light,
      1.5,
      selected ? 1 : .55,
    );
  }
  // Amplitude controls the needle length, with saturation above 1.5.
  if (live) {
    for (let k = 12; k > 0; k--) {
      const a = angle + (sample.w < 0 ? -1 : 1) * (k - .5) * .145;
      arc(radius, a - .082, a + .082, ink, 2.6, 1 - k / 13);
    }
    const dx = Math.cos(angle), dy = Math.sin(angle);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      dx * radius * Math.min(1, sample.r / 1.5),
      dy * radius * Math.min(1, sample.r / 1.5),
    );
    ctx.stroke();
    ctx.shadowColor = ink;
    ctx.shadowBlur = 8;
    dot(radius * dx, radius * dy, 4, ink);
    dot(radius * dx, radius * dy, 2.1, light);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  dot(0, 0, 2.3, light);
  let x0 = side * (radius + 10), y0 = up * (radius + 10);
  const trace = width > 290 &&
    Math.abs(x + side * (radius + length + 20) - width / 2) < width / 2;
  const total = trace ? length + 25 : 20;
  ctx.beginPath();
  ctx.moveTo(side * radius * .76, up * radius * .76);
  ctx.lineTo(x0, y0);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = .86;
  ctx.fillStyle = dark;
  ctx.fillRect(x0, y0 - 10, side * total, 20);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  ctx.fillRect(x0, y0 - 10, side * 2, 20);
  ctx.fillStyle = light;
  ctx.font = "bold 12px " + font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AB"[j], x0 + side * 11, y0 + .5);
  if (trace) {
    let start = x0 + (side > 0 ? 21 : -21 - length);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const count = Math.min(
      history.length,
      Math.ceil(
        6 / Math.max(.005, history.at(-1)?.t - history.at(-2)?.t || .05),
      ),
    );
    for (let k = 0; k < count; k++) {
      let v = history[history.length - count + k].values[id]?.[j]?.x;
      if (Number.isFinite(v)) {
        ctx.lineTo(
          start + length * k / count,
          y0 - 6 * Math.max(-1.4, Math.min(1.4, v)),
        );
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}
