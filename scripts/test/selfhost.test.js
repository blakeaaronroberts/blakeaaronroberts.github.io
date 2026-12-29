// F26: WaveDrom and DigitalJS are served by this site, byte-exact, with their licences.
//   quarto run scripts/test/selfhost.test.js
const root = new URL("../../", import.meta.url);
const read = (p) => Deno.readTextFileSync(new URL(p, root));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const sha = async (p) => "sha384-" + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-384", Deno.readFileSync(new URL(p, root))))));
const W = "assets/vendor/wavedrom-3.7.0/", D = "assets/vendor/digitaljs-0.14.2/";
const pins = {
  [W + "skins/default.js"]: "sha384-qAj0s10USXrmh9F5d2oG61vkBCv24oWm4OKjXnNKUbcMAahaHAjNP0VTVvRtIHOJ",
  [W + "wavedrom.min.js"]: "sha384-4FWqn3MyNfzMd3PLY3zgon6pM12OVvxsgcR7fYerB2CM7AjE2Kv2mUzKO2nZPyq8",
  [D + "main.js"]: "sha384-yP4N/2myy7tG4oz3DkNwxLnuoZKRbBGleCp+WpM6Y0qn6DVuSFwM3GKV6pxwfMFx",
};
for (const [p, h] of Object.entries(pins)) ok(await sha(p).catch(() => "") === h, `${p} is the pinned file`);
for (const p of [W + "LICENSE", D + "LICENSE", D + "main.js.LICENSE.txt"]) ok((() => { try { return read(p).length > 0; } catch { return false; } })(), `${p} present`);
for (const inc of ["_includes/wavedrom.html", "_includes/digitaljs.html"]) {
  const srcs = [...read(inc).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  ok(srcs.length > 0 && srcs.every((s) => s.startsWith("/assets/")), `${inc} loads only this site's scripts`);
  for (const s of srcs) ok((() => { try { return Deno.statSync(new URL("." + s, root)).isFile; } catch { return false; } })(), `${s} exists`);
}
ok(!/cdnjs|unpkg/.test(read("scripts/third-party.json").split('"scripts"')[1]), "no WaveDrom or DigitalJS CDN pin left");
if (fails) Deno.exit(1);
