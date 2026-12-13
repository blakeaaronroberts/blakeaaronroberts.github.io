// SHELL2.6: isDisconnected and createShell's `embed` option: no link leaves the page, leaving() groups are removed.
import { cutLinks, embedStorage, isDisconnected, leaving } from "../src/embed.js";
import { createShell } from "../src/editor/shell/index.js";
import { element, fakeEnv } from "./shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const win = (search) => ({ location: { search } });

Deno.test("isDisconnected: ?embed always; embedded unless the host says links: true; links: false", () => {
  eq(isDisconnected({}, win("")), false);
  eq(isDisconnected({}, win("?embed")), true);
  eq(isDisconnected({ links: true }, win("?embed")), true, "a host cannot link out of an embed");
  eq(isDisconnected({ embedded: true }, win("")), true);
  eq(isDisconnected({ embedded: true, links: true }, win("")), false, "the Workbench");
  eq(isDisconnected({ links: false }, win("")), true);
});

Deno.test("embedStorage puts a prefix under embed/ once", () => {
  eq(embedStorage("fsm-editor/"), "embed/fsm-editor/");
  eq(embedStorage("embed/fsm-editor/"), "embed/fsm-editor/");
  eq(embedStorage(null), null);
});

const HTML = `<a href="https://example.org/x">out</a><a href="#here">anchor</a><a href="blob:x" download="f">file</a><div class="gone"></div>`;

Deno.test("cutLinks drops hrefs that leave and removes leaving() nodes; anchors and downloads stay", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  root.innerHTML = HTML;
  leaving(root.querySelector(".gone"));
  cutLinks(root);
  eq(root.querySelectorAll("a[href]").map((a) => a.getAttribute("href")), ["#here", "blob:x"]);
  eq(root.querySelectorAll("a").length, 3, "the text stays");
  eq(root.querySelector(".gone"), null);
});

Deno.test("createShell embed: no link leaves; without it the link stays", () => {
  for (const embed of [true, false]) {
    const env = fakeEnv(), root = element("div", env.doc);
    createShell(root, { label: "T", groups: [{ label: "G", html: `<a href="/other/">x</a><span data-leaves>y</span>` }], panes: [], sections: [{ name: "a", html: "" }], status: {} }, { win: env.win, doc: env.doc, embed });
    eq(!!root.querySelector("a[href]"), !embed);
    eq(!!root.querySelector("[data-leaves]"), !embed);
    eq(root.querySelector(".fe").hasAttribute("data-embed"), embed);
  }
});
