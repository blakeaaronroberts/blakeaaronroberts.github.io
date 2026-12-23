// BETA1: beta-tester bug reporter. Self-contained. Pure builders are exported for tests;
// mountReporter() wires the navbar icon, debug mode and the pop-up (browser only).
// No network calls: Submit only opens a prefilled GitHub new-issue link.
import { startTips } from "../../tools/shared/src/tips.js";
export const BETA_STRINGS = {
  icon: "Report a bug", on: "Debug mode on. Right-click an element, or focus it and press Alt+Shift+B.",
  off: "Debug mode off", title: "Report a bug", note: "What went wrong?",
  warn: "Issues are public. Do not include private details.",
  submit: "Submit on GitHub", copy: "Copy", download: "Download .md", cancel: "Cancel", copied: "Copied",
};
export const MAX_URL = 6000;
const attr = (s) => String(s).replace(/[^\w-]/g, "\\$&");

export function cssSelector(el, doc = el.ownerDocument) {
  const parts = [];
  for (let n = el; n && n.nodeType === 1 && n !== doc.documentElement; n = n.parentElement) {
    if (n.id) { parts.unshift("#" + attr(n.id)); break; }
    let s = n.tagName.toLowerCase();
    const sibs = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : [];
    if (sibs.length > 1) s += `:nth-of-type(${sibs.indexOf(n) + 1})`;
    parts.unshift(s);
  }
  return parts.join(" > ") || "html";
}

const SECRET = new Set(["INPUT", "TEXTAREA", "SELECT", "OPTION"]);
export function visibleText(el, max = 80) {
  if (SECRET.has(el.tagName)) return "";
  const c = el.cloneNode(true);
  c.querySelectorAll?.("input,textarea,select,script,style,[type=password]").forEach((x) => x.remove());
  return (c.textContent || "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function uaFamily(ua = "") {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS/.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Other";
}

export function buildMarkdown(i) {
  const errs = (i.errors || []).slice(-5);
  const L = [
    `**Page:** ${i.url}`, `**Selector:** \`${i.selector}\``,
    `**Element:** <${i.tag}> ${i.text ? "\"" + i.text.replace(/"/g, "'") + "\"" : "(no text)"}`,
    `**Viewport:** ${i.width}x${i.height}`, `**Theme:** ${i.theme}`, `**Browser:** ${i.browser}`,
  ];
  if (i.version) L.push(`**Build:** ${i.version}`);
  if (errs.length) L.push("", "**Console errors:**", ...errs.map((e) => "- `" + String(e).slice(0, 200).replace(/`/g, "'") + "`"));
  L.push("", "**Note:**", i.note || "");
  return L.join("\n");
}

export function buildIssueUrl({ repo, page, input }) {
  const mk = (inp) => `https://github.com/${repo}/issues/new?title=${encodeURIComponent("Beta bug: " + page)}&labels=beta-bug&body=${encodeURIComponent(buildMarkdown(inp))}`;
  let inp = { ...input, errors: [...(input.errors || [])].slice(-5) };
  let u = mk(inp);
  while (u.length > MAX_URL && inp.errors.length) { inp = { ...inp, errors: inp.errors.slice(1) }; u = mk(inp); }
  let note = inp.note || "";
  while (u.length > MAX_URL && note.length) { // last resort: trim the note
    note = note.slice(0, Math.max(0, note.length - Math.ceil((u.length - MAX_URL) / 3) - 1));
    u = mk({ ...inp, note: note + "..." });
  }
  return u;
}

// Page URL without query or hash (those can hold private data); the issue is public.
export function pageUrl(href) { try { const u = new URL(href); return u.origin + u.pathname; } catch { return String(href).split(/[?#]/)[0]; } }

// Error capture that only runs in debug mode: wraps console.error and listens for window errors between start() and stop().
export function makeErrorCapture(win) {
  const errors = []; let orig = null;
  const onErr = (e) => { errors.push(String(e.message)); if (errors.length > 20) errors.shift(); };
  return {
    errors,
    start() {
      if (orig) return;
      orig = win.console.error;
      win.console.error = (...a) => { errors.push(a.map(String).join(" ")); if (errors.length > 20) errors.shift(); orig.apply(win.console, a); };
      win.addEventListener("error", onErr);
    },
    stop() { if (!orig) return; win.console.error = orig; orig = null; win.removeEventListener("error", onErr); },
  };
}

// Toggle state machine: tiny so it is testable without a DOM.
export function makeDebugState(onChange = () => {}) {
  let on = false;
  const set = (v) => { if (v !== on) { on = v; onChange(on); } };
  return { get on() { return on; }, toggle: () => set(!on), exit: () => set(false) };
}

export function mountReporter({ repo = "blakeaaronroberts/blakeaaronroberts.github.io", version = "" } = {}, win = window) {
  const doc = win.document, bar = doc.querySelector("#quarto-header .quarto-navbar-tools") || doc.querySelector("#quarto-header .navbar-nav.ms-auto, #quarto-header .navbar-container");
  if (!bar) return null;
  const S = BETA_STRINGS, cap = makeErrorCapture(win), errors = cap.errors;   // captured only while debug mode is on
  const style = doc.createElement("style");
  style.textContent = `.beta-btn{background:none;border:1px solid transparent;color:inherit;padding:.25rem;border-radius:.25rem;line-height:1;cursor:pointer}
.beta-btn[aria-pressed=true]{background:var(--role-accent);color:var(--role-on-accent)}
.beta-btn:focus-visible,.beta-dlg :focus-visible{outline:2px solid var(--role-focus);outline-offset:2px}
body.beta-debug *{cursor:crosshair}
.beta-dlg{position:fixed;inset:0;background:var(--role-scrim);display:flex;align-items:center;justify-content:center;z-index:2000}
.beta-card{background:var(--role-surface);color:var(--role-ink);border:1px solid var(--role-edge);border-radius:.5rem;padding:1rem;width:min(32rem,92vw);max-height:90vh;overflow:auto}
.beta-card textarea{width:100%;min-height:6rem;background:var(--role-sunken);color:var(--role-ink);border:1px solid var(--role-edge)}
.beta-card pre{max-height:9rem;overflow:auto;background:var(--role-sunken);padding:.5rem;white-space:pre-wrap;font-size:.8rem}
.beta-warn{color:var(--role-ink);border-left:4px solid var(--role-accent);padding-left:.5rem}
.beta-row{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.5rem}
.beta-card button{background:var(--role-raised);color:var(--role-ink);border:1px solid var(--role-edge);border-radius:.25rem;padding:.3rem .7rem;cursor:pointer}
.beta-card button.primary{background:var(--role-accent);color:var(--role-on-accent)}
.beta-live{position:absolute;left:-9999px}
@media (prefers-reduced-motion:no-preference){.beta-btn{transition:background .15s}}`;
  doc.head.append(style);
  const live = doc.createElement("div"); live.className = "beta-live"; live.setAttribute("role", "status"); doc.body.append(live);
  const btn = doc.createElement("button");
  btn.type = "button"; btn.className = "beta-btn"; btn.setAttribute("aria-label", S.icon); btn.setAttribute("data-tip", S.icon); btn.setAttribute("aria-pressed", "false");
  btn.innerHTML = '<svg viewBox="0 0 16 16" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" focusable="false"><ellipse cx="8" cy="9.5" rx="3.2" ry="4.3"/><path d="M5.5 5.5a2.5 2.5 0 0 1 5 0M8 5.5v8.3M4.8 8H2M11.2 8H14M5 11.5l-2.4 1.5M11 11.5l2.4 1.5M5.3 6.2 3 4.5M10.7 6.2 13 4.5"/></svg>';
  startTips({ win, doc });   // ref-counted shared tips: places [data-tip] in the viewport
  const host = doc.createElement("div"); host.className = "quarto-navbar-tools-item beta-host"; host.append(btn);
  bar.append(host);
  const state = makeDebugState((on) => { btn.setAttribute("aria-pressed", String(on)); on ? cap.start() : cap.stop(); doc.body.classList.toggle("beta-debug", on); live.textContent = on ? S.on : S.off; });
  btn.addEventListener("click", () => state.toggle());
  let dlg = null, opener = null;
  const theme = () => (doc.body.classList.contains("quarto-dark") || doc.documentElement.dataset.theme === "dark") ? "dark" : "light";
  function open(el) {
    if (dlg || btn.contains(el) || !el) return;
    opener = doc.activeElement;
    const base = { url: pageUrl(win.location.href), selector: cssSelector(el), tag: el.tagName.toLowerCase(), text: visibleText(el), width: win.innerWidth, height: win.innerHeight, theme: theme(), browser: uaFamily(win.navigator.userAgent), version, errors: errors.slice(-5) };
    dlg = doc.createElement("div"); dlg.className = "beta-dlg";
    dlg.innerHTML = `<div class="beta-card" role="dialog" aria-modal="true" aria-labelledby="beta-t"><h2 id="beta-t" style="font-size:1.2rem">${S.title}</h2><p class="beta-warn">${S.warn}</p><label for="beta-n">${S.note}</label><textarea id="beta-n"></textarea><pre aria-label="Report preview"></pre><div class="beta-row"><button type="button" class="primary" data-a="submit">${S.submit}</button><button type="button" data-a="copy">${S.copy}</button><button type="button" data-a="dl">${S.download}</button><button type="button" data-a="cancel">${S.cancel}</button></div></div>`;
    doc.body.append(dlg);
    const ta = dlg.querySelector("textarea"), pre = dlg.querySelector("pre");
    const cur = () => ({ ...base, note: ta.value });
    const upd = () => { pre.textContent = buildMarkdown(cur()); }; upd(); ta.addEventListener("input", upd);
    const close = () => { dlg.remove(); dlg = null; (opener || btn).focus?.(); };
    dlg.addEventListener("click", async (e) => {
      const a = e.target.dataset?.a; if (!a) return;
      if (a === "cancel") close();
      else if (a === "submit") win.open(buildIssueUrl({ repo, page: win.location.pathname, input: cur() }), "_blank", "noopener");
      else if (a === "copy") { try { await win.navigator.clipboard.writeText(buildMarkdown(cur())); live.textContent = S.copied; } catch { const r = doc.createRange(); r.selectNodeContents(pre); win.getSelection().removeAllRanges(); win.getSelection().addRange(r); } }
      else if (a === "dl") { const b = new win.Blob([buildMarkdown(cur())], { type: "text/markdown" }), u = win.URL.createObjectURL(b), l = doc.createElement("a"); l.href = u; l.download = "beta-bug.md"; l.click(); win.URL.revokeObjectURL(u); }
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      const f = [...dlg.querySelectorAll("textarea,button")], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    ta.focus();
  }
  doc.addEventListener("contextmenu", (e) => { if (state.on && !dlg) { e.preventDefault(); open(e.target); } }, true);
  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.on && !dlg) state.exit();
    else if (state.on && !dlg && e.altKey && e.shiftKey && e.code === "KeyB") { e.preventDefault(); open(doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : doc.body); }
  });
  return { state, open };
}
