// TOYFIX2: audit items 5-8 and 10-17 (toys audit, 2026-12-29). Source checks; toyfix2-browser.js runs the behaviour.
const here = new URL("../", import.meta.url);
const read = (n) => Deno.readTextFileSync(new URL(n, here)).replace(/\r/g, "");
const has = (file, re) => { if (!re.test(read(file))) throw new Error(`${file}: ${re}`); };
const js = (n) => `../assets/js/${n}.js`;

Deno.test("5: a failed history write is retried, not latched off", () => {
  has("conway.qmd", /if \(historyLocked \|\| \(!force/);
  has("conway.qmd", /historyStorageNotice\.hidden = true/);
});
Deno.test("6: Space on a section heading stays with the heading", () => has(js("aftercurrent"), /matches\("input,select,textarea,button,summary"\)/));
Deno.test("7: Aftercurrent sound is rebuilt after Back", () => has(js("aftercurrent-audio"), /"pagehide", \(\) => \{[^}]*ctx\?\.close\(\);\s*ctx = null/));
Deno.test("8: sound throttles reset with their audio context", () => {
  has(js("toys/still-point/still-point"), /audioMaster = null;\s*lastSound = -Infinity/);
  has(js("toys/harmonic-loom/harmonic-loom"), /context = null;[^}]*lastLifeNote = -Infinity/);
});
Deno.test("10: Orbit Loom starts still under reduced motion", () => has(js("toys/orbit-loom/orbit-loom"), /prefers-reduced-motion: reduce[\s\S]*still\.matches\) inputs\.motion\.checked = false/));
Deno.test("11, 12: pad keys skip dropdowns and typing, not sliders", () => has(js("toys/harmonic-loom/harmonic-loom"), /closest\("input:not\(\[type=range\]\):not\(\[type=checkbox\]\), select, textarea, \.ui-select-root"\)/));
Deno.test("13: only the main button applies the tool", () => has(js("aftercurrent"), /canvas\.onpointerdown = \(e\) => \{\s*if \(!data \|\| e\.button !== 0\) return;/));
Deno.test("14: Keep A / Keep B report a failed capture", () => has(js("aftercurrent"), /\$\("keep" \+ "AB"\[i\]\)\.onclick = async \(\) => \{\s*try \{/));
Deno.test("15: modified arrows are left to the browser", () => {
  has("conway.qmd", /if \(!direction \|\| event\.altKey \|\| event\.ctrlKey \|\| event\.metaKey\) return;/);
  has(js("toys/still-point/still-point"), /canvas\.addEventListener\("keydown", event => \{\s*if \(event\.altKey \|\| event\.ctrlKey \|\| event\.metaKey\) return;/);
  has(js("aftercurrent"), /canvas\.onkeydown = \(e\) => \{\s*if \(!data \|\| e\.altKey \|\| e\.ctrlKey \|\| e\.metaKey\) return;/);
});
Deno.test("17: drift phase accumulates, so a speed change does not jump", () => has(js("toys/orbit-loom/orbit-loom"), /phase \+= /));
