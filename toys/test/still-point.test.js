// Still Point's wave field.
import { clearField, createField, disturb, sampleField, stepField } from "../../assets/js/toys/still-point/still-point-field.js";

Deno.test("disturbances propagate through the field and fade", () => {
  const field = createField(32, 24);
  disturb(field, 0.5, 0.5);
  const initial = field.height.slice();
  for (let i = 0; i < 30; i++) stepField(field);
  if (!field.height.some((value, i) => initial[i] === 0 && Math.abs(value) > 0.001)) throw new Error("Wave did not propagate");
  let activity = 0;
  for (let i = 0; i < 1500; i++) activity = stepField(field);
  if (activity > 0.001) throw new Error(`Wave did not fade: ${activity}`);
});

Deno.test("clearing removes displacement and velocity", () => {
  const field = createField(32, 24);
  disturb(field, 0, 1);
  stepField(field);
  clearField(field);
  if (stepField(field) !== 0 || field.height.some(value => value !== 0)) throw new Error("Field did not clear");
});

Deno.test("a disturbance reaches distant parts of the chamber before fading", () => {
  const field = createField(96, 64);
  disturb(field, 0.2, 0.5);
  let farPeak = 0;
  for (let i = 0; i < 180; i++) {
    stepField(field);
    farPeak = Math.max(farPeak, Math.abs(sampleField(field, 0.8, 0.5)));
  }
  if (farPeak < 0.005) throw new Error(`Distant wave is too weak: ${farPeak}`);
});
