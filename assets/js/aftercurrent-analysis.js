// Aftercurrent's measurements: transforms, field statistics and phase defects. Pure; no DOM.
export const tau = 2 * Math.PI;
const wrap = (x) => x > Math.PI ? x - tau : x < -Math.PI ? x + tau : x;
// 96 = 3 × 32. Split that grid into three decimated power-of-two transforms.
/** Discrete Fourier transform in place: `x` real, `y` imaginary. Length 96 or a power of two. */
export function fft(x, y) {
  const n = x.length;
  if (n === 96) {
    let parts = [0, 1, 2].map((k) => {
      let take = (v) =>
        Float64Array.from({ length: 32 }, (_, j) => v[3 * j + k]);
      let a = take(x), b = take(y);
      fft(a, b);
      return [a, b];
    });
    for (let i = 0; i < n; i++) {
      x[i] = y[i] = 0;
      for (let k = 0; k < 3; k++) {
        let [a, b] = parts[k],
          c = Math.cos(tau * k * i / n),
          s = Math.sin(tau * k * i / n),
          j = i % 32;
        x[i] += a[j] * c + b[j] * s;
        y[i] += b[j] * c - a[j] * s;
      }
    }
    return;
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      [x[i], x[j]] = [x[j], x[i]];
      [y[i], y[j]] = [y[j], y[i]];
    }
  }
  for (let m = 1; m < n; m *= 2) {
    for (let k = 0; k < m; k++) {
      let c = Math.cos(Math.PI * k / m), s = Math.sin(Math.PI * k / m);
      for (let i = k; i < n; i += 2 * m) {
        let j = i + m, a = c * x[j] + s * y[j], b = c * y[j] - s * x[j];
        x[j] = x[i] - a;
        y[j] = y[i] - b;
        x[i] += a;
        y[i] += b;
      }
    }
  }
}
/** 2-D spectrum of a world: log magnitude with zero frequency at the centre, the peak's kx, ky, and its wavelength in cells. */
export function spatial({ n, z }) {
  let x = new Float32Array(n * n), y = x.slice();
  for (let i = 0; i < x.length; i++) {
    x[i] = z[2 * i];
    y[i] = z[2 * i + 1];
  }
  let a = new Float64Array(n),
    b = a.slice(),
    peak = -1,
    kx = 0,
    ky = 0,
    mag = x.slice();
  for (let i = 0; i < n; i++) {
    fft(x.subarray(i * n, i * n + n), y.subarray(i * n, i * n + n));
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      a[j] = x[i + j * n];
      b[j] = y[i + j * n];
    }
    fft(a, b);
    for (let j = 0; j < n; j++) {
      let v = Math.hypot(a[j], b[j]), u = (i + n / 2) % n, w = (j + n / 2) % n;
      mag[u + n * w] = Math.log1p(v);
      if (v > peak) {
        peak = v;
        kx = u - n / 2;
        ky = w - n / 2;
      }
    }
  }
  return { mag, kx, ky, peak: Math.log1p(peak), wave: n / Math.hypot(kx, ky) };
}
/**
 * Statistics of a world: phase order R over M cells, mean amplitude A and its square Q, the largest amplitude, and phase
 * defects counted by sign. Throws when an amplitude reaches 32: the field is unstable.
 */
export function stats({ z, n, p }) {
  let phase = new Float32Array(n * n),
    X = 0,
    Y = 0,
    M = 0,
    A = 0,
    Q = 0,
    max = 0,
    plus = 0,
    minus = 0,
    defects = [];
  for (let i = 0; i < n * n; i++) {
    let x = z[2 * i], y = z[2 * i + 1], r = Math.sqrt(x * x + y * y);
    if (!(r < 32)) {
      throw Error("Unstable field · check gain, drive, coupling and Δt");
    }
    max = Math.max(max, r);
    A += r;
    Q += r * r;
    if (r > 1e-5) {
      X += x / r;
      Y += y / r;
      M++;
      phase[i] = Math.atan2(y, x);
    } else phase[i] = NaN;
  }
  let end = p.periodic ? n : n - 1;
  for (let j = 0; j < end; j++) {
    for (let i = 0; i < end; i++) {
      let u = (i + 1) % n, v = (j + 1) % n * n;
      let a = phase[j * n + i],
        b = phase[j * n + u],
        c = phase[v + u],
        d = phase[v + i];
      let w = Math.round(
        (wrap(b - a) + wrap(c - b) + wrap(d - c) + wrap(a - d)) / tau,
      );
      if (w) {
        if (w > 0) plus++;
        else minus++;
        defects.push([i + 1, j + 1, w]);
      }
    }
  }
  return {
    R: Math.hypot(X, Y) / M,
    M,
    A: A / (n * n),
    Q: Q / (n * n),
    max,
    plus,
    minus,
    defects,
  };
}
/** RMS distance between two worlds of the same size. */
export function rms(a, b) {
  let sum = 0;
  for (let i = 0; i < a.z.length; i++) sum += (a.z[i] - b.z[i]) ** 2;
  return Math.sqrt(sum / (a.n * a.n));
}
/** Amplitude spectrum of a probe trace: newest power-of-two samples, mean removed, Hann window. Null under 16 samples. */
export function spectrum(values, dt) {
  let n = 2 ** Math.floor(Math.log2(values.length));
  if (n < 16) return null;
  let v = values.slice(-n), mean = v.reduce((a, b) => a + b) / n;
  let x = Float64Array.from(
    v,
    (a, i) => (a - mean) * (.5 - .5 * Math.cos(tau * i / (n - 1))),
  );
  let y = new Float64Array(n);
  fft(x, y);
  let mag = Array.from(
    x.slice(0, n / 2 + 1),
    (a, i) => 4 * Math.hypot(a, y[i]) / n,
  );
  let peak = mag.indexOf(Math.max(...mag));
  return { mag, df: 1 / (n * dt), f: peak / (n * dt), n };
}
