// ER8, IF5: the shared checker (src/editor/checker.js): row states, the three sections, examples, flags and the jump to a fix.
import { fakeEnv } from "./shell-dom.js";
import { createChecker, rowState, MARK } from "../src/editor/checker.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const strings = { checkerHead: "Checker", flagsHead: "Flags", fixHead: "To fix", states: { problem: "problem found", fix: "fix", hint: "check", ask: "ask yourself", ok: "no problem found" },
  noFlags: "No flags.", nothingToFix: "Nothing to fix.", showExample: "Example", weak: "Weak:", strong: "Stronger:" };
const make = () => { const { doc } = fakeEnv(); return createChecker({ doc, strings }); };

Deno.test("rowState: empty is always a problem; student-judged never ok", () => {
  assert(rowState(true, { empty: true }) === "problem");
  assert(rowState(null) === "ask");
  assert(rowState(true) === "ok" && rowState(false) === "problem");
  assert(rowState(false, { hard: true }) === "fix" && rowState(false, { soft: true }) === "hint");
});

Deno.test("three sections, in order; Checker open, the others closed; header buttons carry aria-expanded", () => {
  const c = make();
  const heads = c.el.querySelectorAll("button.ck-head");
  assert(heads.map((b) => b.textContent).join() === "Checker,Flags,To fix");
  assert(heads.map((b) => b.attrs["aria-expanded"]).join() === "true,false,false");
  heads[1].fire("click");
  assert(heads[1].attrs["aria-expanded"] === "true" && !c.el.querySelector('[data-body="flags"]').hidden);
  heads[0].fire("click");
  assert(c.el.querySelector('[data-body="checker"]').hidden && heads[0].attrs["aria-expanded"] === "false");
});

Deno.test("rows: state word and mark always shown; one explanation each; example expandable; repaint keeps open state", () => {
  const c = make();
  c.paint({ rows: [{ id: "a", label: "A", state: "problem", explain: "why a", example: { weak: "w", strong: "s" } }, { id: "b", label: "B", state: "ok", explain: "why b" }] });
  const rows = c.el.querySelectorAll("li.ck-row");
  assert(rows.length === 2);
  assert(rows[0].textContent.includes(`${MARK.problem} problem found`) && rows[0].textContent.includes("why a"));
  assert(rows[0].querySelectorAll("details").length === 1 && rows[1].querySelectorAll("details").length === 0);
  c.el.querySelector('[data-section="flags"]').fire("click");
  c.paint({ rows: [] });
  assert(c.isOpen("flags"));
});

Deno.test("flags group by property, soft ones are hints; fixes jump", () => {
  const c = make();
  let jumped = 0;
  c.paint({ flags: [{ id: "x", property: "p", label: "P", text: "hard", soft: false }, { id: "y", property: "p", label: "P", text: "soft", soft: true }], fixes: [{ id: "f", text: "Fix it", jump: () => jumped++ }] });
  assert(c.el.querySelectorAll(".ck-group").length === 1);
  const fl = c.el.querySelectorAll("li.ck-flag");
  assert(fl[1].attrs["data-soft"] === "true" && fl[1].textContent.startsWith(MARK.hint));
  c.el.querySelector("button.ck-fix").fire("click");
  assert(jumped === 1);
  c.paint({});
  assert(c.el.textContent.includes("No flags.") && c.el.textContent.includes("Nothing to fix."));
});
