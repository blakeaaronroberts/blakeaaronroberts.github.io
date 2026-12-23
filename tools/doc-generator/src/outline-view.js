// The "Edit outline" view (DG2.3). DOM only: edits go through outline-edit.js and session.editOutline. Controls carry a stable
// `data-fk` so focus survives a rebuild. Typing never rebuilds; consecutive keystrokes in one field are one Undo step.
import { ADAPTERS, NEEDS } from "./autofill.js";
import * as M from "./model.js";
import * as E from "./outline-edit.js";
import { KINDS, presetById } from "./outline.js";
import { S } from "./strings.js";

const FIXED_FRONT = ["title", "authors"];

/**
 * @param ctx { h, field, session, say, focusNext(fk), typed() (run an edit without a rebuild), afterTyping() }
 */
export function outlineEditor({ h, field, session, say, focusNext, typed, afterTyping }) {
  const open = new Set();   // ids whose options are open

  /** One edit, with a confirm when it would move text to Removed text. */
  const apply = (fn, { focus, message = S.confirmMoveText, key } = {}) => {
    const r = fn(session.outline);
    if (r.error) { say(r.error, true); return false; }
    if (M.useEditedOutline(session.doc, r.outline).orphans.length > (session.doc.orphans ?? []).length && !confirm(message)) return false;
    say("");
    focusNext(focus ?? null);
    session.editOutline(fn, key);
    return true;
  };
  const button = (fk, text, onclick, props = {}) => h("button", { class: "ui-btn", type: "button", "data-fk": fk, text, onclick, ...props });
  /** A text field that edits as it is typed. A refused value is put back when the field is left. */
  const text = (fk, value, fn, { rows, onkeydown } = {}) => {
    const el = h(rows ? "textarea" : "input", { class: rows ? "ui-editor" : "ui-input", "data-fk": fk, value, ...(rows ? { rows } : { type: "text" }), onkeydown,
      oninput: (e) => {
        const v = e.target.value, edit = (o) => fn(o, v), r = edit(session.outline);
        if (r.error) { say(r.error, true); return; }
        say("");
        typed(() => session.editOutline(edit, fk));
        afterTyping();
      },
      onchange: (e) => { const r = fn(session.outline, e.target.value); if (r.error) e.target.value = value; else value = e.target.value; session.endTyping(); } });
    return el;
  };
  const select = (fk, value, options, onchange) => {
    const el = h("select", { class: "ui-select", "data-fk": fk, onchange }, ...options.map(([v, t]) => h("option", { value: v, text: t })));
    el.value = value;
    return el;
  };
  /** A checkbox; a refused change is put back. */
  const box = (fk, label, checked, change) => h("label", { class: "ui-check dg-check" },
    h("input", { type: "checkbox", "data-fk": fk, checked, onchange: (e) => { if (!change(e.target.checked)) e.target.checked = checked; } }), h("span", { text: label }));

  const shipped = (o) => presetById(o.origin?.preset ?? session.doc.outlineId);

  // Nodes are addressed by path ("parent/child"): an outline may use one id in two places.
  const nodeRow = (o, n, list, index, parentId, depth) => {
    const parent = parentId !== null, id = parent ? `${parentId}/${n.id}` : n.id;
    const key = (sibling) => (parent ? `${parentId}/${sibling.id}` : sibling.id);
    const under = (p, child) => (p === null ? child : `${p}/${child}`);
    const prev = list[index - 1], next = list[index + 1];
    // The control's focus key is "<kind>:<path>"; the path changes when the section nests or un-nests.
    const move = (to, at, from) => apply((x) => E.moveSection(x, id, to, at), { focus: `${from.slice(0, from.indexOf(":"))}:${under(to, n.id)}` });
    const up = (from) => prev && move(parentId, index - 1, from);
    const down = (from) => next && move(parentId, index + 1, from);
    const indent = (from) => prev && move(key(prev), undefined, from);
    const outdent = (from) => {
      if (!parent) return;
      const up = parentId.includes("/") ? parentId.slice(0, parentId.lastIndexOf("/")) : null;
      move(up, E.locate(session.outline, parentId).index + 1, from);
    };
    const keys = { ArrowUp: up, ArrowDown: down, ArrowRight: indent, ArrowLeft: outdent };
    const title = text(`title:${id}`, n.title, (x, v) => E.renameSection(x, id, v), {
      onkeydown: (e) => { if (e.altKey && keys[e.key]) { e.preventDefault(); keys[e.key](`title:${id}`); } } });
    title.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight");
    const remove = () => apply((x) => E.removeSection(x, id), { message: S.confirmRemove, focus: (next ?? prev) ? `title:${key(next ?? prev)}` : parent ? `title:${parentId}` : "add-end" });
    const add = (child) => {
      const make = (x) => (child ? E.addSection(x, id, undefined, S.newSection) : E.addSection(x, parentId, index + 1, S.newSection));
      apply(make, { focus: `title:${under(child ? id : parentId, E.nextId(session.outline))}` });
    };
    const b = (kind, label, fn, disabled) => { const el = button(`${kind}:${id}`, label, () => fn(`${kind}:${id}`), { disabled }); el.setAttribute("aria-label", `${label}: ${n.title}`); return el; };
    const preset = shipped(o), at = preset && E.locate(preset, id), was = at && at.list[at.index];
    const auto = n.autofill ?? "";
    const details = h("details", { class: "dg-options ui-form-more", "data-fk": `options:${id}`, open: open.has(id), ontoggle: (e) => { if (e.target.open) open.add(id); else open.delete(id); } },
      h("summary", { text: S.options }),
      field(S.kindLabel, select(`kind:${id}`, n.kind ?? "text", KINDS.map((k) => [k, S.kinds[k]]), (e) => { if (!apply((x) => E.setKind(x, id, e.target.value))) e.target.value = n.kind ?? "text"; })),
      box(`nobody:${id}`, S.headingOnly, n.body === false, (on) => apply((x) => E.setBody(x, id, !on))),
      field(S.autofillLabel, select(`auto:${id}`, auto, [["", S.sourceNone], ...ADAPTERS.map((a) => [a, a])], (e) => { if (!apply((x) => E.setAutofill(x, id, e.target.value))) e.target.value = auto; })),
      auto ? h("p", { class: "ui-note", text: S.needs[NEEDS[auto]] }) : null,
      E.needsBlock(o, id) ? h("p", { class: "ui-err", text: S.needsBlockHint }) : null,
      box(`repeat:${id}`, S.repeatLabel, !!n.repeat, (on) => apply((x) => E.setRepeat(x, id, on ? { id: `r-${id}`, label: n.title } : null))),
      n.repeat ? field(S.repeatName, text(`replabel:${id}`, n.repeat.label ?? "", (x, v) => E.setRepeat(x, id, { id: n.repeat.id, label: v }))) : null,
      field(S.starterLabel, text(`starter:${id}`, n.starter ?? "", (x, v) => E.setStarter(x, id, v), { rows: 3 })),
      was ? button(`resetsec:${id}`, S.resetSection, () => apply((x) => {
        const r = E.renameSection(x, id, was.title);
        return r.error ? r : E.setHint(r.outline, id, was.hint);
      }, { focus: `resetsec:${id}` })) : null);
    return h("li", { class: "dg-node dg-item" },
      h("div", { class: "dg-row" },
        field(S.sectionTitle, title),
        b("up", S.up, up, !prev), b("down", S.down, down, !next), b("in", S.indent, indent, !prev || depth >= 5), b("out", S.outdent, outdent, !parent),
        b("add", S.addSection, () => add(false)), b("addsub", S.addSub, () => add(true), depth >= 5), b("remove", S.removeBlock, remove, !parent && list.length === 1)),
      field(S.hintField, text(`hint:${id}`, n.hint ?? "", (x, v) => E.setHint(x, id, v), { rows: 2 })),
      details,
      n.children?.length ? h("ul", { class: "dg-tree" }, ...n.children.map((c, i) => nodeRow(o, c, n.children, i, id, depth + 1))) : null);
  };

  const frontRows = (o) => {
    const front = o.front ?? [{ key: "title", label: S.titleDefault }, { key: "authors", label: S.authorsDefault }];
    const set = (x, fn) => E.setFrontFields(x, fn(x.front ?? front));
    const patch = (key, p) => (x) => set(x, (l) => l.map((f) => (f.key === key ? { ...f, ...p } : f)));
    const move = (key, d) => (x) => set(x, (l) => {
      const c = [...l], i = c.findIndex((f) => f.key === key);
      c.splice(i + d, 0, ...c.splice(i, 1));
      return c;
    });
    let n = 1; while (front.some((f) => f.key === `f${n}`) || session.doc.front[`f${n}`] !== undefined) n++;
    return [...front.map((f, i) => h("div", { class: "dg-row" },
      field(S.fieldName, text(`flabel:${f.key}`, f.label, (x, v) => patch(f.key, { label: v })(x))),
      field(S.hintField, text(`fhint:${f.key}`, f.hint ?? "", (x, v) => patch(f.key, { hint: v })(x))),
      button(`fup:${f.key}`, S.up, () => apply(move(f.key, -1), { focus: i > 1 ? `fup:${f.key}` : `flabel:${f.key}` }), { disabled: i === 0 }),
      button(`fdown:${f.key}`, S.down, () => apply(move(f.key, 1), { focus: i < front.length - 2 ? `fdown:${f.key}` : `flabel:${f.key}` }), { disabled: i === front.length - 1 }),
      button(`fremove:${f.key}`, S.removeBlock, () => {
        if (session.doc.front[f.key]?.trim() && !confirm(S.confirmRemoveField)) return;
        apply((x) => set(x, (l) => l.filter((g) => g.key !== f.key)), { focus: "fadd" });
      }, { disabled: FIXED_FRONT.includes(f.key) }))),
      h("div", { class: "dg-row" }, button("fadd", S.addField, () => apply((x) => set(x, (l) => [...l, { key: `f${n}`, label: S.newField }]), { focus: `flabel:f${n}` })))];
  };

  /** The panel for the current outline. */
  return () => {
    const o = session.outline;
    return h("section", { class: "ui-form-card dg-outline" }, h("h3", { text: S.editOutline }), h("p", { class: "ui-note", text: S.editHelp }),
      field(S.outlineName, text("name", o.name, (x, v) => E.setName(x, v))),
      h("h4", { text: S.frontHead }), ...frontRows(o),
      h("h4", { text: S.sectionsHead }),
      h("ul", { class: "dg-tree" }, ...o.sections.map((n, i) => nodeRow(o, n, o.sections, i, null, 1))),
      h("div", { class: "dg-row" },
        button("add-end", S.addSection, () => apply((x) => E.addSection(x, null, undefined, S.newSection), { focus: `title:${E.nextId(session.outline)}` }), { class: "ui-btn is-primary" }),
        button("reset", S.resetOutline, () => {
          if (!confirm(S.confirmReset)) return;
          focusNext("add-end");
          const err = session.resetOutline();
          if (err) say(err, true);
        }, { disabled: !session.doc.outline })));
  };
}
