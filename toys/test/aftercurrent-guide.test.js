// The physics claims of the Aftercurrent guide, section by section, checked against the solver.
import {
  derivative,
  make,
  paint,
  step,
} from "../../assets/js/aftercurrent-model.js";
import {
  rms,
  spatial,
  spectrum,
  stats,
} from "../../assets/js/aftercurrent-analysis.js";

function near(a, b, eps = 1e-5) {
  if (!(Math.abs(a - b) < eps)) {
    throw Error("received " + a + ", expected " + b);
  }
}
Deno.test("Guide §3 radial transient and AM to PM sign", () => {
  const s = make(2, 8);
  s.p.K = 0;
  s.z[0] = 1.1;
  s.z[1] = 0;
  for (let j = 0; j < 40; j++) step(s, .025);
  const a = Math.sqrt(1 / (1 + (1 / 1.21 - 1) * Math.exp(-2)));
  near(Math.hypot(s.z[0], s.z[1]), a);
  near(Math.atan2(s.z[1], s.z[0]), 1.2 + .8 * Math.log(a / 1.1));
});
Deno.test("Guide §6 uniform-mode AM and PM response", () => {
  const s = make(2, 8), eps = .001;
  s.z.fill(0);
  for (let j = 0; j < s.z.length; j += 2) s.z[j] = 1 + eps;
  for (let k = 0; k < 40; k++) step(s, .025);
  const [x, y] = s.z;
  near((Math.hypot(x, y) - 1) / eps, Math.exp(-2), .001);
  near((Math.atan2(y, x) - 1.2) / eps, -.8 * (1 - Math.exp(-2)), .001);
});
Deno.test("Guide §4 power balance under complex injection and heterogeneous detuning", () => {
  for (let periodic of [true, false]) {
    const s = make(0, 16);
    Object.assign(s.p, { periodic, alpha: 1.73, sigma: .3 });
    paint(s, "Drive", 6, 6, 4, 1.7, .8);
    s.t = .84;
    const { p, n, z, map, t } = s, d = derivative(s);
    let lhs = 0, rhs = 0;
    for (let j = 0; j < n * n; j++) {
      let i = 2 * j, x = z[i], y = z[i + 1], a = x * x + y * y;
      lhs += x * d[i] + y * d[i + 1];
      let b = p.F * Math.cos(t * p.wd), c = p.F * Math.sin(t * p.wd);
      rhs += (p.mu - a) * a + x * (b * map[4 * j + 2] - c * map[4 * j + 3]) +
        y * (c * map[4 * j + 2] + b * map[4 * j + 3]);
      for (
        let next of [
          (j % n === n - 1) ? (periodic ? j - n + 1 : j) : j + 1,
          (j >= n * n - n) ? (periodic ? j % n : j) : j + n,
        ]
      ) {
        rhs -= p.K * ((x - z[2 * next]) ** 2 + (y - z[2 * next + 1]) ** 2);
      }
    }
    near(lhs / (n * n), rhs / (n * n), 1e-6);
  }
});
Deno.test("Guide §§5, 9, 10 traveling wave, complex DFT sign, Parseval, coherence and FFT bins", () => {
  let s = make(2, 64);
  s.p.periodic = true;
  const r = 2 ** (-.25), w = 2 - .8 * r * r;
  for (let j = 0; j < 4096; j++) {
    s.z[2 * j] = r * Math.cos(j * Math.PI / 4);
    s.z[2 * j + 1] = r * Math.sin(j * Math.PI / 4);
  }
  let d = derivative(s);
  for (let j = 0; j < 4096; j++) {
    near(d[2 * j], -w * s.z[2 * j + 1]);
    near(d[2 * j + 1], w * s.z[2 * j]);
  }
  let { kx, ky, mag } = spatial(s);
  near(kx, 8);
  near(ky, 0);
  near(stats(s).R, 0);
  near(
    mag.reduce((sum, v) => sum + Math.expm1(v) ** 2, 0) / 4096 ** 2,
    stats(s).Q,
  );
  const f = spectrum(
    Array.from({ length: 800 }, (_, j) => Math.cos(.05 * j * 1.2)),
    .05,
  );
  near(f.n, 512);
  near(f.df, .0390625);
  near(f.f, .1953125);
});
Deno.test("Guide §6 finite-difference rotating-frame Jacobian, both eigenvector directions", () => {
  const s = make(4, 8), eps = .001;
  const flow = (u, v) => {
    for (let j = 0; j < 64; j++) {
      let a = Math.cos(Math.PI * j / 2);
      s.z[2 * j] = 1 + u * a;
      s.z[2 * j + 1] = v * a;
    }
    const d = derivative(s);
    return [d[0] + 4 * v, d[1] - 4 * (1 + u)];
  };
  for (const [u, v, a, b] of [[eps, 0, -2.7, 2.6], [0, eps, 1.4, -.7]]) {
    const p = flow(u, v), m = flow(-u, -v);
    near((p[0] - m[0]) / (2 * eps), a, .0003);
    near((p[1] - m[1]) / (2 * eps), b, .0003);
  }
});
Deno.test("Guide §§7,12,13 impulse RMS and driven rotating equilibrium", () => {
  let s = make(2, 64), b = structuredClone(s);
  paint(b, "Impulse", 32, 32, 1, 1, 0);
  near(rms(s, b), 1 / 64);
  Object.assign(s.p, { K: 0, beta: 0 });
  paint(s, "Drive", 0, 0, 1, 1, 0);
  const r = 1.324717957244746;
  s.z[0] = r;
  s.z[1] = 0;
  let d = derivative(s);
  near(d[0], 0);
  near(d[1], 2 * r);
  for (let j = 0; j < 40; j++) step(s, .025);
  near(s.z[0], r * Math.cos(2));
  near(s.z[1], r * Math.sin(2));
});
