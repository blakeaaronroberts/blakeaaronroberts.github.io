// Illustrative transfer functions. Never write into the solver arrays or advance its PRNG.
import { artModes } from "./aftercurrent-model.js";
const memories = new WeakMap();
const tau = 2 * Math.PI;
const sat = (x) => Math.min(1, Math.max(0, x));
const sq = (x) => x * x;
const glow = (x) => 1 / (1 + x * x);
function noiseGrid() {
  let seed = 917;
  const a = Float32Array.from(
    { length: 65536 },
    () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2147483648 -
      1),
  );
  return (x, y) => {
    let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    let k = j * 256 + i;
    return (a[k & 65535] * (1 - u) + a[(k + 1) & 65535] * u) * (1 - v) +
      (a[(k + 256) & 65535] * (1 - u) + a[(k + 257) & 65535] * u) * v;
  };
}
const noise = noiseGrid();
// Precompute the optical grain and coordinate transforms once per tile size.
function geometry(w, n, fold) {
  let count = w * w,
    uv = new Float32Array(count * 2),
    cloud = new Float32Array(count),
    filament = new Float32Array(count);
  for (let j = 0, k = 0; j < w; j++) {
    for (let i = 0; i < w; i++, k++) {
      let x = (i + .5) / w - .5, y = (j + .5) / w - .5;
      if (fold) {
        const r = Math.sqrt(x * x + y * y), angle = Math.atan2(y, x);
        let wedge = Math.cos(8 * angle);
        x = .35 * Math.sin(6 * r + 1.05 * wedge * r);
        y = .36 * Math.cos(8 * r - 1.6 * wedge * r);
      }
      let u = x + .5, v = y + .5;
      uv[k * 2] = Math.max(0, Math.min(n - 1.001, u * n - .5));
      uv[k * 2 + 1] = Math.max(0, Math.min(n - 1.001, v * n - .5));
      if (fold) continue;
      let a = u * 6, b = v * 6;
      let p = a + .66 * noise(a, b), q = b + .66 * noise(b + 31, a);
      let f = 0, g = 0;
      for (let scale = 1, amp = 1; scale <= 64; scale *= 2, amp *= .57) {
        const h = noise(p * scale, q * scale);
        f += amp * h;
        g += amp * (.5 - Math.abs(h));
        p += .24 * h / scale;
        q += .31 * h / scale;
      }
      cloud[k] = f;
      filament[k] = g;
    }
  }
  return { uv, cloud, filament };
}
function setup(n, w, fold) {
  const canvas = new OffscreenCanvas(w, w),
    ctx = canvas.getContext("2d", { alpha: false });
  const stars = new Float32Array(3 * 3600);
  for (let j = 0; j < stars.length; j += 3) {
    stars[j] = (j * .618033989) % 1;
    stars[j + 1] = (j * .414213562) % 1;
    stars[j + 2] = (j * .754877666) % 1;
  }
  const trail = new OffscreenCanvas(w, w);
  return {
    n,
    w,
    fold,
    canvas,
    ctx,
    stars,
    trail,
    clock: 0,
    z: new Float32Array(n * n * 2),
    image: ctx.createImageData(w, w),
    ...geometry(w, n, fold),
  };
}
function lut(pal, v) {
  // Use three emission bands from the site's sky, flow, purple and gold roles.
  let table = new Uint8Array(3 * 2048);
  for (let j = 0; j < 2048; j++) {
    let a = (j / 512 * v.intensity) ** v.contrast;
    for (let c = 0; c < 3; c++) {
      let base = .06 * pal[18 + c] + .04 * pal[c];
      table[3 * j + c] = Math.min(255, base + 255 * (1 - Math.exp(-a)));
    }
  }
  return table;
}
function raster(state, s, pal, mode) {
  let { n, z, w, uv, cloud, filament, image } = state;
  // Concentrate the role hues in the midtones and reserve neutral ink for bright peaks.
  const band = (j, c) => sq(pal[3 * j + c] / 255) * 255;
  const emission = [0, 1, 2].map((c) => [
    band(0, c) * 1.25,
    band(1, c) * 1.45,
    mode === 0
      ? band(3, c) * 1.65
      : mode === 1
      ? band(3, c) * 1.3
      : mode === 2
      ? band(2, c) * 1.4
      : band(4, c),
    pal[15 + c],
  ]);
  const [red, greenBand, blue] = emission;
  function channel(e, offset, cold, green, warm, white, intensity) {
    const power = e[0] * cold + e[1] * green + e[2] * warm + e[3] * white;
    return l[3 * Math.min(2047, (power * intensity * 2) | 0) + offset];
  }
  const key = [s.view.intensity, s.view.contrast, ...pal].join("/");
  if (state.lutKey !== key) {
    state.lut = lut(pal, s.view);
    state.lutKey = key;
  }
  let pixels = image.data,
    l = state.lut,
    co = Math.cos(s.view.offset),
    si = Math.sin(s.view.offset);
  // Interpolate complex voltages before computing phase to avoid a branch-cut seam.
  // Keep two extra rows for filtering at the viewport boundary.
  const skip = state.skip * w;
  for (let k = skip; k < w * w - skip; k++) {
    let u = uv[2 * k],
      v = uv[2 * k + 1],
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j;
    let top = 2 * (j * n + i), bot = top + 2 * n;
    let xt = z[top] * (1 - a) + z[top + 2] * a,
      xb = z[bot] * (1 - a) + z[bot + 2] * a;
    let yt = z[top + 1] * (1 - a) + z[top + 3] * a,
      yb = z[bot + 1] * (1 - a) + z[bot + 3] * a;
    let x = xt * (1 - b) + xb * b, y = yt * (1 - b) + yb * b;
    let r = Math.sqrt(x * x + y * y), inv = 1 / (r + .00001);
    let X = (x * co - y * si) * inv, Y = (y * co + x * si) * inv;
    let cold = 0,
      warm = 0,
      white = 0,
      green = 0,
      haze = cloud[k],
      grain = filament[k];
    if (mode === 0) {
      // The field's two quadratures illuminate different families of filaments.
      // Filaments split along local ridges as the quadratures rotate.
      let warp = haze * .8 + grain * .48, dist = Y + .68 * warp + .14 * X;
      const satellite = glow(94 * (dist - .17 - .16 * grain - .09 * X * haze));
      const vein = glow(115 * (dist + .16 + .13 * haze * Y));
      let ridge = glow(6 * dist),
        thread = glow(64 * dist),
        mist = sq(sat(.54 + .42 * grain + .22 * haze));
      let radiance = (.13 + 1.05 * ridge + 1.9 * thread) * mist;
      let tint = sat(.5 + .42 * X + .48 * haze);
      cold = radiance * (1 - tint) * 2.5 + .06 * mist;
      warm = radiance * tint * 1.35 + .24 * glow(17 * (dist + .2)) * mist;
      green = (.45 * glow(26 * (dist - .1)) + .72 * satellite) * mist;
      warm += .84 * vein * mist;
      cold += .83 * satellite * mist;
      white = 1.5 * thread * mist + .33 * glow(90 * (dist - .055)) * mist;
    } else if (mode === 1) {
      // Approximate the normal of an embossed, phase-modulated voltage surface.
      let dx = (z[top + 2] - z[top]) * (1 - b) + (z[bot + 2] - z[bot]) * b;
      let dy = xb - xt;
      let slope = (dx * .83 + dy * .56) * n / 65;
      let bend = Y + .67 * X + .65 * slope + .32 * haze + .16 * grain;
      let rim = glow(15 * (bend - .28)), shine = glow(5 * (bend + .5));
      cold = .12 + .84 * shine + .5 * glow(28 * (bend + .32));
      green = .23 * sq(1 + X) * glow(2 * bend);
      warm = (.18 + .64 * rim) * sq(1 - Y) + .65 * glow(45 * (bend - .6));
      white = 1.6 * rim * rim + .65 * glow(46 * (bend + .45));
    } else if (mode === 2) {
      let cross = 2 * X * Y, facet = glow(5 * (cross - .18));
      cold = .065 + 1.25 * sq(1 + X) * facet;
      warm = .1 * sq(1 - Y) + 2.15 * glow(7 * (X - .66));
      green = 1.8 * glow(6 * (Y + .72));
      white = 1.25 * facet * facet + .85 * glow(13 * (cross + .6));
    } else {
      let edge = glow(6 * Y), pulse = glow(26 * Y);
      green = .31 * edge + .26 * pulse;
      cold = .08 + .1 * sq(1 + X);
      warm = .25 * pulse * (1 - X);
    }
    let intensity = sat(r * 1.3) * (mode === 0 ? 1.35 : 1);
    pixels[k * 4] = channel(red, 0, cold, green, warm, white, intensity);
    pixels[k * 4 + 1] = channel(
      greenBand,
      1,
      cold,
      green,
      warm,
      white,
      intensity,
    );
    pixels[k * 4 + 2] = channel(blue, 2, cold, green, warm, white, intensity);
    pixels[k * 4 + 3] = 255;
  }
  state.ctx.putImageData(image, 0, 0);
}

// css: the resolved token colours (paletteCss() in aftercurrent-display.js), in palette order.
export const ink = (css, j) => css[j];
// Advect tracers with the phase current Im(conj(z) grad z), plus its tangent.
function currents(state, s, css, liquid) {
  let { n, z, w, stars, trail, ctx } = state;
  let dt = Math.min(.25, s.t - state.clock), pen = trail.getContext("2d");
  if (dt > 0 || !state.started) {
    pen.globalCompositeOperation = "destination-out";
    pen.globalAlpha = 1 - Math.exp(-dt * (liquid ? 2 : 1.4));
    pen.fillRect(0, 0, w, w);
    pen.globalCompositeOperation = "lighter";
    pen.lineWidth = liquid ? 1 : .7;
    for (let layer = 0; layer < 3; layer++) {
      pen.beginPath();
      for (let i = layer * 3; i < stars.length; i += 9) {
        let x = stars[i],
          y = stars[i + 1],
          k = 2 * (Math.floor(x * (n - 1)) + Math.floor(y * (n - 1)) * n);
        let a = z[k],
          b = z[k + 1],
          dx = a * z[k + 3] - b * z[k + 2],
          dy = a * z[k + 2 * n + 1] - b * z[k + 2 * n];
        let f = dt * (.55 + stars[i + 2]) * .045;
        let nx = x + f * (dx - 2 * dy), ny = y + f * (dy + 2 * dx);
        if (a * a + b * b > .003) {
          pen.moveTo(x * w, y * w);
          pen.lineTo(nx * w + .25, ny * w + .25);
          if (stars[i + 2] > .92) {
            pen.moveTo(nx * w, ny * w);
            pen.lineTo(nx * w + 1, ny * w + 1);
          }
        }
        stars[i] = nx - Math.floor(nx);
        stars[i + 1] = ny - Math.floor(ny);
      }
      pen.strokeStyle = ink(css, [0, 3, 5][layer]);
      pen.globalAlpha = liquid ? .11 : .24;
      pen.stroke();
    }
    state.started = true;
  }
  state.clock = s.t;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, s.view.intensity);
  ctx.drawImage(trail, 0, 0);
  if (!liquid) {
    // Glints ride the same particles as the trails. Their brightness comes from local voltage.
    ctx.fillStyle = ink(css, 5);
    for (let i = 0; i < stars.length; i += 3) {
      const depth = stars[i + 2];
      if (depth < .64) continue;
      const u = stars[i],
        v = stars[i + 1],
        j = 2 * (Math.floor(u * (n - 1)) + Math.floor(v * (n - 1)) * n);
      const light = sat(Math.abs(z[j]) * .9 + Math.abs(z[j + 1]) * .12);
      const r = .28 + .72 * depth * light;
      ctx.globalAlpha = sat(depth * light * s.view.intensity);
      ctx.fillRect(u * w - r / 2, v * w - r / 2, r, r);
      if (depth > .965 && light > .78) {
        ctx.globalAlpha *= .48;
        ctx.fillRect(u * w - 2.4, v * w - .25, 4.8, .5);
        ctx.fillRect(u * w - .25, v * w - 2.4, .5, 4.8);
      }
    }
  }
  ctx.restore();
}
function routes({ ctx, w, n, z }, s, css) {
  // Quantize the steepest local phase-current direction into circuit traces.
  let pitch = w / n, step = Math.max(1, Math.floor(n / 58)), len = step * pitch;
  const paths = [new Path2D(), new Path2D(), new Path2D()], pads = new Path2D();
  for (let y = 1; y < n - 1; y += step) {
    for (let x = 1; x < n - 1; x += step) {
      let i = 2 * (y * n + x),
        a = z[i],
        b = z[i + 1],
        dx = a * (z[i + 3] - z[i - 1]) - b * (z[i + 2] - z[i - 2]),
        dy = a * (z[i + 2 * n + 1] - z[i - 2 * n + 1]) -
          b * (z[i + 2 * n] - z[i - 2 * n]);
      if (dx * dx + dy * dy < .0002) continue;
      let u = (x + .5) * pitch, v = (y + .5) * pitch;
      let phase = a * Math.sin(s.view.offset) + b * Math.cos(s.view.offset);
      let layer = Math.abs(phase) < .14 ? 2 : phase < 0 ? 0 : 1;
      let path = paths[layer],
        h = Math.abs(dx) > Math.abs(dy),
        sx = Math.sign(dx) * len,
        sy = Math.sign(dy) * len;
      path.moveTo(u, v);
      if (
        Math.min(Math.abs(dx), Math.abs(dy)) >
          .45 * Math.max(Math.abs(dx), Math.abs(dy))
      ) {
        path.lineTo(u + sx * .28, v);
        path.lineTo(u + sx, v + sy * .72);
        path.lineTo(u + sx, v + sy);
      } else path.lineTo(u + (h ? sx : 0), v + (h ? 0 : sy));
      if (Math.abs(phase) < .045) {
        pads.moveTo(u + 1.4, v);
        pads.arc(u, v, 1.4, 0, tau);
      }
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  paths.forEach((p, i) => {
    ctx.strokeStyle = ink(css, [0, 1, 4][i]);
    for (let [width, alpha] of [[5, .08], [1.8, .23], [.75, .84]]) {
      ctx.lineWidth = width;
      ctx.globalAlpha = sat(alpha * s.view.intensity);
      ctx.stroke(p);
    }
  });
  ctx.fillStyle = ink(css, 5);
  ctx.fill(pads);
  ctx.restore();
}
/** Draw a world in one of the artModes and return it as an ImageBitmap. Runs in the worker, on the GPU when it can. */
export function illustrate(s, gpu, pal, resolution, visibleRows = 1, css = []) {
  let mode = artModes.indexOf(s.view.mode), n = gpu ? Math.min(s.n, 96) : s.n;
  let w = Math.max(
    256,
    Math.min(mode === 2 ? 768 : 608, Math.round(resolution / 32) * 32),
  );
  let state = memories.get(s);
  if (!state || w !== state.w || state.fold !== (mode === 2)) {
    state = setup(n, w, mode === 2);
    memories.set(s, state);
  }
  state.skip = Math.max(0, Math.floor((1 - visibleRows) * w / 2) - 2);
  if (gpu) gpu.preview(s, n, state.z);
  else state.z.set(s.z);
  if (!gpu?.shade(state, s.view, pal, mode)) raster(state, s, pal, mode);
  if (mode === 0 || mode === 1) currents(state, s, css, mode === 1);
  if (mode === 3) routes(state, s, css);
  return state.canvas.transferToImageBitmap();
}
