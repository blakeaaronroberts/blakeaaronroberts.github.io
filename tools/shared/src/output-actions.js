// Copy/export controls for live outputs. The owner of each output supplies real formats; suppliers may be functions so
// every action reflects the current stage rather than the state when the toolbar was first mounted.
// Copy is one click, in the format of the TeX/MD switch: one setting for the whole site, kept in localStorage.
import { fill, OUTPUT } from "./strings.js";
import { iconSvg } from "./icons.js";
import { embedStorage, storageKey } from "./embed.js";
import { openLibrary } from "./library.js";
import { STRINGS } from "./strings.js";

let nextMenuId = 1;

export const OUTPUT_FORMATS = Object.freeze({
  latex: { label: "LaTeX", extension: "tex", mime: "application/x-tex", action: "copy" },
  markdown: { label: OUTPUT.markdown, extension: "md", mime: "text/markdown;charset=utf-8", action: "copy" },
  svg: { label: "SVG", extension: "svg", mime: "image/svg+xml;charset=utf-8", action: "export" },
  png: { label: "PNG", extension: "png", mime: "image/png", action: "export" },
});

export const COPY_FORMAT_KEY = "fe-copy-format";
const COPY_KINDS = ["latex", "markdown"];
const CHANGED = "fe-copy-format-change";
let chosen = null;   // the choice made on this page: it holds even when storage refuses it

const siteStorage = () => { try { return globalThis.localStorage; } catch { return null; } };
/** SHELL2.7: the same storage for an embedded tool: its keys under "embed/" even on a page without ?embed. */
const embedOnly = (s) => ({ getItem: (k) => s?.getItem(embedStorage(k)), setItem: (k, v) => s?.setItem(embedStorage(k), v) });

/** The format Copy writes: this page's choice, else the stored one, else "latex". */
export function copyFormat(storage = siteStorage()) {
  if (chosen) return chosen;
  try { const kept = storage?.getItem(storageKey(COPY_FORMAT_KEY)); return COPY_KINDS.includes(kept) ? kept : "latex"; } catch { return "latex"; }
}

/** Remember "latex" or "markdown" as the format Copy writes. A storage that fails is ignored. */
export function setCopyFormat(kind, storage = siteStorage()) {
  if (!COPY_KINDS.includes(kind)) throw new Error(`Not a copy format: ${kind}`);
  chosen = kind;
  try { storage?.setItem(storageKey(COPY_FORMAT_KEY), kind); } catch { /* private window or full: this page still remembers */ }
}

/** Resolve one current output format. A supplier can be async and is called only when that action is requested. */
export async function resolveOutputFormat(formats, kind) {
  const meta = OUTPUT_FORMATS[kind];
  if (!meta) throw new Error(`Unknown output format: ${kind}`);
  let value = formats?.[kind];
  if (typeof value === "function") value = await value();
  if (value == null) throw new Error(`${meta.label} is not available for this output.`);
  if (typeof value !== "string" && !(typeof Blob !== "undefined" && value instanceof Blob)) {
    throw new TypeError(`${meta.label} output must be text or a Blob.`);
  }
  return { kind, meta, value };
}

/** A safe, stable download name derived from the output's human-readable label. */
export function outputFileName(label, kind) {
  const meta = OUTPUT_FORMATS[kind];
  if (!meta) throw new Error(`Unknown output format: ${kind}`);
  const slug = String(label ?? "output").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "output";
  return `${slug}.${meta.extension}`;
}

/** SLIDES2 S2e: put `figure` (a record or a supplier of `{ name?, kind, source?, svg? }`) in the Slides figure library. */
export async function saveToSlides(figure, label, { library, embed = false } = {}) {
  const value = typeof figure === "function" ? await figure() : figure;
  // `unnamed` (or no name): the name is a default, so it must not replace a different figure.
  return (library ?? openLibrary({ own: embed })).put({ ...value, name: value.name || label }, { keep: !!value.unnamed || !value.name });
}

const EXPORT_LABELS = { svg: OUTPUT.downloadSVG, png: OUTPUT.downloadPNG };
/** Export menu entries for the kinds an output offers (default both images); none means no Export menu. */
export function exportEntries(kinds = ["svg", "png"]) {
  return kinds.filter((kind) => EXPORT_LABELS[kind]).map((kind) => [kind, EXPORT_LABELS[kind]]);
}

function button(doc, icon, label, title) {
  const el = doc.createElement("button");
  el.type = "button";
  el.className = "btn btn-sm fe-btn fe-output-icon";
  el.setAttribute("aria-label", label);
  el.setAttribute("data-tip", title);
  el.innerHTML = iconSvg(icon);
  // Styled here: not every page that shows these controls loads ui.css.
  el.firstElementChild?.setAttribute("style", "width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round");
  return el;
}

function optionButton(doc, kind, label) {
  const el = doc.createElement("button");
  el.type = "button";
  el.className = "btn btn-sm fe-btn";
  el.dataset.outputFormat = kind;
  el.textContent = label;
  return el;
}

function formatSwitch(doc) {
  const group = doc.createElement("span");
  group.className = "fe-copy-switch";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", OUTPUT.copyFormat);
  group.style.display = "inline-flex";
  group.style.border = "1px solid var(--role-edge)";
  const choices = [["latex", "TeX"], ["markdown", "MD"]].map(([kind, text]) => {
    const el = doc.createElement("button");
    el.type = "button";
    el.dataset.copyChoice = kind;
    el.textContent = text;
    el.setAttribute("aria-label", fill(OUTPUT.copyAs, { text, label: OUTPUT_FORMATS[kind].label }));   // the name holds the text shown
    el.setAttribute("data-tip", fill(OUTPUT.copyAsLabel, { label: OUTPUT_FORMATS[kind].label }));
    el.style.cssText = "border:0;border-radius:0;padding:0 5px;min-height:24px;font:inherit;font-size:.7rem;line-height:1;cursor:pointer";
    group.append(el);
    return el;
  });
  return { group, choices };
}

function menu(doc, name, entries) {
  const wrapper = doc.createElement("div");
  wrapper.className = "fe-output-menu";
  wrapper.style.position = "relative";
  const trigger = button(doc, "export", name, name);
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-haspopup", "true");
  const id = `fe-output-menu-${nextMenuId++}`;
  trigger.setAttribute("aria-controls", id);
  wrapper.append(trigger);

  const list = doc.createElement("div");
  list.className = "fe-export-options fe-output-formats";
  list.id = id;
  list.setAttribute("aria-label", fill(OUTPUT.formats, { name }));
  for (const [kind, label] of entries) list.append(optionButton(doc, kind, label));
  wrapper.append(list);
  return { wrapper, trigger, list };
}

/**
 * Mount a Copy button with its TeX/MD switch, and an Export icon menu, immediately after a generated output (inside it for a list item, section or article).
 * `exports` lists the Export menu items (default `["svg", "png"]`); `[]` leaves out the menu.
 * `formats` maps `latex`, `markdown`, `svg` and `png` to strings/Blobs or current-state suppliers.
 */
export function mountOutputActions(output, { label = OUTPUT.output, formats = {}, exports: exportKinds, slides, embed = false } = {}) {
  const kept = () => (embed ? embedOnly(siteStorage()) : siteStorage());
  if (!output?.after || !output.ownerDocument) throw new TypeError("An output element is required.");
  const doc = output.ownerDocument;
  const currentLabel = () => String(typeof label === "function" ? label() : label);
  const inside = /^(li|section|article)$/i.test(output.tagName ?? "");
  const existing = inside ? output.lastElementChild : output.nextElementSibling;
  if (existing?.classList?.contains("fe-output-actions")) return existing.outputActions;

  const actions = doc.createElement("div");
  actions.className = "fe-output-actions";
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", fill(OUTPUT.copyAndExport, { currentLabel: currentLabel() }));
  actions.style.display = "flex";
  actions.style.justifyContent = "flex-end";   // the menus open leftwards, so the buttons sit at the right
  actions.style.alignItems = "center";
  actions.style.gap = "2px";
  const overlaysFigure = String(output.tagName ?? "").toLowerCase() === "svg";
  actions.style.position = overlaysFigure ? "absolute" : "relative";
  if (overlaysFigure) {
    actions.style.top = ".35rem";
    actions.style.right = ".35rem";
    actions.style.zIndex = "6";
    if (output.parentElement && getComputedStyle(output.parentElement).position === "static") output.parentElement.style.position = "relative";
  } else actions.style.marginTop = ".35rem";

  const format = formatSwitch(doc);
  const copy = button(doc, "copy", OUTPUT.copyOutput, OUTPUT.copyOutput);
  const showFormat = () => {
    const kind = copyFormat(kept());
    copy.dataset.outputFormat = kind;
    copy.setAttribute("data-tip", fill(OUTPUT.copyOutputAs, { label: OUTPUT_FORMATS[kind].label }));
    copy.setAttribute("aria-label", copy.getAttribute("data-tip"));
    for (const el of format.choices) {
      const on = el.dataset.copyChoice === kind;
      el.setAttribute("aria-pressed", String(on));
      el.style.background = on ? "var(--role-ink)" : "transparent";
      el.style.color = on ? "var(--role-background)" : "var(--role-ink)";
    }
  };
  showFormat();
  const entries = exportEntries(exportKinds);
  if (slides) entries.push(["slides", STRINGS.saveToSlides]);
  const exportMenu = entries.length ? menu(doc, OUTPUT.exportOutput, entries) : null;
  if (exportMenu) {
    const { trigger, list } = exportMenu;
    list.style.position = "absolute";
    list.style.top = "100%";
    list.style.right = "0";
    list.style.zIndex = "20";
    list.style.display = "flex";
    list.style.flexDirection = "column";
    list.style.minWidth = "max-content";
    list.style.padding = ".25rem";
    list.style.background = "var(--role-background)";
    list.style.border = "1px solid var(--role-edge)";
    list.hidden = true;
    trigger.addEventListener("click", () => {
      const open = list.hidden;
      list.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    });
  }
  const live = doc.createElement("span");
  live.className = "visually-hidden";
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  actions.append(format.group, copy, ...(exportMenu ? [exportMenu.wrapper] : []), live);
  if (inside) output.append(actions);
  else output.after(actions);

  const closeMenus = (focus = null) => {
    if (exportMenu) { exportMenu.list.hidden = true; exportMenu.trigger.setAttribute("aria-expanded", "false"); }
    focus?.focus();
  };
  const onOutsidePointer = (event) => {
    if (!actions.isConnected) doc.removeEventListener("pointerdown", onOutsidePointer);   // the output was redrawn
    else if (!actions.contains(event.target)) closeMenus();
  };
  doc.addEventListener("pointerdown", onOutsidePointer);
  // Every mounted control follows the switch, on this page and (by the storage event) in other tabs and frames.
  const view = doc.defaultView;
  const unfollow = () => { doc.removeEventListener(CHANGED, onChanged); view?.removeEventListener("storage", onStored); };
  const onChanged = () => { if (!actions.isConnected) unfollow(); else showFormat(); };
  const onStored = (event) => { if (event.key === COPY_FORMAT_KEY) { chosen = null; onChanged(); } };
  doc.addEventListener(CHANGED, onChanged);
  view?.addEventListener("storage", onStored);
  actions.addEventListener("click", async (event) => {
    const choice = event.target.closest("[data-copy-choice]");
    if (choice) {
      setCopyFormat(choice.dataset.copyChoice, kept());
      doc.dispatchEvent(new view.Event(CHANGED));
      live.textContent = fill(OUTPUT.copyNowWrites, { label: OUTPUT_FORMATS[choice.dataset.copyChoice].label });
      return;
    }
    const item = event.target.closest("[data-output-format]");
    if (!item) return;
    const kind = item.dataset.outputFormat;
    try {
      if (kind === "slides") {
        const record = await saveToSlides(slides, currentLabel(), { embed });
        live.textContent = STRINGS.savedToSlides.replace("{name}", record.name);
        closeMenus(item.closest(".fe-output-menu")?.querySelector(".fe-output-icon"));
        return;
      }
      const { meta, value } = await resolveOutputFormat(formats, kind);
      const name = currentLabel();
      if (meta.action === "copy") {
        const text = typeof value === "string" ? value : await value.text();
        if (!globalThis.navigator?.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
        await globalThis.navigator.clipboard.writeText(text);
        live.textContent = fill(OUTPUT.copiedAs, { name, label: meta.label });
      } else {
        const blob = value instanceof Blob ? value : new Blob([value], { type: meta.mime });
        const url = URL.createObjectURL(blob);
        const link = doc.createElement("a");
        link.href = url;
        link.download = outputFileName(name, kind);
        doc.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        live.textContent = fill(OUTPUT.downloaded, { download: link.download });
      }
    } catch (error) {
      live.textContent = fill(OUTPUT.couldNotCopyOrExport, { currentLabel: currentLabel(), error: error?.message ?? error });
    }
    closeMenus(item.closest(".fe-output-menu")?.querySelector(".fe-output-icon"));
  });
  actions.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = actions.querySelector('.fe-output-icon[aria-expanded="true"]');
    if (!open) return;
    event.preventDefault();
    closeMenus(open);
  });

  const controller = { element: actions, refresh() {}, destroy() { doc.removeEventListener("pointerdown", onOutsidePointer); unfollow(); actions.remove(); } };
  actions.outputActions = controller;
  return controller;
}
