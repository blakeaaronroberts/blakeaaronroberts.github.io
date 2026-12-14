// Trace checks. Every result is a warning: nothing here blocks an edit or a save.
// trace({ requirements?, diagram?, interfaces? }) takes the raw parsed documents. A document that is not given (a tool
// embedded alone) is not checked, and neither is any link into it.
import { fits } from "./ends.js";
import { MIN_PROPERTIES, OUTSIDE, SYSTEM } from "./schema.js";
import { readDiagram, readInterfaces, readRequirements } from "./read.js";

export function trace(docs = {}) {
  const req = readRequirements(docs.requirements), bd = readDiagram(docs.diagram), set = readInterfaces(docs.interfaces);
  const out = [];
  const flag = (code, id) => out.push({ code, id, severity: "warn" });
  if (req) requirementFlags(req, flag);
  if (set) interfaceFlags(set, req, bd, flag);
  if (set && bd) arrowFlags(set, bd, flag);
  return out;
}

function requirementFlags(req, flag) {
  const crs = new Set(req.crs.map((c) => c.id)), used = new Set(req.ers.flatMap((e) => e.crIds));
  for (const c of req.crs) if (!used.has(c.id)) flag("orphan-cr", c.id);
  for (const e of req.ers) {
    if (!e.crIds.length) flag("orphan-er", e.id);
    else if (e.crIds.some((id) => !crs.has(id))) flag("unknown-cr", e.id);
    if (!e.approval) flag("er-unapproved", e.id);
    if (e.check?.result === "fail") flag("er-failed", e.id);
    else if (e.check?.result !== "pass") flag("er-unverified", e.id);
  }
}

/** The blocks that each record their own side: the arrows' ends, or the interface's own ends with no arrow. */
function sidesOf(i, bd) {
  const arrows = bd?.arrows.filter((a) => a.interfaceId === i.id) ?? [];
  const ends = arrows.length ? arrows.flatMap((a) => [a.from, a.to]) : [i.from, i.to];
  return [...new Set(ends)].filter((v) => v != null && v !== OUTSIDE);
}

function interfaceFlags(set, req, bd, flag) {
  const ers = req && new Set(req.ers.map((e) => e.id)), blocks = bd && new Set(bd.blocks.map((b) => b.id));
  const knownBlock = (v) => !blocks || v === OUTSIDE || v === SYSTEM || blocks.has(v);
  for (const i of set.interfaces) {
    const boundary = i.from === OUTSIDE || i.to === OUTSIDE;
    if (i.from == null || i.to == null) flag("missing-end", i.id);
    if (![i.from, i.to].every((v) => v == null || knownBlock(v))) flag("unknown-block", i.id);
    if (boundary && !i.erIds.length) flag("orphan-interface", i.id);   // system interfaces come from ERs
    if (ers && i.erIds.some((id) => !ers.has(id))) flag("unknown-er", i.id);
    if (i.properties.length < MIN_PROPERTIES) flag("few-properties", i.id);
    const sides = sidesOf(i, bd);
    for (const p of i.properties) {
      const at = `${i.id}.${p.id}`;
      if (!p.value.trim()) flag("no-value", at);
      if (!p.why) flag("no-why", at);
      else if (p.why.kind === "er" ? !p.why.ref || (ers && !ers.has(p.why.ref)) : p.why.kind === "block" && (!p.why.ref || (blocks && !blocks.has(p.why.ref)))) flag("unknown-why", at);
      if (!p.how?.kinds?.length) flag("no-how", at);
      for (const side of sides) {
        const result = p.checks[side]?.result;
        if (result === "fail") flag("failed", `${at}@${side}`);
        else if (result !== "pass") flag("unverified", `${at}@${side}`);
      }
    }
  }
}

function arrowFlags(set, bd, flag) {
  const byId = new Map(set.interfaces.map((i) => [i.id, i])), drawn = new Set();
  for (const a of bd.arrows) {
    const i = a.interfaceId && byId.get(a.interfaceId);
    if (!a.interfaceId) flag("unlinked-arrow", a.id);
    else if (!i) flag("unknown-interface", a.id);
    else {
      drawn.add(i.id);
      if (!fits(i, a)) flag("end-mismatch", a.id);
    }
  }
  for (const i of set.interfaces) if (!drawn.has(i.id)) flag("no-arrow", i.id);
}
