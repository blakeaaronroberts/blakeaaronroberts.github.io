# Interface Information

This section lists some types of interfaces and their typical properties. “Common” properties are often essential for blocks sharing the interface work together, and should generally be included. For example, minimum and maximum voltage (Vmin and Vmax) should be specified for DC power interfaces so that blocks receiving power can be designed for a finite range of input voltages. “Possible” properties may or may not be important, and the decision to include or not include these properties will depend on the specific needs of the system. As a general rule, interfaces should only contain important properties.

Interfaces should contain all important properties for blocks sharing those interfaces. A property is important to an interface if blocks sharing the interface cannot be designed or function without it. Interfaces should not contain extraneous properties.

Make sure to clearly label your interfaces. Interface names are important because they describe where an interface comes from and where it is going. Example interface from a power distribution block to a distance sensor block of type DC power: pwr_dist_dcpwr

Naming convention: from_to_type

## Interface Types

- DC Power (dcpwr): A DC power interface would be an input or an output from a block intended to supply operating power to another block.
  - Common properties:
    - Vmin: The minimum voltage that may be applied to the interface.
    - Vmax: The maximum voltage that may be applied to the interface.
    - Inominal: The expected and/or typical current supplied through the interface.
    - Ipeak: The maximum current that may be supplied through the interface.
    - Other possible properties: Start-up time, frequency range of noise, specific charging profile.

- AC Power (acpwr): An AC power interface, usually 120VAC US wall power.
  - Common properties: Vnominal, Inominal, and Ipeak.
  - Other possible properties: Power Factor, Frequency (hard to test).

- User Input (usrin): This is an interface that represents the user. It often describes the type of actions the user can take at a variety of abstraction levels. Everything from 'Select File Save' to 'Rotate input knob from 0 to 270 degrees.'
  - Some possible properties: 4 Directional Arrow Buttons, Unlimited Rotation, Actions: Start / Stop / Save / Load

- User Output (usrout): This interface type describes outputs to the user. Outputs could include sound, light, vibration, or higher level data like 'Confirmation of Operation'.
  - Some possible properties: Minimum of 10 lumens, Numbers between 0 and 99, Vibration noticeable by 9 out of 10 users

- Wired Communications (comm): This type of interface is for communication protocols and methodologies. Examples of useful information here might include specific protocol names, data and baud rates, protocol specific settings, signaling voltage levels, and examples of the communication to be performed like '0x0A - Start Logging'.
    - Some possible properties: Protocol, Logic Level (Voltage), Datarate

- Wireless Communications (rf): This type of interface is for communication protocols and methodologies for wireless communication. Examples of useful information here might include specific protocol names, data and baud rates, protocol specific settings, range of operation, dBm values, and examples of the communication to be performed like '0x0A - Start Logging'.
    - Some possible properties: Protocol, Expected Operating Range, Datarate

- Analog Signal (asig): An analog signal. Something like a varying current or voltage that has 'a meaning.' Outputs of amplifiers and analog sensors are examples.
    - Some possible properties: Peak to peak, Vrange, Frequency

- Digital Signal (dsig): A digital signal. The 'information' in the signal is only yes/no. Examples might be switch outputs or other simple off-on signals.
    - Some possible properties: Logic-level, Active high/low, max frequency, duty cycle

- Static Mechanical Connection (mech): These type of interfaces describe non-moving connections. Things like mounting screws would be examples here.
  - Some possible properties: Screw type, number/strength of fasteners, max dimensions

- Dynamic Mechanical Connection (mech): This is an interface with mechanical motion. Examples could be rotating shafts or linear motion.
    - Some possible properties: Torque, RPM, distance of travel

- Software Download (code): This interface describes code that is downloaded to a hardware element. It might describe what the code does to the hardware or the size of the code.
    - Some possible properties: Programming interface, program size, what is configured

- Environmental Input (envin): Interfaces that describe physical forces and conditions applied to the system/block. Things like temperature, impact, water, etc…
    - Some possible properties: Max/min force, water resistance, static force, max system dimensions

- Environmental Output (envout): Forces the block/system output to the environment. Heat, magnetic waves, light…
    - Some possible properties: max system dimensions, safety (no sharp edges), radiant heat

- Data (code): This interface describes general information moving between code elements. Examples might include functions, methods, and data types.
    - Some possible properties: Datarate, expected input arguments or results, example messages, expected variables and values

- Other (other): Use this for any interface type that does not fit well into other categories.

### Common Interface Examples
To help you get started, here are some example property lists for a few common interfaces. These properties could be different for your group even if you have the same interface as listed because the specific needs of your project may be different.

#### USB Power (dcpwr): from_to_dcpwr
Vmax: 5.25V
Vmin: 4.4V
Ipeak: 500mA
Inominal: 100mA

#### AC Wall Power (acpwr): from_to_acpwr
Vnominal: 120VAC
Other: NEMA 5-15R
Ipeak: 15A
Inominal: 500mA

#### UART Style Communications (dsig): from_to_dsig
Protocol: UART 8N1
Datarate: 9600 baud
Logic-Level: +-12V (RS232)
Data: Response to each packet expected. 0x01 for success, 0x02 for resend
