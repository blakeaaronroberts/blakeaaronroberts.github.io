// BUG2: a line comment in mount()'s parameter list once swallowed four options, so mount threw ReferenceError.
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const read = (f) => Deno.readTextFileSync(new URL("../src/" + f, import.meta.url));

Deno.test("BUG2: every option the tool advertises is declared in mount()'s parameter list", () => {
  const app = read("app.js").replace(/\r/g, "");
  const start = app.indexOf("export function mount(");
  const params = app.slice(start, app.indexOf("} = {}) {", start)).replace(/\/\/.*$/gm, "");
  const names = JSON.parse(read("index.js").match(/options: (\[.*?\])/)[1]);
  // handled by the wrapper in index.js, never passed to mount()
  const wrapper = ["embedded", "links", "storage"];
  const missing = names.filter((n) => !wrapper.includes(n) && !new RegExp(`\\b${n}\\b`).test(params));
  assert(missing.length === 0, "not declared: " + missing.join(", "));
});
