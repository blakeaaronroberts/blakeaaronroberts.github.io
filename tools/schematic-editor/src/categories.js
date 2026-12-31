// The Elements pane's sections (F16). One data file: a new element needs no code, only a line here.
// An element type that no section lists falls into "Other", so nothing is ever hidden.
// `presets: true` marks the section that holds the block presets.
import { CATEGORY } from "./strings.js";

/** Sections of the Elements pane, in order. A type listed nowhere falls into "Other". */
export const CATEGORIES = [
  { id: "logic", title: CATEGORY.logicGates, types: ["and_gate", "or_gate", "not_gate", "buffer", "nand_gate", "nor_gate", "xor_gate", "xnor_gate", "schmitt_inverter", "open_drain_buffer", "bus_transceiver"] },
  { id: "sequential", title: CATEGORY.sequential, types: ["d_flipflop", "d_flipflop_sr", "d_latch", "jk_flipflop", "t_flipflop", "sr_latch", "register", "shift_register", "counter", "register_file", "sram", "rom"] },
  { id: "arithmetic", title: CATEGORY.arithmeticAndSelection, types: ["half_adder", "full_adder", "adder", "adder_chevron", "cla_adder", "prefix_adder", "alu", "comparator", "mux", "demux", "decoder", "encoder", "mux2", "decoder2to4"] },
  { id: "converters", title: CATEGORY.dataConverters, types: ["adc", "dac"] },
  { id: "passive", title: CATEGORY.passiveAndSemiconductor, types: ["resistor", "variable_resistor", "potentiometer", "capacitor", "electrolytic_capacitor", "variable_capacitor", "inductor", "coupled_inductors", "transformer", "transformer_center_tap", "diode", "zener_diode", "schottky_diode", "varactor", "photodiode", "npn_bjt", "pnp_bjt", "nmos", "njfet", "pjfet", "opamp", "opamp_supplies", "switch", "spdt_switch", "push_button", "relay", "fuse", "fluorescent_tube", "fluorescent_tube_2pin"] },
  { id: "sources", title: CATEGORY.sourcesGroundAndMeters, types: ["voltage_source", "current_source", "dep_voltage_source", "dep_current_source", "ac_source", "battery", "ground", "vdd", "ammeter", "voltmeter", "test_point", "terminal_open", "dc_motor"] },
  { id: "blocks", title: CATEGORY.blocks, presets: true },
];

/**
 * The sections to show: [{ id, title, types, presets, open }], empty sections dropped, with the
 * unlisted types gathered under "Other". `available` is the pack's type list (drafts included or not).
 */
export function sections(available, categories = CATEGORIES) {
  const have = new Set(available), listed = new Set(categories.flatMap((c) => c.types ?? []));
  const out = categories.map((c) => ({ id: c.id, title: c.title, types: (c.types ?? []).filter((t) => have.has(t)), presets: !!c.presets, open: !!c.open }));
  const other = available.filter((t) => !listed.has(t));
  if (other.length) out.splice(out.length - 1, 0, { id: "other", title: CATEGORY.other, types: other, presets: false, open: false });
  return out.filter((s) => s.types.length || s.presets);
}

/**
 * What the Elements pane offers: the sections for the pack's current (approved, not superseded) types, plus any
 * other type, superseded or draft, that an open figure already uses (`inUse`), so its parts stay findable (HF1.2).
 * The one place the palette's list is decided; `draft` lists the types the pack itself marks draft.
 */
export function paletteSections(pack, inUse = []) {
  const current = pack.types();
  const have = new Set(current);
  const extra = [...new Set(inUse)].filter((t) => !have.has(t) && pack.allTypes().includes(t));
  return sections([...current, ...extra]).map((s) => ({ ...s, draft: s.types.filter((t) => pack.statusOf(t) !== "approved") }));
}

/**
 * The Elements pane is an accordion (SE2): every section starts closed, and opening one closes the others.
 * `state` is the saved map of section id to open; returns the new map after `id` is opened or closed.
 */
export function toggled(state, id, open) {
  return open ? { [id]: true } : { ...(state ?? {}), [id]: false };
}

/** The one section that is open: the first whose saved state is open and which is still in the pane, else none. */
export function openSection(state, ids) {
  return ids.find((id) => state?.[id] === true) ?? null;
}

// BUG47: the name a palette tile shows. Gates by their short name, everything else by its traditional name.
const PART_NAMES = {
  and_gate: "AND", or_gate: "OR", not_gate: "NOT", buffer: "BUF", nand_gate: "NAND", nor_gate: "NOR", xor_gate: "XOR", xnor_gate: "XNOR",
  schmitt_inverter: "Schmitt Inverter", open_drain_buffer: "Open-Drain BUF", bus_transceiver: "Bus Transceiver",
  d_flipflop: "D Flip-Flop", d_flipflop_sr: "D Flip-Flop (S/R)", d_latch: "D Latch", jk_flipflop: "JK Flip-Flop", t_flipflop: "T Flip-Flop", sr_latch: "SR Latch",
  mux: "MUX", demux: "DEMUX", mux2: "MUX 2:1", decoder: "Decoder", decoder2to4: "Decoder 2:4", alu: "ALU", sram: "SRAM", rom: "ROM",
  adc: "ADC", dac: "DAC", cla_adder: "CLA Adder", npn_bjt: "NPN BJT", pnp_bjt: "PNP BJT", nmos: "NMOS", njfet: "N-JFET", pjfet: "P-JFET",
  opamp: "Op-Amp", opamp_supplies: "Op-Amp (supplies)", vdd: "VDD", ac_source: "AC Source", dc_motor: "DC Motor", spdt_switch: "SPDT Switch",
  terminal_open: "Open Terminal", fluorescent_tube: "Fluorescent Tube", fluorescent_tube_2pin: "Fluorescent Tube (2-pin)",
};
/** The display name of an element type: a listed name, else the id in Title Case ("half_adder" gives "Half Adder"). */
export const partName = (t) => PART_NAMES[t] ?? String(t).split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
