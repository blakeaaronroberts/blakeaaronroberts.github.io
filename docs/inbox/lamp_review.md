---
title: "Hamilton Industries 2420/21 <br>Engineering Review"
author: Blake Roberts
date: $\today$
---

# Hamilton Industries 2420/21

![Hamilton Industries 2420/21 Lamp](s-l1200.jpg){fig-align="center" width="33%"}

## Engineering Restoration and Verification Report

::: {#control align="center"}
| Document Control |                          |
|------------------|--------------------------|
| ID               | LAMP-001                 |
| Revision         | D                        |
| Date             | December 22, 2026        |
| Prepared by      | Blake Roberts, M.S., ECE |
:::

## Historical Background

The Hamilton Industries 2420/21 was built as an affordable, utilitarian drafting and office task lamp. Its 18.5 inch hood and 15-watt T8 Flourescent tube provided wide, low-heat illumination without the glare of an incandescent bulb. The lamp employs a conventional magnetic ballast and a mechanically integrated manual-preheat switch. Its electrical design requires no semiconductor devices or separate automatic starter.

The 2420/21 was manufactured in Japan, then imported and marketed by Hamilton Induistries. Headquartered at 1319 S. Michigan Avenue in Chicago, Illinois, Hamilton Industries operated as a consumer lighting manufacturer and importer during the 1950s through the 1970s, eventually operating as a subsidiary of U.S. Industries Co.

The manufacturer, model number, country of origin and electrical ratings were confirmed through inspection of the original factory markings. The exact production year remains undetermined, but is suspected to have been in the mid-to-late 1960's.

## Equipment Specifications

::: {#equipment_specifications align="center"}
| Parameter              | Specification                 |
|------------------------|-------------------------------|
| Manufacturer/brand     | Hamilton Industries           |
| Model                  | 2420/21                       |
| Country of manufacture | Japan                         |
| Estimated production   | Circa 1970                    |
| Rated supply voltage   | 118 VAC                       |
| Rated frequency        | 60 Hz                         |
| Rated lamp power       | 15 W                          |
| Lamp length            | 18 inches                     |
| Socket type            | G13 medium bi-pin             |
| Replacement tube       | F15T8/WW                      |
| Color temperature      | 3000 K                        |
| Ballast type           | Magnetic, laminated iron core |
| Starting mechanism     | Manual cathode preheat        |
:::

## Restoration Objectives

![Front view](iCloud%20Photos/iCloud%20Photos/IMG_3544.JPEG){size="33%" fig-align="center" width="33%"}

![Top view](iCloud%20Photos/iCloud%20Photos/IMG_3545.JPEG){size="33%" width="33%"}

![Hood view](iCloud%20Photos/iCloud%20Photos/IMG_3546.JPEG){size="33%" width="33%"}

## Restoration Process

### Mechanical and Cosmetic Restoration

- Disassembly and inspection of the lamp assembly.
- Cleaning of painted and metallic surfaces. [^1]
- Polishing and protective waxing of exterior finishes.[^2]
- Restoration of the base foot assemblies.[^3]
- Preservation of original hardware and decorative features.
- Reassembly of the original housing.

[^1]: Minor cosmetic imperfections remain consistent with the age of the equipment.

[^2]: Chrome finish on lamp base shows minor scratching after restoration. Further polishing was not performed, as a risk to stripping the chrome entirely was identified.

[^3]: Feet were removed, cleaned, polished, and reattached with 3M automotive adhesive.

### Electrical Restoration

- Inspection of internal wiring and connections.[^4]
- Identification and characterization of the original magnetic ballast.
- Characterization of the four-wire combination switch.
- Reconstruction and verification of the electrical schematic.
- Completion of electrical safety checks.[^5]
- Installation of a compatible 15 W fluorescent tube.[^6]
- Successful functional testing.

[^4]: All internal wiring and housings were found to be in surprisingly good condition.

[^5]: Upon completion of safety checks, it was determined that the original ballast, switch, and lamp sockets were all fit for service and could be retained.

[^6]: Despite OHB 2531 banning the sale of fluorescent tubes in Oregon, the reviewing engineer determined an LED replacement to be outside the intent of the restoration and was able to acquire an authentic replacement.

## Schematic Capture

![Top view](iCloud%20Photos%20(1)/iCloud%20Photos/IMG_3556.JPEG){fig-align="center" width="33%"}

![Top view](iCloud%20Photos%20(1)/iCloud%20Photos/IMG_3558.JPEG){fig-align="center" width="33%"}

::: {#schematic_info align="center"}
|                     |                                 |
|---------------------|---------------------------------|
| **Drawing number:** | LAMP-001-SCH                    |
| **Revision:**       | D                               |
| **Description:**    | Manual preheat fluorescent lamp |

![LAMP-001-SCH](figure_schematic.png)
:::

S1A and S1B are mechanically linked contacts within the original combination push-button switch S1. The cathode filaments are represented as resistors; the dotted line represents the discharge path. AC1 and AC2 designate the two supply conductors without asserting plug polarity.

### Component Identification

::: {#component_identification align="center"}
| Reference | Description                    |
|-----------|--------------------------------|
| L1        | Original magnetic ballast      |
| S1A       | Maintained power contact, B–C  |
| S1B       | Momentary preheat contact, A–D |
| FL1       | F15T8/WW fluorescent tube      |
| J1        | Left G13 lamp socket           |
| J2        | Right G13 lamp socket          |
:::

## Theory of Operation

### Off State

Both switch contacts are open, interrupting the operating and preheating current paths.

### Preheat State

Depressing and holding the push-button closes both S1A and S1B. Current flows through the magnetic ballast and both fluorescent tube cathode filaments in series, heating the cathodes and facilitating thermionic emission.

### Ignition

Releasing the push-button opens S1B while S1A remains closed. The interruption of preheating current produces an inductive voltage transient across the ballast, facilitating breakdown of the gas within the fluorescent tube and initiating the discharge.

### Steady-State Operation

Following ignition, the magnetic ballast limits the discharge current through the fluorescent tube. The ballast is necessary because the established gas discharge exhibits negative differential resistance.

### Shutdown

Subsequent actuation of the push-button opens the maintained power contact, interrupting the operating current and extinguishing the lamp.

## Electrical Characterization

![S1 terminal connections](iCloud%20Photos%20(1)/iCloud%20Photos/IMG_3561.JPEG){caption="S1 Terminal Connections" fig-align="center" width="33%"}

![S1 continuity measurement](iCloud Photos (1)/iCloud Photos/IMG_3565.JPEG){alt="S1 continuity measurement" fig-align="center" width="33%"}

### Switch Continuity Measurements

::: {#switch_continuity_measurements align="center"}
| Terminal Pair | Off  | Held   | On     |
|---------------|------|--------|--------|
| A–B           | Open | Open   | Open   |
| A–C           | Open | Open   | Open   |
| A–D           | Open | Closed | Open   |
| B–C           | Open | Closed | Closed |
| B–D           | Open | Open   | Open   |
| C–D           | Open | Open   | Open   |
:::

The measured contact states confirm the expected operation of a mechanically integrated maintained power switch and momentary preheat switch.

## Ballast Characterization

::: {#balast_characterization align="center"}
| Parameter              | Result   |
|------------------------|----------|
| DC winding resistance  | 140 Ω    |
| Winding continuity     | Verified |
| Circuit connectivity   | Verified |
| Functional performance | Passed   |
:::

The measured winding resistance and successful operational testing support retention of the original magnetic ballast.

## Verification

::: {#verification align="center"}
| Verification Process              | Disposition |
|-----------------------------------|-------------|
| Manufacturer identification       | Verified    |
| Factory electrical specifications | Verified    |
| Circuit topology                  | Verified    |
| Switch functionality              | Passed      |
| Ballast winding continuity        | Passed      |
| Electrical safety checks          | Passed      |
| Replacement tube compatibility    | Passed      |
| Lamp ignition                     | Passed      |
| Functional operation              | Passed      |
| Mechanical reassembly             | Complete    |
| Cosmetic restoration              | Complete    |
:::

Electrical safety checks were completed by the responsible engineer. Individual numerical safety-test readings were not retained in this report.

**Final disposition: Restoration complete. Functional operation verified.**

## User Operating Instructions

### Turning the Lamp On

1.  Press and hold the ivory push-button for one to two seconds.
2.  Release the button completely.
3.  The fluorescent tube should illuminate.

### Turning the Lamp Off

Briefly press and release the push-button.

### If the Lamp Does Not Illuminate

Switch the lamp off and repeat the starting procedure after a brief interval. Allow slightly longer for cathode preheating if necessary. Avoid prolonged button holds or repeated unsuccessful starting attempts.

### Maintenance

- Unplug the lamp before replacing the fluorescent tube.
- Use an 18-inch, 15 W compatible fluorescent tube.
- Clean exterior surfaces with a soft cloth.
- Avoid abrasive cleaners on the original decorative finishes.
- Discontinue operation if abnormal heating, excessive buzzing, persistent flickering or unusual odors occur.

## 10. Engineering Certification

I have reviewed and verified the electrical circuit, component functionality, restoration workmanship and operational performance of the Hamilton Industries Model 2420/21 fluorescent desk lamp.

The restoration has been completed with the objective of preserving the original design and historical character of the equipment.

Based on the inspections and testing performed, the lamp has been accepted for its intended household use.

**Reviewed and verified by:**\
Blake Roberts, M.S., Electrical and Computer Engineering

**Signature:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

**Date:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

## 11. Revision History

::: {#revision_history align="center"}
| Revision | Description |
|------------------------------------|------------------------------------|
| A | Initial engineering assessment and circuit reconstruction |
| B | Manufacturer identification and factory specification verification |
| C | Updated engineering review and verification sign-off |
| D | Completed restoration, successful functional testing and operating instructions |
:::

------------------------------------------------------------------------

*Hamilton Industries 2420/21 — Circa 1960's*

*Restored December 2026.*