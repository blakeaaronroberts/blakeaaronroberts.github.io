// The Elements pane's sections (F16). One data file: a new element needs no code, only a line here.
// An element type that no section lists falls into "Other", so nothing is ever hidden.
// `presets: true` marks the section that holds the block presets.

export const CATEGORIES = [
  { id: "logic", title: "Logic gates", types: ["and_gate", "or_gate", "not_gate", "buffer", "nand_gate", "nor_gate", "xor_gate", "xnor_gate", "schmitt_inverter", "open_drain_buffer", "bus_transceiver"] },
  { id: "sequential", title: "Sequential", types: ["d_flipflop", "d_flipflop_sr", "d_latch", "jk_flipflop", "t_flipflop", "sr_latch", "register", "shift_register", "counter", "register_file", "sram", "rom"] },
  { id: "arithmetic", title: "Arithmetic and selection", types: ["half_adder", "full_adder", "adder", "adder_chevron", "cla_adder", "prefix_adder", "alu", "comparator", "mux", "demux", "decoder", "encoder", "mux2", "decoder2to4"] },
  { id: "converters", title: "Data converters", types: ["adc", "dac"] },
  { id: "passive", title: "Passive and semiconductor", types: ["resistor", "variable_resistor", "potentiometer", "capacitor", "electrolytic_capacitor", "variable_capacitor", "inductor", "coupled_inductors", "transformer", "transformer_center_tap", "diode", "zener_diode", "schottky_diode", "varactor", "photodiode", "npn_bjt", "pnp_bjt", "nmos", "njfet", "pjfet", "opamp", "opamp_supplies", "switch", "spdt_switch", "push_button", "relay", "fuse"] },
  { id: "sources", title: "Sources, ground and meters", types: ["voltage_source", "current_source", "dep_voltage_source", "dep_current_source", "ac_source", "battery", "ground", "vdd", "ammeter", "voltmeter", "test_point", "dc_motor"] },
  { id: "blocks", title: "Blocks", presets: true },
];

/**
 * The sections to show: [{ id, title, types, presets, open }], empty sections dropped, with the
 * unlisted types gathered under "Other". `available` is the pack's type list (drafts included or not).
 */
export function sections(available, categories = CATEGORIES) {
  const have = new Set(available), listed = new Set(categories.flatMap((c) => c.types ?? []));
  const out = categories.map((c) => ({ id: c.id, title: c.title, types: (c.types ?? []).filter((t) => have.has(t)), presets: !!c.presets, open: !!c.open }));
  const other = available.filter((t) => !listed.has(t));
  if (other.length) out.splice(out.length - 1, 0, { id: "other", title: "Other", types: other, presets: false, open: false });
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
