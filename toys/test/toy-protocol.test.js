// The numbers Conway sends to the instruments.
import { lifeBands, lifeNote } from "../../assets/js/toy-protocol.js";

Deno.test("Life bands count cells from left to right", () => {
  const bands = lifeBands([[1, 0, 1, 1], [0, 0, 1, 0]], 4);
  if (JSON.stringify(bands) !== JSON.stringify([1, 0, 0, 0, 2, 0, 1, 0])) throw new Error(`Unexpected bands: ${bands}`);
});

Deno.test("Life notes follow the busiest band and silence empty worlds", () => {
  if (lifeNote([0, 0, 3, 0, 0, 0, 0, 0]) !== 52) throw new Error("Wrong note");
  if (lifeNote([2, 2, 0, 0, 0, 0, 0, 0]) !== 48) throw new Error("Wrong tie break");
  if (lifeNote([0, 0, 0, 0, 0, 0, 0, 0]) !== null) throw new Error("Empty world must be silent");
  if (lifeNote([0, -1, 0, 0, 0, 0, 0, 0]) !== null) throw new Error("Invalid counts accepted");
});
