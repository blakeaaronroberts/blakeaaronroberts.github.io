// The interface types, from Blake's document (docs/inbox/interfaces.md), as data. Names, descriptions and property wording are his.
// Each type: { code, name, description, common: [{ name, description }], possible: [{ name, description }] }.
// Codes changed from the document (proposed by the Steward, Blake to confirm): static mechanical `smech`, dynamic mechanical
// `dmech`, software download `sw` (the document gives `mech` and `code` twice), data `data`.
const p = (name, description = "") => ({ name, description });
const type = (code, name, description, common, possible) => ({ code, name, description, common, possible });

/** Interface types: { code, name, description, common, possible }, the last two lists of { name, description }. */
export const TYPES = Object.freeze([
  type("dcpwr", "DC Power", "A DC power interface would be an input or an output from a block intended to supply operating power to another block.",
    [p("Vmin", "The minimum voltage that may be applied to the interface."), p("Vmax", "The maximum voltage that may be applied to the interface."),
      p("Inominal", "The expected and/or typical current supplied through the interface."), p("Ipeak", "The maximum current that may be supplied through the interface.")],
    [p("Start-up time"), p("frequency range of noise"), p("specific charging profile")]),
  type("acpwr", "AC Power", "An AC power interface, usually 120VAC US wall power.",
    [p("Vnominal"), p("Inominal"), p("Ipeak")], [p("Power Factor"), p("Frequency (hard to test)")]),
  type("usrin", "User Input", "This is an interface that represents the user. It often describes the type of actions the user can take at a variety of abstraction levels. Everything from 'Select File Save' to 'Rotate input knob from 0 to 270 degrees.'",
    [], [p("4 Directional Arrow Buttons"), p("Unlimited Rotation"), p("Actions: Start / Stop / Save / Load")]),
  type("usrout", "User Output", "This interface type describes outputs to the user. Outputs could include sound, light, vibration, or higher level data like 'Confirmation of Operation'.",
    [], [p("Minimum of 10 lumens"), p("Numbers between 0 and 99"), p("Vibration noticeable by 9 out of 10 users")]),
  type("comm", "Wired Communications", "This type of interface is for communication protocols and methodologies. Examples of useful information here might include specific protocol names, data and baud rates, protocol specific settings, signaling voltage levels, and examples of the communication to be performed like '0x0A - Start Logging'.",
    [], [p("Protocol"), p("Logic Level (Voltage)"), p("Datarate")]),
  type("rf", "Wireless Communications", "This type of interface is for communication protocols and methodologies for wireless communication. Examples of useful information here might include specific protocol names, data and baud rates, protocol specific settings, range of operation, dBm values, and examples of the communication to be performed like '0x0A - Start Logging'.",
    [], [p("Protocol"), p("Expected Operating Range"), p("Datarate")]),
  type("asig", "Analog Signal", "An analog signal. Something like a varying current or voltage that has 'a meaning.' Outputs of amplifiers and analog sensors are examples.",
    [], [p("Peak to peak"), p("Vrange"), p("Frequency")]),
  type("dsig", "Digital Signal", "A digital signal. The 'information' in the signal is only yes/no. Examples might be switch outputs or other simple off-on signals.",
    [], [p("Logic-level"), p("Active high/low"), p("max frequency"), p("duty cycle")]),
  type("smech", "Static Mechanical Connection", "These type of interfaces describe non-moving connections. Things like mounting screws would be examples here.",
    [], [p("Screw type"), p("number/strength of fasteners"), p("max dimensions")]),
  type("dmech", "Dynamic Mechanical Connection", "This is an interface with mechanical motion. Examples could be rotating shafts or linear motion.",
    [], [p("Torque"), p("RPM"), p("distance of travel")]),
  type("sw", "Software Download", "This interface describes code that is downloaded to a hardware element. It might describe what the code does to the hardware or the size of the code.",
    [], [p("Programming interface"), p("program size"), p("what is configured")]),
  type("envin", "Environmental Input", "Interfaces that describe physical forces and conditions applied to the system/block. Things like temperature, impact, water, etc…",
    [], [p("Max/min force"), p("water resistance"), p("static force"), p("max system dimensions")]),
  type("envout", "Environmental Output", "Forces the block/system output to the environment. Heat, magnetic waves, light…",
    [], [p("max system dimensions"), p("safety (no sharp edges)"), p("radiant heat")]),
  type("data", "Data", "This interface describes general information moving between code elements. Examples might include functions, methods, and data types.",
    [], [p("Datarate"), p("expected input arguments or results"), p("example messages"), p("expected variables and values")]),
  type("other", "Other", "Use this for any interface type that does not fit well into other categories.", [], []),
]);

/** The three example lists in the document. The UART list is filed under `comm` (the document labels it `dsig`, which is a mistake). */
export const PRESETS = Object.freeze([
  { id: "usb", name: "USB Power", type: "dcpwr", values: { Vmax: "5.25V", Vmin: "4.4V", Ipeak: "500mA", Inominal: "100mA" } },
  { id: "acwall", name: "AC Wall Power", type: "acpwr", values: { Vnominal: "120VAC", Other: "NEMA 5-15R", Ipeak: "15A", Inominal: "500mA" } },
  { id: "uart", name: "UART Style Communications", type: "comm", values: { Protocol: "UART 8N1", Datarate: "9600 baud", "Logic-Level": "+-12V (RS232)", Data: "Response to each packet expected. 0x01 for success, 0x02 for resend" } },
]);

/** The type with this code, or null. */
export const typeInfo = (code) => TYPES.find((t) => t.code === code) ?? null;
/** The example list with this id, or null. */
export const preset = (id) => PRESETS.find((x) => x.id === id) ?? null;
