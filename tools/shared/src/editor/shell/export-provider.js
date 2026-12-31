// SHELL1.5: the Export window's provider for the core's tools (Block Diagram, Interface Definition, FSM Editor). Targets: Figures (SVG,
// PNG, slide frame) and Project (ZIP). It reads the core's `createExports` (exports.js stays the engine) and names files by
// exportName: <id>_<kind>.svg, <id>_<kind>.png, <id>_<kind>_slide.svg. No DOM; downloads and rasters come in through `env`.
//
//   const provider = coreExportProvider({ exports, id: () => stem, kind: "block_diagram", download, status })
//     exports   the core's { svg(), png(), project() }
//     id()      the figure id (the project slug); kind: what the file holds, in the name
//     download(data, name, type)   writes a file; status(msg, error)
//     env       { pngCm(svg) }: PNG of an SVG sized in cm (tests pass a stub; default svg-png.js)

import { fill, PROVIDER } from "../../strings.js";
import { exportName } from "./export-helpers.js";
import { slideFrame } from "./slide-frame.js";
import { pngOf } from "../../svg-png.js";
import { readZip } from "../../zip-read.js";
import { FORMATS } from "../../slide-layout.js";

const TYPES = { svg: "image/svg+xml", png: "image/png" };
const size = (d) => (d instanceof Blob ? d.size : typeof d === "string" ? new TextEncoder().encode(d).length : d.length);

export function coreExportProvider({ exports, id, kind, download, env = {} }) {
  const pngCm = env.pngCm ?? ((svg) => pngOf(svg));
  let built = new Map();   // one build serves the file list and the click
  const once = (key, make) => { if (!built.has(key)) built.set(key, make()); return built.get(key); };

  /** The files a Figures choice writes: [{ path, type, make() -> data }]. */
  function figureFiles({ items, values }) {
    const fmt = values.format === "png" ? "png" : "svg", slide = FORMATS[values.slideSize] ? values.slideSize : "16:9", out = [];
    if (items.includes("figure")) out.push({ path: exportName(id(), kind, fmt), type: TYPES[fmt], make: () => once(`figure.${fmt}`, async () => (fmt === "png" ? exports.png() : exports.svg())) });
    if (items.includes("slide")) out.push({ path: exportName(id(), `${kind}_slide`, fmt), type: TYPES[fmt], make: () => once(`slide.${fmt}.${slide}`, async () => { const s = slideFrame(await exports.svg(), { format: slide }); return fmt === "png" ? pngCm(s) : s; }) });
    return out;
  }

  return {
    targets: { project: true, data: false, slides: false, hardware: false },
    begin() { built = new Map(); },
    describe(target) {
      if (target === "project") return { items: [], note: PROVIDER.theDiagramItsFigureAnd, options: [] };
      return {
        items: [{ id: "figure", label: PROVIDER.figure, checked: true }, { id: "slide", label: PROVIDER.slideFrame }],
        options: [
          { kind: "radio", name: "format", label: PROVIDER.format, value: "svg", choices: [{ value: "svg", label: "SVG" }, { value: "png", label: PROVIDER.png300Dpi }] },
          { kind: "radio", name: "slideSize", label: PROVIDER.slideSize, value: "16:9", choices: Object.keys(FORMATS).map((k) => ({ value: k, label: k })) },
        ],
      };
    },
    async files(target, state) {
      if (target === "project") {
        const { bytes } = await once("project", () => exports.project());
        return { files: (await readZip(bytes)).files.map((f) => ({ path: f.name, size: f.data.length, data: f.data })) };
      }
      const files = [];
      for (const f of figureFiles(state)) { const data = await f.make(); files.push({ path: f.path, size: size(data), data }); }
      return { files };
    },
    async run(target, state, progress) {
      if (target === "project") {
        progress(PROVIDER.writingTheProject);
        const { bytes } = await once("project", () => exports.project()), name = `${id()}.zip`;
        download(bytes, name, "application/zip");
        return fill(PROVIDER.wrote, { name });
      }
      const written = [];
      for (const f of figureFiles(state)) { progress(f.path); download(await f.make(), f.path, f.type); written.push(f.path); }
      return written.length ? fill(PROVIDER.exported, { list: written.join(", ") }) : null;
    },
  };
}
