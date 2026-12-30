// The Interface Definition's export formats (pure): the saved JSON and a Markdown table per interface.
const cell = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const ends = (i) => `${i.from ?? "?"} to ${i.to ?? "?"}`;

export const toJson = (doc) => JSON.stringify(doc, null, 2);

/** A heading, the ends, the signals and a property table for each interface. */
export function toMarkdown(doc) {
  const out = ["# Interface Definition", ""];
  for (const i of doc.interfaces) {
    out.push(`## ${i.id}${i.type ? ` (${i.type})` : ""}`, "", `- Ends: ${ends(i)}`);
    if (i.name) out.push(`- Name: ${cell(i.name)}`);
    if (i.description) out.push(`- Description: ${cell(i.description)}`);
    if (i.erIds?.length) out.push(`- Engineering requirements: ${i.erIds.join(", ")}`);
    out.push("");
    if (i.signals?.length) {
      const way = { forward: ends(i), reverse: ends({ from: i.to, to: i.from }), both: "both ways" };
      out.push("| Signal | Direction | Width (bits) |", "| --- | --- | --- |", ...i.signals.map((s) => `| ${cell(s.name || s.id)} | ${cell(way[s.direction])} | ${s.width} |`), "");
    }
    if (i.properties.length) {
      out.push("| Property | Value | Why | How |", "| --- | --- | --- | --- |");
      for (const p of i.properties) {
        const why = p.why ? [p.why.kind, p.why.ref, p.why.text].filter(Boolean).join(": ") : "";
        const how = p.how ? [...p.how.kinds, p.how.text].filter(Boolean).join(", ") : "";
        out.push(`| ${cell(p.name)} | ${cell(p.value)} | ${cell(why)} | ${cell(how)} |`);
      }
      out.push("");
    }
  }
  return out.join("\n");
}
