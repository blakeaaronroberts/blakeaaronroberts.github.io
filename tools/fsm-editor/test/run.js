// Run the fsm-editor tests with Quarto's bundled Deno:  quarto run tools/fsm-editor/test/run.js
const dir = new URL(".", import.meta.url);
const path = decodeURIComponent(dir.pathname).replace(/^\/([A-Za-z]:)/, "$1");
const src = decodeURIComponent(new URL("../src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const shared = decodeURIComponent(new URL("../../shared/src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const schem = decodeURIComponent(new URL("../../schematic-editor/src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const pack = decodeURIComponent(new URL("../../schematic-editor/symbol-pack/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const sharedTest = decodeURIComponent(new URL("../../shared/test/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const css = decodeURIComponent(new URL("../../shared/editor-shell.css", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const qmd = decodeURIComponent(new URL("../index.qmd", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const adder = decodeURIComponent(new URL("../../logic/adder-flagship/examples/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const r = await new Deno.Command(Deno.execPath(), {
  args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${src},${shared},${schem},${pack},${sharedTest},${css},${qmd},${adder}`, path],
  stdout: "inherit", stderr: "inherit",
}).output();
Deno.exit(r.code);
