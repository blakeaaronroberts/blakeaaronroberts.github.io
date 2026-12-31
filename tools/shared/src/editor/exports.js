// The shared export wiring (EC1.7): a tool's formats into Copy/Export (`mountOutputActions`) and the project ZIP, always after
// the typeset queue has finished. output-actions.js, svg-png.js and project.js are used as they are.
//
//   const x = createExports(spec, { ready, doc, untypeset, name })
//     spec      { svg(doc), png?(doc), latex?(doc), markdown?(doc), projectFiles?(doc) -> [{ path, role, data }], slides? }
//               slides adds "Save to slides": true keeps the SVG under name() (Slides cannot redraw these kinds); a function gives the record
//               each may be async; svg returns text. Without png, PNG is rasterised from svg (`pngOfPx`).
//     ready()   a promise that settles when the typeset queue is idle
//     doc()     the current document
//     untypeset(doc)  optional: how many TeX labels still have no drawing; an export refuses while there are any
//     name()    the project name
//     cache     the typeset Map (TeX to drawing); each spec function is called as fn(doc, { cache })
//   x.formats        suppliers for mountOutputActions (latex, markdown, svg, png), each awaits ready()
//   x.svg(), x.png() the same, direct
//   x.settled()      waits for the queue and refuses while a label is untypeset; resolves to the document
//   x.project(extra) a project ZIP { manifest, bytes }: spec.projectFiles(doc) plus any extra files
//   x.mount(output, label)  mountOutputActions on `output`

import { EXPORTS } from "../strings.js";
import { mountOutputActions } from "../output-actions.js";
import { pngOfPx } from "../svg-png.js";
import { buildProject } from "../project.js";

export function createExports(spec = {}, { ready, doc, untypeset, name = () => "diagram", tool = "editor", cache, unnamed = () => false }) {
  const settled = async () => {
    await ready();
    const n = untypeset?.(doc()) ?? 0;
    if (n) throw new Error(`${n} label${n === 1 ? "" : "s"} could not be typeset, so nothing was exported.`);
    return doc();
  };
  const via = (fn) => fn && (async () => fn(await settled(), { cache }));
  const svg = via(spec.svg);
  const png = spec.png ? via(spec.png) : svg && (async () => pngOfPx(await svg()));
  const formats = Object.fromEntries(Object.entries({ latex: via(spec.latex), markdown: via(spec.markdown), svg, png }).filter(([, v]) => v));
  const slides = typeof spec.slides === "function" ? via(spec.slides) : spec.slides && svg && (async () => ({ name: name(), unnamed: unnamed(), kind: "svg", svg: await svg() }));
  return {
    formats, svg, png, settled, ...(slides ? { slides } : {}),
    async project(extra = []) {
      const d = await settled();
      const files = [...(await spec.projectFiles?.(d, { cache }) ?? []), ...extra];
      return buildProject({ name: name(), tool, files });
    },
    mount: (output, label = EXPORTS.output, { embed } = {}) => mountOutputActions(output, { label, formats, slides, embed }),
  };
}
