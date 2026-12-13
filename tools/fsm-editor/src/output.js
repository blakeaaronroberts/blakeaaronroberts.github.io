// The FSM editor's Output pane (FSM2.10): what the machine makes, each with Copy and Download, the circuit and the timing source
// handed on to their tools, and Export all (the project ZIP). The pane is { title, html(doc), onField, onAction }; the core puts the html in
// the rail and sends the buttons back with a context { say, download, settled, exportAll, name }. Nothing here writes without `ctx.settled()`
// first for a download, so a label still being typeset refuses the export as the figure does.
import { esc } from "../../shared/src/editor/pane.js";
import { stash, workbenchUrl } from "../../shared/src/handoff.js";
import { pngOfPx } from "../../shared/src/svg-png.js";
import { circuitOf } from "./circuit.js";
import { exportItems, timingWave } from "./files.js";

export const OUTPUT_STRINGS = {
  title: "Output", copy: "Copy", download: "Download", png: "PNG", schematic: "Open in schematic", workbench: "Open in Workbench", replaceTiming: "Replace the Timing Diagram's current diagram with this run?", timing: "Open in Timing Diagram", exportAll: "Export all (ZIP)",
  sequence: "Input sequence", sequenceHint: "One 0 or 1 per input in each cycle, for example 1011.", timingHead: "Timing",
  copied: "Copied.", noClipboard: "This browser would not copy.", noSequence: "Type an input sequence first, for example 1011.",
  noStorage: "This browser would not keep the hand-off.", timingReplaced: "The Timing Diagram now shows this run.",
};
const S = OUTPUT_STRINGS;

const siteUrl = (page, path) => { const here = new URL(page), at = here.pathname.indexOf("/tools/"); return new URL(`${here.pathname.slice(0, at < 0 ? 0 : at)}${path}`, here.origin); };
/** The schematic page for a hand-off, from this tool's page address. */
export const schematicUrl = (page) => siteUrl(page, "/tools/schematic-editor/?handoff=1");
/** The Timing Diagram page. */
export const timingUrl = (page) => siteUrl(page, "/tools/timing-diagram/");

/** { format: "circuit", text } for the hand-off store. Throws a sentence when the machine has no circuit. */
export const circuitHandoff = (doc) => ({ format: "circuit", text: JSON.stringify(circuitOf(doc)) });
/** The WaveDrom source the Timing Diagram opens for the machine run on `sequence`. */
export const timingHandoff = (doc, sequence) => timingWave(doc, sequence);

const TIMING_KEY = "timing-diagram/source";
const btn = (action, label, data = "") => `<button type="button" class="btn btn-sm fe-btn" data-action="${action}"${data}>${esc(label)}</button>`;

/**
 * The pane. `env` (all optional, for tests and for a host that differs): { storage, href(), go(url), clipboard }.
 * `run(doc, action, data, ctx)` is the async work behind a button; `onAction` starts it and returns nothing, as the core expects.
 */
export function createOutputPane(env = {}) {
  let sequence = "";
  const storage = () => env.storage ?? globalThis.localStorage, href = () => (env.href ? env.href() : globalThis.location.href);
  const go = (url) => (env.go ? env.go(url) : globalThis.location.assign(url.href));
  const ask = (q) => (env.confirm ? env.confirm(q) : globalThis.confirm ? globalThis.confirm(q) : true);
  const clip = () => env.clipboard ?? globalThis.navigator?.clipboard;
  const items = (doc, stem = "machine") => exportItems(doc, { stem, sequence });
  const made = new WeakMap();   // doc -> Map(id -> error text or ""), so a redraw does not build every output again

  /** "" when the machine can give the output, else why not. */
  const why = (doc, item) => {
    let m = made.get(doc); if (!m) made.set(doc, m = new Map());
    if (!m.has(item.id)) { try { item.make(); m.set(item.id, ""); } catch (e) { m.set(item.id, String(e.message ?? e)); } }
    return m.get(item.id);
  };

  const row = (doc, item, linked) => {
    const bad = why(doc, item), dis = bad ? " disabled" : "";
    const png = item.image ? btn("download", S.png, ` data-item="${item.id}" data-format="png"${dis}`) : "";
    return `<div class="fsm-out-row" data-item="${item.id}"><span class="fsm-out-label">${esc(item.label)}</span>${btn("copy", S.copy, ` data-item="${item.id}"${dis}`)}${btn("download", S.download, ` data-item="${item.id}"${dis}`)}${png}${linked && item.id === "circuit" ? btn("schematic", S.schematic, dis) + btn("workbench", S.workbench, dis) : ""}${bad ? `<p class="fsm-hint">${esc(bad)}</p>` : ""}</div>`;
  };

  const pane = {
    title: S.title,
    html(doc, { linked = true } = {}) {
      const list = items(doc);
      return list.filter((i) => i.id !== "timing").map((i) => row(doc, i, linked)).join("")
        + `<div class="fsm-out-row" data-item="timing-source"><span class="fsm-out-label">${esc(S.timingHead)}</span><label class="form-label"><span>${esc(S.sequence)}</span> <input aria-label="${esc(S.sequence)}" class="form-control form-control-sm" data-field="sequence" spellcheck="false" value="${esc(sequence)}"></label><p class="fsm-hint">${esc(S.sequenceHint)}</p>${linked ? btn("timing", S.timing) : ""}${list.some((i) => i.id === "timing") ? btn("download", S.download, ' data-item="timing"') : ""}</div>`
        + `<div class="fsm-out-row">${btn("exportAll", S.exportAll)}</div>`;
    },
    onField(doc, name, value) { if (name === "sequence") sequence = String(value); return null; },
    async run(doc, action, data = {}, ctx) {
      if (ctx.linked === false && ["schematic", "workbench", "timing"].includes(action)) return;   // SHELL2.6: no hand-off from an embed
      try {
        const find = () => { const i = items(doc, ctx.name?.()).find((x) => x.id === data.item); if (!i) throw new Error(data.item === "timing" ? S.noSequence : `There is no output "${data.item}".`); return i; };
        if (action === "copy") {
          const c = clip(); if (!c) throw new Error(S.noClipboard);
          await c.writeText(find().make()); ctx.say(S.copied);
        } else if (action === "download") {
          await ctx.settled();
          const item = find(), text = item.make();
          if (data.format === "png") { const name = item.name.replace(/\.svg$/, ".png"); ctx.download(await pngOfPx(text), name, "image/png"); ctx.say(`Downloaded ${name}.`); }
          else { ctx.download(text, item.name, item.type); ctx.say(`Downloaded ${item.name}.`); }
        } else if (action === "schematic") {
          const made = circuitHandoff(doc);
          if (!stash(storage(), made)) throw new Error(S.noStorage);
          go(schematicUrl(href()));
        } else if (action === "workbench") {
          if (!stash(storage(), circuitHandoff(doc))) throw new Error(S.noStorage);
          go(workbenchUrl(href()));
        } else if (action === "timing") {
          const wave = JSON.stringify(timingHandoff(doc, sequence));
          let old = null; try { old = storage().getItem(TIMING_KEY); } catch { /* unreadable: nothing to lose */ }
          if (old && old.trim() && old !== wave && !ask(S.replaceTiming)) return;   // declined: nothing changes
          try { storage().setItem(TIMING_KEY, wave); } catch { throw new Error(S.noStorage); }
          ctx.say(S.timingReplaced); go(timingUrl(href()));
        } else if (action === "exportAll") {
          await ctx.settled();
          const name = `${ctx.name?.() ?? "machine"}.zip`;
          ctx.download(await ctx.exportAll(), name, "application/zip"); ctx.say(`Downloaded ${name}.`);
        }
      } catch (e) { ctx.say(String(e.message ?? e), true); }
    },
    onAction(doc, action, data, ctx) { void pane.run(doc, action, data, ctx); },
  };
  return pane;
}
