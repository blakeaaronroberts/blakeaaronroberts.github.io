// Post-render step (_quarto.yml): build the curated embeds. By hand, after a render: quarto run scripts/build-embeds.js
import { buildEmbeds } from "./embeds-lib.js";

const root = new URL("../", import.meta.url);
const out = Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") ?? "_site";
const built = await buildEmbeds(root, out.replace(/\\/g, "/").replace(/\/$/, ""));
console.log(`embeds: ${built.length ? built.join(", ") : "none"}`);
