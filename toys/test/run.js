// Run with: quarto run toys/test/run.js
const here = new URL(".", import.meta.url);
const root = new URL("../../", here);
const path = url => decodeURIComponent(url.pathname).replace(/^\/([A-Za-z]:)/, "$1");
const result = await new Deno.Command(Deno.execPath(), {
  args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path(root)}`, path(here)],
  stdout: "inherit", stderr: "inherit",
}).output();
Deno.exit(result.code);
