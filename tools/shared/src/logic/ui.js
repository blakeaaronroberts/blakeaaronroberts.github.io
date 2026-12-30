// Small page helpers shared by the logic tools, and the one MathJax loader every logic tool uses.
// Text from the person typing always goes in with textContent, never as HTML.

import { MATHJAX, LOADER } from "../mathjax.js";
import { floatField } from "../editor/float-field.js";

/** Make an element with properties and children. */
export const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};
// A text field with a floating label (SYS1b float-field.js): returns the <label> wrapper.
export const floatLabel = (label, control) => floatField((tag, a = {}, ...k) => {
  const { class: c, text, ...rest } = a, e = el(tag, {}, ...k);
  if (c) e.className = c; if (text != null) e.textContent = text;
  for (const [n, v] of Object.entries(rest)) e.setAttribute(n, v);
  return e;
}, label, control);
/** A button; `onclick` is given the button itself. */
export const button = (label, onclick, title = "") => el("button", { type: "button", textContent: label, title, onclick: (e) => onclick(e.currentTarget) });
/** Text as a safe file name. */
export const fileName = (s) => String(s).replace(/[^A-Za-z0-9_-]/g, "_");
export const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function copyText(text, b) {
  const done = () => { const was = b.textContent; b.textContent = "Copied"; setTimeout(() => { b.textContent = was; }, 1200); };
  const fallback = () => { const t = el("textarea", { value: text }); document.body.append(t); t.select(); try { document.execCommand("copy"); done(); } catch { b.textContent = "Copy failed"; } t.remove(); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}

/** Save text as a file through the browser. */
export function download(name, text, type = "application/json") {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---- MathJax -------------------------------------------------------------------------------------------------
// The site's pinned MathJax 4 bundle; its URL and hash are written once, in tools/shared/src/mathjax.js. Quarto only loads
// MathJax on pages whose source contains maths, and these pages make their maths at run time, so the tool loads it itself
// (unless the page already has it). Equations are written as \( ... \) in text the tool draws.
export const MATH_CONFIG = { loader: LOADER, startup: { typeset: false }, tex: { inlineMath: [["\\(", "\\)"]] } };

/** Shown when the bundle cannot be fetched; the equations then stay as TeX text. */
export const MATH_NOTE = "Equations are shown as TeX text because the MathJax maths library could not be loaded. Check the connection and reload the page to try again.";

let mathjax = null;
export function loadMathJax() {
  mathjax ??= new Promise((resolve, reject) => {
    const ready = () => window.MathJax.startup.promise.then(() => resolve(window.MathJax), reject);
    if (window.MathJax?.typesetPromise) { resolve(window.MathJax); return; }
    window.MathJax = { ...structuredClone(MATH_CONFIG), ...window.MathJax };   // the site's pages have set part of it already (_includes/mathjax-config.html)
    const s = el("script", { src: MATHJAX.chtml.url, async: true, integrity: MATHJAX.chtml.sri, crossOrigin: "anonymous" });
    s.onload = ready;
    s.onerror = () => { mathjax = null; reject(new Error("could not load MathJax (offline?)")); };
    document.head.append(s);
  });
  return mathjax;
}

/**
 * Keep every equation under `root` typeset, however it got there: the tool redraws as it likes, and this notices. Call it once
 * on the element the tool draws into. If MathJax cannot load, a note is added at the top of `root` and the tool carries on
 * with the equations as TeX text. `root.dataset.math` is "busy", "idle" or "failed", for tests and for the page.
 * Returns { settled() }, a promise that resolves when nothing is waiting to be typeset.
 */
export function typesetWhenDrawn(root) {
  let state = "idle", queued = false, dirty = false, running = null;
  const set = (s) => { state = s; root.dataset.math = s; };
  const pass = async () => {
    set("busy");
    try {
      const mj = await loadMathJax();
      for (let n = 0; n < 3; n++) { dirty = false; await mj.typesetPromise([root]); if (!dirty) break; }
      note(false); set("idle");
    } catch { set("failed"); note(true); }
    running = null;
  };
  const note = (on) => {
    const had = root.querySelector(":scope > [data-math-note]");
    if (on && !had) { const p = el("p", { className: "ts-note", role: "status", textContent: MATH_NOTE }); p.dataset.mathNote = ""; root.prepend(p); }
    if (!on && had) had.remove();
  };
  const start = () => {
    queued = false;
    if (state === "failed") return;                      // the note stays up; a reload tries again
    if (running) { dirty = true; return; }
    running = pass();
  };
  const observer = new MutationObserver(() => { if (state === "failed") return; if (running) dirty = true; if (!queued) { queued = true; queueMicrotask(start); } });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  set("idle"); queued = true; queueMicrotask(start);
  return {
    settled: async () => { while (queued || running) await (running ?? new Promise((r) => queueMicrotask(r))); },
    /** Stop watching (the tool is being removed). */
    stop: () => observer.disconnect(),
  };
}
