// Aftercurrent's sound: one tone per probe, its pitch following the probe's phase velocity. Browser only. Nothing plays
// until the button is pressed; a compressor limits the output.
import { S } from "./toys/aftercurrent/strings.js";
/** Wire the sound button. `$` finds an element by id. Returns update(samples, active, settings), called once per frame. */
export function audio($, warn) {
  let ctx, channels = [], enabled = false;
  $("audio").onclick = async () => {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        let stereo = ctx.createChannelMerger(2),
          limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -9;
        limit.ratio.value = 18;
        stereo.connect(limit).connect(ctx.destination);
        channels = [0, 1].map((i) => {
          let tone = ctx.createOscillator(), gain = ctx.createGain();
          gain.gain.value = 0;
          tone.connect(gain);
          gain.connect(stereo, 0, i);
          tone.start();
          return { tone, gain };
        });
      }
      enabled = !enabled;
      if (enabled) await ctx.resume();
      else await ctx.suspend();
      $("audio").textContent = enabled ? S.button.disableSound : S.button.enableSound;
    } catch (e) {
      enabled = false;
      warn(e.message);
    }
  };
  // The page may come back from the back/forward cache: forget the closed context so the button builds a new one.
  window.addEventListener("pagehide", () => {
    ctx?.close();
    ctx = null;
    channels = [];
    enabled = false;
    $("audio").textContent = S.button.enableSound;
  });
  return (samples, active, settings) => {
    let hz =
      samples?.map((v) => Math.abs(v.w) * settings.rate / (2 * Math.PI)) || [];
    $("tones").textContent = hz.map((v, i) =>
      "AB"[i] + " " + (Number.isFinite(v) ? v.toFixed(1) : "—") + " Hz"
    ).join(" · ");
    if (!ctx || !enabled) return;
    channels.forEach(({ tone, gain }, i) => {
      let f = hz[i],
        on = active && f >= 20 && f < Math.min(18000, ctx.sampleRate * .45) &&
          ["Stereo", "AB"[i]].includes($("monitor").value);
      if (on) tone.frequency.setTargetAtTime(f, ctx.currentTime, .018);
      gain.gain.setTargetAtTime(
        on ? Math.min(1, samples[i].r) * settings.gain : 0,
        ctx.currentTime,
        .012,
      );
    });
  };
}
