// UX2T2: timing text fields carry SYS1b floating labels (visible <label for=id>, no placeholder), as the shared helper builds them.
import { pageShell, dockShell } from "../src/shell.js";
import { floatTimingFields, setFloatHidden } from "../src/floatfields.js";
import { fakeEnv, element } from "../../shared/test/shell-dom.js";
import { installDom } from "../../requirements/test/dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const LABELS = { "[data-signal-name]": "Name of the signal", '[data-strip="period"]': "Period", '[data-strip="phase"]': "Phase", '[data-strip="group"]': "Group", '[data-strip="delay"]': "Delay" };

for (const [name, html] of [["page", pageShell("b")], ["dock", dockShell("b")]]) {
  Deno.test(`UX2T2: ${name}: every text field is wrapped in a tied visible label`, () => {
    const { doc } = installDom();
    const area = element("div", doc); area.innerHTML = html;
    floatTimingFields(area, doc);
    for (const [sel, text] of Object.entries(LABELS)) {
      const input = area.querySelector(sel);
      assert(input, `${name}: ${sel} present`);
      const w = input.parent;
      assert(w.tagName === "label" && w.className.includes("ui-float"), `${sel} wrapped`);
      assert(w.getAttribute("for") === input.id && input.id, `${sel} for/id tie`);
      assert(w.querySelector("span").textContent === text, `${sel} label text`);
      assert(!input.hasAttribute("placeholder"), `${sel} no placeholder`);
    }
    const nameIn = area.querySelector("[data-signal-name]");
    assert(nameIn.parent.hasAttribute("hidden"), "name field starts hidden with its label");
    setFloatHidden(nameIn, false);
    assert(!nameIn.parent.hasAttribute("hidden") && !nameIn.hidden, "show");
  });
}
