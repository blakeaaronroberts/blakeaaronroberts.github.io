// UXFIX-B: toy selects use the shared ui-select; toy tooltips are data-tip, not native title=.
import { firePick, listPlace, selectName, selectRows } from "../../assets/js/toy-select.js";
const here = new URL("../", import.meta.url);
const text = (n) => Deno.readTextFileSync(new URL(n, here));
const PAGES = ["aftercurrent", "conway", "harmonic-loom", "orbit-loom", "playbench", "still-point", "history"];

Deno.test("selectRows reads options, selection and disabled", () => {
  const sel = { options: [{ value: "a", textContent: "A", disabled: false }, { value: "b", textContent: "B", disabled: true }], value: "b" };
  const r = selectRows(sel);
  if (JSON.stringify(r.options) !== JSON.stringify([["a", "A", false], ["b", "B", true]])) throw new Error(JSON.stringify(r));
  if (r.value !== "b") throw new Error("value");
});

Deno.test("every toy page with a select loads toy-select.js and ui.css", () => {
  for (const p of ["aftercurrent", "conway", "harmonic-loom", "orbit-loom"]) {
    const t = text(`${p}.qmd`);
    if (!t.includes("toy-select.js")) throw new Error(`${p}: toy-select.js not loaded`);
    if (!t.includes("tools/shared/ui.css")) throw new Error(`${p}: ui.css not linked`);
  }
});

Deno.test("no native title= tooltips on toy controls (iframe titles stay)", () => {
  // also the JS that sets .title on a control
  for (const p of ["conway", "orbit-loom"]) if (/.titles*=[^=]/.test(text(`${p}.qmd`).replace(/document.titles*=/g, ""))) throw new Error(`${p}: .title assignment`);
  const bad = [];
  for (const p of PAGES) text(`${p}.qmd`).split("\n").forEach((l, i) => {
    if (/<iframe/.test(l)) return;
    if (/[\s"']title="/.test(l)) bad.push(`${p}.qmd:${i + 1}`);
  });
  if (bad.length) throw new Error(bad.join("\n"));
});

Deno.test("toy tooltips use the shared tips controller (data-tip placed in the viewport)", () => {
  const js = Deno.readTextFileSync(new URL("../assets/js/toy-select.js", here));
  if (!/import \{ startTips \} from "\.\.\/\.\.\/tools\/shared\/src\/tips\.js"/.test(js)) throw new Error("startTips not imported");
  if (!/startTips\(\s*\{\s*win:\s*window,\s*doc:\s*document\s*\}\s*\)/.test(js)) throw new Error("startTips not started on toy pages");
  for (const p of ["aftercurrent", "conway", "harmonic-loom", "orbit-loom"]) {
    if (!text(`${p}.qmd`).includes("toy-select.js")) throw new Error(`${p}: no tips controller`);
  }
});

Deno.test("toy select helper hard-codes no colours", () => {
  const t = Deno.readTextFileSync(new URL("../assets/js/toy-select.js", here));
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(t)) throw new Error("colour literal");
});

Deno.test("a pick fires input then change, like a native select", () => {
  const sel = new EventTarget(), seen = [];
  for (const t of ["input", "change"]) sel.addEventListener(t, (e) => seen.push(e.type));
  firePick(sel);
  if (seen.join() !== "input,change") throw new Error(seen.join());
});

Deno.test("a dropdown is named by its label text, not by its options", () => {
  const t = (s) => ({ nodeType: 3, textContent: s }), el = (tagName, ...childNodes) => ({ nodeType: 1, tagName, childNodes });
  const sel = (aria, ...labels) => ({ getAttribute: () => aria, labels });
  const wrap = el("LABEL", t("Waveform "), el("SELECT", el("OPTION", t("Sine"))));
  if (selectName(sel(null, wrap)) !== "Waveform") throw new Error(selectName(sel(null, wrap)));
  if (selectName(sel(null, el("LABEL", t("Neighborhood")))) !== "Neighborhood") throw new Error("label for");
  if (selectName(sel("Tool", wrap)) !== "Tool") throw new Error("aria-label");
  if (selectName(sel(null)) !== "") throw new Error("none");
});

Deno.test("an open list stays inside the window: below, above, or shortened", () => {
  const list = { width: 160, height: 212 }, phone = { width: 375, height: 700 };
  const low = listPlace({ top: 640, bottom: 680, left: 300 }, list, phone);
  if (low.top !== 424 || low.left !== 211 || low.height !== 212) throw new Error(JSON.stringify(low));
  const high = listPlace({ top: 20, bottom: 60, left: 10 }, list, phone);
  if (high.top !== 64 || high.left !== 10) throw new Error(JSON.stringify(high));
  const tight = listPlace({ top: 100, bottom: 140, left: 10 }, list, { width: 800, height: 300 });
  if (tight.top + tight.height > 300 || tight.height < 100) throw new Error(JSON.stringify(tight));
});
