// The field's camera (screen to cell and back), and the brushes that make vortices.
import { camera } from "../../assets/js/aftercurrent-camera.js";
import { make, paint } from "../../assets/js/aftercurrent-model.js";
import { stats } from "../../assets/js/aftercurrent-analysis.js";
Deno.test("cover and fit preserve cells, including rotated and split fields", () => {
  for (let [w, h] of [[1280, 733], [390, 775], [2000, 500], [700, 700]]) {
    for (let split of [false, true]) {
      for (let fit of [false, true]) {
        let c = camera(w, h, split, fit);
        for (let col = 0; col <= (split ? 1 : 0); col++) {
          let [ox, oy] = c.origin(col);
          if (!fit && c.size < Math.max(c.width, c.height)) {
            throw Error("gutter");
          }
          if (fit && c.size > Math.min(c.width, c.height)) {
            throw Error("cropped grid");
          }
          for (let [x, y] of [[.5, .5], [.36, .54], [.64, .54], [.02, .98]]) {
            let [a, b] = c.project(x, y);
            if (
              !fit && (a < 0 || a >= c.width || b < 0 || b >= c.height)
            ) {
              continue;
            }
            let p = c.pick(ox + a, oy + b, 256);
            if (
              p.col !== col || p.x !== Math.floor(x * 256) ||
              p.y !== Math.floor(y * 256)
            ) throw Error("wrong cell");
          }
        }
      }
    }
  }
});
Deno.test("the vortex brush creates one pair without changing distant cells", () => {
  let s = make(0, 96);
  s.z.fill(1);
  let before = s.z.slice();
  paint(s, "Vortex pair", 48, 48, 20, 1, 0);
  const { plus, minus } = stats(s);
  if (plus !== 1 || minus !== 1 || s.z[0] !== before[0]) {
    throw Error("bad pair");
  }
});
Deno.test("vortex ring has eight alternating phase defects", () => {
  for (let n of [64, 96, 128, 256]) {
    const { plus, minus } = stats(make(5, n));
    if (plus !== 4 || minus !== 4) throw Error([n, plus, minus].join());
  }
});
