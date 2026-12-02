---
marp: true
paginate: true
title: Remote FPGA Lab (draft)
description: Draft deck for the 2026-12-03 STSF meeting. Placeholders marked TO FILL.
---

<!-- DRAFT: unlisted, noindex. Every [TO FILL: ...] is for Blake. -->

# A Remote FPGA Lab

Oregon State University, Electrical and Computer Engineering

Meeting: 2026-12-03, STSF project

Presenter: Blake Roberts, Instructor

*Draft. Items marked [TO FILL] are not yet known.*

---

# What this talk covers

1. The remote FPGA lab, in plain terms
2. How it can be used
3. Tools that already apply
4. Why it helps: teaching, cost, infrastructure, staff time
5. Costs, options and a plan

---

# The remote FPGA lab

- A bench of FPGA boards that students use over the network.
- Students send a design, it runs on a real board, and they see the result.
- [TO FILL: Blake's one-sentence description of the lab]
- [TO FILL: where the bench would be housed and who maintains it]

---

# How it can be used

- Digital logic design
- High-performance computer architecture
- AI/ML acceleration
- Full RTL in a matrix configuration

*One shared bench, several kinds of course work.*

---

# Use 1: Digital logic design

- Students build circuits in a hardware description language and test them on a real board.
- [TO FILL: courses and terms where this applies]
- [TO FILL: number of students per term in those courses]

---

# Use 2: High-performance computer architecture

- Students implement and measure processor and memory designs in hardware.
- [TO FILL: course(s) and the lab exercises envisioned]
- [TO FILL: what the board must support, such as soft-core processors]

---

# Use 3: AI/ML acceleration

- Students map a small neural network or kernel onto FPGA logic and measure it.
- [TO FILL: course or project where this would be used]
- [TO FILL: what size of device this needs]

---

# Use 4: Full RTL in a matrix configuration

- Full RTL design run on an array of FPGAs
- [TO FILL: Blake to describe the array in his words: how many boards, how they are connected, how students share it]
- [TO FILL: what a student can do here that a single board does not allow]

---

# Tools we have that apply

*Secondary to the lab itself. Items marked "mockup" are not built.*

| Tool | Role in the lab | Status |
|---|---|---|
| Simulator | Check a design before it goes to a board | [TO FILL: current state] |
| Autograder | Check student work automatically | [TO FILL: current state] |
| Live FPGA feed | Watch the board while it runs | mockup |
| FPGA oscilloscope output vs. simulation | Compare real signals with the simulated ones | mockup |

---

# Mockup: live FPGA feed and scope vs. simulation

<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mockup placeholder boxes">
  <rect x="10" y="10" width="300" height="200" fill="none" stroke="currentColor" stroke-dasharray="6 4"/>
  <text x="160" y="115" text-anchor="middle" fill="currentColor" font-size="16">Live board feed (mockup)</text>
  <rect x="330" y="10" width="300" height="95" fill="none" stroke="currentColor" stroke-dasharray="6 4"/>
  <text x="480" y="62" text-anchor="middle" fill="currentColor" font-size="16">Scope capture (mockup)</text>
  <rect x="330" y="115" width="300" height="95" fill="none" stroke="currentColor" stroke-dasharray="6 4"/>
  <text x="480" y="167" text-anchor="middle" fill="currentColor" font-size="16">Simulation (mockup)</text>
  <text x="320" y="245" text-anchor="middle" fill="currentColor" font-size="14">Placeholder layout only. Not a screenshot.</text>
</svg>

---

# The case: pedagogy

- Students run designs on real hardware, not only in simulation.
- Compare measured behaviour with simulated behaviour.
- [TO FILL: evidence from the literature or from Blake's own courses; see resources.md for candidate sources]

---

# The case: cost to students and the school

- Possible aim: students need not each buy or check out a board.
- [TO FILL: current per-student board cost, with source]
- [TO FILL: current lab equipment spending, with source]
- No savings are claimed until these are filled.

---

# The case: infrastructure and staff time

- Infrastructure: one maintained bench serves digital logic and FPGA courses.
- Staff time: the aim is to avoid live verification appointments, so the instructional team and students spend less time scheduling and sitting through them.
- [TO FILL: current hours per term spent on live verification]
- [TO FILL: number of TAs and students affected]

---

# Costs (skeleton, no figures yet)

| Category | Amount | Source or note |
|---|---|---|
| Boards | [TO FILL] | |
| Hosting (server, rack) | [TO FILL] | |
| Network | [TO FILL] | |
| Power | [TO FILL] | |
| Licences | [TO FILL] | |
| Staff time | [TO FILL] | |
| Maintenance | [TO FILL] | |

**Questions to answer:** how many boards? which board? one-time vs. yearly cost? who administers it? where is it hosted? campus network and security approval needed?

---

# Options

| Option | Description | Cost | Main trade-off |
|---|---|---|---|
| A. One shared remote bench | One bench for all courses | [TO FILL] | [TO FILL] |
| B. Per-section bench pool | A small pool of boards per course section | [TO FILL] | [TO FILL] |
| C. Local boards for every student | Each student has a board | [TO FILL] | [TO FILL] |

*Option C is the baseline for comparison.*

---

# Plan

| Step | What | When |
|---|---|---|
| 1 | Confirm cost figures above | [TO FILL] |
| 2 | Pilot with one course | [TO FILL] |
| 3 | Measure: student outcomes, staff hours, cost | [TO FILL] |
| 4 | Decide on scale-up | [TO FILL] |

**Request to this group:** [TO FILL: what Blake is asking for, such as funding amount and decision date]

---

# Questions and discussion

[TO FILL: contact details Blake chooses to share]
