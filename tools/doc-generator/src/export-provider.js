// The Export window's provider (SHELL2.12): the project ZIP, the .tex and the figures ZIP. No DOM: `download(name, data, mime)` and
// `pngs(figures)` (browser rasteriser) are passed in.
import { zipStore } from "../../shared/src/zip-write.js";
import { buildDocProject, stem } from "./projectio.js";
import { S } from "./strings.js";

const size = (data) => (typeof data === "string" ? new TextEncoder().encode(data).length : data.length ?? data.size ?? 0);

// DOCFIG2: `exports` (default session.config.exports) limits the items: "project", "tex", "figures". A target with none is off.
export function docProvider({ session, pngs, download, exports = session.config?.exports ?? ["project", "tex", "figures"] }) {
  const on = (id) => exports.includes(id);
  const hasFigures = () => session.result().figures.length > 0 || session.attached.size > 0;
  const make = {
    project: async () => {
      const out = session.result();
      const { bytes } = await buildDocProject(session.doc, session.sources, { tex: out.tex, figures: out.figures }, new Map([...session.attached, ...(await pngs(out.figures))]));
      return { path: `${stem(session.doc)}.zip`, data: bytes, mime: "application/zip" };
    },
    tex: async () => ({ path: `${stem(session.doc)}.tex`, data: session.result().tex, mime: "application/x-tex" }),
    figures: async () => {
      try {
        const out = session.result();
        const files = out.figures.map((f) => ({ name: `figures/${f.name}.svg`, data: f.svg }));
        for (const [n, d] of [...(await pngs(out.figures)), ...session.attached]) files.push({ name: `figures/${n}`, data: d });
        return { path: "figures.zip", data: await zipStore(files), mime: "application/zip" };
      } catch (e) { throw new Error(`${S.figsFailed}: ${e.message}`); }
    },
  };
  const build = async (state) => {
    const out = [];
    for (const id of state.items) if (make[id] && on(id)) out.push(await make[id]());
    return out;
  };
  return {
    targets: { project: on("project"), data: on("tex") || on("figures"), figures: false, hardware: false },
    begin() {},
    describe(target) {
      const items = target === "project" ? [{ id: "project", label: S.exportProject, checked: true }]
        : [{ id: "tex", label: S.exportTex, checked: true },
          { id: "figures", label: S.exportFigs, checked: hasFigures(), disabled: !hasFigures(), why: hasFigures() ? undefined : S.figsNone }].filter((i) => on(i.id));
      return { items, options: [] };
    },
    async files(_target, state) { return { files: (await build(state)).map(({ path, data }) => ({ path, data, size: size(data) })) }; },
    async run(_target, state, progress) {
      const written = await build(state);
      for (const f of written) { progress(f.path); download(f.path, f.data, f.mime); }
      return written.length ? S.saved : null;
    },
  };
}
