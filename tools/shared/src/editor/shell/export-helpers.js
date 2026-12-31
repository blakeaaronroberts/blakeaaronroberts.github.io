// SHELL1.1: the Export window's DOM-free helpers (sizes, summary line, file tree, target keys and list, remembered author), moved
// from the schematic editor; its export-dialog.js re-exports them and keeps createExportWindow (DOM).
import { fill, EXPORTWIN } from "../../strings.js";

const TITLES = { project: EXPORTWIN.project, figures: EXPORTWIN.figures, hardware: EXPORTWIN.hardware, data: EXPORTWIN.data, slides: EXPORTWIN.slidesMarkdown };

/** Export file names (NB1): "half_adder", "slide", "png", "region_a" -> "half_adder_slide_region_a.png". Schematic filenames.js re-exports it. */
export function exportName(id, kind, ext, part = "") {
  return `${id}_${kind}${part ? `_${part}` : ""}.${ext}`;
}

/** 999 B, 1.5 kB, 310 kB, 2.4 MB (decimal). */
export function formatSize(n) {
  if (n < 1000) return `${n} B`;
  if (n < 1e6) return n < 1e4 ? `${(n / 1000).toFixed(1)} kB` : `${Math.round(n / 1000)} kB`;
  return `${(n / 1e6).toFixed(1)} MB`;
}

/** "14 files, about 310 kB". */
export function summaryLine(files) {
  if (!files.length) return EXPORTWIN.noFiles;
  const total = files.reduce((s, f) => s + (f.size || 0), 0);
  return fill(EXPORTWIN.fileAbout, { count: files.length, plural: files.length === 1 ? "" : "s", total: formatSize(total) });
}

/**
 * The file tree as flat rows in reading order: `project.json` first, the other files of a folder, then its sub-folders (each followed
 * by its own). A row is { dir, depth, name, path, size?, group?, data? }.
 */
export function fileTree(files) {
  const rows = [];
  const walk = (list, base, depth) => {
    const here = list.filter((f) => !f.path.slice(base.length).includes("/"));
    here.sort((a, b) => (a.path === "project.json" ? -1 : b.path === "project.json" ? 1 : 0) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    for (const f of here) rows.push({ ...f, dir: false, depth, name: f.path.slice(base.length) });
    const dirs = [...new Set(list.filter((f) => f.path.slice(base.length).includes("/")).map((f) => f.path.slice(base.length).split("/")[0]))].sort();
    for (const d of dirs) {
      rows.push({ dir: true, depth, name: d, path: `${base}${d}` });
      walk(list.filter((f) => f.path.startsWith(`${base}${d}/`)), `${base}${d}/`, depth + 1);
    }
  };
  walk(files, "", 0);
  return rows;
}

/** The index a key moves the target list to (arrows wrap round, Home and End jump), or null for any other key. */
export function nextTarget(index, key, count) {
  if (key === "ArrowDown" || key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowUp" || key === "ArrowLeft") return (index + count - 1) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/** `figures: false` leaves Figures out (a data-only tool). The targets shown: Project and Slides only where the Workbench lends the ZIP, Data only where it lends the function tables; frames: Figures alone. */
export function targetList({ project, data, slides = false, frames = false, hardware = true, figures = true }) {
  const ids = frames ? ["figures"] : [...(project ? ["project"] : []), ...(figures ? ["figures"] : []), ...(hardware ? ["hardware"] : []), ...(data ? ["data"] : []), ...(slides ? ["slides"] : [])];
  return ids.map((id) => ({ id, title: TITLES[id] }));
}

/** The author's name is kept on this device only while the person ticks "Remember on this device". */
export const rememberedAuthor = {
  load(store, key) { const a = store.get(key); return { author: a ?? "", remember: !!a }; },
  save(store, key, author, remember) { if (remember && author) store.set(key, author); else store.remove(key); },
};
