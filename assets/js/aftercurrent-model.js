// Aftercurrent's lattice model: parameters, starting states, brushes, the CPU solver, and snapshot files. Each cell is a
// complex oscillator coupled to its four neighbours; `z` holds real and imaginary parts in turn. No DOM.
// Parameters: [label, minimum, maximum, step].
export const ranges = {
  mu: ["Gain μ", -1, 2, .01],
  omega: ["Natural ω", -5, 5, .01],
  sigma: ["Disorder σ", 0, 2, .01],
  beta: ["Nonlinear β", -4, 4, .01],
  K: ["Coupling K", 0, 2, .01],
  alpha: ["Reactive α", -4, 4, .01],
  F: ["Drive F", 0, 3, .01],
  wd: ["Drive ωd", -5, 5, .01],
  dt: ["Step Δt", .005, .1, .005],
};
export const presets = [
  "Counter-rotating spirals",
  "Synchronization",
  "Spiral formation",
  "Wave interference",
  "Turbulence",
  "Vortex ring",
];
export const sizes = [64, 96, 128, 256];
export const artModes = [
  "Electric Nebula",
  "Liquid Electricity",
  "Mathematical Hallucination",
  "Living Circuitry",
];
export const modes = [...artModes, "Flow", "Storm", "Crystal"];
/** Whether a view folds or transforms the field, so a pointer cannot edit cells directly. */
export const projection = (mode) =>
  mode === "Mathematical Hallucination" || mode === "Crystal";
// Display settings: [label, minimum, maximum, step]. They never change the simulation.
export const visuals = {
  persistence: ["Persistence", 0, .96, .01],
  intensity: ["Intensity", .1, 3, .01],
  contrast: ["Contrast", .2, 3, .01],
  offset: ["Phase offset", -3.15, 3.15, .01],
};
/** A new world: preset `id` (index in presets), size `n`, and a seed that makes its random start repeatable. */
export function make(id, n, seed = 7021) {
  let p = {
    mu: 1,
    omega: 2,
    sigma: 0,
    beta: .8,
    K: .5,
    alpha: 0,
    F: 1,
    wd: 2,
    dt: .05,
    periodic: false,
  };
  Object.assign(
    p,
    [{}, { sigma: .035, K: .75, beta: 0, periodic: true }, {}, {
      mu: -.005,
      alpha: 2,
      K: 1.5,
      wd: 1.55,
      beta: 0,
    }, { alpha: 2, beta: -2, K: .35, periodic: true }][id],
  );
  let rng = seed,
    rand =
      () => ((rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296);
  let z = new Float32Array(2 * n * n), map = new Float32Array(4 * n * n);
  for (let i = 0; i < n * n; i++) {
    let x = (i % n + .5) / n - .5, y = (Math.floor(i / n) + .5) / n - .5;
    let a = Math.hypot(x + .22, y),
      b = Math.hypot(x - .22, y),
      r = id === 2 ? Math.hypot(x, y) : Math.min(a, b);
    let phi = id === 2
      ? Math.atan2(y, x)
      : Math.atan2(y, x + .22) - Math.atan2(y, x - .22);
    phi -= 65 * r;
    let amp = Math.tanh(r * n / 2);
    if (id === 5) {
      let radius = 1;
      phi = 0;
      for (let k = 0; k < 8; k++) {
        const angle = (k + .5) * Math.PI / 4,
          dx = x - .2 * Math.cos(angle),
          dy = y - .2 * Math.sin(angle);
        phi += (k % 2 ? -1 : 1) * Math.atan2(dy, dx);
        radius = Math.min(radius, Math.hypot(dx, dy));
      }
      phi -= 49 * radius;
      amp = Math.tanh(radius * n / 2);
      map[4 * i + 1] = .24 * Math.sin(4 * Math.atan2(y, x)) *
        Math.min(1, 8 * Math.hypot(x, y));
    }
    if (id === 1 || id === 4) {
      phi = (rand() - .5) * (id === 1 ? 5.4 : 2 * Math.PI);
      amp = 1;
    }
    if (id === 3) {
      amp = 0;
      if (Math.hypot(Math.abs(x * n) - Math.min(12, n * .15), y * n) < 2.6) {
        map[4 * i + 2] = 1;
      }
    }
    z[2 * i] = amp * Math.cos(phi);
    z[2 * i + 1] = amp * Math.sin(phi);
    if (id === 0) map[4 * i + 1] = .09 * Math.tanh(30 * x);
    map[4 * i] = Math.sqrt(12) * (rand() - .5);
  }
  return {
    id,
    n,
    seed,
    rng,
    p,
    z,
    map,
    t: 0,
    probes: id === 3
      ? [-4, 4].map((d) => [n / 2 + d, n / 2])
      : [.36, .64].map((x) => [Math.floor(x * n), Math.floor(n * .54)]),
    view: {
      mode: artModes[[0, 3, 1, 0, 1, 0][id]],
      persistence: .22,
      intensity: id === 3 ? 2.6 : 1,
      contrast: id === 3 ? .48 : 1,
      offset: 0,
      markers: id !== 1 && id !== 4,
      probes: true,
      legend: true,
    },
  };
}
// Each map texel holds normalized disorder, detuning and the complex drive weight.
/** Apply one brush stroke of radius `r` at cell x, y, in place. "Vortex pair" and "Impulse" change the field; the rest change `map`. */
export function paint(s, tool, x, y, r, strength, phase) {
  let { n, z, map } = s;
  for (let j = 0; j < n * n; j++) {
    let d = Math.hypot(j % n - x, Math.floor(j / n) - y);
    if (d >= r) continue;
    let w = strength * (1 + Math.cos(Math.PI * d / r)) / 2;
    if (tool === "Vortex pair") {
      // A compact vortex dipole. Smooth the phase to zero outside both cores.
      const dx = j % n - x - .5, dy = Math.floor(j / n) - y - .5;
      const u = dx * Math.cos(phase) + dy * Math.sin(phase),
        v = dy * Math.cos(phase) - dx * Math.sin(phase);
      const gap = r * .33;
      const turn = Math.atan2(-2 * gap * v, u * u + v * v - gap * gap);
      const edge = Math.max(0, Math.min(1, (1 - d / r) * 2));
      const taper = edge * edge * (3 - 2 * edge);
      const near = Math.hypot(Math.abs(u) - gap, v);
      const angle = taper *
        ((strength < 0 ? -turn : turn) - .5 * Math.abs(strength) * near);
      const gain = 1 - taper * (1 - Math.tanh(near / 1.7));
      const a = z[2 * j], b = z[2 * j + 1];
      z[2 * j] = gain * (a * Math.cos(angle) - b * Math.sin(angle));
      z[2 * j + 1] = gain * (a * Math.sin(angle) + b * Math.cos(angle));
    } else if (tool === "Detune") map[4 * j + 1] = w;
    else if (tool === "Erase") map.fill(0, 4 * j + 1, 4 * j + 4);
    else if (tool === "Drive") {
      map[4 * j + 2] = w * Math.cos(phase);
      map[4 * j + 3] = w * Math.sin(phase);
    } else if (tool === "Impulse") {
      z[2 * j] += w * Math.cos(phase);
      z[2 * j + 1] += w * Math.sin(phase);
    }
  }
}
/** dz/dt of every cell at time `t`. Edges wrap when `p.periodic`; otherwise an edge cell is its own missing neighbour. */
export function derivative(
  s,
  z = s.z,
  t = s.t,
  d = new Float32Array(z.length),
) {
  const { n, p, map } = s,
    { mu, omega, sigma, beta, K, alpha, F, wd, periodic } = p;
  let c = F * Math.cos(wd * t), h = F * Math.sin(wd * t);
  for (let i = 0; i < z.length; i += 2) {
    let x = z[i],
      y = z[i + 1],
      r = x * x + y * y,
      w = omega + sigma * map[2 * i] + map[2 * i + 1] - beta * r;
    let l = i % (2 * n) ? i - 2 : periodic ? i + 2 * n - 2 : i,
      a = (i + 2) % (2 * n) ? i + 2 : periodic ? i - 2 * n + 2 : i,
      u = i >= 2 * n ? i - 2 * n : periodic ? i + z.length - 2 * n : i,
      b = i + 2 * n < z.length
        ? i + 2 * n
        : periodic
        ? i - z.length + 2 * n
        : i;
    let X = z[l] + z[a] + z[u] + z[b] - 4 * x,
      Y = z[l + 1] + z[a + 1] + z[u + 1] + z[b + 1] - 4 * y;
    d[i] = (mu - r) * x - w * y + K * (X - alpha * Y) + c * map[2 * i + 2] -
      h * map[2 * i + 3];
    d[i + 1] = (mu - r) * y + w * x + K * (Y + alpha * X) + h * map[2 * i + 2] +
      c * map[2 * i + 3];
  }
  return d;
}
// Work arrays per world, so step() allocates once.
const buffers = new WeakMap();
/** One fourth-order Runge-Kutta step of length `h`, in place. */
export function step(s, h) {
  let { z, t } = s;
  if (!buffers.has(s)) {
    buffers.set(
      s,
      Array.from({ length: 3 }, () => new Float32Array(z.length)),
    );
  }
  let [q, d, sum] = buffers.get(s);
  for (let k = 0; k < 4; k++) {
    derivative(s, k ? q : z, t + (k === 0 ? 0 : k === 3 ? h : h / 2), d);
    for (let i = 0; i < z.length; i++) {
      sum[i] = k ? sum[i] + (k === 3 ? 1 : 2) * d[i] : d[i];
      if (k === 3) z[i] += h * sum[i] / 6;
      else q[i] = z[i] + (k === 2 ? h : h / 2) * d[i];
    }
  }
  s.t += h;
}
/** A version 1 snapshot of one or two worlds as plain JSON data (format: toys/README.md). */
export function save(worlds, name) {
  return {
    version: 1,
    name,
    created: new Date().toISOString(),
    worlds: worlds.map((s) => ({
      ...s,
      z: Array.from(s.z),
      map: Array.from(s.map),
    })),
  };
}
/** The worlds of a snapshot file, or an error. Every number is range-checked: files are untrusted. */
export function validate(file) {
  const check = (b) => {
    if (!b) throw Error("Invalid Aftercurrent snapshot");
  };
  const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  check(
    file.version === 1 && typeof file.name === "string" && file.name.trim() &&
      file.name.length <= 100 && Number.isFinite(Date.parse(file.created)) &&
      Array.isArray(file.worlds) && [1, 2].includes(file.worlds.length),
  );
  return file.worlds.map((s) => {
    const { n, id, seed, t, p, view, z, map, probes } = s;
    check(
      sizes.includes(n) && Number.isInteger(id) && presets[id] &&
        [seed, s.rng].every((v) =>
          Number.isInteger(v) && num(v, 0, 4294967295)
        ) && num(t, 0, 1e10),
    );
    check(
      n === file.worlds[0].n && t === file.worlds[0].t &&
        p.dt === file.worlds[0].p.dt,
    );
    for (let [obj, spec] of [[p, ranges], [view, visuals]]) {
      for (let [key, [, min, max]] of Object.entries(spec)) {
        check(num(obj[key], min, max));
      }
    }
    check(
      modes.includes(view.mode) &&
        [p.periodic, view.legend, view.probes, view.markers].every((v) =>
          typeof v === "boolean"
        ),
    );
    check(
      Array.isArray(probes) && probes.length === 2 &&
        probes.every((a) =>
          Array.isArray(a) && a.length === 2 &&
          a.every((v) => Number.isInteger(v) && num(v, 0, n - 1))
        ),
    );
    for (let [arr, len, max] of [[z, 2, 32], [map, 4, 3]]) {
      check(
        Array.isArray(arr) && arr.length === len * n * n &&
          arr.every((v) => num(v, -max, max)),
      );
    }
    for (let j = 0; j < z.length; j += 2) {
      check(Math.hypot(Math.fround(z[j]), Math.fround(z[j + 1])) < 32);
    }
    return { ...s, z: new Float32Array(z), map: new Float32Array(map) };
  });
}
/** Whether a message from an embedding page is a well-formed impulse. */
export function validImpulse(d) {
  return d?.protocol === "toybench-v1" && d.type === "aftercurrent:impulse" &&
    [d.x, d.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) &&
    (d.strength === undefined ||
      Number.isFinite(d.strength) && Math.abs(d.strength) <= 3);
}
