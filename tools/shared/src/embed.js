// The quick embed (W1): a module page opened with ?embed shows the module alone, for use in an iframe. No site navbar or
// footer, no links or commands that lead to another page, and a message to the embedding page with the height to give it.
// The look is the `html.ts-embed` rules in shared/shell.css; _includes/embed.html sets that class before the page draws.
// No DOM at import, so tests can read it.
//
//   startEmbed(id)    call once, after the tool has mounted; does nothing on a page opened without ?embed
//   leaving(node)     mark a button, hint or group that leads to another page, so an embed does not show it
//
// The message, posted to the parent window: { type: "tool-size", tool: <id>, height: <CSS px> }. A logic tool grows with its
// output and sends the new height each time; an editor fills whatever it is given and sends EDITOR_HEIGHT once.
import { EMBED } from "./strings.js";

export const SIZE_MESSAGE = "tool-size";
export const EDITOR_HEIGHT = 640;

export const isEmbed = (search) => new URLSearchParams(search).has("embed");

/** Whether this page is an embed: opened with ?embed, or marked by _includes/embed.html or a curated page. */
export function embedded(win = globalThis) {
  try { return isEmbed(win.location?.search ?? "") || !!win.document?.documentElement?.classList?.contains("ts-embed"); } catch { return false; }
}

/** A browser-storage key for a setting that is the site's own: an embed keeps its own copy, under "embed/", never the site's. */
export const storageKey = (key, win = globalThis) => (embedded(win) ? `embed/${key}` : key);

/**
 * Whether a tool is cut off from the rest of the site (SHELL2.6): on an ?embed page always; mounted `embedded` unless the
 * host says `links: true` (the Workbench); or with `links: false`.
 */
export const isDisconnected = (options = {}, win = globalThis) => embedded(win) || options.links === false || (!!options.embedded && options.links !== true);

/** A storage prefix as a disconnected tool keeps it: under "embed/". */
export const embedStorage = (prefix) => (prefix && !prefix.startsWith("embed/") ? `embed/${prefix}` : prefix);

/** Take the ways out of `root`: what leaving() marked is removed, and any other link to another page loses its address. */
export function cutLinks(root) {
  for (const n of [...root.querySelectorAll("[data-leaves]")]) n.remove();
  for (const a of root.querySelectorAll("a[href]")) if (!a.hasAttribute("download") && !a.getAttribute("href").startsWith("#")) a.toggleAttribute("href", false);
}

/** Shown when the browser will not keep anything (a blocked or full storage). */
export const NOT_KEPT = EMBED.yourEditsAreNotKept;

/** Whether a link at `href`, on the page at `page`, goes to another page. Downloads (blob:, data:) and anchors do not. */
export function leavesPage(href, page) {
  const to = new URL(href, page), here = new URL(page);
  if (!["http:", "https:", "mailto:", "tel:"].includes(to.protocol)) return false;
  return to.origin !== here.origin || to.pathname !== here.pathname;
}

export function leaving(node) {
  node.setAttribute("data-leaves", "");
  return node;
}

export function startEmbed(tool, { win = window, doc = document, always = false } = {}) {
  if (!always && !isEmbed(win.location.search)) return false;   // `always`: a curated embed, which is nothing else
  doc.documentElement.classList.add("ts-embed");

  // BUG21: the embedding page's light or dark switch reaches this frame as a storage event; ?theme= pins the colours.
  win.addEventListener?.("storage", (e) => {
    if (e.key !== "quarto-color-scheme" || !["default", "alternate"].includes(e.newValue) || doc.documentElement.dataset?.embedTheme) return;
    // Swap the stylesheets here: Quarto's own toggle reads the stored value, which the other page has already changed.
    const dark = e.newValue === "alternate";
    for (const l of doc.querySelectorAll("link.quarto-color-scheme.quarto-color-alternate")) l.rel = dark ? "stylesheet" : "disabled-stylesheet";
    doc.body.classList.toggle("quarto-dark", dark);
    doc.body.classList.toggle("quarto-light", !dark);
  });

  // A link that leads away keeps its text (a credit stays a credit) and stops being a link, however late it is drawn.
  const unlink = () => {
    for (const a of doc.querySelectorAll("a[href]")) {
      if (!a.hasAttribute("download") && leavesPage(a.getAttribute("href"), win.location.href)) a.removeAttribute("href");
    }
  };
  unlink();
  // Storage a school browser blocks: say so, rather than let a student lose work unawares.
  try { const s = win.localStorage; if (s) { s.setItem("embed/probe", "1"); s.removeItem("embed/probe"); } }
  catch {
    const note = Object.assign(doc.createElement("p"), { className: "ts-embed-note", textContent: NOT_KEPT });
    note.setAttribute("role", "status");
    doc.body.prepend(note);
  }
  new win.MutationObserver(unlink).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });

  // The site search has keyboard shortcuts of its own, and its results are links to other pages.
  const noSearch = () => { win.quartoOpenSearch = () => {}; };
  if (doc.readyState === "complete") noSearch(); else win.addEventListener("load", noSearch, { once: true });

  if (win.parent !== win) {
    const page = doc.querySelector("[data-embed-root]") ?? doc.querySelector(".ts");   // the logic tools' page; the editors fill the window and have none
    let sent = 0;
    const send = () => {
      const height = page ? Math.ceil(page.getBoundingClientRect().bottom + win.scrollY) : EDITOR_HEIGHT;
      if (height === sent) return;
      sent = height;
      win.parent.postMessage({ type: SIZE_MESSAGE, tool, height }, "*");   // only a height: nothing private to protect
    };
    send();
    if (page) new win.ResizeObserver(send).observe(page);
  }
  return true;
}
