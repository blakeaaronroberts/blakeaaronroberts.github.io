// UXFIX-E: copy-symbol-pack.js rejects a flag given as the value of --ref or --source (checked before any git call).

import { assert } from "./helpers.js";

const script = decodeURIComponent(new URL("../scripts/copy-symbol-pack.js", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");

for (const flag of ["--ref", "--source"]) {
  Deno.test(`copy-symbol-pack rejects a flag as the value of ${flag}`, async () => {
    const r = await new Deno.Command(Deno.execPath(), { args: ["run", "--no-config", "--no-lock", "--no-remote", script, flag, "-x"], stdout: "piped", stderr: "piped" }).output();
    assert(r.code !== 0, "exits non-zero");
    assert(new TextDecoder().decode(r.stderr).includes(flag), "names the flag");
  });
}
