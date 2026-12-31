// Playbench page code (toys/playbench.qmd): shows Resonance Studio or Orbit Loom beside Conway, and relays Conway's
// "life:generation" messages to them. A message is relayed only if it came from the Conway frame, on this origin, and
// its counts add up.
import { TOY_PROTOCOL, lifeNote } from "../../toy-protocol.js";
import { S, fill } from "./strings.js";

const life = document.getElementById("lifeFrame");
const studio = document.getElementById("studioFrame");
const orbit = document.getElementById("orbitFrame");
const showStudio = document.getElementById("showStudio");
const showOrbit = document.getElementById("showOrbit");
const title = document.getElementById("benchInstrumentTitle");
const status = document.getElementById("benchStatus");
const driveOrbit = document.getElementById("driveOrbit");

/** Show one instrument frame, hide the other, and set the two toggle buttons to match. */
function selectToy(studioSelected) {
  studio.hidden = !studioSelected;
  orbit.hidden = studioSelected;
  showStudio.setAttribute("aria-pressed", String(studioSelected));
  showOrbit.setAttribute("aria-pressed", String(!studioSelected));
  title.textContent = studioSelected ? S.studio : S.orbit;
}

showStudio.addEventListener("click", () => selectToy(true));
showOrbit.addEventListener("click", () => selectToy(false));

window.addEventListener("message", event => {
  if (event.origin !== location.origin || event.source !== life.contentWindow ||
      event.data?.protocol !== TOY_PROTOCOL || event.data.type !== "life:generation" ||
      !Number.isSafeInteger(event.data.generation) || event.data.generation < 0 ||
      !Number.isSafeInteger(event.data.population) || event.data.population < 0 ||
      !Number.isSafeInteger(event.data.capacity) || event.data.capacity < 1 ||
      event.data.population > event.data.capacity ||
      !Array.isArray(event.data.bands) || event.data.bands.length !== 8 ||
      event.data.bands.some(n => !Number.isSafeInteger(n) || n < 0) ||
      event.data.bands.reduce((sum, n) => sum + n, 0) !== event.data.population) return;
  status.textContent = fill(S.generation, { generation: event.data.generation, population: event.data.population }) + (lifeNote(event.data.bands) === null ? S.silent : "");
  studio.contentWindow.postMessage(event.data, location.origin);
  if (driveOrbit.checked) orbit.contentWindow.postMessage(event.data, location.origin);
});
