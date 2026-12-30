// Whole experiments on the CPU solver: presets, spectra, limit cycles, and resuming a snapshot.
import {
  make,
  paint,
  save,
  step,
  validate,
  validImpulse,
} from "../../assets/js/aftercurrent-model.js";
import {
  rms,
  spatial,
  spectrum,
  stats,
} from "../../assets/js/aftercurrent-analysis.js";
function assert(v) {
  if (!v) throw Error("Aftercurrent assertion failed");
}
Deno.test("five presets at t=10", () => {
  for (let id = 0; id < 5; id++) {
    let s = make(id, 96), start = stats(s);
    for (let i = 0; i < 200; i++) step(s, .05);
    let { plus, minus, R, A } = stats(s);
    assert(Number.isFinite(A));
    if (id === 0) assert(plus === 1 && minus === 1);
    if (id === 1) assert(R > .8 && start.R < .25);
    if (id === 2) assert(plus === 1 && minus === 0);
    if (id === 3) assert(Math.hypot(s.z[9312], s.z[9313]) > .1);
    if (id === 4) assert(plus > 50 && minus > 50 && R < .25);
  }
});
Deno.test("compound spatial and temporal frequency peaks", () => {
  let s = make(0, 64);
  for (let i = 0; i < 4096; i++) {
    let phi = 2 * Math.PI * (2 * (i % 64) - 3 * Math.floor(i / 64)) / 64;
    s.z[2 * i] = Math.cos(phi);
    s.z[2 * i + 1] = Math.sin(phi);
  }
  let { kx, ky } = spatial(s);
  assert(kx === 2 && ky === -3);
  let a = Array.from({ length: 512 }, (_, i) => Math.sin(2 * Math.PI * i / 32));
  assert(spectrum(a, 1).f === 1 / 32);
});
Deno.test("analytic limit cycle and undefined phases", () => {
  let s = make(2, 8);
  s.p.K = 0;
  s.z.fill(0);
  assert(!stats(s).M);
  s.z[0] = .1;
  for (let i = 0; i < 300; i++) step(s, .05);
  let x = s.z[0], y = s.z[1];
  assert(Math.abs(Math.hypot(x, y) - 1) < 1e-5);
  step(s, .01);
  assert(
    Math.abs(
      Math.atan2(x * s.z[1] - y * s.z[0], x * s.z[0] + y * s.z[1]) / .01 - 1.2,
    ) < .001,
  );
  assert(s.z[2] === 0);
});
Deno.test("drive and detuning survive resume, erase removes both", () => {
  let s = make(0, 64);
  paint(s, "Drive", 0, 0, 5, 2, .5);
  paint(s, "Detune", 0, 0, 4, .3, 0);
  let [b] = validate(save([s], "sample"));
  for (let i = 0; i < 10; i++) {
    step(s, .025);
    step(b, .025);
  }
  assert(!rms(s, b));
  paint(s, "Erase", 0, 0, 3, 0, 0);
  assert(s.map[1] === 0 && s.map[2] === 0 && s.map[3] === 0);
});
Deno.test("malformed files and messages", () => {
  let file = save([make(0, 64)], "sample");
  for (
    let patch of [{ version: 0 }, { worlds: [] }, { name: "" }, {
      worlds: [{ ...file.worlds[0], n: 65535 }],
    }, { worlds: [{ ...file.worlds[0], map: [] }] }]
  ) {
    let error = false;
    try {
      validate({ ...file, ...patch });
    } catch {
      error = true;
    }
    assert(error);
  }
  let d = { protocol: "toybench-v1", type: "aftercurrent:impulse", x: 0, y: 1 };
  assert(validImpulse(d));
  for (
    let patch of [
      { type: "bad" },
      { protocol: "other" },
      { x: NaN },
      { strength: 4 },
      { y: -1 },
      { x: "0" },
    ]
  ) assert(!validImpulse({ ...d, ...patch }));
});
