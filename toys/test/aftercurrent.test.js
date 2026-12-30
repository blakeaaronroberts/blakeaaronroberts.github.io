// The lattice solver, field statistics and snapshots.
import {
  derivative,
  make,
  paint,
  save,
  step,
  validate,
} from "../../assets/js/aftercurrent-model.js";
import { fft, rms, stats } from "../../assets/js/aftercurrent-analysis.js";
const ok = (a) => {
  if (!a) throw Error("assertion failed");
};
Deno.test("isolated oscillator, independence, convergence", () => {
  function err(dt) {
    let s = make(2, 8);
    Object.assign(s.p, { K: 0, beta: 0, omega: 2 });
    s.z[0] = 1;
    s.z[1] = 0;
    for (let i = 0; i < 1 / dt; i++) step(s, dt);
    return Math.hypot(s.z[0] - Math.cos(2), s.z[1] - Math.sin(2));
  }
  ok(err(.05) < err(.1) / 5);
});
Deno.test("boundaries and uniform coherence", () => {
  let s = make(2, 8);
  s.z.fill(1);
  ok(Math.abs(stats(s).R - 1) < 1e-6);
  let d = derivative(s);
  ok(d.every((v, i) => v === d[i % 2]));
  s.z.fill(0);
  s.z[14] = 1;
  ok(derivative(s)[0] === 0);
  s.p.periodic = true;
  ok(derivative(s)[0] === s.p.K);
});
Deno.test("FFT, winding, replay, fork and snapshot", () => {
  let x = Float64Array.from(
    { length: 96 },
    (_, i) => Math.cos(6 * Math.PI * i / 96),
  );
  fft(x, new Float64Array(96));
  ok(Math.abs(x[3] - 48) < 1e-6);
  let a = make(0, 96), b = make(0, 96);
  let { plus, minus } = stats(a);
  ok(plus === 1 && minus === 1);
  step(a, .03);
  step(b, .03);
  ok(!rms(a, b));
  paint(a, "Impulse", 10, 20, 3, 1, 0);
  ok(rms(a, b) > 0);
  let file = JSON.parse(JSON.stringify(save([a, b], "test")));
  let c = validate(file)[0];
  ok(!rms(a, c) && a.t === c.t);
  file.worlds[0].z[0] = null;
  let rejected = false;
  try {
    validate(file);
  } catch {
    rejected = true;
  }
  ok(rejected);
});
