// Orbit Loom page code (toys/orbit-loom.qmd).
import { S, fill } from "./strings.js";
(() => {
  const svgNS = "http://www.w3.org/2000/svg";
  const inputs = {
    points: document.getElementById("loomPointsCount"),
    multiplier: document.getElementById("loomMultiplier"),
    rotation: document.getElementById("loomRotation"),
    lineWidth: document.getElementById("loomLineWidth"),
    opacity: document.getElementById("loomOpacity"),
    palette: document.getElementById("loomPalette"),
    motion: document.getElementById("loomMotion"),
    drift: document.getElementById("loomDrift"),
    speed: document.getElementById("loomSpeed")
  };
  const outputs = {
    points: document.getElementById("loomPointsValue"),
    multiplier: document.getElementById("loomMultiplierValue"),
    rotation: document.getElementById("loomRotationValue"),
    lineWidth: document.getElementById("loomLineWidthValue"),
    opacity: document.getElementById("loomOpacityValue"),
    drift: document.getElementById("loomDriftValue"),
    speed: document.getElementById("loomSpeedValue")
  };
  const chordLayer = document.getElementById("loomChords");
  const equation = document.getElementById("loomEquation");
  const readout = document.getElementById("loomReadout");
  const controls = document.getElementById("loomControls");
  const toggleControls = document.getElementById("loomToggleControls");
  const info = document.getElementById("loomInfo");
  let paths = [];
  let frame = null;
  let phase = 0;   // drift cycles so far; advancing it keeps a speed change from rescaling past time
  let lastFrame = 0;
  let currentMultiplier = Number(inputs.multiplier.value);

  function paletteColors() {
    const style = getComputedStyle(document.body);
    return {
      accent: style.getPropertyValue("--loom-accent").trim(),
      high: style.getPropertyValue("--loom-high").trim(),
      highlight: style.getPropertyValue("--loom-highlight").trim(),
      ink: style.getPropertyValue("--loom-ink").trim()
    };
  }

  function setPointCount(count) {
    chordLayer.replaceChildren();
    paths = [];

    for (let index = 0; index < count; index += 1) {
      const path = document.createElementNS(svgNS, "path");
      chordLayer.appendChild(path);
      paths.push(path);
    }
  }

  function draw(multiplier) {
    const count = Number(inputs.points.value);
    if (paths.length !== count) setPointCount(count);

    const rotation = Number(inputs.rotation.value) * Math.PI / 180 - Math.PI / 2;
    const lineWidth = Number(inputs.lineWidth.value);
    const opacity = Number(inputs.opacity.value) / 100;
    const mode = inputs.palette.value;
    const colors = paletteColors();
    const palette = [colors.accent, colors.high, colors.highlight];
    const radius = 306;
    const center = 360;

    for (let index = 0; index < count; index += 1) {
      const target = ((index * multiplier) % count + count) % count;
      const startAngle = (index / count) * Math.PI * 2 + rotation;
      const endAngle = (target / count) * Math.PI * 2 + rotation;
      const x1 = center + Math.cos(startAngle) * radius;
      const y1 = center + Math.sin(startAngle) * radius;
      const x2 = center + Math.cos(endAngle) * radius;
      const y2 = center + Math.sin(endAngle) * radius;
      const delta = Math.min(target, count - target) / (count / 2);
      const color = mode === "single"
        ? colors.ink
        : mode === "distance"
          ? palette[Math.min(2, Math.floor(delta * 3))]
          : palette[index % palette.length];

      paths[index].setAttribute("d", `M${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}`);
      paths[index].setAttribute("stroke", color);
      paths[index].setAttribute("stroke-width", String(lineWidth));
      paths[index].setAttribute("stroke-opacity", String(opacity));
    }

    currentMultiplier = multiplier;
    equation.textContent = `i × ${multiplier.toFixed(2)} mod ${count}`;
    readout.textContent = fill(S.readout, { count, multiplier: multiplier.toFixed(2) });
    document.getElementById("loomSvgDescription").textContent =
      fill(S.description, { count, multiplier: multiplier.toFixed(2) });
  }

  function syncOutputs() {
    outputs.points.textContent = inputs.points.value;
    outputs.multiplier.textContent = Number(inputs.multiplier.value).toFixed(2);
    outputs.rotation.textContent = `${inputs.rotation.value}°`;
    outputs.lineWidth.textContent = Number(inputs.lineWidth.value).toFixed(1);
    outputs.opacity.textContent = `${inputs.opacity.value}%`;
    outputs.drift.textContent = Number(inputs.drift.value).toFixed(2);
    outputs.speed.textContent = Number(inputs.speed.value).toFixed(2);
    inputs.drift.disabled = !inputs.motion.checked;
    inputs.speed.disabled = !inputs.motion.checked;
    // Shared .ui-range fills its track up to --p.
    for (const range of document.querySelectorAll(".orbit-loom .ui-range")) {
      const span = Number(range.max) - Number(range.min);
      range.style.setProperty("--p", `${span ? (100 * (Number(range.value) - Number(range.min))) / span : 0}%`);
    }
  }

  function animate(timestamp) {
    if (!inputs.motion.checked) {
      frame = null;
      return;
    }
    if (timestamp - lastFrame >= 33) {
      const elapsed = lastFrame ? (timestamp - lastFrame) / 1000 : 0;
      const range = Number(inputs.drift.value);
      const speed = Number(inputs.speed.value);
      const multiplier = Number(inputs.multiplier.value) + range * Math.sin((phase += elapsed * speed) * Math.PI * 2);
      draw(multiplier);
      lastFrame = timestamp;
    }
    frame = requestAnimationFrame(animate);
  }

  function update() {
    syncOutputs();
    if (inputs.motion.checked) {
      draw(currentMultiplier);
      if (frame === null) {
        phase = 0;
        lastFrame = 0;
        frame = requestAnimationFrame(animate);
      }
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      draw(Number(inputs.multiplier.value));
    }
  }

  function reset() {
    inputs.points.value = "144";
    inputs.multiplier.value = "2.4";
    inputs.rotation.value = "0";
    inputs.lineWidth.value = "1.2";
    inputs.opacity.value = "36";
    inputs.palette.value = "distance";
    inputs.motion.checked = !still.matches;
    inputs.drift.value = "0.35";
    inputs.speed.value = "0.2";
    currentMultiplier = Number(inputs.multiplier.value);
    update();
  }

  Object.values(inputs).forEach((input) => {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });
  if (document.documentElement.classList.contains("toy-embedded")) {
    window.addEventListener("message", event => {
      const data = event.data;
      if (event.origin !== location.origin || event.source !== window.parent ||
          data?.protocol !== "toybench-v1" || data.type !== "life:generation" ||
          !Number.isSafeInteger(data.population) || !Number.isSafeInteger(data.capacity) ||
          data.capacity < 1 || data.population < 0 || data.population > data.capacity) return;
      inputs.multiplier.value = (0.25 + 31.75 * data.population / data.capacity).toFixed(2);
      update();
    });
  }
  toggleControls.addEventListener("click", () => {
    const expanded = toggleControls.getAttribute("aria-expanded") === "true";
    const nextExpanded = !expanded;
    const label = nextExpanded ? S.minimize : S.show;

    controls.classList.toggle("is-collapsed", !nextExpanded);
    toggleControls.setAttribute("aria-expanded", String(nextExpanded));
    toggleControls.setAttribute("aria-label", label);
    toggleControls.setAttribute("data-tip", label);
    toggleControls.textContent = nextExpanded ? "−" : "+";
  });
  document.getElementById("loomInfoButton").addEventListener("click", () => info.showModal());
  document.getElementById("loomInfoClose").addEventListener("click", () => info.close());
  document.getElementById("loomReset").addEventListener("click", reset);
  document.getElementById("loomRandomize").addEventListener("click", () => {
    const minMultiplier = Number(inputs.multiplier.min);
    const maxMultiplier = Number(inputs.multiplier.max);
    inputs.multiplier.value = (minMultiplier + Math.random() * (maxMultiplier - minMultiplier)).toFixed(2);
    inputs.rotation.value = String(Math.floor(Math.random() * 361));
    inputs.palette.value = ["spectrum", "distance", "single"][Math.floor(Math.random() * 3)];
    currentMultiplier = Number(inputs.multiplier.value);
    update();
  });
  document.addEventListener("quarto-rendered", () => {
    currentMultiplier = Number(inputs.multiplier.value);
    update();
  }, { once: true });
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  if (still.matches) inputs.motion.checked = false;
  new MutationObserver(() => draw(currentMultiplier))
    .observe(document.body, { attributes: true, attributeFilter: ["class"] });
  update();
})();
