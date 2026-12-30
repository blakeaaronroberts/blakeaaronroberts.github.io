# docs

Index of every document and folder. Plain Markdown here is read on GitHub and
is not rendered into the site (`project.render` lists only `docs/**/*.qmd`;
drafts go in `_drafts/`, which Quarto never renders; `templates/` is excluded).
`_metadata.yml` gives every `.qmd` page here `noindex`.

## Start here

| Document | What it is |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | This repository: modules, classes, mount interface, principles and how each is enforced, weaknesses |
| [SUITE_ARCHITECTURE.md](SUITE_ARCHITECTURE.md) | The three repositories, the file formats, how the tools connect (draft, awaiting Blake) |
| [HOW_TO_add_a_page.md](HOW_TO_add_a_page.md) | Add an exploration, project, top-level or documentation page |
| [HOW_TO_add_a_tool.md](HOW_TO_add_a_tool.md) | Add a tool module |
| [HOW_TO_update_a_pinned_copy.md](HOW_TO_update_a_pinned_copy.md) | Re-pin copies from `circuit-model` |
| [STYLE.md](STYLE.md) | Documentation style guide |
| [PROJECT_FORMAT.md](PROJECT_FORMAT.md) | The `project/0.1` file format |
| [INFOHUB_README.md](INFOHUB_README.md) | The standalone demo in `infohub/`, how it is served and replaced |
| [SITE_REVIEW_2026-12-29.md](SITE_REVIEW_2026-12-29.md) | Summary of the 2026-12-29 documentation pass, with suggestions |

## Handoffs and logs (agent process)

| Document | What it is |
|---|---|
| [STEWARD_HANDOFF.md](STEWARD_HANDOFF.md) | Open batches and Messages (Steward and builders) |
| [SCRIBE_HANDOFF.md](SCRIBE_HANDOFF.md), [SCRIBE_TODO.md](SCRIBE_TODO.md), [SCRIBE_AUDIT.md](SCRIBE_AUDIT.md) | Scribe's queue, to-dos and the documentation audit |
| [GAMEPLAN.md](GAMEPLAN.md) | The current plan |
| [UPDATES_FROM_BLAKE.md](UPDATES_FROM_BLAKE.md), [updates-archive.md](updates-archive.md) | Blake's notes inbox and its archive |
| [handoff-archive.md](handoff-archive.md), [dispatch-log.md](dispatch-log.md) | Finished handoff rows; the agent dispatch log |
| [WEEKLY.md](WEEKLY.md) | Checks done once a week |
| [SYNCED.md](SYNCED.md) | Synced copies |
| [STRINGS_TO_APPROVE.md](STRINGS_TO_APPROVE.md) | On-screen strings waiting for Blake |
| [REVIEW_L1.md](REVIEW_L1.md), [REVIEW_L2.md](REVIEW_L2.md) | Review checklists for the logic tools and number systems |

## Folders

| Folder | Holds |
|---|---|
| [batches/](batches/) | One file per batch (`<ID>.md`): goal, scope, status |
| [cards/](cards/DESIGN.md) | The card tree: role and skill cards with verified marks; [MATRIX.md](cards/MATRIX.md) is generated |
| [skills/](skills/README.md) | Older per-area fact sheets (checks, simulator, toys, workbench UI, Marp slides) |
| [specs/](specs/) | UX specs (`shell1-ux-spec.md`, `shell2-10-ux.md`) |
| [design/](design/icons.md) | Icon design notes and files |
| [recipes/](recipes/README.md) | Fixed procedures for recurring work |
| [guides/](guides/README.md) | The first drafts of the user guides; the rendered copies are in the repository's `guides/` folder |
| [ux/](ux/) | UX rulings and interface notes from the designer |
| [efficiency/](efficiency/README.md) | The efficiency log and how to read it |
| [templates/](templates/) | Page templates: tutorial, how-to, reference, explanation (`.qmd`, not rendered) |
| [approvals/](approvals/ui-strings.md) | Records of Blake's approvals |
| [inbox/](inbox/) | Source documents handed in (engineering requirements, interfaces, system documentation template) |
| [viewer/](viewer/README.md) | The all-docs viewer and how to rebuild it |
| [vision/](vision/README.md) | The builders' working copies of the charter, one card per role |
| [_drafts/](_drafts/) | Pages awaiting Blake's approval; never rendered |
| `embed-test/`, `images/` | Test input for embeds; pasted images |
