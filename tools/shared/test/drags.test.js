// The shared drag router and status line (SCH2).
import { createHistory } from "../src/history.js";
import { createGesture } from "../src/editor/gesture.js";
import { boxDrag, createDrags, panDrag } from "../src/editor/drags.js";
import { createStatus } from "../src/editor/status.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
function rig() {
  let doc = { n: 0 };
  const history = createHistory({ encode: JSON.stringify, decode: JSON.parse });
  const g = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; } });
  return { g, history, get doc() { return doc; }, set: (d) => g.preview(d) };
}

Deno.test("drags: a move goes to the active kind only; end runs the kind's handler after the gesture", () => {
  const r = rig(), log = [];
  const d = createDrags(r.g, { run: { move: (c, p) => { log.push(["move", p]); r.set({ n: p[0] }); }, end: (done) => log.push(["end", done.changed]) } });
  assert(!d.move([1, 1]), "no gesture: not taken");
  r.g.begin("run", r.doc, {});
  assert(d.move([2, 0]) && d.move([3, 0]));
  d.end();
  assert(JSON.stringify(log) === '[["move",[2,0]],["move",[3,0]],["end",true]]', JSON.stringify(log));
  assert(r.history.depth === 1);
  r.g.begin("other", r.doc, {});
  assert(!d.move([1, 1]), "unknown kind is not taken");
  assert(d.end().kind === "other");
});

Deno.test("drags: pan and box are built in", () => {
  const r = rig(), pans = [], shown = [], picked = [];
  const d = createDrags(r.g, { pan: panDrag((x, y) => pans.push([x, y])), box: boxDrag({ set: (b) => shown.push(b), done: (b, c) => picked.push([b, c.add]) }) });
  r.g.begin("pan", null, { x: 10, y: 10 });
  d.move([0, 0], { clientX: 15, clientY: 8 }); d.move([0, 0], { clientX: 15, clientY: 20 });
  d.end();
  assert(JSON.stringify(pans) === "[[5,-2],[0,12]]", JSON.stringify(pans));
  r.g.begin("box", null, { start: [4, 4], add: "A" });
  d.move([1, 6]); d.end();
  assert(shown.length === 2 && shown[1] === null);
  assert(JSON.stringify(picked) === '[[{"min":[1,4],"max":[4,6]},"A"]]', JSON.stringify(picked));
  r.g.begin("box", null, { start: [4, 4] });
  d.end();
  assert(picked.length === 1, "a box press that never moved picks nothing");
});

Deno.test("status: text, tooltip, error flag, role, revision", () => {
  const el = { textContent: "", title: "", attrs: new Map(), toggleAttribute(k, on) { on ? this.attrs.set(k, "") : this.attrs.delete(k); }, setAttribute(k, v) { this.attrs.set(k, v); } };
  const seen = [];
  const s = createStatus(el, { title: true, alert: true, onSay: (m) => seen.push(m) });
  s.say("Bad.", true);
  assert(el.textContent === "Bad." && el.attrs.get("data-tip") === "Bad." && el.attrs.has("data-error") && el.attrs.get("role") === "alert" && s.revision === 1);
  s.say("Fine.");
  assert(!el.attrs.has("data-error") && el.attrs.get("role") === "status" && s.revision === 2 && seen.length === 2 && seen[0].error);
  const plain = { textContent: "", toggleAttribute() {}, setAttribute() { throw new Error("no role"); } };
  createStatus(plain).say("x");
  assert(plain.textContent === "x" && plain.title === undefined);
});
