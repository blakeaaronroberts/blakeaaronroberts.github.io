// Writes themes/tokens.css from themes/palettes.js after the linter passes.  Run: quarto run themes/build-tokens.js
import { PALETTES, lintPalettes, tokensCss } from "./palettes.js";
const problems = lintPalettes(PALETTES);
if (problems.length) { console.error(problems.join("\n")); Deno.exit(1); }
await Deno.writeTextFile(new URL("./tokens.css", import.meta.url), tokensCss(PALETTES));
console.log("themes/tokens.css written");
