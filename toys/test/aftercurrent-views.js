// Compare the four illustrative views without advancing the lattice.
// quarto run toys/test/aftercurrent-views.js [.quarto]
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";
const server = serve("_site", 4199);
try {
  for (const cpu of [false, true]) {
    let p = await launch({
      width: cpu ? 375 : 1280,
      height: cpu ? 812 : 800,
      port: 9372,
      scheme: cpu ? "dark" : "light",
      motion: "no-preference",
    });
    try {
      const ev = p.eval.bind(p);
      await p.goto(
        "http://127.0.0.1:4199/toys/aftercurrent.html" +
          (cpu ? "?backend=cpu" : ""),
      );
      await p.waitFor(
        "document.querySelector('#status').textContent.includes('²')",
      );
      await new Promise((r) => setTimeout(r, 1800));
      console.log(await ev("document.querySelector('#status').textContent"));
      await ev("document.querySelector('#run').click()");
      await new Promise((r) => setTimeout(r, 400));
      const time = await ev("document.querySelector('#status').textContent");
      await ev(
        `window.sheet=document.createElement('canvas');sheet.width=sheet.height=960`,
      );
      for (let i = 0; i < 4; i++) {
        let mode = await ev(
          `(()=>{const e=document.querySelector('#modes');e.selectedIndex=${i};e.dispatchEvent(new Event('change'));return e.value})()`,
        );
        await p.waitFor(
          "document.querySelector('#legend').textContent.includes(" +
            JSON.stringify(mode) + ")",
        );
        await new Promise((r) => setTimeout(r, 200));
        if (
          time !== await ev("document.querySelector('#status').textContent")
        ) throw Error("time changed while paused");
        console.log(
          mode,
          await ev(`(()=>{
 let c=sheet.getContext('2d'),x=${i % 2 * 480},y=${Math.floor(i / 2) * 480};
 c.drawImage(document.querySelector('#field'),x,y,480,480);
 let a=c.getImageData(x,y,480,480).data;
 let m=0,lit=0;
 for(let i=0;i<a.length;i+=4){let v=Math.max(a[i],a[i+1],a[i+2]);m+=v;if(v>160)lit++}
 if(!lit||m/230400<6)throw Error('blank view');
 return [Math.round(m/230400),lit];
 })()`),
        );
      }
      if (Deno.args[0]) {
        let png = await ev("sheet.toDataURL().split(',')[1]");
        await Deno.writeFile(
          Deno.args[0] + "/views-" + (cpu ? "cpu" : "gl") + ".png",
          Uint8Array.from(atob(png), (c) => c.charCodeAt(0)),
        );
      }
      if (p.errors.length) throw Error(p.errors.join("; "));
    } catch (e) {
      console.log(
        p.errors,
        await p.eval("document.querySelector('#notice')?.textContent"),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await server.shutdown();
}
