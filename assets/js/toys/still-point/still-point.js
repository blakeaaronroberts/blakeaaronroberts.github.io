// Still Point page code (toys/still-point.qmd): drawing, pointer and keys, pause, clear, picture export, and the
// toybench-v1 messages (toys/README.md). The wave itself is in still-point-field.js.
import { createField, disturb, stepField, clearField, sampleField } from "./still-point-field.js";
import { TOY_PROTOCOL } from "../../toy-protocol.js";
import { S, fill } from "./strings.js";

const canvas = document.getElementById("stillCanvas");
const context = canvas.getContext("2d");
const pauseButton = document.getElementById("stillPause");
const soundButton = document.getElementById("stillSound");
const status = document.getElementById("stillStatus");
const info = document.getElementById("stillInfo");
const field = createField();
const embedded = document.documentElement.classList.contains("toy-embedded");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reducedMotion.matches;
let frame = null;
let lastTime = null;
let accumulator = 0;
let marker = { x: 0.5, y: 0.5 };
let lastDrag = 0;
let audio = null;
let audioMaster = null;
let soundEnabled = false;
let lastSound = -Infinity;
const voices = new Set();
const dust = Array.from({ length: 110 }, (_, index) => {
  const fraction = n => n - Math.floor(n);
  return {
    x: fraction(Math.sin((index + 1) * 127.1) * 43758.5453),
    y: fraction(Math.sin((index + 1) * 311.7) * 31973.291),
    size: 0.5 + fraction(Math.sin((index + 1) * 73.2) * 28751.37),
  };
});

function roles() {
  const styles = getComputedStyle(document.body);
  const prefix = document.body.classList.contains("quarto-light") ? "--fig-" : "--fig-dark-";
  const get = name => styles.getPropertyValue(prefix + name).trim();
  return { background: get("background"), grid: get("grid"), ink: get("ink"), accent: get("accent"), flow: get("flow") };
}

function sizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(width / rect.width, 0, 0, height / rect.height, 0, 0);
  return rect;
}

function drawContours(width, height, level) {
  const { columns, rows, height: values } = field;
  const dx = width / (columns - 1), dy = height / (rows - 1);
  context.beginPath();
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < columns - 1; x++) {
      const i = y * columns + x;
      const a = values[i], b = values[i + 1], c = values[i + columns + 1], d = values[i + columns];
      if ((a < level) === (b < level) && (a < level) === (c < level) && (a < level) === (d < level)) continue;
      const valuesAtCorners = [a, b, c, d];
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      const crossings = [];
      for (let edge = 0; edge < 4; edge++) {
        const next = (edge + 1) % 4;
        const a = valuesAtCorners[edge], b = valuesAtCorners[next];
        if ((a < level) === (b < level)) continue;
        const fraction = (level - a) / (b - a);
        crossings.push([
          (corners[edge][0] + fraction * (corners[next][0] - corners[edge][0])) * dx,
          (corners[edge][1] + fraction * (corners[next][1] - corners[edge][1])) * dy,
        ]);
      }
      for (let crossing = 0; crossing + 1 < crossings.length; crossing += 2) {
        context.moveTo(...crossings[crossing]);
        context.lineTo(...crossings[crossing + 1]);
      }
    }
  }
  context.stroke();
}

function drawChamber(width, height, color) {
  const wave = (x, y) => sampleField(field, x, y);
  const point = (x, y) => {
    const heightHere = wave(x, y);
    const gradient = wave(x + 0.008, y) - wave(x - 0.008, y);
    return [width * (x + gradient * 0.08), height * (y + heightHere * 0.12)];
  };
  const path = points => {
    context.beginPath();
    points.forEach(([x, y], i) => {
      const position = point(x, y);
      if (i) context.lineTo(...position); else context.moveTo(...position);
    });
    context.stroke();
  };
  context.strokeStyle = color.grid;
  context.lineWidth = 1;
  context.globalAlpha = 0.48;
  const horizon = 0.52;
  for (const depth of [0.16, 0.27, 0.42, 0.63, 0.9]) {
    const rx = 0.055 + depth * 0.48, ry = 0.055 + depth * 0.52;
    const arch = [];
    for (let i = 0; i <= 40; i++) {
      const angle = Math.PI - i * Math.PI / 40;
      arch.push([0.5 + Math.cos(angle) * rx, horizon - Math.sin(angle) * ry]);
    }
    path(arch);
    for (const side of [-1, 1]) {
      const leg = [];
      for (let i = 0; i <= 20; i++) leg.push([0.5 + side * rx * (1 + i * 0.012), horizon + i * 0.03]);
      path(leg);
    }
  }
  for (const side of [-1, 1]) {
    for (const offset of [0.14, 0.3, 0.52, 0.8]) {
      const ray = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        ray.push([0.5 + side * offset * t, horizon + (1 - horizon) * t]);
      }
      path(ray);
    }
  }
  for (let row = 1; row <= 7; row++) {
    const y = horizon + (1 - horizon) * (row / 7) ** 2;
    const line = [];
    for (let i = 0; i <= 48; i++) line.push([i / 48, y]);
    path(line);
  }
  context.fillStyle = color.ink;
  for (const particle of dust) {
    const amplitude = wave(particle.x, particle.y);
    const gradientX = wave(particle.x + 0.01, particle.y) - wave(particle.x - 0.01, particle.y);
    const gradientY = wave(particle.x, particle.y + 0.01) - wave(particle.x, particle.y - 0.01);
    context.globalAlpha = Math.min(0.9, 0.12 + Math.abs(amplitude) * 8);
    context.beginPath();
    context.arc(width * particle.x + gradientX * 100, height * particle.y + gradientY * 100, particle.size, 0, Math.PI * 2);
    context.fill();
  }
}

function draw() {
  const rect = sizeCanvas();
  if (!rect) return;
  const { width, height } = rect;
  const color = roles();
  context.fillStyle = color.background;
  context.fillRect(0, 0, width, height);
  drawChamber(width, height, color);
  for (const level of [-0.18, -0.075, -0.03, -0.012, -0.004, 0.004, 0.012, 0.03, 0.075, 0.18]) {
    context.strokeStyle = level < 0 ? color.flow : color.accent;
    context.lineWidth = 1;
    context.globalAlpha = Math.abs(level) < 0.02 ? 0.55 : 0.8;
    drawContours(width, height, level);
  }
  context.globalAlpha = 0.75;
  context.strokeStyle = color.ink;
  context.lineWidth = 1;
  const x = marker.x * width, y = marker.y * height;
  context.beginPath();
  context.moveTo(x - 7, y); context.lineTo(x + 7, y);
  context.moveTo(x, y - 7); context.lineTo(x, y + 7);
  context.stroke();
  context.globalAlpha = 1;
}

function tick(time) {
  frame = null;
  if (paused || document.hidden) { lastTime = null; return; }
  if (lastTime === null) lastTime = time;
  accumulator += Math.min(0.1, (time - lastTime) / 1000);
  lastTime = time;
  let activity = 1;
  while (accumulator >= 1 / 30) {
    activity = stepField(field);
    accumulator -= 1 / 30;
  }
  draw();
  if (activity > 0.0005) frame = requestAnimationFrame(tick);
  else { lastTime = null; accumulator = 0; }
}

function start() {
  if (!paused && !document.hidden && frame === null) frame = requestAnimationFrame(tick);
}

function publish(type, data = {}) {
  if (embedded) window.parent.postMessage({ protocol: TOY_PROTOCOL, type, ...data }, location.origin);
}

function echo(x, y) {
  if (!soundEnabled || !audio || audio.state !== "running" || audio.currentTime - lastSound < 0.16) return;
  lastSound = audio.currentTime;
  const frequency = 190 + (1 - y) * 170 + x * 25;
  for (const [delay, level] of [[0, 1], [0.23, 0.45], [0.51, 0.25], [0.88, 0.13]]) {
    const at = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, at);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level * 0.08, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
    oscillator.connect(envelope);
    envelope.connect(audioMaster);
    const voice = { oscillator, envelope };
    voices.add(voice);
    oscillator.onended = () => { voices.delete(voice); oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(at);
    oscillator.stop(at + 0.34);
  }
}

function pulse(x, y) {
  marker = { x, y };
  disturb(field, x, y);
  draw();
  start();
  echo(x, y);
  publish("still-point:change", { action: "impulse", x, y });
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
  };
}

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  const position = pointerPosition(event);
  pulse(position.x, position.y);
  lastDrag = performance.now();
});
canvas.addEventListener("pointermove", event => {
  if (!canvas.hasPointerCapture(event.pointerId) || performance.now() - lastDrag < 90) return;
  const position = pointerPosition(event);
  pulse(position.x, position.y);
  lastDrag = performance.now();
});
canvas.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const delta = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[event.key];
  if (delta) {
    event.preventDefault();
    marker = { x: Math.max(0, Math.min(1, marker.x + delta[0])), y: Math.max(0, Math.min(1, marker.y + delta[1])) };
    draw();
  } else if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    pulse(marker.x, marker.y);
  }
});

function syncPause() {
  pauseButton.textContent = paused ? S.resume : S.pause;
  pauseButton.setAttribute("aria-pressed", String(paused));
  status.textContent = paused ? S.motionPaused : S.fieldActive;
}
soundButton.addEventListener("click", async () => {
  if (soundEnabled) {
    soundEnabled = false;
    for (const voice of voices) voice.oscillator.stop();
    soundButton.textContent = S.soundOff;
    soundButton.setAttribute("aria-pressed", "false");
    return;
  }
  soundButton.disabled = true;
  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error(S.noWebAudio);
    if (!audio) {
      audio = new AudioContextConstructor();
      audioMaster = audio.createGain();
      audioMaster.gain.value = 0.15;
      audioMaster.connect(audio.destination);
    }
    await audio.resume();
    if (audio.state !== "running") throw new Error(S.audioNotStarted);
    soundEnabled = true;
    soundButton.textContent = S.soundOn;
    soundButton.setAttribute("aria-pressed", "true");
    status.textContent = S.soundEnabled;
  } catch (error) {
    status.textContent = error instanceof Error ? fill(S.soundUnavailableReason, { reason: error.message }) : S.soundUnavailable;
  } finally {
    soundButton.disabled = false;
  }
});
pauseButton.addEventListener("click", () => {
  paused = !paused;
  if (paused && frame !== null) { cancelAnimationFrame(frame); frame = null; }
  lastTime = null;
  accumulator = 0;
  syncPause();
  start();
  publish("still-point:change", { action: paused ? "pause" : "resume" });
});
document.getElementById("stillClear").addEventListener("click", () => {
  clearField(field);
  draw();
  publish("still-point:change", { action: "clear" });
});
document.getElementById("stillInfoButton").addEventListener("click", () => info.showModal());
document.getElementById("stillInfoClose").addEventListener("click", () => info.close());
window.addEventListener("resize", draw);
new MutationObserver(draw).observe(document.body, { attributes: true, attributeFilter: ["class"] });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && frame !== null) { cancelAnimationFrame(frame); frame = null; lastTime = null; }
  else start();
});
window.addEventListener("pagehide", () => {
  soundEnabled = false;
  soundButton.textContent = S.soundOff;
  soundButton.setAttribute("aria-pressed", "false");
  if (audio && audio.state !== "closed") audio.close().catch(error => { status.textContent = fill(S.closeFailed, { reason: error.message }); });
  audio = null;
  audioMaster = null;
  lastSound = -Infinity;
});
if (embedded) window.addEventListener("message", event => {
  if (event.origin !== location.origin || event.source !== window.parent ||
      event.data?.protocol !== TOY_PROTOCOL || event.data.type !== "still-point:impulse") return;
  if (!Number.isFinite(event.data.x) || !Number.isFinite(event.data.y) ||
      event.data.x < 0 || event.data.x > 1 || event.data.y < 0 || event.data.y > 1) {
    console.warn("Still Point received an invalid impulse.");
    return;
  }
  pulse(event.data.x, event.data.y);
});

disturb(field, 0.5, 0.5);
syncPause();
draw();
start();
