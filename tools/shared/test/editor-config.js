// A small test tool for createEditor (EC1.7): two kinds (boxes and notes), one mode (place a box), one pane, and the
// interface-1 adapter (meta, formats, mount) the contract test runs. Not shipped; no consumer beyond the tests.
import { createEditor } from "../src/editor/editor.js";
import { field } from "../src/editor/pane.js";
import { requireFormat, shown } from "../src/tool.js";

export const meta = { id: "editor-core-test", name: "Editor core test", interface: 1, reads: ["block-diagram"], writes: ["block-diagram"], options: ["storage"], cannotShow: [] };

export const newDoc = () => ({ boxes: [], notes: [], next: 1 });
export const parse = (text) => {
  const d = JSON.parse(text);
  if (!Array.isArray(d?.boxes) || !Array.isArray(d?.notes)) throw new Error("not an editor-core-test file");
  return { next: 1, ...d };
};
export const serialize = (d) => JSON.stringify(d);
export const formats = {
  read(format, text) { requireFormat(meta, "load", format); const state = parse(text); return { result: shown(), state }; },
  write(format, state) { requireFormat(meta, "save", format); return serialize(state); },
};

const SIZE = 20;
const around = (b, [x, y]) => x >= b.x && x <= b.x + SIZE && y >= b.y && y <= b.y + SIZE;
const shift = (items, ids, [dx, dy]) => items.map((i) => (ids.includes(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i));
const kind = (key) => ({
  list: (d) => d[key].map((i) => i.id),
  hits: (d, p) => d[key].filter((i) => around(i, p)).map((i) => ({ id: i.id, d: Math.hypot(p[0] - i.x - SIZE / 2, p[1] - i.y - SIZE / 2) })),
  inBox: (d, { min, max }) => d[key].filter((i) => i.x >= min[0] && i.y >= min[1] && i.x + SIZE <= max[0] && i.y + SIZE <= max[1]).map((i) => i.id),
  move: (d, ids, delta) => ({ ...d, [key]: shift(d[key], ids, delta) }),
  remove: (d, ids) => ({ ...d, [key]: d[key].filter((i) => !ids.includes(i.id)) }),
});

export const config = {
  format: { id: "block-diagram", newDoc, parse, serialize },
  units: { grid: 10, scale: 1, fit: (d) => ({ min: [0, 0], max: [100, 100] }) },
  kinds: { boxes: kind("boxes"), notes: kind("notes") },
  modes: [{
    id: "place", label: "Box", key: "b",
    down: ({ doc, commit, snap }, p) => commit({ ...doc, boxes: [...doc.boxes, { id: doc.next, name: "", x: snap(p)[0], y: snap(p)[1] }], next: doc.next + 1 }),
  }],
  draw: (d, { selection }) => d.boxes.map((b) => `<rect data-id="${b.id}" x="${b.x}" y="${b.y}" width="${SIZE}" height="${SIZE}"${selection.boxes.includes(b.id) ? ' class="on"' : ""}/>`).join("")
    + d.notes.map((n) => `<circle data-id="${n.id}" cx="${n.x}" cy="${n.y}" r="3"/>`).join(""),
  texNeeded: (d) => d.boxes.filter((b) => b.name).map((b) => b.name),
  pane: (d, s) => ({ key: s.boxes.length ? "box" : "none", html: s.boxes.length ? field("Name", "name") : "", values: { name: d.boxes.find((b) => b.id === s.boxes[0])?.name ?? "" } }),
  onField: (d, name, value, s) => ({ ...d, boxes: d.boxes.map((b) => (s.boxes.includes(b.id) ? { ...b, [name]: value } : b)) }),
  exports: { svg: (d) => `<svg xmlns="http://www.w3.org/2000/svg">${config.draw(d, { selection: { boxes: [] } })}</svg>`, projectFiles: (d) => [{ path: "diagram.json", role: "diagram", data: serialize(d) }] },
  strings: { storageFailed: "Could not save." },
};

/** The adapter: what a tool's index.js would be. */
export function mount(element, options = {}) {
  const raw = createEditor(element, config, { ...options, actions: false });
  return { ...raw, load: (format, text) => { requireFormat(meta, "load", format); return raw.load(format, text); }, save: (format) => { requireFormat(meta, "save", format); return raw.save(format); } };
}
