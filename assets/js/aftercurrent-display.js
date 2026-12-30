// Aftercurrent's canvases on the page: the field with its probes and legend, and the instrument charts. Browser only.
import { viewport } from "./aftercurrent-camera.js";
import { drawProbe } from "./aftercurrent-probe.js";
import { artModes, projection } from "./aftercurrent-model.js";
import { spectrum } from "./aftercurrent-analysis.js";
/** A number to `n` decimals, or a dash. */
export const fmt = (v, n = 3) => Number.isFinite(v) ? v.toFixed(n) : "—";
// Resolved token colours read from computed style at call time, in palette order.
// Canvas drawing takes these strings directly; the worker and GPU take palette() numbers.
export function paletteCss(dark = false) {
  let style = getComputedStyle(document.body);
  let prefix = !dark && document.body.classList.contains("quarto-light")
    ? "--fig-"
    : "--fig-dark-";
  return [
    "accent",
    "flow",
    "high",
    "unknown",
    "highlight",
    "ink",
    "background",
    "grid",
  ].map((k) => style.getPropertyValue(prefix + k).trim());
}
/** The same colours as flat RGB numbers, 0 to 255, for the worker and the GPU. */
export function palette(dark = false) {
  let tmp = document.createElement("canvas").getContext("2d");
  return paletteCss(dark).flatMap((c) => {
    tmp.fillStyle = c;
    tmp.fillRect(0, 0, 1, 1);
    return Array.from(tmp.getImageData(0, 0, 1, 1).data.slice(0, 3));
  });
}
const color = (css, i) => css[i];
function surface(c, w, h) {
  let ratio = devicePixelRatio || 1;
  let x = Math.round(w * ratio), y = Math.round(h * ratio);
  if (c.width !== x || c.height !== y) {
    c.width = x;
    c.height = y;
  }
  let ctx = c.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}
const layers = [];
/** Draw the newest frames on the stage, with legend, defect markers, brush and probes. */
export function field(
  $,
  worlds,
  data,
  index,
  pal,
  cursor,
  brush,
  fresh,
  history,
  probe,
  artPalette,
) {
  let stage = $("stage"), canvas = $("field"), layout = $("layout").value;
  let pair = worlds.length === 2,
    split = pair && layout === "Side by side",
    diff = pair && layout === "Difference";
  let ids = split ? [0, 1] : [index], s = worlds[index], legend = $("legend");
  legend.hidden = $("ac").classList.contains("clean") || !s.view.legend;
  const label = diff
    ? "|A − B|  ·  RMS " + fmt(data.separation)
    : artModes.includes(s.view.mode)
    ? s.view.mode + " · " +
      [
        "phase current",
        "voltage relief",
        "folded phase",
        "neighbor coupling",
      ][artModes.indexOf(s.view.mode)]
    : s.view.mode === "Crystal"
    ? "log(1 + |FFT|)  ·  cycles / lattice"
    : s.view.mode === "Storm"
    ? "|dz/dt|  ·  + / − winding"
    : "−π     ·     0     ·     +π     /     |z| max " +
      fmt(data.metrics[index].max, 2);
  if (legend.textContent !== label) legend.textContent = label;
  const box = viewport($, split), { size, width, height, left, top } = box;
  const w = stage.clientWidth, h = stage.clientHeight;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  let ctx = surface(canvas, w, h);
  ctx.fillStyle = color(pal, 6);
  ctx.fillRect(0, 0, w, h);
  const font = getComputedStyle(document.body).getPropertyValue(
    "--ui-font-mono",
  );
  ids.forEach((id, col) => {
    let { n, view: v, probes } = worlds[id],
      m = data.metrics[id],
      unit = size / n,
      frame = data.frames[id];
    let layer = layers[id] ??= document.createElement("canvas");
    let buf = layer.getContext("2d");
    if (layer.width !== frame.width || layer.key !== frame.key) {
      layer.width = layer.height = frame.width;
      layer.key = frame.key;
      layer.ready = false;
    }
    if (fresh || !layer.ready) {
      buf.save();
      buf.globalAlpha = layer.ready ? v.persistence ? 1 - v.persistence : 1 : 1;
      if (frame.flip) {
        buf.translate(0, n);
        buf.scale(1, -1);
      }
      buf.drawImage(frame, 0, 0);
      buf.restore();
      layer.ready = true;
    }
    ctx.save();
    ctx.translate(...box.origin(col));
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    ctx.save();
    ctx.translate(left, top);
    if (box.turn) {
      ctx.translate(size, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.imageSmoothingQuality = "medium";
    ctx.drawImage(layer, 0, 0, size, size);
    ctx.restore();
    const colors = artModes.includes(v.mode) ? artPalette : pal;
    ctx.font = "bold 13px " +
      getComputedStyle(document.body).getPropertyValue("--fig-font");
    function core(x, y, sign) {
      // Positive winding follows the clockwise traversal used by stats().
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, sign);
      const ink = color(colors, sign > 0 ? 2 : 0);
      ctx.fillStyle = color(colors, 6);
      ctx.globalAlpha = .84;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, .28, Math.PI * 2 - .38);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(10, 1);
      ctx.lineTo(5, -4);
      ctx.lineTo(12, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = color(colors, 5);
      ctx.fillRect(-3.5, -.9, 7, 1.8);
      if (sign > 0) ctx.fillRect(-.9, -3.5, 1.8, 7);
      ctx.restore();
    }
    if (!$("panel").hidden && !diff && !projection(v.mode)) {
      if (v.markers) {
        for (let [x, y, sign] of m.defects) {
          const [px, py] = box.project(x / n, y / n);
          if (m.defects.length > 40) {
            ctx.fillStyle = color(colors, sign > 0 ? 2 : 0);
            ctx.fillRect(px - 1, py - 1, 2, 2);
          } else core(px, py, sign);
        }
      }
      if (v.probes) {
        probes.forEach(([x, y], j) =>
          drawProbe(
            ctx,
            ...box.project((x + .5) / n, (y + .5) / n),
            j,
            data.samples[id][j],
            history,
            id,
            color(colors, j ? 2 : 0),
            color(colors, 5),
            color(colors, 6),
            box,
            font,
            j === probe,
          )
        );
      }
    }
    if (
      !$("panel").hidden && $("tool").value !== "Probe" && cursor?.id === id &&
      !projection(v.mode)
    ) {
      const [cx, cy] = box.project((cursor.x + .5) / n, (cursor.y + .5) / n);
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        $("tool").value === "Inspect" ? 4 : Math.max(3, unit * brush.radius),
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = color(colors, 6);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = color(colors, 5);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (pair && !$("panel").hidden) {
      ctx.fillStyle = color(pal, 6);
      ctx.fillRect(width - 90, 0, 90, 24);
      ctx.fillStyle = color(pal, 5);
      ctx.fillText(diff ? "|A − B|" : "World " + "AB"[id], width - 84, 17);
    }
    if (!legend.hidden && !diff && v.mode === "Flow") {
      const grad = ctx.createLinearGradient(width * .3, 0, width * .7, 0);
      for (let i = 0; i <= 6; i++) grad.addColorStop(i / 6, color(pal, i % 6));
      ctx.fillStyle = grad;
      ctx.fillRect(width * .3, height - 7, width * .4, 5);
    }
    ctx.restore();
  });
}
/** Fill in the numbers and draw the trace, phase and spectrum charts for world `i`. */
export function instruments($, data, hist, i, pal, opt) {
  let m = data.metrics[i], sample = data.samples[i], dt = opt.dt;
  $("values").textContent =
    sample.map((v, j) =>
      "AB"[j] + "  x " + fmt(v.x) + "  y " + fmt(v.y) + "  |z| " + fmt(v.r) +
      "\n   φ " + fmt(v.phi) + "  ω " + fmt(v.w) + "  δω " + fmt(v.detune)
    ).join("\n") +
    "\nR " + fmt(m.R) + "  M " + m.M + "  defects +" + m.plus + " / −" +
    m.minus + "\n⟨A⟩ " + fmt(m.A) + "  ⟨A²⟩ " + fmt(m.Q) + "\nk (" + m.kx +
    ", " + m.ky + ")  λ " + (m.wave === Infinity ? "∞" : fmt(m.wave, 1)) +
    " cells";
  let rows = hist.slice(-Math.round(opt.window / dt));
  let time = "t " + fmt(rows[0]?.t, 2) + " – " + fmt(rows.at(-1)?.t, 2);
  function chart(id, sets, scale, caption, portrait = false) {
    let c = $(id), w = c.clientWidth, h = c.clientHeight;
    if (!w) return;
    let ctx = surface(c, w, h);
    ctx.fillStyle = color(pal, 6);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color(pal, 7);
    for (let j = 1; j < 8; j++) {
      ctx.fillRect(j * w / 8, 0, 1, h);
      if (j < 4) ctx.fillRect(0, j * h / 4, w, 1);
    }
    if (!scale) {
      scale = .001;
      for (let set of sets) {
        for (let v of set) {
          if (portrait) scale = Math.max(scale, Math.abs(v.x), Math.abs(v.y));
          else if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v));
        }
      }
    }
    sets.forEach((set, k) => {
      ctx.strokeStyle = color(pal, k ? 2 : 0);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      let move = true;
      for (let j = 0; j < set.length; j++) {
        let x = portrait
            ? w / 2 + set[j].x * h * .45 / scale
            : j * w / (set.length - 1),
          y = h * (.5 - .45 * (portrait ? set[j].y : set[j]) / scale);
        if (!Number.isFinite(y)) {
          move = true;
          continue;
        }
        if (move) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        move = false;
        if (portrait) {
          ctx.globalAlpha = (1 - opt.trail) + opt.trail * j / set.length;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
    c.nextElementSibling.textContent = caption + " · ±" + fmt(scale);
  }
  let traces = [0, 1].map((k) => rows.map((r) => r.values[i][k]));
  let signals = traces.map((set) => set.map((v) => v[$("signal").value]));
  chart("trace", signals, opt.scale, time);
  chart(
    "portrait",
    traces.map((v) => v.slice(-Math.round(opt.length / dt))),
    opt.scale,
    "x × y · " + opt.length + " t",
    true,
  );
  let spec = $("frequency").clientWidth
    ? signals.map((v) => spectrum(v, dt))
    : [];
  chart(
    "frequency",
    spec.map((s) =>
      s?.mag.map((v) =>
        $("log").checked ? 20 * Math.log10(Math.max(1e-6, v)) : v
      ) || []
    ),
    0,
    spec[0]
      ? "L " + spec[0].n + " · Δt " + dt + " · Δf " + fmt(spec[0].df) +
        " · f ≤ " + fmt(.5 / dt, 1) +
        "\nA / B " + spec.map((v) => fmt(v.f)).join(" / ") + " cycles/t" +
        ($("log").checked ? " · dB" : "")
      : "Collecting samples",
  );
  let delta = rows.map((r) => {
    let d = r.values[i][0].phi - r.values[i][1].phi;
    return Math.atan2(Math.sin(d), Math.cos(d));
  });
  chart(
    "phase",
    [delta],
    Math.PI,
    "Δφ " +
      fmt(
        delta.at(-1) ??
          Math.atan2(
            Math.sin(sample[0].phi - sample[1].phi),
            Math.cos(sample[0].phi - sample[1].phi),
          ),
      ) + " rad · " + time,
  );
  chart("coherence", [rows.map((r) => r.R[i])], 1, "R · " + time);
  chart(
    "distance",
    [rows.map((r) =>
      $("logD").checked ? Math.log10(Math.max(1e-12, r.D)) : r.D
    )],
    0,
    ($("logD").checked ? "log₁₀ D · " : "D · ") +
      fmt(
        $("logD").checked
          ? Math.log10(Math.max(1e-12, data.separation))
          : data.separation,
        6,
      ) +
      " · " + time,
  );
}
