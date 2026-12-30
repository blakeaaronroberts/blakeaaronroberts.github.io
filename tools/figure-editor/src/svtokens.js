// SystemVerilog tokeniser for the Workbench's source view (SV2). Pure text in, tokens out; no DOM.
//
//   tokenize(text)        -> [{ type, text }]   the tokens cover the text exactly, so joining them gives it back
//   tokenizeLines(text)   -> [[{ type, text }]] the same tokens split at each newline (a comment across lines
//                            continues on the next line with the same type); one array per line
//
// type: "keyword" | "type" | "number" | "string" | "comment" | "operator" | "directive" | "space" | "ident" | "punct".
// This is for colouring, not parsing: it never rejects text, and an unterminated string or block comment simply
// runs to the end of the line or of the text.

const words = (s) => new Set(s.split(/\s+/).filter(Boolean));

export const KEYWORDS = words(`
  module endmodule macromodule program endprogram interface endinterface package endpackage import export
  input output inout ref assign deassign always always_comb always_ff always_latch initial final
  begin end fork join join_any join_none if else case casez casex endcase default unique unique0 priority
  for foreach while do repeat forever break continue return disable wait
  function endfunction task endtask generate endgenerate genvar parameter localparam defparam typedef
  posedge negedge edge or and nand nor xor xnor not buf iff modport clocking endclocking
  assert assume cover property endproperty sequence endsequence class endclass new extends static automatic
  const virtual void inside with force release specify endspecify`);

export const TYPES = words(`
  logic reg wire bit byte int integer shortint longint real shortreal realtime time string chandle event
  signed unsigned enum struct union packed var tri tri0 tri1 triand trior wand wor supply0 supply1 uwire`);

const OPERATOR_CHARS = "+-*/%&|^~!<>=?:";
const based = /^(?:\d[\d_]*)?\s*'[sS]?[bBoOdDhH]\s*[0-9a-fA-FxXzZ?_]+/;
const unsizedFill = /^'[01xXzZ]/;
const decimal = /^\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?(?:[munpf]?s)?(?![\w$])/;
const identifier = /^[A-Za-z_][\w$]*/;

/** Tokens of the whole text, in order. Never throws: unknown text is a plain token. */
export function tokenize(text) {
  const out = [];
  const push = (type, s) => {
    const last = out[out.length - 1];
    if (last && last.type === type && (type === "space" || type === "operator")) last.text += s;
    else out.push({ type, text: s });
  };
  let i = 0;
  while (i < text.length) {
    const c = text[i], rest = text.slice(i, i + 80);
    let m;
    if (/\s/.test(c)) { m = /^\s+/.exec(text.slice(i)); push("space", m[0]); i += m[0].length; continue; }
    if (c === "/" && text[i + 1] === "/") {
      let j = text.indexOf("\n", i); if (j < 0) j = text.length;
      push("comment", text.slice(i, j)); i = j; continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      let j = text.indexOf("*/", i + 2); j = j < 0 ? text.length : j + 2;
      push("comment", text.slice(i, j)); i = j; continue;
    }
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"' && text[j] !== "\n") j += text[j] === "\\" && j + 1 < text.length && text[j + 1] !== "\n" ? 2 : 1;
      if (text[j] === '"') j++;
      push("string", text.slice(i, j)); i = j; continue;
    }
    if (c === "`" && (m = /^`[A-Za-z_]\w*/.exec(rest))) { push("directive", m[0]); i += m[0].length; continue; }
    if (c === "$" && (m = /^\$[A-Za-z_][\w$]*/.exec(rest))) { push("directive", m[0]); i += m[0].length; continue; }
    if ((m = based.exec(rest)) || (m = unsizedFill.exec(rest)) || (m = decimal.exec(rest))) { push("number", m[0]); i += m[0].length; continue; }
    if ((m = identifier.exec(rest))) {
      const w = m[0];
      push(KEYWORDS.has(w) ? "keyword" : TYPES.has(w) ? "type" : "ident", w); i += w.length; continue;
    }
    push(OPERATOR_CHARS.includes(c) ? "operator" : "punct", c); i++;
  }
  return out;
}

/** The tokens split at newlines: one array per line. Newlines themselves are not in any line. */
export function tokenizeLines(text) {
  const lines = [[]];
  for (const t of tokenize(text)) {
    if (!t.text.includes("\n")) { if (t.text) lines[lines.length - 1].push(t); continue; }
    const parts = t.text.split("\n");
    parts.forEach((p, k) => {
      if (k) lines.push([]);
      if (p) lines[lines.length - 1].push({ type: t.type === "space" ? "space" : t.type, text: p.replace(/\r$/, "") });
    });
  }
  return lines;
}
