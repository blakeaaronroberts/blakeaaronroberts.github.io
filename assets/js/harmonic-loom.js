// Resonance Studio page code (toys/harmonic-loom.qmd): the sequencer, Web Audio graph, controls, surface drawing and the
// Life music input (toybench-v1). Sound maths is in harmonic-engine.js, surface maths in harmonic-surface.js.
import { factorySample, midiFrequency, noiseSamples, scheduleEnvelope, stepDuration } from "./harmonic-engine.js";
import { spectrumBands, surfaceDisplacement } from "./harmonic-surface.js";
import { TOY_PROTOCOL, lifeNote } from "./toy-protocol.js";

const $ = id => document.getElementById(id);
const status = $("studioStatus");
const surface = $("surfaceCanvas");
const surfaceContext = surface.getContext("2d");
const filterCanvas = $("filterCanvas");
const filterContext = filterCanvas.getContext("2d");
const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
const previewFilter = OfflineContext ? new OfflineContext(1, 1, 48000).createBiquadFilter() : null;
const noteNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const originalOffsets = [0, 3, 5, 7, 10, 12, 15, 17, 19, 17, 15, 12, 10, 7, 5, 3];
const originalEnabled = new Set([0, 3, 4, 7, 8, 11, 12, 15]);
const steps = originalOffsets.map((offset, index) => ({ note: 45 + offset, enabled: originalEnabled.has(index) }));
const keys = ["1", "2", "3", "4", "Q", "W", "E", "R", "A", "S", "D", "F", "Z", "X", "C", "V"];
const codes = ["Digit1", "Digit2", "Digit3", "Digit4", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyA", "KeyS", "KeyD", "KeyF", "KeyZ", "KeyX", "KeyC", "KeyV"];
const factoryNames = keys.map((_, index) => `${["Kick", "Snare", "Hat", "Clap"][index % 4]} ${Math.floor(index / 4) + 1}`);
const sampleNames = [...factoryNames];
const sampleBuffers = Array(16).fill(null);
const sampleRequests = Array(16).fill(0);
const stepButtons = [];
const stepSelects = [];
const padButtons = [];
const voices = new Set();
const sampleSources = new Set();
const scheduledHighlights = new Set();
let context = null;
let master = null;
let synthBus = null;
let sampleBus = null;
let analyser = null;
let frequencyData = null;
let timeData = null;
let animationFrame = null;
let noiseChain = null;
let padChain = null;
let schedulerTimer = null;
let nextStep = 0;
let nextStepTime = 0;
let sequencePlaying = false;
let sequenceRequest = 0;
let audioEpoch = 0;
let lifeMusicEnabled = false;
let lastLifeNote = -Infinity;

const value = id => Number($(id).value);
const noteName = note => `${noteNames[note % 12]}${Math.floor(note / 12) - 1}`;
const setStatus = message => { status.textContent = message; };

function colorRoles() {
  const styles = getComputedStyle(document.body);
  const light = document.body.classList.contains("quarto-light");
  const role = name => styles.getPropertyValue(`--fig-${light ? "" : "dark-"}${name}`).trim();
  return {
    background: role("background"),
    grid: role("grid"),
    muted: role(light ? "muted" : "low"),
    accent: role("accent"),
    high: role("high"),
    highlight: role("highlight"),
    font: styles.getPropertyValue("--fig-font-mono").trim()
  };
}

function sizeCanvas(canvas, ctx) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width * ratio);
  const height = Math.round(bounds.height * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width: bounds.width, height: bounds.height };
}

function drawFilter() {
  const size = sizeCanvas(filterCanvas, filterContext);
  if (!size) return;
  const { width, height } = size;
  const colors = colorRoles();
  const left = 35, right = width - 8, top = 8, bottom = height - 20;
  filterContext.fillStyle = colors.background;
  filterContext.fillRect(0, 0, width, height);
  filterContext.font = `9px ${colors.font}`;
  filterContext.textBaseline = "middle";
  filterContext.fillStyle = colors.muted;
  filterContext.strokeStyle = colors.grid;
  filterContext.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = top + (bottom - top) * i / 3;
    filterContext.beginPath();
    filterContext.moveTo(left, y);
    filterContext.lineTo(right, y);
    filterContext.stroke();
    filterContext.fillText(`${12 - i * 24} dB`, 1, y);
  }
  filterContext.fillText("20 Hz", left, height - 7);
  filterContext.fillText("12 kHz", Math.max(left, right - 38), height - 7);
  if (!previewFilter) {
    filterContext.fillText("FILTER RESPONSE UNAVAILABLE", left, (top + bottom) / 2);
    return;
  }
  previewFilter.type = $("synthFilter").value;
  previewFilter.frequency.value = value("synthCutoff");
  previewFilter.Q.value = value("synthQ");
  const count = 320;
  const frequencies = new Float32Array(count);
  const magnitudes = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) frequencies[i] = 20 * (12000 / 20) ** (i / (count - 1));
  previewFilter.getFrequencyResponse(frequencies, magnitudes, phases);
  filterContext.beginPath();
  for (let i = 0; i < count; i++) {
    const db = Math.max(-60, Math.min(12, 20 * Math.log10(Math.max(magnitudes[i], 0.001))));
    const x = left + (right - left) * i / (count - 1);
    const y = top + (12 - db) / 72 * (bottom - top);
    if (i === 0) filterContext.moveTo(x, y); else filterContext.lineTo(x, y);
  }
  filterContext.strokeStyle = colors.accent;
  filterContext.lineWidth = 2;
  filterContext.stroke();
}

function drawSurface(time = 0) {
  if ($("visualMode").value === "loom") {
    drawLoom(time);
    return;
  }
  const size = sizeCanvas(surface, surfaceContext);
  if (!size) return;
  const { width, height } = size;
  const colors = colorRoles();
  const radius = Math.max(1, Math.min(width * 0.42, height * 0.62));
  const cx = width / 2, cy = height / 2 - radius * 0.06;
  const sampleRate = context?.sampleRate || 48000;
  const phase = $("surfaceMotion").checked ? time / 1000 * value("surfaceSpeed") : 0;
  const peakGain = value("surfaceGain") / 100;
  const waveGain = value("surfaceWave") / 100;
  const bands = spectrumBands(frequencyData, sampleRate, analyser?.fftSize || 4096, value("surfaceRings"));
  const segments = 80;
  const bandColors = [colors.accent, colors.high, colors.highlight];
  const rings = bands.map((magnitude, index) => {
    const position = (index + 1) / bands.length;
    const r = radius * (0.04 + 0.88 * position);
    return Array.from({ length: segments }, (_, point) => {
      const angle = point / segments * 2 * Math.PI + phase;
      const sample = Math.floor(((point / segments + position * 0.12) % 1) * (timeData?.length || 1));
      const wave = timeData ? timeData[sample] : 0;
      const height = radius * surfaceDisplacement(magnitude, wave, peakGain, waveGain);
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r * 0.56 + radius * 0.14 * (1 - position) - height];
    });
  });
  surfaceContext.clearRect(0, 0, width, height);
  for (let index = 0; index < rings.length; index++) {
    const ring = rings[index];
    const color = bandColors[Math.min(2, Math.floor(index * 3 / rings.length))];
    if (index > 0) {
      surfaceContext.beginPath();
      ring.forEach(([x, y], point) => point ? surfaceContext.lineTo(x, y) : surfaceContext.moveTo(x, y));
      for (let point = segments - 1; point >= 0; point--) surfaceContext.lineTo(...rings[index - 1][point]);
      surfaceContext.closePath();
      surfaceContext.fillStyle = color;
      surfaceContext.globalAlpha = 0.04 + bands[index] * 0.16;
      surfaceContext.fill();
    }
    surfaceContext.beginPath();
    ring.forEach(([x, y], point) => point ? surfaceContext.lineTo(x, y) : surfaceContext.moveTo(x, y));
    surfaceContext.closePath();
    surfaceContext.strokeStyle = color;
    surfaceContext.globalAlpha = 0.25 + bands[index] * 0.75;
    surfaceContext.lineWidth = value("surfaceWidth");
    surfaceContext.stroke();
  }
  surfaceContext.strokeStyle = colors.grid;
  surfaceContext.globalAlpha = 0.7;
  surfaceContext.lineWidth = 1;
  for (let point = 0; point < segments; point += 5) {
    surfaceContext.beginPath();
    rings.forEach((ring, index) => index ? surfaceContext.lineTo(...ring[point]) : surfaceContext.moveTo(...ring[point]));
    surfaceContext.stroke();
  }
  surfaceContext.globalAlpha = 1;
}

function drawLoom(time = 0) {
  const size = sizeCanvas(surface, surfaceContext);
  if (!size) return;
  const { width, height } = size;
  const colors = colorRoles();
  const cx = width / 2, cy = height / 2;
  const radius = Math.max(1, Math.min(width, height) * 0.4);
  const sampleRate = context?.sampleRate || 48000;
  const binWidth = sampleRate / (analyser?.fftSize || 4096);
  const maxFrequency = Math.min(12000, sampleRate / 2);
  const phase = $("surfaceMotion").checked ? time / 1000 * value("surfaceSpeed") : 0;
  surfaceContext.clearRect(0, 0, width, height);
  surfaceContext.strokeStyle = colors.grid;
  surfaceContext.lineWidth = 1;
  for (let ring = 1; ring <= 4; ring++) {
    surfaceContext.beginPath();
    surfaceContext.arc(cx, cy, radius * ring / 4, 0, 2 * Math.PI);
    surfaceContext.stroke();
  }
  const gradient = surfaceContext.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  gradient.addColorStop(0, colors.accent);
  gradient.addColorStop(0.52, colors.high);
  gradient.addColorStop(1, colors.highlight);
  surfaceContext.beginPath();
  for (let index = 0; index < 900; index++) {
    const position = index / 899;
    const bin = Math.min(frequencyData ? frequencyData.length - 1 : 0, Math.round(32 * (maxFrequency / 32) ** position / binWidth));
    const db = frequencyData ? frequencyData[bin] : -Infinity;
    const amplitude = Math.max(0, Math.min(1, (db + 96) / 78));
    const wave = timeData ? timeData[Math.floor(position * (timeData.length - 1))] : 0;
    const r = radius * (0.08 + position * 0.64 + amplitude * value("surfaceGain") / 100 + wave * value("surfaceWave") / 100);
    const angle = position * 5 * Math.PI * 2 + phase - Math.PI / 2;
    const x = cx + Math.cos(angle) * r, y = cy + Math.sin(angle) * r;
    if (index === 0) surfaceContext.moveTo(x, y); else surfaceContext.lineTo(x, y);
  }
  surfaceContext.strokeStyle = gradient;
  surfaceContext.lineWidth = value("surfaceWidth");
  surfaceContext.stroke();
}

function animate(time) {
  if (!context || context.state === "closed") {
    animationFrame = null;
    return;
  }
  analyser.getFloatFrequencyData(frequencyData);
  analyser.getFloatTimeDomainData(timeData);
  drawSurface(time);
  animationFrame = requestAnimationFrame(animate);
}

function makeBuffer(samples) {
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

function createGraph() {
  if (context) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) throw new Error("Web Audio is not available in this browser.");
  context = new AudioContextConstructor();
  master = context.createGain();
  master.gain.value = 0.8;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -6;
  compressor.ratio.value = 12;
  analyser = context.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = value("surfaceSmoothing");
  frequencyData = new Float32Array(analyser.frequencyBinCount);
  frequencyData.fill(-Infinity);
  timeData = new Float32Array(analyser.fftSize);
  synthBus = context.createGain();
  sampleBus = context.createGain();
  synthBus.gain.value = value("synthLevel") / 100;
  sampleBus.gain.value = value("sampleLevel") / 100;
  synthBus.connect(master);
  sampleBus.connect(master);
  master.connect(compressor);
  compressor.connect(analyser);
  analyser.connect(context.destination);
}

async function ensureAudio() {
  createGraph();
  const graph = context;
  await graph.resume();
  if (graph !== context || graph.state !== "running") throw new Error("Audio could not be started.");
  if (animationFrame === null) animationFrame = requestAnimationFrame(animate);
}

async function withAudio(action) {
  const epoch = audioEpoch;
  try {
    await ensureAudio();
    if (epoch === audioEpoch) action();
  } catch (error) {
    if (epoch === audioEpoch) setStatus(error instanceof Error ? `Audio unavailable: ${error.message}` : "Audio unavailable.");
  }
}

function readEnvelope() {
  return {
    attack: value("synthAttack"),
    decay: value("synthDecay"),
    sustain: value("synthSustain") / 100,
    release: value("synthRelease")
  };
}

function playNote(note, time, gate) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const filter = context.createBiquadFilter();
  oscillator.type = $("synthWaveform").value;
  oscillator.frequency.setValueAtTime(midiFrequency(note), time);
  filter.type = $("synthFilter").value;
  filter.frequency.setValueAtTime(value("synthCutoff"), time);
  filter.Q.setValueAtTime(value("synthQ"), time);
  oscillator.connect(envelope);
  envelope.connect(filter);
  filter.connect(synthBus);
  const end = scheduleEnvelope(envelope.gain, time, gate, readEnvelope());
  const voice = { oscillator, envelope, filter };
  voices.add(voice);
  oscillator.onended = () => {
    voices.delete(voice);
    oscillator.disconnect();
    envelope.disconnect();
    filter.disconnect();
  };
  oscillator.start(time);
  oscillator.stop(end + 0.02);
}

function highlightStep(index, delay) {
  const timer = window.setTimeout(() => {
    scheduledHighlights.delete(timer);
    stepButtons.forEach((button, i) => button.parentElement.classList.toggle("is-current", i === index));
    $("sequencePosition").textContent = `${index + 1} / ${value("seqLength")}`;
  }, Math.max(0, delay));
  scheduledHighlights.add(timer);
}

function scheduler() {
  while (nextStepTime < context.currentTime + 0.1) {
    const duration = stepDuration(value("seqTempo"), value("seqSwing") / 100, nextStep);
    highlightStep(nextStep, (nextStepTime - context.currentTime) * 1000);
    if (steps[nextStep].enabled) {
      playNote(steps[nextStep].note + value("seqTranspose"), nextStepTime, duration * value("seqGate") / 100);
    }
    nextStep = (nextStep + 1) % value("seqLength");
    nextStepTime += duration;
  }
}

function stopSequence() {
  sequenceRequest++;
  sequencePlaying = false;
  if (schedulerTimer !== null) clearInterval(schedulerTimer);
  schedulerTimer = null;
  for (const timer of scheduledHighlights) clearTimeout(timer);
  scheduledHighlights.clear();
  if (context) {
    const now = context.currentTime;
    for (const voice of voices) {
      voice.envelope.gain.cancelScheduledValues(now);
      voice.envelope.gain.setTargetAtTime(0, now, 0.005);
      voice.oscillator.stop(now + 0.03);
    }
  }
  stepButtons.forEach(button => button.parentElement.classList.remove("is-current"));
  $("sequencePosition").textContent = "Ready";
  $("seqTransport").textContent = "Start";
  $("seqTransport").setAttribute("aria-pressed", "false");
}

async function startSequence() {
  const request = ++sequenceRequest;
  $("seqTransport").disabled = true;
  try {
    await ensureAudio();
    if (request !== sequenceRequest) return;
    sequencePlaying = true;
    nextStep = 0;
    nextStepTime = context.currentTime + 0.04;
    $("seqTransport").textContent = "Stop";
    $("seqTransport").setAttribute("aria-pressed", "true");
    scheduler();
    schedulerTimer = window.setInterval(scheduler, 25);
    setStatus("Sequencer running.");
  } catch (error) {
    if (request === sequenceRequest) setStatus(error instanceof Error ? `Audio unavailable: ${error.message}` : "Audio unavailable.");
  } finally {
    if (request === sequenceRequest) $("seqTransport").disabled = false;
  }
}

function setStep(index) {
  const { note, enabled } = steps[index];
  stepButtons[index].setAttribute("aria-pressed", String(enabled));
  stepButtons[index].setAttribute("aria-label", `Step ${index + 1}, ${noteName(note + value("seqTranspose"))}, ${enabled ? "on" : "off"}`);
  stepButtons[index].textContent = `${String(index + 1).padStart(2, "0")} ${enabled ? "ON" : "OFF"}`;
  stepSelects[index].value = String(note);
  stepButtons[index].parentElement.classList.toggle("is-outside", index >= value("seqLength"));
}

function buildSteps() {
  for (let index = 0; index < 16; index++) {
    const wrapper = document.createElement("div");
    const button = document.createElement("button");
    const select = document.createElement("select");
    wrapper.className = "studio-step";
    button.className = "ui-btn";
    select.className = "ui-select";
    button.type = "button";
    select.setAttribute("aria-label", `Step ${index + 1} note`);
    for (let note = 36; note <= 84; note++) {
      const option = document.createElement("option");
      option.value = String(note);
      option.textContent = noteName(note);
      select.append(option);
    }
    button.addEventListener("click", () => { steps[index].enabled = !steps[index].enabled; setStep(index); });
    select.addEventListener("change", () => { steps[index].note = Number(select.value); setStep(index); });
    wrapper.append(button, select);
    $("sequenceSteps").append(wrapper);
    stepButtons.push(button);
    stepSelects.push(select);
    setStep(index);
  }
}

function createNoise() {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = makeBuffer(noiseSamples($("noiseColor").value, Math.floor(context.sampleRate * 2)));
  source.loop = true;
  filter.type = $("noiseFilter").value;
  filter.frequency.value = value("noiseCutoff");
  filter.Q.value = value("noiseQ");
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.setTargetAtTime(value("noiseLevel") / 100, context.currentTime, 0.025);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  source.start();
  noiseChain = { source, filter, gain };
  $("noiseToggle").textContent = "Stop noise";
  $("noiseToggle").setAttribute("aria-pressed", "true");
}

function stopNoise() {
  if (!noiseChain) return;
  const chain = noiseChain;
  noiseChain = null;
  chain.gain.gain.setTargetAtTime(0, context.currentTime, 0.015);
  chain.source.stop(context.currentTime + 0.1);
  $("noiseToggle").textContent = "Start noise";
  $("noiseToggle").setAttribute("aria-pressed", "false");
}

function padNotes() {
  const chord = $("padChord").value;
  const offsets = chord === "major" ? [0, 4, 7] : chord === "suspended" ? [0, 5, 7] : [0, 3, 7];
  return offsets.map(offset => value("padRoot") + offset);
}

function updatePad() {
  if (!padChain) return;
  const notes = padNotes();
  padChain.oscillators.forEach((oscillator, index) => {
    oscillator.type = $("padWave").value;
    oscillator.frequency.setTargetAtTime(midiFrequency(notes[index]), context.currentTime, 0.04);
    oscillator.detune.setTargetAtTime((index - 1) * value("padDetune"), context.currentTime, 0.04);
  });
  padChain.gain.gain.setTargetAtTime(value("padLevel") / 300, context.currentTime, 0.12);
}

function createPad() {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.connect(master);
  const oscillators = padNotes().map(() => {
    const oscillator = context.createOscillator();
    oscillator.connect(gain);
    oscillator.start();
    return oscillator;
  });
  padChain = { gain, oscillators };
  updatePad();
  $("padToggle").textContent = "Stop pad";
  $("padToggle").setAttribute("aria-pressed", "true");
}

function stopPad() {
  if (!padChain) return;
  const chain = padChain;
  padChain = null;
  chain.gain.gain.setTargetAtTime(0, context.currentTime, 0.12);
  for (const oscillator of chain.oscillators) {
    oscillator.onended = () => oscillator.disconnect();
    oscillator.stop(context.currentTime + 0.8);
  }
  chain.oscillators[0].addEventListener("ended", () => chain.gain.disconnect(), { once: true });
  $("padToggle").textContent = "Start pad";
  $("padToggle").setAttribute("aria-pressed", "false");
}

function stopAll() {
  audioEpoch++;
  lifeMusicEnabled = false;
  $("lifeMusic").textContent = "Enable Life music";
  $("lifeMusic").setAttribute("aria-pressed", "false");
  stopSequence();
  $("seqTransport").disabled = false;
  stopNoise();
  stopPad();
  for (const source of sampleSources) source.stop();
  setStatus("All audio stopped.");
}

function updateSampleLabel(index) {
  padButtons[index].querySelector("span").textContent = sampleNames[index];
  padButtons[index].setAttribute("aria-label", `Pad ${index + 1}, key ${keys[index]}, ${sampleNames[index]}`);
}

function playSample(index) {
  if (!sampleBuffers[index]) sampleBuffers[index] = makeBuffer(factorySample(index, context.sampleRate));
  const source = context.createBufferSource();
  source.buffer = sampleBuffers[index];
  source.connect(sampleBus);
  sampleSources.add(source);
  source.onended = () => { sampleSources.delete(source); source.disconnect(); };
  source.start();
  padButtons[index].classList.add("is-playing");
  window.setTimeout(() => padButtons[index].classList.remove("is-playing"), 160);
}

function buildPads() {
  for (let index = 0; index < 16; index++) {
    const button = document.createElement("button");
    const key = document.createElement("strong");
    const name = document.createElement("span");
    const option = document.createElement("option");
    button.type = "button";
    button.className = "ui-btn";
    key.textContent = keys[index];
    button.append(key, name);
    button.addEventListener("click", () => withAudio(() => playSample(index)));
    $("samplePads").append(button);
    padButtons.push(button);
    option.value = String(index);
    option.textContent = `Pad ${index + 1} · ${keys[index]}`;
    $("sampleTarget").append(option);
    updateSampleLabel(index);
  }
}

const outputs = {
  surfaceRings: n => String(n), surfaceGain: n => `${n}%`, surfaceWidth: n => n.toFixed(1),
  surfaceSpeed: n => `${n.toFixed(2)} rad/s`, surfaceSmoothing: n => n.toFixed(2), surfaceWave: n => `${n.toFixed(1)}%`,
  synthLevel: n => `${n}%`, synthAttack: n => `${n.toFixed(3)} s`, synthDecay: n => `${n.toFixed(3)} s`,
  synthSustain: n => `${n}%`, synthRelease: n => `${n.toFixed(2)} s`, synthCutoff: n => `${n} Hz`, synthQ: n => n.toFixed(1),
  seqTempo: n => `${n} BPM`, seqLength: n => `${n} steps`, seqSwing: n => `${n}%`, seqGate: n => `${n}%`,
  seqTranspose: n => `${n > 0 ? "+" : ""}${n} semitones`, noiseCutoff: n => `${n} Hz`, noiseQ: n => n.toFixed(1),
  noiseLevel: n => `${n}%`, padDetune: n => `${n} cents`, padLevel: n => `${n}%`, sampleLevel: n => `${n}%`
};

function syncControls() {
  for (const [id, format] of Object.entries(outputs)) $(`${id}Value`).textContent = format(value(id));
  // Shared .ui-range fills its track up to --p.
  for (const range of document.querySelectorAll(".harmonic-loom .ui-range")) {
    const span = Number(range.max) - Number(range.min);
    range.style.setProperty("--p", `${span ? (100 * (Number(range.value) - Number(range.min))) / span : 0}%`);
  }
  if (analyser) analyser.smoothingTimeConstant = value("surfaceSmoothing");
  if (synthBus) synthBus.gain.setTargetAtTime(value("synthLevel") / 100, context.currentTime, 0.015);
  if (sampleBus) sampleBus.gain.setTargetAtTime(value("sampleLevel") / 100, context.currentTime, 0.015);
  if (noiseChain) {
    noiseChain.filter.type = $("noiseFilter").value;
    noiseChain.filter.frequency.setTargetAtTime(value("noiseCutoff"), context.currentTime, 0.015);
    noiseChain.filter.Q.setTargetAtTime(value("noiseQ"), context.currentTime, 0.015);
    noiseChain.gain.gain.setTargetAtTime(value("noiseLevel") / 100, context.currentTime, 0.015);
  }
  if (context) for (const voice of voices) {
    voice.filter.type = $("synthFilter").value;
    voice.filter.frequency.setTargetAtTime(value("synthCutoff"), context.currentTime, 0.015);
    voice.filter.Q.setTargetAtTime(value("synthQ"), context.currentTime, 0.015);
  }
  updatePad();
  stepButtons.forEach((_, index) => setStep(index));
  if (nextStep >= value("seqLength")) nextStep = 0;
  drawFilter();
  if (animationFrame === null) drawSurface();
}

const tabs = [...document.querySelectorAll(".studio-tabs [role=tab]")];
function selectTab(tab) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
    $(item.getAttribute("aria-controls")).hidden = !active;
  }
  if (tab.id === "tabSynth") requestAnimationFrame(drawFilter);
}
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    selectTab(next);
    next.focus();
  });
});

document.querySelectorAll(".studio-pane input, .studio-pane select").forEach(control => {
  if (control.type !== "file") control.addEventListener("input", syncControls);
});
$("studioInfoButton").addEventListener("click", () => $("studioInfo").showModal());
$("studioInfoClose").addEventListener("click", () => $("studioInfo").close());
$("studioStopAll").addEventListener("click", stopAll);
$("visualMode").addEventListener("change", () => {
  const loom = $("visualMode").value === "loom";
  surface.setAttribute("aria-label", loom ? "Audio spectrum harmonic loom" : "Speaker-like audio spectrum surface");
  $("surfaceRingsControl").hidden = loom;
  $("visualLegend").textContent = loom ? "MAGNITUDE → RADIUS" : "MAGNITUDE → BRIGHTNESS + HEIGHT";
  if (animationFrame === null) drawSurface();
});
if (document.documentElement.classList.contains("toy-embedded")) {
  $("lifeMusic").hidden = false;
  $("lifeMusic").addEventListener("click", async () => {
    if (lifeMusicEnabled) {
      lifeMusicEnabled = false;
      $("lifeMusic").textContent = "Enable Life music";
      $("lifeMusic").setAttribute("aria-pressed", "false");
      setStatus("Life music stopped.");
      return;
    }
    await withAudio(() => {
      lifeMusicEnabled = true;
      $("lifeMusic").textContent = "Disable Life music";
      $("lifeMusic").setAttribute("aria-pressed", "true");
      setStatus("Life music enabled; waiting for a generation.");
    });
  });
  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.source !== window.parent ||
        event.data?.protocol !== TOY_PROTOCOL || event.data.type !== "life:generation" ||
        !lifeMusicEnabled || !context || context.state !== "running") return;
    const note = lifeNote(event.data.bands);
    if (note === null || context.currentTime - lastLifeNote < 1 / 12) return;
    lastLifeNote = context.currentTime;
    playNote(note, context.currentTime, 0.1);
    setStatus(`Life generation ${event.data.generation}: ${noteName(note)}.`);
  });
}
$("surfaceReset").addEventListener("click", () => {
  for (const [id, initial] of Object.entries({ surfaceRings: 36, surfaceGain: 20, surfaceWidth: 1.8, surfaceSpeed: 0.08, surfaceSmoothing: 0.72, surfaceWave: 1.2 })) $(id).value = initial;
  $("surfaceMotion").checked = true;
  syncControls();
});
$("seqTransport").addEventListener("click", () => {
  if (sequencePlaying) { stopSequence(); setStatus("Sequencer stopped."); }
  else startSequence();
});
$("seqRandom").addEventListener("click", () => {
  for (const step of steps) { step.enabled = Math.random() < 0.55; step.note = 45 + [0, 3, 5, 7, 10, 12, 15, 17][Math.floor(Math.random() * 8)]; }
  stepButtons.forEach((_, index) => setStep(index));
});
$("seqClear").addEventListener("click", () => { steps.forEach(step => { step.enabled = false; }); stepButtons.forEach((_, index) => setStep(index)); });
$("seqReset").addEventListener("click", () => {
  stopSequence();
  $("seqTransport").disabled = false;
  for (const [id, initial] of Object.entries({ seqTempo: 112, seqLength: 16, seqSwing: 0, seqGate: 80, seqTranspose: 0 })) $(id).value = initial;
  steps.forEach((step, index) => { step.enabled = originalEnabled.has(index); step.note = 45 + originalOffsets[index]; });
  syncControls();
  setStatus("Sequence reset.");
});
$("noiseToggle").addEventListener("click", async () => {
  if (noiseChain) { stopNoise(); setStatus("Noise stopped."); }
  else {
    $("noiseToggle").disabled = true;
    try { await withAudio(() => { createNoise(); setStatus("Noise running."); }); }
    finally { $("noiseToggle").disabled = false; }
  }
});
$("noiseColor").addEventListener("change", () => {
  if (noiseChain) { stopNoise(); createNoise(); }
});
$("padToggle").addEventListener("click", async () => {
  if (padChain) { stopPad(); setStatus("Pad stopped."); }
  else {
    $("padToggle").disabled = true;
    try { await withAudio(() => { createPad(); setStatus("Pad running."); }); }
    finally { $("padToggle").disabled = false; }
  }
});
$("sampleFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  const index = value("sampleTarget");
  const request = ++sampleRequests[index];
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error("Choose an audio file of 20 MB or less.");
    createGraph();
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    if (request !== sampleRequests[index]) return;
    sampleBuffers[index] = buffer;
    sampleNames[index] = file.name;
    updateSampleLabel(index);
    setStatus(`Loaded ${file.name} into pad ${index + 1}; it stays in this tab.`);
  } catch (error) {
    if (request === sampleRequests[index]) setStatus(error instanceof Error ? `Could not load sample: ${error.message}` : "Could not load sample.");
  } finally {
    event.target.value = "";
  }
});
$("sampleRestore").addEventListener("click", () => {
  const index = value("sampleTarget");
  sampleRequests[index]++;
  sampleBuffers[index] = null;
  sampleNames[index] = factoryNames[index];
  updateSampleLabel(index);
  setStatus(`Pad ${index + 1} restored to its factory sound.`);
});
document.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || $("studioInfo").open) return;
  if (event.target instanceof Element && (event.target.closest("input:not([type=range]):not([type=checkbox]), select, textarea, .ui-select-root") || event.target.isContentEditable)) return;
  const index = codes.indexOf(event.code);
  if (index < 0) return;
  event.preventDefault();
  withAudio(() => playSample(index));
});
window.addEventListener("resize", () => { drawFilter(); if (animationFrame === null) drawSurface(); });
new MutationObserver(() => { drawFilter(); if (animationFrame === null) drawSurface(); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
window.addEventListener("pagehide", () => {
  stopAll();
  if (animationFrame !== null) cancelAnimationFrame(animationFrame);
  animationFrame = null;
  const previous = context;
  context = null;
  lastLifeNote = -Infinity;
  master = null;
  synthBus = null;
  sampleBus = null;
  analyser = null;
  frequencyData = null;
  timeData = null;
  voices.clear();
  sampleSources.clear();
  if (previous && previous.state !== "closed") previous.close().catch(error => setStatus(`Could not close audio: ${error.message}`));
});

buildSteps();
buildPads();
syncControls();
drawSurface();
