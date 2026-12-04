# Vision card: core (every builder)

**Purpose.** A free, open suite of small browser tools for teaching 200 to 600
level ECE. A concept is defined once (a circuit, a function, a scenario) and
every figure, animation, slide and interactive comes from that one source, driven
by real simulation. Each tool does one job, works alone, and mounts inside others.

**Modularity.** Modules connect only through versioned file formats pinned by
release tag (`circuit`, symbol pack, `scenario`, `trace`, `function`, `fsm`,
SystemVerilog text). Never import another repository's code or edit a pinned copy
by hand. Every tool exposes the same mount interface (`tools/shared/src/tool.js`,
interface 1) and has its own page. Do not create repositories, formats or
top-level folders without Blake.

**Hard rules.**
- No institution names, brand names, work emails or work paths in code, names or
  files. No student data anywhere; tools store nothing about students.
- Free and open-source dependencies only; record each one's licence in
  `DECISIONS.md` and `scripts/third-party.json`. No LICENSE file, header or badge.
- Clean IP: nothing copied from textbooks, standards, papers or other courses.
  Our own text, figures and examples; cite by clause or page.
- Colours by role (`$role-*`, `--role-*`, `--fig-*`), never a literal colour or
  brand. Figures use the universal Okabe-Ito theme. Maths is STIX Two via the
  pinned MathJax 4; every word drawn in a figure goes through LaTeX or MathJax.
- Colour is never the only carrier of state. Kind, current terms; never "simply",
  "obviously" or "trivially" in student-facing text.
- Windows-first locally, browser-first for tools, static hosting only.
- Write none of Blake's prose: use his words verbatim or a placeholder; captions
  are factual. Figures come from real data or simulation, never imitation.
- Everything is a draft until Blake approves it; write "approved" only for items
  he names. New pages are unlisted `noindex`. New on-screen strings are
  unapproved: list them in your Status cell.

**Working.** One batch per session, on its own branch and worktree. Plan first
for anything architectural; take the smallest change that moves the goal. Tests
first for new behaviour. Run the checks card (`docs/skills/checks.md`). Ship a
README stub with each new module. Report in Messages in at most eight lines:
result, branch or commit, tests, one decision for Blake. Stop at the review stop.
Do not merge, tag or approve unless the batch says so. If you need something
from Blake, say so in the report and stop; the Steward asks him.

**Hard limits (Blake, 2026-12-04).** Never spawn a subagent of your own: do all the
work yourself, in this session. Never run Opus at high effort unless Blake has
authorised it in this batch's brief; if you think a batch needs it, say so in
Messages and stop. A brief that breaks either rule is wrong: stop and tell the Steward.
