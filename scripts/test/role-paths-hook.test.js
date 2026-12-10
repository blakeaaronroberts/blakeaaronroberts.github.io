// Tests for scripts/role-paths-hook.js.  quarto run scripts/test/role-paths-hook.test.js
import { decide } from "../role-paths-hook.js";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };

const root = await Deno.makeTempDir();
await Deno.mkdir(`${root}/docs/cards/roles`, { recursive: true });
const role = (paths) => `---\nid: roles/builder-x\nkind: role\nowner: steward\nmodel: sonnet\neffort: low\n${paths}covers:\n  - a\nneeds: [skills/report]\nverified: <c>\n---\nbody\n`;
await Deno.writeTextFile(`${root}/docs/cards/roles/builder-x.md`, role("paths:\n  - \"*.qmd\"\n  - scripts\n  - \"!scripts/keep\"\n"));
await Deno.writeTextFile(`${root}/docs/cards/roles/nopaths.md`, role("").replace("id: roles/builder-x", "id: roles/nopaths"));
const d = (o) => decide({ root, ...o });

ok((await d({ role: "builder-x", file: `${root}/index.qmd` })).allow, "inside path allowed");
ok((await d({ role: "builder-x", file: `${root}/scripts/a.js` })).allow, "inside dir allowed");
ok((await d({ role: "builder-x", file: `${root}/tools/a.js` })).deny, "outside path denied");
ok((await d({ role: "builder-x", file: "scripts/keep/a.js" })).deny, "relative excluded path denied");
ok((await d({ role: undefined, file: `${root}/tools/a.js` })).allow, "no role allowed");
ok((await d({ role: "ghost", file: `${root}/tools/a.js` })).allow, "unknown role allowed");
ok((await d({ role: "nopaths", file: `${root}/tools/a.js` })).allow, "role without paths allowed");
ok((await d({ role: "builder-x", file: "/elsewhere/x.js" })).allow, "file outside repo allowed");
ok((await d({ role: "../x", file: `${root}/tools/a.js` })).allow, "bad role id allowed");
ok((await decide({ role: "builder-x", file: `${root}/tools/a.js`, root: `${root}/missing` })).allow, "error fails open");

await Deno.remove(root, { recursive: true });
if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("all role-paths-hook tests passed");
