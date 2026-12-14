// Editing on the slide itself (BUG8). Browser only: the parent page drives the preview's document, which runs no script.
// The Markdown stays the only source: blocks.js turns every change into a change of that block's own lines.
//
//   const c = installCanvas({ inner, text, live, commit, render, undo, redo, exportWindow, changed, label })
//   text()        the Markdown now        live(md)   the Markdown while typing (nothing is redrawn)
//   commit()      one undo step           render()   draws the deck again from text()
//   changed(info) the selection changed: null, or { block, style, rich }

import { blockInfo, changeStyle, deleteBlock, fromNodes, moveBlock, parseInline, styleOf, writeBlock } from "./blocks.js";
import { linesOf } from "./insert.js";

/** Edit-only looks, in the preview's own style element (never in an export). Roles only. */
export const EDIT_CSS = `@media screen {
  [data-md] { cursor: text; }
  [data-md-kind="figure"], [data-md-kind="table"], [data-md-kind="code"], [data-md-kind="math"], [data-md-kind="quote"] { cursor: pointer; }
  [data-md]:hover { outline: 1px dashed var(--fig-muted); outline-offset: 4px; }
  [data-md].md-selected { outline: 2px solid var(--fig-accent); outline-offset: 4px; }
  .md-edit { display: inline-block; min-width: 2ch; white-space: pre-wrap; outline: none; }
  h1 > .md-edit, h2 > .md-edit, h3 > .md-edit, p > .md-edit { display: block; }
  .md-source { box-sizing: border-box; width: 100%; font: 0.7em/1.35 var(--fig-font-mono); color: var(--fig-ink); background: var(--fig-background); border: 2px solid var(--fig-accent); padding: 0.3em; resize: none; }
}`;

const markOf = (el) => {
  const [start, end] = el.getAttribute("data-md").split(":").map(Number);
  return { start, end, kind: el.getAttribute("data-md-kind") };
};

export function installCanvas({ inner, text, live, commit, render, undo, redo, exportWindow, changed, label }) {
  const win = inner.defaultView;
  let selected = null, edit = null;   // selected: { start, end, kind }; edit: { block, mark, snap, written, field, rich, fresh }

  const find = (line) => inner.querySelector(`[data-md^="${line}:"]`);
  const info = () => {
    if (!selected) return null;
    const block = blockInfo(text(), selected);
    return { block, mark: selected, rich: block.mode === "rich", style: styleOf(text(), block) };
  };
  function mark() {
    for (const el of inner.querySelectorAll(".md-selected")) el.classList.remove("md-selected");
    const el = selected && find(selected.start);
    if (selected && !el) selected = null;
    else if (el) { selected = markOf(el); el.classList.add("md-selected"); }
    changed(info());
  }
  function select(line) {
    const el = line === null ? null : find(line);
    selected = el ? markOf(el) : null;
    mark();
    return el;
  }

  /** The field's Markdown now, written into the deck's text. */
  function write() {
    if (!edit || text() !== edit.written) return;   // the text was changed elsewhere: this edit no longer has a place
    edit.written = writeBlock(edit.snap, edit.block, edit.rich ? fromNodes(edit.field.childNodes) : edit.field.value);
    live(edit.written);
  }
  /** End the edit: kept (an emptied block is removed) or put back. */
  function finish(keep = true) {
    const e = edit;
    if (!e) return;
    if (keep) write();
    edit = null;
    if (text() !== e.written) { render(); return; }   // changed elsewhere
    const value = e.rich ? fromNodes(e.field.childNodes) : e.field.value;
    if (!keep) live(e.fresh ? deleteBlock(e.snap, e.mark) : e.snap);   // a list item just started goes again
    else if (!value.trim()) { live(deleteBlock(e.snap, e.mark)); selected = null; }
    commit();
    render();
  }
  /** Drop the edit without writing: the text was changed elsewhere. */
  const abandon = () => { edit = null; };

  /** Where the caret goes: at the point clicked, else at the end. */
  function caret(field, at) {
    const sel = inner.getSelection();
    let range = at && inner.caretRangeFromPoint?.(at.x, at.y);
    if (!range || !field.contains(range.startContainer)) { range = inner.createRange(); range.selectNodeContents(field); range.collapse(false); }
    sel.removeAllRanges(); sel.addRange(range);
  }
  const build = (n) => {
    if (n.nodeType === 3) return inner.createTextNode(n.textContent);
    const el = inner.createElement(n.nodeName.toLowerCase());
    for (const [k, v] of Object.entries(n.attrs)) el.setAttribute(k, v);
    el.append(...n.childNodes.map(build));
    return el;
  };
  function begin(line, at = null, asSource = false) {
    const el = select(line);
    if (!el) return;
    const snap = text(), m = markOf(el);
    let block = blockInfo(snap, m);
    const rich = block.mode === "rich" && !asSource;
    let field;
    if (rich) {
      // A list item keeps its nested list; only its own words are edited.
      const host = m.kind === "item" ? el.querySelector(":scope > p") ?? el : el;
      const own = [];
      for (const n of host.childNodes) { if (n.nodeName === "UL" || n.nodeName === "OL") break; own.push(n); }
      field = inner.createElement("span");
      field.className = "md-edit";
      field.setAttribute("contenteditable", "true");
      field.append(...parseInline(block.value).map(build));
      host.insertBefore(field, host.firstChild);
      for (const n of own) n.remove();
    } else {
      if (block.mode !== "raw") {   // the whole lines, marks and all
        const lines = linesOf(snap), from = lines[block.first].at, to = lines[block.last].at + lines[block.last].text.length;
        block = { ...block, mode: "raw", from, to, value: snap.slice(from, to).replace(/\r\n/g, "\n") };
      }
      const target = el.closest("marp-pre, pre") ?? el;
      field = inner.createElement("textarea");
      field.className = "md-source";
      field.setAttribute("aria-label", label);
      field.setAttribute("spellcheck", "false");
      field.value = block.value;
      field.rows = block.value.split("\n").length + 1;
      target.replaceWith(field);
    }
    const mine = edit = { block, mark: m, snap, written: snap, field, rich };
    field.addEventListener("input", write);
    field.addEventListener("paste", (e) => {   // plain text only: what is pasted is Markdown, not a page's formatting
      if (!rich) return;
      e.preventDefault();
      inner.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
    });
    field.addEventListener("focusout", () => queueMicrotask(() => { if (edit === mine) finish(); }));
    field.focus();
    if (rich) caret(field, at);
  }

  /** Enter in a list item: keep it and start the next one; an empty item ends the list. */
  function nextItem() {
    const { block, field } = edit;
    if (!fromNodes(field.childNodes).trim()) { finish(); return; }
    finish();
    const md = text(), lines = linesOf(md), first = lines[block.first], last = lines[block.last];
    const prefix = /^[ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/.exec(first.text)?.[0] ?? "- ";
    const at = last.at + last.text.length, eol = md.includes("\r\n") ? "\r\n" : "\n";
    live(md.slice(0, at) + eol + prefix.replace(/\[[xX]\]/, "[ ]") + md.slice(at));
    render();
    begin(block.last + 1);
    if (edit) edit.fresh = true;   // one undo step with what is then typed in it
  }

  /** Bold, italic or code on the selected words (bold and italic take all of the block if it is not being typed in). */
  function format(kind) {
    if (!edit) {
      if (!info()?.rich) return;
      begin(selected.start);
      if (!edit) return;
      const range = inner.createRange();
      range.selectNodeContents(edit.field);
      inner.getSelection().removeAllRanges(); inner.getSelection().addRange(range);
    }
    if (!edit.rich) return;
    const sel = inner.getSelection();
    if (kind === "code") {
      if (!sel.rangeCount || sel.isCollapsed) return;
      const range = sel.getRangeAt(0), code = inner.createElement("code");
      code.textContent = range.toString();
      range.deleteContents(); range.insertNode(code); sel.collapseToEnd();
    } else {
      inner.execCommand("styleWithCSS", false, false);
      inner.execCommand(kind, false, null);
    }
    write();
  }

  /** A change to the selected block from the bar: one undo step, then drawn again. */
  function change(fn) {
    finish();
    if (!selected) return;
    const md = text(), out = fn(md, blockInfo(md, selected), selected);
    if (out.text === md) return;
    live(out.text); commit();
    selected = out.line === null ? null : { ...selected, start: out.line };
    render();
  }
  const style = (s) => change((md, b, m) => ({ text: changeStyle(md, b, s), line: m.start }));
  const move = (dir) => change((md, b, m) => moveBlock(md, m, dir));
  const remove = () => change((md, b, m) => ({ text: deleteBlock(md, m), line: null }));
  const editSource = () => { if (selected) { const line = selected.start; finish(); begin(line, null, true); } };

  // Capture on the preview's window: these run before the preview's own slide keys and clicks (deck.js installNav).
  const showing = () => !!inner.fullscreenElement;
  function onDown(e) {
    if (showing() || e.button !== 0) return;
    if (edit?.field.contains(e.target)) return;   // the browser places the caret
    e.preventDefault();
    const hit = e.target.closest?.("[data-md]") ?? null;
    let line = hit ? markOf(hit).start : null;
    if (edit) {
      const was = edit.mark.start, before = linesOf(edit.snap).length;
      write();
      const grew = linesOf(text()).length - before;
      finish();
      if (line !== null && line > was) line += grew;
    }
    win.focus?.();
    if (line === null) { select(null); return; }
    const again = selected?.start === line;
    if (!select(line)) return;
    const rich = blockInfo(text(), selected).mode === "rich";
    if (rich || (again && selected.kind !== "figure")) begin(line, { x: e.clientX, y: e.clientY });
  }
  const onClick = (e) => { if (!showing()) { e.stopPropagation(); e.preventDefault(); } };
  function onKey(e) {
    if (showing()) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (edit) {
      e.stopPropagation();   // typing does not move between slides
      if (e.isComposing) return;
      if (e.key === "Escape") { e.preventDefault(); finish(false); }
      else if (mod && e.key === "Enter") { e.preventDefault(); finish(); exportWindow(); }
      else if (e.key === "Enter" && edit.rich) {
        if (e.shiftKey && edit.mark.kind === "paragraph") return;
        e.preventDefault();
        if (edit.mark.kind === "item") nextItem(); else finish();
      } else if (mod && edit.rich && (k === "b" || k === "i")) { e.preventDefault(); format(k === "b" ? "bold" : "italic"); }
      return;
    }
    const take = () => { e.preventDefault(); e.stopPropagation(); };
    if (mod && k === "z") { take(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && k === "y") { take(); redo(); }
    else if (mod && e.key === "Enter") { take(); exportWindow(); }
    else if (selected && (e.key === "Delete" || e.key === "Backspace")) { take(); remove(); }
    else if (selected && e.key === "Enter") { take(); begin(selected.start); }
    else if (selected && e.key === "Escape") { take(); select(null); }
  }
  const HOOKS = [["mousedown", onDown], ["click", onClick], ["keydown", onKey]];
  for (const [type, fn] of HOOKS) win.addEventListener(type, fn, true);

  return {
    refresh: mark, select, begin, finish, abandon, format, style, move, remove, editSource,
    get editing() { return !!edit; },
    get selected() { return selected; },
    destroy() { edit = null; for (const [type, fn] of HOOKS) win.removeEventListener(type, fn, true); },
  };
}
