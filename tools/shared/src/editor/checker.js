// Shared results-pane checker (ER8, IF5). Three collapsible sections: Checker (open), Flags, To fix. DOM only; no tool rules here.
// A tool computes data and calls paint({ rows, flags, fixes }); the strings come from the tool (its strings.js).
//   rows:  [{ id, label, state, explain, example?: { weak, strong } }]  state: problem | fix | hint | ask | ok
//   flags: [{ id, property?, label?, text, soft?, example? }]            grouped by property, soft ones shown as hints
//   fixes: [{ id, text, jump() }]                                         hard problems only
// strings: { checkerHead, flagsHead, fixHead, states: {problem, fix, hint, ask, ok}, noFlags, nothingToFix, showExample, weak, strong }
export const MARK = { problem: "✗", fix: "✗", ok: "✓", hint: "?", ask: "?" };

// Rows for a tool: a property that is not satisfied reads "problem" (also when nothing is written yet).
// satisfied: true = the tool's rule passed, false = not, null = only the student can judge (never "ok").
export const rowState = (satisfied, { empty = false, hard = false, soft = false } = {}) =>
  empty ? "problem" : satisfied === null ? "ask" : hard ? "fix" : soft ? "hint" : satisfied ? "ok" : "problem";

export function createChecker({ doc, strings, open = { checker: true, flags: false, fix: false } }) {
  const h = (tag, props = {}, ...kids) => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
    return el;
  };
  const el = h("div", { class: "ck", "data-role": "checker" });
  const bodies = {};
  const section = (id, head) => {
    const body = h("div", { class: "ck-body", "data-body": id });
    const btn = h("button", { class: "ck-head", type: "button", "data-section": id, "aria-expanded": String(!!open[id]), text: head });
    const set = (on) => { open[id] = on; btn.setAttribute("aria-expanded", String(on)); body.toggleAttribute("hidden", !on); };
    btn.addEventListener("click", () => set(!open[id]));
    body.toggleAttribute("hidden", !open[id]);
    bodies[id] = body;
    return h("section", { class: "ck-sec", "data-role": `ck-${id}` }, h("h3", { class: "ck-h" }, btn), body);
  };
  el.append(section("checker", strings.checkerHead), section("flags", strings.flagsHead), section("fix", strings.fixHead));

  const example = (x) => x && h("details", { class: "ck-example" }, h("summary", { text: strings.showExample }),
    h("q", { text: `${strings.weak} ${x.weak}` }), h("q", { text: `${strings.strong} ${x.strong}` }));

  function paint({ rows = [], flags = [], fixes = [] }) {
    bodies.checker.replaceChildren(h("ul", { class: "ck-rows" }, ...rows.map((r) => h("li", { class: "ck-row", "data-property": r.id, "data-state": r.state },
      h("b", {}, h("span", { class: "ck-label", text: r.label }), h("span", { class: "ck-state", text: `${MARK[r.state]} ${strings.states[r.state]}` })),
      h("small", { class: "ck-explain", text: r.explain }), example(r.example)))));
    const groups = new Map();
    for (const f of flags) { const k = f.property ?? ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); }
    bodies.flags.replaceChildren(flags.length ? h("div", {}, ...[...groups].map(([k, list]) => h("div", { class: "ck-group", "data-property": k },
      k && h("h4", { text: list[0].label ?? k }),
      h("ul", { class: "ck-flags" }, ...list.map((f) => h("li", { class: "ck-flag", "data-flag": f.id, "data-soft": f.soft ? "true" : "false" },
        h("span", { text: f.soft ? `${MARK.hint} ${f.text}` : f.text }), example(f.example))))))) : h("p", { class: "ck-empty", text: strings.noFlags }));
    bodies.fix.replaceChildren(...(fixes.length ? fixes.map((f) => h("button", { class: "ui-btn ck-fix", type: "button", "data-fix": f.id, text: f.text, onclick: () => f.jump?.() })) : [h("p", { class: "ck-empty", text: strings.nothingToFix })]));
  }
  return { el, paint, isOpen: (id) => !!open[id] };
}
