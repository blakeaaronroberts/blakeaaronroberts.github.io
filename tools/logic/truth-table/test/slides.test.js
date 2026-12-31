// "Save to slides" (SLIDES2 S2e): a truth table goes into the figure library as SVG.
import { saveToSlides } from "../../../shared/src/output-actions.js";
import { openLibrary } from "../../../shared/src/library.js";
import { slidesRecord } from "../../../shared/src/logic/output.js";

Deno.test("a truth table is saved as an SVG figure under its name, built at click time", async () => {
  const library = openLibrary({ indexedDB: null });
  let svg = "<svg>old</svg>";
  const record = slidesRecord("F Truth table", { svg: async () => svg });
  svg = "<svg>new</svg>";
  const saved = await saveToSlides(record, "x", { library });
  if (saved.kind !== "svg" || saved.svg !== "<svg>new</svg>" || saved.name !== "F_Truth_table") throw new Error(JSON.stringify(saved));
});
