// Aftercurrent's Web Worker: owns the worlds, steps them on the GPU or CPU, and posts frames and measurements.
// One message in per frame: { steps, actions, palette, ... }, or init, worlds, config, restore, capture.
// The page can restore the last measured state (checkpoint) after an error.
import { derivative, make, paint, step } from "./aftercurrent-model.js";
import { rms, spatial, stats } from "./aftercurrent-analysis.js";
import { illustrate } from "./aftercurrent-art.js";
import { artModes } from "./aftercurrent-model.js";
import { createGPU } from "./aftercurrent-gpu.js";
let worlds = [],
  engines = [],
  metrics = [],
  checkpoint,
  last = 0,
  cpu = false,
  canvas,
  ctx;
function reset(list) {
  worlds = list;
  last = -Infinity;
  metrics = list.map((s) => stats(s));
  checkpoint = structuredClone(list);
  if (engines.length !== list.length || engines[0]?.size !== list[0].n) {
    engines.forEach((e) => e.close());
    engines = [];
    if (!cpu) {
      try {
        for (let s of list) {
          let e = createGPU(s.n);
          e.size = s.n;
          engines.push(e);
        }
      } catch (err) {
        console.warn(err);
        cpu = true;
        engines.forEach((e) => e.close());
        engines = [];
      }
    }
  }
  engines.forEach((e, i) => e.upload(worlds[i]));
}
function render(s, palette, frequency, other) {
  let { n, z, view: v } = s;
  if (canvas?.width !== n) {
    canvas = new OffscreenCanvas(n, n);
    ctx = canvas.getContext("2d");
  }
  let image = ctx.createImageData(n, n),
    storm = v.mode === "Storm",
    d = storm && !other ? derivative(s) : null;
  for (let i = 0; i < n * n; i++) {
    let x = z[2 * i], y = z[2 * i + 1], a = Math.sqrt(x * x + y * y);
    let f = ((Math.atan2(y, x) + v.offset) / (2 * Math.PI) + 1.5) % 1 * 6,
      k = Math.floor(f),
      l = (k + 1) % 6,
      w = f - k;
    if (other || frequency || storm) {
      a = other
        ? Math.hypot(x - other.z[2 * i], y - other.z[2 * i + 1])
        : frequency
        ? frequency.mag[i] / (frequency.peak || 1)
        : Math.hypot(d[i * 2], d[i * 2 + 1]) * .35;
      k = 2;
      l = 4;
      w = Math.min(1, a);
    } else a *= .72 + .28 * Math.cos(f * Math.PI / 3);
    let level = Math.min(1, v.intensity * a) ** v.contrast;
    for (let j = 0; j < 3; j++) {
      image.data[4 * i + j] = palette[18 + j] * (1 - level) +
        level * (palette[k * 3 + j] * (1 - w) + palette[l * 3 + j] * w);
    }
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.transferToImageBitmap();
}
function probes(s, e) {
  let d = e ? null : derivative(s);
  let samples = e ? e.sample(s) : s.probes.map(([x, y]) => {
    let i = 2 * (x + y * s.n);
    return [s.z[i], s.z[i + 1], d[i], d[i + 1]];
  });
  return samples.map(([x, y, u, v], j) => {
    let [a, b] = s.probes[j], k = 4 * (a + b * s.n), r = Math.hypot(x, y);
    return {
      x,
      y,
      r,
      phi: r > 1e-5 ? Math.atan2(y, x) : NaN,
      w: r > 1e-5 ? (x * v - y * u) / (r * r) : NaN,
      detune: s.p.sigma * s.map[k] + s.map[k + 1],
    };
  });
}
function read() {
  engines.forEach((e, i) => e.read(worlds[i]));
}
let separation = 0;
self.onmessage = ({ data: m }) => {
  try {
    if (m.init) {
      cpu = m.cpu;
      reset([make(0, cpu ? 96 : 256)]);
      if (cpu && worlds[0].n !== 96) reset([make(0, 96)]);
      postMessage({ init: worlds });
      return;
    }
    if (m.restore) {
      postMessage({ restored: checkpoint });
      return;
    } else if (m.worlds) reset(m.worlds);
    if (m.config) worlds.forEach((s, i) => Object.assign(s, m.config[i]));
    if (m.capture) {
      read();
      worlds.forEach((s) => stats(s));
      postMessage({ capture: worlds });
      return;
    }
    if (m.actions.length) {
      read();
      const changed = new Set();
      for (let a of m.actions) {
        let s = worlds[a.i];
        if (a.tool === "Inspect") {
          let k = 2 * (a.x + a.y * s.n);
          postMessage({ inspect: [a.x, a.y, s.z[k], s.z[k + 1]] });
          continue;
        }
        paint(s, a.tool, a.x, a.y, a.radius, a.strength, a.phase);
        changed.add(a.i);
      }
      for (let i of changed) {
        metrics[i] = stats(worlds[i]);
        engines[i]?.upload(worlds[i]);
      }
      last = -Infinity;
    }
    let h = 0, history = [];
    for (let j = 0; j < m.steps; j++) {
      let dt = worlds[0].p.dt;
      let parts = Math.max(
        ...worlds.map(({ p }, i) =>
          Math.ceil(
            dt *
              (Math.abs(p.omega) + 8 * p.K * (1 + Math.abs(p.alpha)) +
                (1 + Math.abs(p.beta)) *
                  Math.max(2, (metrics[i]?.max || 1) ** 2) +
                5) /
              1.8,
          )
        ),
      );
      h = dt / parts;
      worlds.forEach((s, i) => {
        for (let k = 0; k < parts; k++) (engines[i]?.step || step)(s, h);
      });
      history.push({
        t: worlds[0].t,
        values: worlds.map((s, i) => probes(s, engines[i])),
      });
    }
    let diff = m.diff && worlds.length === 2;
    let measure = performance.now() - last > 220 || !m.steps || diff ||
      worlds.some((s) => s.view.mode === "Crystal");
    if (measure) {
      read();
      metrics = worlds.map((s) => {
        const values = stats(s);
        if (s.view.mode === "Crystal" || m.spectrum) {
          Object.assign(values, spatial(s));
        }
        return values;
      });
      separation = worlds.length === 2 ? rms(...worlds) : 0;
      last = performance.now();
      if (!m.actions.length) checkpoint = structuredClone(worlds);
    }
    let frames = worlds.map((s, i) => {
      if (!diff && artModes.includes(s.view.mode)) {
        return illustrate(
          s,
          engines[i],
          m.artPalette,
          m.resolution,
          m.visibleRows,
          m.artPalCss,
        );
      }
      if (diff || s.view.mode === "Crystal" || !engines[i]) {
        return render(
          s,
          m.palette,
          s.view.mode === "Crystal" ? metrics[i] : null,
          diff ? worlds[1 - i] : null,
        );
      }
      return engines[i].frame(s, m.palette);
    });
    postMessage({
      frames,
      history,
      h,
      t: worlds[0].t,
      cpu,
      separation,
      // The transform image stays in the worker. Only send scalar peaks and marker positions.
      metrics: measure ? metrics.map(({ mag, ...summary }) => summary) : null,
      samples: history.at(-1)?.values ||
        worlds.map((s, i) => probes(s, engines[i])),
    }, frames);
  } catch (err) {
    if (err.message.includes("context lost")) {
      cpu = true;
      engines = [];
      reset(structuredClone(checkpoint));
    }
    postMessage({ error: err.message });
  }
};
