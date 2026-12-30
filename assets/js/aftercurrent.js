// Aftercurrent page code (toys/aftercurrent.qmd): controls, pointer and keys, the frame loop and the worker's messages.
// The simulation runs in aftercurrent-worker.js; the module graph is in assets/js/README.md.
import { viewport } from "./aftercurrent-camera.js";
import {
  make,
  modes,
  presets,
  projection,
  ranges,
  sizes,
  validImpulse,
  visuals,
} from "./aftercurrent-model.js";
import { field, fmt, instruments, palette, paletteCss } from "./aftercurrent-display.js";
import { storage } from "./aftercurrent-storage.js";
import { audio } from "./aftercurrent-audio.js";
const $ = (id) => document.getElementById(id);
const worker = new Worker(
  new URL("./aftercurrent-worker.js", import.meta.url),
  { type: "module" },
);
const brush = { radius: 6, strength: 1, phase: 0 },
  opt = {
    speed: 2,
    window: 40,
    length: 10,
    trail: .8,
    scale: 0,
    rate: 1000,
    gain: .12,
  };
let worlds = [],
  index = 0,
  both = false,
  busy = true,
  running = true,
  dirty = false,
  reset = null,
  restore = false,
  actions = [],
  capture = null;
let artPalette = palette(true),
  pal = palette(),
  artPalCss = paletteCss(true),
  palCss = paletteCss(),
  data,
  history = [],
  frozen,
  cursor,
  revision = 0,
  activeRevision = 0,
  submitted,
  elapsed = 0,
  previous = performance.now(),
  reported = previous,
  baseTime = 0,
  speed = 0,
  lastStep = 0,
  manual = 0;
const current = () => worlds[index],
  targets = (linked = false) => both || linked ? worlds : [current()];
let timer;
function warn(message) {
  clearTimeout(timer);
  $("notice").hidden = false;
  $("notice").textContent = message;
  timer = setTimeout(() => $("notice").hidden = true, 7000);
}
const sound = audio($, warn);
function event(action, extra = {}) {
  if (
    parent !== window &&
    new URLSearchParams(location.search).get("embed") === "1"
  ) {
    parent.postMessage({
      protocol: "toybench-v1",
      type: "aftercurrent:change",
      action,
      ...extra,
    }, location.origin);
  }
}
function run(value) {
  running = value;
  elapsed = 0;
  $("run").textContent = value ? "Pause" : "Run";
  event(value ? "run" : "pause");
  if (!value) {
    sound(null, false, opt);
    dirty = true;
  }
}
function clear() {
  history = [];
  frozen = null;
  $("freeze").textContent = "Freeze";
}
function load(list) {
  revision++;
  reset = list;
  worlds = list;
  index = 0;
  both = false;
  dirty = true;
  actions = [];
  manual = 0;
  cursor = null;
  restore = false;
  $("inspect").textContent = "";
  baseTime = list[0].t;
  lastStep = 0;
  speed = 0;
  reported = performance.now();
  elapsed = 0;
  clear();
  sync();
}
function snapshot() {
  return new Promise((resolve, reject) => {
    if (capture) return reject(Error("Capture in progress"));
    capture = { resolve, reject };
    dirty = true;
  });
}
storage($, snapshot, (list) => {
  run(false);
  load(list);
});
function button(container, label, fn, cls = "ui-btn") {
  let btn = document.createElement("button");
  btn.className = cls;
  btn.textContent = label;
  btn.onclick = fn;
  $(container).append(btn);
  return btn;
}
function select(id, entries) {
  $(id).replaceChildren(...entries.map((x) => new Option(x, x)));
}
function segment(id, entries, fn) {
  let buttons = entries.map((v, i) =>
    button(id, v, () => {
      set(i);
      fn(i);
    })
  );
  function set(n) {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === n));
  }
  set(0);
  return set;
}
const bindings = [];
function sliders(id, spec, get, update) {
  for (let [key, [label, min, max, step]] of Object.entries(spec)) {
    let row = document.createElement("div");
    row.className = "range";
    row.textContent = label;
    let controls = ["range", "number"].map((type) => {
      let input = document.createElement("input");
      Object.assign(input, { type, min, max, step });
      if (type === "number") input.className = "ui-field";
      input.setAttribute(
        "aria-label",
        label + (type === "range" ? " slider" : ""),
      );
      input[type === "range" ? "oninput" : "onchange"] = () => {
        let v = input.valueAsNumber;
        if (Number.isFinite(v) && v >= min && v <= max) {
          if (update) update(key, v);
          else get()[key] = v;
          dirty = true;
        }
        refresh();
      };
      row.append(input);
      return input;
    });
    function refresh() {
      for (let c of controls) c.value = get()[key];
    }
    bindings.push(refresh);
    $(id).append(row);
  }
}
sliders("parameters", ranges, () => current().p, (k, v) => {
  for (let s of targets(k === "dt")) s.p[k] = v;
  if (k === "dt") clear();
});
sliders("visuals", visuals, () => current().view, view);
sliders("transport", { speed: ["Speed ×", .1, 10, .1] }, () => opt);
sliders("brush", {
  radius: ["Radius", 1, 50, 1],
  strength: ["Strength", -3, 3, .01],
  phase: ["Phase", -3.15, 3.15, .01],
}, () => brush);
sliders("scope", {
  window: ["Window t", 1, 120, 1],
  scale: ["Scale · 0 auto", 0, 6, .1],
  length: ["Portrait t", 1, 120, 1],
  trail: ["Trail fade", 0, 1, .01],
}, () => opt);
sliders("levels", {
  rate: ["t / second", 100, 5000, 10],
  gain: ["Gain", 0, .4, .01],
}, () => opt);
function view(k, v) {
  for (let s of targets($("linkViews").checked)) s.view[k] = v;
  dirty = true;
}
for (let k of ["probes", "markers", "legend"]) {
  let l = document.createElement("label"), c = document.createElement("input");
  c.type = "checkbox";
  c.onchange = () => view(k, c.checked);
  l.append(c, k);
  $("visibility").append(l);
  bindings.push(() => c.checked = current().view[k]);
}
for (
  let [id, name] of Object.entries({
    trace: "Oscilloscope",
    portrait: "Phase portrait",
    frequency: "Frequency spectrum",
    phase: "Phase difference",
    coherence: "Synchronization",
  })
) {
  let d = document.createElement("details");
  d.open = id === "trace";
  d.innerHTML = "<summary>" + name + '</summary><canvas id="' + id +
    '"></canvas><div class="caption"></div>';
  $("plots").append(d);
}
let tabs = ["system", "measure", "compare", "sound"];
function tab(id) {
  dirty = true;
  tabs.forEach((v, i) => {
    $(v).hidden = v !== id;
    $("tabs").children[i].setAttribute("aria-selected", v === id);
  });
  redraw();
}
tabs.forEach((v, i) =>
  button(
    "tabs",
    ["System", "Measure", "Compare", "Sound"][i],
    () => tab(v),
    "ui-tab",
  ).setAttribute("role", "tab")
);
select("tool", [
  "Probe",
  "Vortex pair",
  "Impulse",
  "Drive",
  "Detune",
  "Erase",
  "Inspect",
]);
select("size", sizes);
let probe = 0;
const setProbe = segment("probeChoice", ["A", "B"], (i) => {
  probe = i;
  $("tool").value = "Probe";
  redraw();
});
select("modes", modes);
$("modes").onchange = () => view("mode", $("modes").value);
const target = segment("target", ["A", "B", "Both"], (i) => {
  index = i === 1 ? 1 : 0;
  both = i === 2;
  sync();
  dirty = true;
});
function place(j, x, y) {
  for (let s of targets($("linkProbes").checked)) s.probes[j] = [x, y];
  dirty = true;
  positions();
}
let coords = [];
for (let j = 0; j < 2; j++) {
  let row = document.createElement("div");
  row.className = "ac-row";
  row.textContent = "AB"[j] + " · x, y";
  coords[j] = [0, 1].map((k) => {
    let c = document.createElement("input");
    c.type = "number";
    c.min = 0;
    c.className = "ui-field";
    c.setAttribute("aria-label", "AB"[j] + " " + "xy"[k]);
    c.onchange = () => {
      let pt = [...current().probes[j]];
      pt[k] = Math.max(0, Math.min(current().n - 1, Math.round(+c.value)));
      place(j, ...pt);
    };
    row.append(c);
    return c;
  });
  $("positions").append(row);
}
function positions() {
  coords.forEach((row, j) =>
    row.forEach((c, k) => {
      c.max = current().n - 1;
      c.value = current().probes[j][k];
    })
  );
}
function sync() {
  let s = current();
  $("preset").textContent = presets[s.id] + " · " + s.seed;
  $("size").value = s.n;
  $("periodic").checked = s.p.periodic;
  $("tabs").children[2].disabled = worlds.length < 2;
  $("fork").disabled = worlds.length > 1;
  if (worlds.length === 1 && !$("compare").hidden) tab("system");
  bindings.forEach((fn) => fn());
  positions();
  $("modes").value = s.view.mode;
  target(both ? 2 : index);
}
$("periodic").onchange = (e) => {
  targets().forEach((s) => s.p.periodic = e.target.checked);
  dirty = true;
};
function expand(open) {
  dirty = true;
  cursor = null;
  $("panel").classList.toggle("compact", !open);
  $("instruments").setAttribute("aria-expanded", open);
  $("instruments").textContent = open ? "Less" : "Instruments";
  redraw();
}
$("instruments").onclick = () =>
  expand($("panel").classList.contains("compact"));
$("fit").onclick = () => {
  const fit = $("fit").getAttribute("aria-pressed") !== "true";
  $("fit").setAttribute("aria-pressed", fit);
  $("fit").textContent = fit ? "Fill" : "Fit grid";
  dirty = true;
  $("ac").classList.toggle("fitted", fit);
  cursor = null;
  redraw();
};
const chapters = Array.from($("guideText").querySelectorAll(".ac-chapter"));
const guideJump = $("guideJump");
for (const chapter of chapters) {
  guideJump.add(new Option(chapter.querySelector("summary").textContent));
}
function positionGuide(chapter) {
  const dialog = $("guide");
  dialog.scrollTop = chapter
    ? dialog.scrollTop + chapter.getBoundingClientRect().top -
      $("guideBar").getBoundingClientRect().bottom - 8
    : 0;
}
guideJump.onchange = () => {
  const chapter = chapters[guideJump.selectedIndex - 1];
  if (chapter) chapter.open = true;
  positionGuide(chapter);
};
$("guideOutline").onclick = () => {
  const expand = !chapters.some((ch) => ch.open);
  chapters.forEach((ch) => ch.open = expand);
  positionGuide(null);
};
$("guide").addEventListener("toggle", () => {
  $("guideOutline").textContent = chapters.some((ch) => ch.open)
    ? "Outline"
    : "Expand all";
}, true);
$("guide").addEventListener("scroll", () => {
  const edge = $("guideBar").getBoundingClientRect().bottom + 14;
  guideJump.selectedIndex = chapters.filter((ch) =>
    ch.getBoundingClientRect().top <= edge
  ).length;
});
$("info").onclick = () => {
  $("guide").showModal();
  const body = $("guideText");
  if (
    body.classList.contains("tex2jax_ignore") &&
    window.MathJax?.startup?.promise
  ) {
    body.classList.remove("tex2jax_ignore");
    MathJax.startup.promise.then(() => MathJax.typesetPromise([body])).catch(
      () => {
        body.classList.add("tex2jax_ignore");
      },
    );
  }
  positionGuide(null);
  guide();
};
function guide() {
  if (!data || !$("guide").open || data.revision !== revision) return;
  const { n, id, view, p } = current(),
    m = data.metrics[index],
    samples = data.samples[index];
  const difference = worlds.length === 2 && $("layout").value === "Difference";
  $("reading").textContent =
    (worlds.length === 2 ? "World " + "AB"[index] + " · " : "") + presets[id] +
    " · " + (difference ? "Difference" : view.mode);
  $("guideSamples").textContent = samples.map(({ r, w }, i) =>
    "AB"[i] + "   |z| " + fmt(r) + "   ·   ω " + fmt(w) + " rad/t"
  ).join("\n");
  $("guideReference").textContent = p.mu > 0
    ? "Isolated reference at the current settings, with zero detuning, drive and coupling. The attracting radius is " +
      fmt(Math.sqrt(p.mu)) + " and the steady angular frequency is " +
      fmt(p.omega - p.beta * p.mu) +
      " rad/t. Compare the probe rates above with this prediction."
    : "At this gain, a nonzero isolated oscillator without forcing decays toward zero. The late-time phase becomes unreliable as the amplitude vanishes.";
  $("population").textContent = (n * n).toLocaleString("en-US") +
    " oscillators · " + (m.plus + m.minus) + " winding detections (+" + m.plus +
    " / −" + m.minus + ")";
  $("guideMode").textContent = difference
    ? "Each pixel encodes the magnitude of the local complex voltage difference. Section 12 derives the RMS measurement. The readings above describe the selected world."
    : [
      "Blue and pink filaments pick out different parts of each voltage cycle. The faint trails follow the local change in phase. Texture and glow help separate the wavefronts.",
      "Slopes in the voltage surface catch the light. A ripple marks a change in the voltages of neighboring cells.",
      "Eight mirrored sectors sample the same field. A single change appears in many places. Switch to Flow to locate the original cell.",
      "Each trace follows a local phase gradient. Its color changes as the cells move through their cycles. The paths show which way phase changes fastest.",
      "Color follows the angle of the oscillator. Brightness depends on both phase and amplitude. Look for places where every hue meets.",
      "Brightness tracks the magnitude of the voltage derivative. Even a perfectly steady oscillation has a nonzero derivative. The signs indicate the direction of spatial phase winding.",
      "The central Fourier coefficient is the sum of all complex cell voltages. Peaks farther out correspond to more closely spaced waves. Return to Flow to edit individual cells.",
    ][modes.indexOf(view.mode)];
  const d = samples[0].phi - samples[1].phi;
  $("phaseReading").textContent = Number.isFinite(d)
    ? "Phase difference  " +
      fmt(Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI, 0) + "°"
    : "Phase undefined at low amplitude";
}
$("experiments").onclick = () => $("library").showModal();
presets.forEach((name, i) => {
  let p = make(i, 8).p;
  button(
    "choices",
    name + " · " +
      [
        "Opposite winding · detuning ±0.09",
        "Random phases",
        "Single winding",
        "Two coherent drives",
        "Disordered phases",
        "Eight alternating spiral cores",
      ][i] + " · μ " + p.mu + " · K " + p.K + " · α " + p.alpha + " · β " +
      p.beta,
    () => {
      load([make(i, current().n)]);
      $("library").close();
      tab("system");
    },
  );
});
$("run").onclick = () => run(!running);
$("step").onclick = () => {
  run(false);
  manual++;
  event("step");
};
$("fork").onclick = async () => {
  try {
    let [s] = await snapshot();
    load([s, structuredClone(s)]);
    $("layout").value = "Side by side";
    expand(true);
    tab("compare");
    target(1);
    index = 1;
    sync();
  } catch (e) {
    warn(e.message);
  }
};
for (let i = 0; i < 2; i++) {
  $("keep" + "AB"[i]).onclick = async () => {
    try {
      let copies = await snapshot();
      load([copies[i]]);
    } catch (e) {
      warn(e.message);
    }
  };
}
$("linkProbes").onchange = () => {
  if ($("linkProbes").checked) {
    for (const s of worlds) s.probes = structuredClone(current().probes);
  }
  dirty = true;
};
$("linkViews").onchange = () => {
  if ($("linkViews").checked) {
    for (const s of worlds) s.view = { ...current().view };
  }
  dirty = true;
};
$("layout").onchange = () => {
  dirty = true;
};
$("freeze").onclick = () => {
  frozen = frozen ? null : history.slice();
  $("freeze").textContent = frozen ? "Resume" : "Freeze";
  redraw();
};
$("reset").onclick = () => load([make(current().id, current().n)]);
for (let id of ["restart", "seed", "rebuild"]) {
  $(id).onclick = () => {
    let seed = id === "seed"
      ? crypto.getRandomValues(new Uint32Array(1))[0]
      : current().seed;
    load(
      worlds.map((s) => ({
        ...make(s.id, id === "rebuild" ? +$("size").value : s.n, seed),
        p: s.p,
        view: s.view,
      })),
    );
  };
}
$("recover").onclick = () => {
  run(false);
  restore = true;
  dirty = true;
  clear();
};
$("reduce").checked = matchMedia("(prefers-reduced-motion: reduce)").matches;
if ($("reduce").checked) run(false);
$("reduce").onchange = () => {
  if ($("reduce").checked) run(false);
};
function clean(v) {
  dirty = true;
  $("ac").classList.toggle("clean", v);
  $("panel").hidden = v;
  $("showPanel").hidden = !v;
  cursor = null;
  redraw();
}
$("hidePanel").onclick = () => clean(true);
document.addEventListener("keydown", (e) => {
  if (
    $("guide").open || document.querySelector("#ac dialog[open]") ||
    e.target.matches("input,select,textarea,button,summary") || e.ctrlKey ||
    e.metaKey || e.altKey
  ) return;
  if (e.key.toLowerCase() === "h" && !e.repeat) clean(!$("panel").hidden);
  if (e.key === "Escape" && $("panel").hidden) clean(false);
  if (e.key === " " && !e.repeat && e.target !== canvas) {
    e.preventDefault();
    run(!running);
  }
});
$("showPanel").onclick = () => clean(false);
for (
  let [tag, cls] of [["button", "ui-btn"], ["select", "ui-select"], [
    "input[type=checkbox]",
    "ui-check",
  ], ["#name", "ui-field"]]
) {
  document.querySelectorAll("#ac " + tag).forEach((el) => {
    if (!el.className) el.className = cls;
  });
}

function apply(point, tool = $("tool").value, settings = brush) {
  if (tool === "Probe") place(probe, point.x, point.y);
  else {
    for (let i = 0; i < worlds.length; i++) {
      if (i === point.id || both) {
        actions.push({ ...settings, ...point, tool, i });
      }
    }
    dirty = true;
    if (tool !== "Inspect") {
      event("perturbation", {
        tool,
        x: point.x / (current().n - 1),
        y: point.y / (current().n - 1),
      });
    }
  }
}
$("tool").onchange = () => {
  if ($("tool").value === "Vortex pair") {
    brush.radius = Math.round(current().n * .17);
    bindings.forEach((fn) => fn());
  } else if ($("tool").value === "Probe") cursor = null;
  redraw();
};
const canvas = $("field");
function mapping() {
  return viewport(
    $,
    worlds.length === 2 && $("layout").value === "Side by side",
  );
}
function locate(e) {
  const rect = canvas.getBoundingClientRect(), box = mapping();
  const { col, x, y, inside } = box.pick(
    e.clientX - rect.left,
    e.clientY - rect.top,
    current().n,
  );
  cursor = inside
    ? {
      id: worlds.length === 2 && $("layout").value === "Side by side"
        ? col
        : index,
      x,
      y,
    }
    : null;
  return !!cursor;
}
canvas.onpointerdown = (e) => {
  if (!data || e.button !== 0) return;
  if (!locate(e)) return;
  if (!both && index !== cursor.id) {
    index = cursor.id;
    sync();
  }
  if (projection(current().view.mode)) {
    warn("Select a spatial view to edit cells");
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  if ($("tool").value === "Probe") {
    let near = current().probes.findIndex(([x, y]) =>
      Math.hypot(x - cursor.x, y - cursor.y) * mapping().size / current().n < 25
    );
    if (near >= 0) {
      probe = near;
      setProbe(near);
    }
  }
  apply(cursor);
};
canvas.onpointermove = (e) => {
  if (!data) return;
  if (!locate(e)) {
    redraw();
    return;
  }
  if (
    canvas.hasPointerCapture(e.pointerId) &&
    !["Impulse", "Vortex pair"].includes($("tool").value) &&
    !projection(current().view.mode)
  ) apply(cursor);
  redraw();
};
canvas.onpointerleave = () => {
  cursor = null;
  redraw();
};
canvas.onkeydown = (e) => {
  if (!data || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === " ") {
    e.preventDefault();
    run(!running);
    return;
  }
  cursor ??= {
    id: index,
    x: current().probes[probe][0],
    y: current().probes[probe][1],
  };
  if (e.key === "Enter" && !projection(current().view.mode)) apply(cursor);
  let k = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key);
  if (k >= 0) {
    e.preventDefault();
    if (mapping().turn) k = [3, 2, 0, 1][k];
    let a = k < 2 ? "x" : "y";
    cursor[a] = Math.max(
      0,
      Math.min(current().n - 1, cursor[a] + (k % 2 ? 1 : -1)),
    );
    redraw();
  }
};
window.addEventListener("message", (e) => {
  if (
    parent === window || parent !== e.source || e.origin !== location.origin ||
    new URLSearchParams(location.search).get("embed") !== "1" ||
    !validImpulse(e.data) || !worlds.length
  ) return;
  let { x, y, strength = 1 } = e.data, n = current().n;
  apply(
    { x: Math.round(x * (n - 1)), y: Math.round(y * (n - 1)), id: index },
    "Impulse",
    { ...brush, strength },
  );
});
function redraw(fresh = false) {
  if (!data || data.revision !== revision) return;
  field(
    $,
    worlds,
    data,
    index,
    palCss,
    cursor,
    brush,
    fresh,
    history,
    probe,
    artPalCss,
  );
  guide();
  if (
    !$("panel").hidden && !$("panel").classList.contains("compact") &&
    (!$("measure").hidden || !$("compare").hidden)
  ) {
    instruments($, data, frozen || history, index, palCss, {
      ...opt,
      dt: current().p.dt,
    });
  }
}
window.addEventListener("resize", () => {
  artPalette = palette(true);
  pal = palette();
  artPalCss = paletteCss(true);
  palCss = paletteCss();
  dirty = true;
  redraw();
});
document.addEventListener("visibilitychange", () => {
  previous = performance.now();
  if (document.hidden) sound(null, false, opt);
});
$("drawer").addEventListener("toggle", () => redraw(), true);
$("drawer").addEventListener("change", () => {
  dirty = true;
  redraw();
});
worker.onerror = (e) => {
  run(false);
  warn(e.message);
};
worker.onmessage = ({ data: r }) => {
  if (r.inspect) {
    $("inspect").textContent = "(" + r.inspect.slice(0, 2).join(", ") +
      ")   x " + fmt(r.inspect[2]) + "   y " + fmt(r.inspect[3]);
    return;
  }
  busy = false;
  if (r.error) {
    run(false);
    dirty = false;
    manual = 0;
    warn(r.error + " · Restore checkpoint");
    capture?.reject(Error(r.error));
    capture = null;
    return;
  }
  if (r.init) {
    load(r.init);
    tab("system");
    return;
  }
  if (r.restored) {
    load(r.restored);
    return;
  }
  if (r.capture) {
    capture.resolve(r.capture);
    capture = null;
    return;
  }
  if (activeRevision !== revision) {
    r.frames.forEach((f) => f.close());
    return;
  }
  let now = performance.now();
  if (now - reported >= 800) {
    speed = (r.t - baseTime) * 1000 / (now - reported);
    reported = now;
    baseTime = r.t;
  }
  if (r.h) lastStep = r.h;
  $("status").textContent = (r.cpu ? "CPU" : "GPU") + " · " + current().n +
    "² · t " + fmt(r.t, 2) + " · h " + fmt(lastStep, 4) + " · " +
    fmt(running ? speed : 0, 1) + "×";
  r.metrics ??= data?.metrics;
  r.revision = revision;
  r.frames.forEach((f, i) => {
    f.flip = !r.cpu && !submitted.diff &&
      ["Flow", "Storm"].includes(submitted.modes[i]);
    f.key = [
      revision,
      submitted.diff,
      submitted.modes[i],
      pal.join(),
    ].join("/");
  });
  data?.frames.forEach((f) => f.close());
  data = r;
  if (submitted.dt === current().p.dt) {
    for (let row of r.history) {
      history.push({
        ...row,
        R: r.metrics.map((m) => m.R),
        D: r.separation,
      });
    }
  }
  if (history.length > 24000) history.splice(0, 1000);
  sound(r.samples[index], running && !document.hidden, opt);
  // Queue the next due step while the main thread composites this frame.
  pump(performance.now());
  redraw(true);
};
function tick() {
  requestAnimationFrame(tick);
  pump(performance.now());
}
function pump(now) {
  let gap = Math.min(.1, (now - previous) / 1000);
  previous = now;
  if (!worlds.length || document.hidden) return;
  let dt = current().p.dt;
  if (running) {
    elapsed = Math.min(
      4 * dt,
      elapsed + gap * ($("reduce").checked ? .15 : opt.speed),
    );
  }
  if (busy) return;
  let steps = manual ? 1 : running ? Math.floor(elapsed / dt) : 0;
  if (!steps && !dirty && !capture) return;

  activeRevision = revision;
  busy = true;
  let config = worlds.map(({ p, view, probes }) => ({ p, view, probes }));
  if (capture && !reset && !actions.length) {
    worker.postMessage({ capture: true, config });
    return;
  }
  if (manual) manual--;
  else elapsed -= steps * dt;
  let diff = worlds.length > 1 && $("layout").value === "Difference";
  submitted = { modes: config.map((c) => c.view.mode), dt, diff };
  const box = mapping();
  worker.postMessage({
    worlds: reset,
    restore,
    actions,
    config,
    steps,
    spectrum: !$("measure").hidden && !$("panel").hidden &&
      !$("panel").classList.contains("compact"),
    palette: pal,
    artPalette,
    artPalCss,
    resolution: Math.round(devicePixelRatio * box.size),
    visibleRows: Math.min(1, (box.turn ? box.width : box.height) / box.size),
    diff,
  });
  reset = null;
  restore = false;
  actions = [];
  dirty = false;
}
worker.postMessage({
  init: true,
  cpu: new URLSearchParams(location.search).get("backend") === "cpu",
});
requestAnimationFrame(tick);
