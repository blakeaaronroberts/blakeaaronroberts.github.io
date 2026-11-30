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

export const SIZE_MESSAGE = "tool-size";
export const EDITOR_HEIGHT = 640;

export const isEmbed = (search) => new URLSearchParams(search).has("embed");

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

  // A link that leads away keeps its text (a credit stays a credit) and stops being a link, however late it is drawn.
  const unlink = () => {
    for (const a of doc.querySelectorAll("a[href]")) {
      if (!a.hasAttribute("download") && leavesPage(a.getAttribute("href"), win.location.href)) a.removeAttribute("href");
    }
  };
  unlink();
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
