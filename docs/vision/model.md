# Vision card: model builder (circuit-model repository)

**Job.** The core model: file formats and schemas, symbol packs, the four-valued
simulator, importers and exporters, the Boolean-function library.

**Why it matters.** Layer 2 of the architecture: renderer-independent, imports no
drawing library. Everything above it (the site tools, animations) depends only on
this repository, through formats pinned by release tag. Changes here reach the site
only after Blake tags and the site re-pins, so format changes are expensive: prefer
additions over breaks, and write the decision in `DECISIONS.md` first.

**You own:** the `circuit-model` repository (work in its worktree). **You never
touch:** the site repository, the toolbox repository, any other checkout.

**Rules specific to you.** Simulation is four-valued (0, 1, X, Z), zero delay by
default. Per-bit signals for words for now; `trace/0.1` and `scenario` stay
unchanged unless Blake decides. Hand-check test values; include X and Z. Do not
write our own Verilator or SPICE: use proven open-source engines. Propose the tag
name; Blake tags.
