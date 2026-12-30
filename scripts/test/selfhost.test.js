// F26, F26m: WaveDrom, DigitalJS and MathJax are served by this site, byte-exact, with their licences.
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

// MathJax fetches its font files and speech rules itself, without integrity hashes, so the whole folder is pinned here:
// one SHA-256 over "path sha256" lines, sorted. To update, check the npm packages' integrity, then paste the digest printed.
const M = "assets/vendor/mathjax@4.1.3/", hex = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const under = (dir) => [...Deno.readDirSync(new URL(dir, root))].flatMap((e) => (e.isDirectory ? under(`${dir}${e.name}/`) : [dir + e.name]));
const files = under(M).sort(), lines = [];
for (const f of files) lines.push(`${f.slice(M.length)} ${await hex(Deno.readFileSync(new URL(f, root)))}`);
const digest = await hex(new TextEncoder().encode(lines.join("\n")));
ok(files.length === 139 && digest === "0a53802cab080cc8bd5f03fed5e9e4d8ae90f5308c8e2a7eeac9fa2bd2649171", `${M} is the pinned copy (${files.length} files, ${digest})`);
for (const f of ["LICENSE", "STIXTwo-OFL.txt"]) ok(files.includes(M + f), `${M}${f} present`);
const { scripts } = JSON.parse(read("scripts/third-party.json"));
ok(Object.keys(scripts).length > 0 && Object.keys(scripts).every((s) => s.startsWith("/assets/")), "every pinned script is this site's own");
for (const [s, h] of Object.entries(scripts)) ok(await sha("." + s) === h, `${s} matches its integrity hash`);
if (fails) Deno.exit(1);
