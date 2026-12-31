// The DOM view of the Documentation Generator. All logic is in state.js and model.js; this builds and updates elements.
// Typing in a section never rebuilds the page (so focus stays); structure changes rebuild the section list.
// SHELL2.12: the page is the shared shell's form chrome without rail panes: toolbar, Export window, status line.
import { mountOutputActions } from "../../shared/src/output-actions.js";
import { pngOfPx } from "../../shared/src/svg-png.js";
import { presetById, PRESETS } from "./outline.js";
import { diffOutlines, MAX_FILE, parseOutlineFile, serializeOutline, serializeOutlines } from "./outline-io.js";
import { needsBlock } from "./outline-edit.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { formSpec } from "../../shared/src/editor/shell/form.js";
import { arrangeTopRail } from "../../shared/src/editor/shell/top-rail.js";
import { BUTTON } from "../../shared/src/editor/shell/html.js";
import { leaving } from "../../shared/src/embed.js";
import { docProvider } from "./export-provider.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { readFile, emptySources } from "./sources.js";
import { sectionContent, outlineOf } from "./model.js";
import { S, fill, plural } from "./strings.js";
import { outlineEditor } from "./outline-view.js";
import { floatField } from "../../shared/src/editor/float-field.js";
import { startTips } from "../../shared/src/tips.js";
import { createUiSelect } from "../../shared/src/editor/ui-select.js";

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "list") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
};
let uid = 0;
// DOCSTYLE: the Engineering Requirement look. Floating-label fields, cards with a heading and a tinted hint, muted empty lines.
const field = (label, control) => {
  const wrap = floatField(h, label, control, { id: control.id || `dg-${++uid}` });
  // A <label> cannot activate a ui-select (its root is a div), so a click on the caption puts focus on the choice here.
  if (control.matches(".ui-select-root")) wrap.addEventListener("click", (e) => { if (!control.contains(e.target)) control.focus(); });
  return wrap;
};
// DGFIX: the shared ui-select (SEL1). `options` are [value, text, off?] rows. The root carries `data-fk` and an id (its rows' ids are
// made from it). A mouse pick drops focus to the page, so focus goes back to the choice before the edit.
const select = (fk, label, { options, value, onchange } = {}) => {
  const el = createUiSelect(document, { options, value, label, extra: { id: `dg-${++uid}`, "data-fk": fk } });
  el.addEventListener("change", (e) => { el.focus(); onchange?.(e); });
  return el;
};
const focusKey = (el) => el?.getAttribute?.("data-fk") ?? el?.closest?.(".ui-select-root")?.getAttribute("data-fk") ?? null;
// Shared classes from tools/shared/form-card.css (IFSTYLE): ui-form, ui-form-card, ui-form-more, ui-form-empty, ui-chips.
const card = (heading, hint, ...kids) => h("section", { class: "ui-form-card" }, heading, hint ? h("p", { class: "ui-note", text: hint }) : null, ...kids);
const more = (title) => h("details", { class: "ui-form-more" }, h("summary", { text: title }));
const empty = (text) => h("p", { class: "ui-form-empty", text });
const LABEL = /\{#((?:fig|tbl|eq|sec):[\w:.-]+)\}/g;
const save = (name, data, mime) => {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const repeatsOf = (nodes, out = []) => { for (const n of nodes) { if (n.repeat) out.push(n.repeat); repeatsOf(n.children ?? [], out); } return out; };
const STATUS = { empty: S.statusEmpty, filled: S.statusFilled, auto: S.statusAuto };

// options: embed (disconnected: no reading of other tools, no links); embedded (mounted in a host's box); win, doc;
// exportWindow() replaces the Export window.
export function createView(root, session, options = {}) {
  const { live = () => emptySources(), embed = false, embedded = false } = options;
  const win = options.win ?? globalThis.window, doc = options.doc ?? globalThis.document;
  let typing = false, editing = false, nextFocus = null;

  const spec = formSpec({ label: S.title, openable: true, main: '<div class="dg dg-main ui-form"></div>' });
  spec.panes = [];
  // STAB2: no rail here, so the page sets its own order: Keys, then Export at the right end.
  spec.groups = [...spec.groups.filter((g) => g.label !== "File").map((g) => ({ ...g, end: false })), ...spec.groups.filter((g) => g.label === "File").map((g) => ({ ...g, end: true }))];
  spec.resizer = "";
  spec.status.keys = spec.status.keys.filter(([k]) => k !== "Ctrl+B");
  const shell = createShell(root, spec, { embed, win, doc });
  arrangeTopRail(root);   // DG2: with no panes the rail stays hidden, so Undo, Redo and Open move to the toolbar
  shell.el.classList.add("dg-shell");
  if (embedded) shell.el.setAttribute("data-embedded", "");
  const work = root.querySelector(".dg-main");
  // TIP1: the full message as a data-tip (the line is cut with an ellipsis); no tip when there is no message.
  const say = (text, bad = false) => {
    shell.statusEl.textContent = text; shell.statusEl.toggleAttribute("data-error", bad);
    if (text) shell.statusEl.setAttribute("data-tip", text); else shell.statusEl.toggleAttribute("data-tip", false);
  };
  const tips = doc?.addEventListener ? startTips({ win, doc }) : null;
  const pickFile = (accept, onFile) => {
    const input = h("input", { type: "file", accept, hidden: true, onchange: async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) await onFile(f); } });
    return { input, open: () => input.click() };
  };

  // ---- outline choice (in the work area) and the Open picker
  const outlineSel = select("outline", S.outlineLabel, { onchange: (e) => {
    const v = e.target.value, current = session.doc.outline ? "__own" : session.doc.outlineId;
    if (v === "__custom") { outlineFile.open(); e.target.value = current; return; }
    const next = v.startsWith("lib:") ? session.library.get(v.slice(4))?.outline : presetById(v);
    if (v !== current && next && confirm(S.confirmNew)) session.use(next); else e.target.value = current;
  } });
  const undoBtn = root.querySelector('[data-cmd="undo"]'), redoBtn = root.querySelector('[data-cmd="redo"]');
  const outlineFile = pickFile(".json,application/json", async (f) => importText(f.size > MAX_FILE ? null : await f.text()));
  const openFile = pickFile(".zip,.json,application/zip,application/json", async (f) => {
    try {
      const r = await readFile(f.name, new Uint8Array(await f.arrayBuffer()));
      if (r.document) session.loadDocument(r.document);
      session.setSources(r.sources);
      for (const i of r.images) session.attach(i.name, i.data);
      if (!r.document && !r.sources.diagram && !r.sources.requirements) { say(r.notes[0] ?? S.openFailed, true); return; }
      say(S.opened);
    } catch (err) { say(`${S.openFailed}: ${err.message}`, true); }
  });
  const modeBtn = h("button", { class: "ui-btn", type: "button", "data-fk": "mode", "aria-pressed": "false", text: S.editOutline,
    onclick: () => { editing = !editing; modeBtn.setAttribute("aria-pressed", String(editing)); paint(); } });
  // DOCFIG2: the style choice, only the styles the embed offers; hidden when it offers one.
  const styleSel = select("style", S.styleLabel, { onchange: (e) => session.setStyle(e.target.value),
    options: (session.config?.styles ?? []).map((id) => [id, S.styleNames[id] ?? id]) });
  const styleField = (session.config?.styles?.length ?? 0) > 1 ? field(S.styleLabel, styleSel) : null;
  const bar = h("div", { class: "dg-row dg-bar" }, field(S.outlineLabel, outlineSel), styleField, modeBtn, outlineFile.input, openFile.input);

  // ---- front matter (the Document card holds the outline choice) and sources (optional: a collapsible card)
  const frontHint = h("p", { class: "ui-note" }), frontBody = h("div", { class: "dg-grid" });
  const frontBox = h("section", { class: "ui-form-card dg-front" }, h("h3", { text: S.frontHead }), frontHint, bar, frontBody);
  const sourceMore = more(S.sourcesHead), sourceBody = h("div", { class: "dg-body" });
  sourceMore.append(sourceBody);
  const sourceBox = h("section", { class: "ui-form-card" }, sourceMore);
  const sourceFile = pickFile(".zip,.json,application/zip,application/json", async (f) => {
    try {
      const r = await readFile(f.name, new Uint8Array(await f.arrayBuffer()));
      if (!r.sources.diagram && !r.sources.requirements) { say(r.notes[0] ?? S.openFailed, true); return; }
      session.setSources(r.sources); for (const i of r.images) session.attach(i.name, i.data); say(S.opened);
    } catch (err) { say(`${S.openFailed}: ${err.message}`, true); }
  });
  const paintSources = () => {
    const s = session.sources;
    sourceBody.replaceChildren(h("p", { class: "ui-note", text: S.sourcesHelp }),
      h("p", { class: "dg-item" }, h("b", { text: `${S.sourceDiagram}: ` }), h("span", { class: s.diagram ? null : "ui-form-empty", text: s.diagram ? plural(S.sourceBlocks, s.diagram.blocks.length) : S.sourceNone })),
      h("p", { class: "dg-item" }, h("b", { text: `${S.sourceReqs}: ` }), h("span", { class: s.requirements ? null : "ui-form-empty", text: s.requirements ? plural(S.sourceReqCount, s.requirements.requirements.length) : S.sourceNone })),
      h("div", { class: "dg-row" },
        embed ? null : leaving(h("button", { class: "ui-btn", type: "button", text: S.refresh, onclick: () => { const l = live(); if (!l.diagram && !l.requirements) say(S.noneFound); else { session.setSources(l); say(S.refreshed); } } })),
        h("button", { class: "ui-btn", type: "button", text: S.loadSource, onclick: sourceFile.open }),
        h("button", { class: "ui-btn is-quiet", type: "button", text: S.clearSources, onclick: () => session.clearSources() }), sourceFile.input));
  };
  const paintFront = () => {
    const o = outlineOf(session.doc);
    const fields = o.front ?? [{ key: "title", label: S.titleDefault }, { key: "authors", label: S.authorsDefault }];
    frontHint.textContent = o.name;
    frontBody.replaceChildren(...fields.map((f) => {
      const many = f.key === "authors";
      const el = h(many ? "textarea" : "input", { class: many ? "ui-editor" : "ui-input", value: session.doc.front[f.key] ?? "", ...(many ? { rows: 3 } : { type: "text" }),
        oninput: (e) => { typing = true; session.setFront(f.key, e.target.value); typing = false; paintResult(); } });
      return h("div", {}, field(f.label, el), f.hint ? h("p", { class: "ui-note", text: f.hint }) : null);
    }));
  };

  // ---- repeats (blocks)
  const repeatBox = h("div", {});
  const paintRepeats = () => {
    const o = outlineOf(session.doc);
    repeatBox.replaceChildren(...repeatsOf(o.sections).map((rp) => {
      const list = session.doc.repeats[rp.id] ?? [];
      return card(h("h3", { text: fill(S.blocksHead, { label: rp.label ?? rp.id }) }), S.blocksHelp,
        ...list.map((r) => h("div", { class: "dg-row dg-item" },
          field(S.blockName, h("input", { class: "ui-input", type: "text", value: r.name, onchange: (e) => session.setInstance(rp.id, r.key, { name: e.target.value }) })),
          field(S.blockOwner, h("input", { class: "ui-input", type: "text", value: r.owner, onchange: (e) => session.setInstance(rp.id, r.key, { owner: e.target.value }) })),
          h("button", { class: "ui-btn is-quiet", type: "button", text: S.removeBlock, onclick: () => session.removeInstance(rp.id, r.key) }))),
        h("div", { class: "dg-row" },
          h("button", { class: "ui-btn is-primary", type: "button", text: S.addBlock, onclick: () => session.addInstance(rp.id) }),
          h("button", { class: "ui-btn", type: "button", text: S.fromDiagram, disabled: !session.sources.diagram, onclick: () => session.useBlocksFromDiagram(rp.id) })));
    }));
  };

  // ---- sections
  const secList = h("div", { class: "dg-secs" });
  const secBox = card(h("h3", { text: S.sectionsHead }), S.sectionsHelp, secList);
  const rows = new Map();   // item id -> { el, badge, item, area }

  // ---- Insert panel (DOCSTYLE): chips put Markdown at the caret of the section last typed in; one Undo step each.
  // A chip per label found in the text ({#fig:id} and so on) inserts a cross reference to it.
  let lastArea = null;
  const refBox = h("span", { class: "dg-refs" });
  const insertBar = h("div", { class: "ui-chips is-sticky dg-insert", role: "toolbar", "aria-label": S.insertHead },
    h("span", { class: "ui-chips-head", text: S.insertHead }),
    ...Object.keys(S.snippet).map((k) => h("button", { class: "ui-btn", type: "button", "data-insert": k, text: S.insertKinds[k], onclick: () => insertAt(S.snippet[k], k !== "citation") })),
    refBox);
  const paintRefs = () => {
    const seen = new Set();
    for (const it of session.items()) if (it.hasBody) for (const m of String(session.content(it).body ?? "").matchAll(LABEL)) seen.add(m[1]);
    refBox.replaceChildren(...[...seen].map((id) => h("button", { class: "ui-btn dg-ref", type: "button", "data-ref": id, text: id, onclick: () => insertAt(`@${id}`, false) })));
  };
  function insertAt(snip, block) {
    const id = lastArea?.getAttribute("data-sec"), row = id ? rows.get(id) : null;
    if (!row || row.area !== lastArea) { say(S.insertWhere); return; }
    const v = String(lastArea.value ?? ""), s = lastArea.selectionStart ?? v.length, e = lastArea.selectionEnd ?? s;
    const before = v.slice(0, s), after = v.slice(e);
    const pre = !block || !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const post = !block || !after || after.startsWith("\n") ? "" : "\n\n";
    const next = before + pre + snip + post + after, at = (before + pre + snip).length;
    typing = true; session.endTyping(); session.type(id, next); session.endTyping(); typing = false;
    lastArea.value = next; lastArea.focus(); lastArea.setSelectionRange?.(at, at);
    say(""); paintStatus(); paintResult();
  }
  const noBlock = (it) => !it.instance && !session.doc.front.block?.trim() && needsBlock(session.outline, it.id);
  const badgeText = (it, status) => (status === "empty" && noBlock(it) ? S.statusNeedsBlock : STATUS[status] ?? S.statusNone);
  const paintStatus = () => {
    for (const r of rows.values()) {
      const status = session.status(r.item);
      r.el.dataset.status = status; r.badge.textContent = badgeText(r.item, status);

    }
  };
  const paintSections = () => {
    rows.clear();
    lastArea = null;
    secList.replaceChildren(insertBar, ...session.items().filter((it) => it.kind !== "toc").map((it) => {
      const head = (badge) => h("div", { class: "dg-head" }, h(`h${Math.min(it.depth + 2, 6)}`, { text: it.title }), badge);
      if (!it.hasBody) return h("section", { class: "dg-sec", "data-status": "none" }, head(null), it.hint ? h("p", { class: "ui-note", "data-tip": S.hintLabel, text: it.hint }) : null);
      const c = session.content(it), status = session.status(it);
      const badge = h("span", { class: "dg-badge", text: badgeText(it, status) });
      const area = h("textarea", { class: "ui-editor", value: c.body, "data-sec": it.id, "aria-label": fill(S.fieldLabel, { title: it.title }),
        onfocus: (e) => { lastArea = e.target; },
        oninput: (e) => { lastArea = e.target; typing = true; session.type(it.id, e.target.value); typing = false; paintStatus(); paintResult(); } });
      const up = pickFile(".md,.markdown,.txt,text/markdown,text/plain", async (f) => { session.setBody(it.id, await f.text()); });
      const tools = h("div", { class: "dg-row" },
        h("button", { class: "ui-btn", type: "button", text: S.upload, onclick: up.open }), up.input,
        it.starter ? h("button", { class: "ui-btn", type: "button", text: S.starter, onclick: () => session.setBody(it.id, it.starter) }) : null,
        it.autofill && c.mode === "manual" ? h("button", { class: "ui-btn", type: "button", text: S.autoAgain, onclick: () => session.setAuto(it.id, true) }) : null);
      const notes = c.mode === "auto" ? [S.autoNote, ...c.notes] : it.autofill ? [S.manualNote] : [];
      const el = h("section", { class: "dg-sec" + (c.mode === "auto" ? " is-auto" : ""), "data-status": status }, head(badge),
        it.hint ? h("p", { class: "ui-note", "data-tip": S.hintLabel, text: it.hint }) : null, area, tools, ...notes.map((n) => h("p", { class: "ui-note", text: n })));
      rows.set(it.id, { el, badge, item: it, area });
      return el;
    }));
  };
  // ---- attached figure files
  const attachMore = more(S.attachHead), attachBody = h("div", { class: "dg-body" });
  attachMore.append(attachBody);
  const attachBox = h("section", { class: "ui-form-card" }, attachMore);
  const attachFile = pickFile("image/*,.pdf", async (f) => { session.attach(f.name, new Uint8Array(await f.arrayBuffer())); });
  const paintAttach = () => {
    const names = [...session.attached.keys()];
    attachBody.replaceChildren(h("p", { class: "ui-note", text: S.attachHelp }),
      ...(names.length ? names.map((n) => h("div", { class: "dg-row dg-item" }, h("span", { text: n }), h("button", { class: "ui-btn is-quiet", type: "button", text: S.detach, onclick: () => session.detach(n) }))) : [empty(S.figsNone)]),
      h("div", { class: "dg-row" }, h("button", { class: "ui-btn is-primary", type: "button", text: S.attach, onclick: attachFile.open })), attachFile.input);
  };

  // ---- outline editor and removed text
  const editBox = h("div", { class: "dg-edit" });
  const editor = outlineEditor({ h, field, select, session, say,
    focusNext: (fk) => { nextFocus = fk; },
    typed: (run) => { typing = true; run(); typing = false; },
    afterTyping: () => {
      paintFront(); paintResult();
      const reset = editBox.querySelector('[data-fk="reset"]');
      if (reset) reset.disabled = !session.doc.outline;
    } });
  const orphanBox = h("div", {});
  const paintOrphans = () => {
    const list = session.doc.orphans ?? [];
    const targets = session.items().filter((it) => it.hasBody);
    orphanBox.replaceChildren(...(list.length ? [card(h("h3", { text: S.removedHead }), S.removedHelp,
      ...list.map((o, i) => {
        const into = select(`into:${i}`, S.restoreInto, { options: targets.map((it) => [it.id, it.title]),
          value: (targets.find((it) => it.id === o.id) ?? targets.find((it) => session.status(it) === "empty") ?? targets[0])?.id });
        return h("div", { class: "dg-orphan dg-item" }, h("h3", { text: o.title }), h("pre", { class: "dg-tex", tabindex: 0, text: o.body }),
          h("div", { class: "dg-row" }, field(S.restoreInto, into),
            h("button", { class: "ui-btn", type: "button", "data-fk": `restore:${i}`, text: S.restore, disabled: !targets.length, onclick: () => { nextFocus = "mode"; session.restoreOrphan(i, into.value); } })));
      }))] : []));
  };

  // ---- saved outlines and outline files
  let incoming = [];   // outlines read from a file, waiting for the person to choose
  const importBox = h("div", {});
  const libraryBox = h("div", {});
  const button = (fk, text, onclick, props = {}) => h("button", { class: "ui-btn", type: "button", "data-fk": fk, text, onclick, ...props });
  const primary = (fk, text, onclick, props = {}) => button(fk, text, onclick, { class: "ui-btn is-primary", ...props });
  function importText(text) {
    const r = text === null ? { outlines: [], problems: [S.tooLarge] } : parseOutlineFile(text);
    incoming = r.outlines;
    say(r.problems.length ? `${S.outlineFailed}: ${r.problems[0]}` : "", r.problems.length > 0);
    paintImport();
  }
  const paintImport = () => {
    const done = () => { incoming = []; paintImport(); };
    importBox.replaceChildren(...(incoming.length ? [card(h("h3", { text: S.importHead }), S.importHelp,
      h("ul", { class: "dg-list" }, ...incoming.map((o) => h("li", { text: o.name }))),
      h("div", { class: "dg-row" },
        primary("imp-save", S.importSave, () => {
          const error = incoming.map((o) => session.library.add(o).error).find(Boolean);
          if (error) { say(error, true); return; }
          say(S.savedOutline); done(); repaint("imp-open");
        }),
        incoming.length === 1 ? button("imp-use", S.importUse, () => {
          if (!confirm(S.confirmNew)) return;
          const [o] = incoming; done(); session.use(o); say(S.opened);
        }) : null,
        button("imp-cancel", S.cancel, done)))] : []));
  };
  const changeSummary = (d) => [d.added.length ? fill(S.diffAdded, { list: d.added.join(", ") }) : "", d.removed.length ? fill(S.diffRemoved, { list: d.removed.join(", ") }) : "",
    d.renamed.length ? fill(S.diffRenamed, { list: d.renamed.map(([a, b]) => `${a} -> ${b}`).join(", ") }) : ""].filter(Boolean).map((t) => `\n${t}`).join("");
  const downloadOutline = (o) => save(`${projectSlug(o.name)}.outline.json`, serializeOutline(o), "application/json");
  /** After a library change (the document did not change): rebuild and put focus on `fk`. */
  const repaint = (fk) => { paint(); (root.querySelector(`[data-fk="${fk}"]`) ?? root.querySelector('[data-fk="lib-save"]'))?.focus(); };
  const act = (r, fk) => { say(r.error ?? "", !!r.error); repaint(fk); };
  const paintLibrary = () => {
    const list = session.library.list();
    libraryBox.replaceChildren(card(h("h3", { text: S.myOutlines }), S.libraryHelp,
      h("div", { class: "dg-row" },
        primary("lib-save", S.saveOutline, () => {
          const old = session.doc.outline && session.library.get(session.doc.outline.id);
          if (old && !confirm(fill(S.confirmReplace, { name: old.name }))) return;
          nextFocus = "lib-save";
          const r = session.saveToLibrary();
          say(r.error ?? S.savedOutline, !!r.error);
        }),
        button("lib-download", S.downloadOutline, () => downloadOutline(session.outline)),
        button("imp-open", S.importOutline, outlineFile.open),
        button("lib-all", S.exportAll, () => save("my_outlines.json", serializeOutlines(session.library.list().map((e) => e.outline)), "application/json"), { disabled: !list.length })),
      list.length ? null : empty(S.noOutlines),
      ...list.map((e) => h("div", { class: "dg-row dg-item" },
        field(S.savedName, h("input", { class: "ui-input", type: "text", "data-fk": `lib-name:${e.id}`, value: e.name, onchange: (ev) => act(session.library.rename(e.id, ev.target.value), `lib-name:${e.id}`) })),
        h("span", { class: "dg-hint", text: fill(S.versionLabel, { n: e.version }) }),
        button(`lib-use:${e.id}`, S.useOutline, () => { if (confirm(S.confirmNew)) session.use(e.outline); }),
        session.doc.outline?.id === e.id ? button(`lib-update:${e.id}`, S.updateDoc, () => {
          if (!confirm(fill(S.confirmUpdate, { changes: changeSummary(diffOutlines(session.outline, e.outline)) }))) return;
          nextFocus = "lib-save";
          const error = session.updateFromLibrary(e.id);
          if (error) say(error, true);
        }) : null,
        button(`lib-copy:${e.id}`, S.duplicate, () => act(session.library.duplicate(e.id), `lib-copy:${e.id}`)),
        button(`lib-file:${e.id}`, S.download, () => downloadOutline(e.outline)),
        button(`lib-del:${e.id}`, S.deleteOutline, () => { if (confirm(fill(S.confirmDelete, { name: e.name }))) act(session.library.remove(e.id), "lib-save"); })))));
  };

  // ---- result: warnings, LaTeX, downloads
  const warnBody = h("div", { class: "dg-warn" });
  const warnBox = card(h("h3", { text: S.warnHead }), S.warnHelp, warnBody);
  const texPre = h("pre", { class: "dg-tex", tabindex: 0, "aria-label": S.outputHead });
  const outBox = card(h("h3", { text: S.outputHead }), S.outputHelp);
  const withPng = async (figures) => {
    const pngs = new Map();
    for (const f of figures) { try { pngs.set(`${f.name}.png`, new Uint8Array(await (await pngOfPx(f.svg)).arrayBuffer())); } catch { /* no PNG outside a browser */ } }
    return { pngs: new Map([...pngs].filter(([, v]) => v.length)) };
  };
  const pngs = async (figures) => (await withPng(figures)).pngs;
  outBox.append(texPre);
  const paintResult = () => {
    const r = session.result();
    texPre.textContent = r.tex;
    const list = r.warnings.filter((w) => w.code !== "unfilled");
    paintRefs();
    warnBody.replaceChildren(...[
      r.unfilled.length ? h("div", {}, h("h3", { text: `${S.unfilledHead} (${r.unfilled.length})` }), h("ul", { class: "dg-list" }, ...r.unfilled.map((u) => h("li", { text: u.title })))) : null,
      list.length ? h("ul", { class: "dg-list" }, ...list.map((w) => h("li", { text: w.title ? `${w.title}: ${w.message}` : w.message }))) : null,
      !r.unfilled.length && !list.length ? empty(S.noWarn) : null].filter(Boolean));
  };
  // DOCFIG2: the Copy LaTeX action follows the "tex" export option.
  if (session.config?.exports?.includes("tex") ?? true) mountOutputActions(texPre, { label: S.copyLabel, formats: { latex: () => session.result().tex }, exports: [], embed });

  work.append(importBox, frontBox, sourceBox, repeatBox, warnBox, editBox, libraryBox, secBox, orphanBox, attachBox, outBox);

  const paint = () => {
    const mine = session.library.list();
    outlineSel.options = [...PRESETS.map((p) => [p.id, p.name]),
      ...(mine.length ? [["group:mine", S.myOutlines, true], ...mine.map((e) => [`lib:${e.id}`, e.name])] : []),
      ...(session.doc.outline ? [["__own", fill(S.ownOutline, { name: session.doc.outline.name })]] : []), ["__custom", S.customOutline]];
    outlineSel.value = session.doc.outline ? "__own" : session.doc.outlineId;
    styleSel.value = session.style.id;
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    paintFront(); paintSources(); paintAttach(); paintOrphans(); paintResult();
    repeatBox.hidden = secBox.hidden = editing;
    if (editing) { rows.clear(); secList.replaceChildren(); repeatBox.replaceChildren(); editBox.replaceChildren(editor()); paintLibrary(); }
    else { editBox.replaceChildren(); libraryBox.replaceChildren(); paintRepeats(); paintSections(); }
  };
  const off = session.subscribe(() => {
    undoBtn.disabled = !session.canUndo; redoBtn.disabled = !session.canRedo;
    if (typing) return;
    const fk = nextFocus ?? focusKey(document.activeElement);
    nextFocus = null;
    paint();
    if (!fk) return;
    // A control that is now disabled cannot take focus: fall back to the section's title.
    let el = root.querySelector(`[data-fk="${fk}"]`);
    if (!el || el.disabled) el = root.querySelector(`[data-fk="title:${fk.slice(fk.indexOf(":") + 1)}"]`) ?? el;
    el?.focus();
  });
  // ---- toolbar, Export window (made on first use), keys
  let xw = null;
  const openExport = options.exportWindow ?? (async () => {
    if (!xw) {
      const { createExportWindow } = await import("../../shared/src/editor/shell/export-window.js");
      xw = createExportWindow({ root: shell.el, buttonClass: BUTTON, status: say, provider: docProvider({ session, pngs, download: save }) });
    }
    xw.open({ target: "data" });
  });
  const commands = { undo: () => session.undo(), redo: () => session.redo(), open: () => openFile.open(), exportWindow: () => openExport(), help: () => shell.keys.toggle() };
  shell.el.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.dataset.cmd]?.(); });
  const onKey = (e) => {
    const inField = /^(input|textarea)$/i.test(e.target.tagName) || !!e.target.closest?.(".ui-select-root"), mod = e.ctrlKey || e.metaKey;
    if (e.target.closest?.("dialog")) return;
    if (mod && e.key === "Enter") { e.preventDefault(); openExport(); return; }
    if (inField) return;
    if (e.key === "?") { e.preventDefault(); shell.keys.toggle(); }
    else if (mod && e.key === "z" && !e.shiftKey) { e.preventDefault(); session.undo(); }
    else if (mod && (e.key === "y" || e.key === "Z" || e.key === "z")) { e.preventDefault(); session.redo(); }
  };
  root.addEventListener("keydown", onKey);
  paint();
  return { say, strings: S, destroy() { off(); tips?.stop(); root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); } };
}
