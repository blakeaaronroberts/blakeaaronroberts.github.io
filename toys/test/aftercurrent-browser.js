// Run after rendering: quarto run toys/test/aftercurrent-browser.js [output-directory]
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";
const server = serve("_site", 4197);
const check = (ok, label) => {
  if (!ok) throw Error(label);
  console.log("PASS", label);
};
try {
  for (
    let [width, height, scheme] of [[1280, 800, "light"], [375, 812, "dark"]]
  ) {
    let page = await launch({
      width,
      height,
      scheme,
      port: 9377,
      motion: "no-preference",
    });
    try {
      let url = "http://127.0.0.1:4197/toys/aftercurrent.html";
      await page.goto(url + (width < 500 ? "?backend=cpu&embed=1" : ""));
      let ev = page.eval.bind(page);
      await page.waitFor(
        "document.querySelector('#status')?.textContent.includes('²')",
        12000,
      );
      let click = async (id) =>
        await ev("document.getElementById('" + id + "').click()");
      await new Promise((r) => setTimeout(r, 1500));
      console.log(
        await ev(
          "[document.body.className,document.querySelector('#status').textContent,document.querySelector('#notice').textContent,document.querySelector('#panel').scrollWidth,document.querySelector('#panel').clientWidth]",
        ),
      );
      console.log(
        await ev(
          `[getComputedStyle(document.querySelector('#run')).display,Array.from(document.styleSheets).filter(s=>s.href?.includes('shared')).map(s=>s.href),document.querySelector('#run').className]`,
        ),
      );
      console.log(
        await ev(
          `[getComputedStyle(document.querySelector('#run')).border,getComputedStyle(document.querySelector('#run')).height,getComputedStyle(document.querySelector('.fe-toolbar')).display,document.querySelector('#run').outerHTML]`,
        ),
      );
      if (Deno.args[0]) await page.shot(Deno.args[0] + "/ac" + width + ".png");
      check(
        await ev(
          "document.querySelector('meta[name=robots]')?.content.includes('noindex')&&document.querySelector('#field').width>100",
        ),
        "canvas and noindex",
      );
      if (width > 500) {
        let delta = await ev(`(async()=>{
 const {createGPU}=await import('/assets/js/aftercurrent-gpu.js');
 const {make,step}=await import('/assets/js/aftercurrent-model.js');
 let a=make(3,64),b=make(3,64);
 if(!new OffscreenCanvas(1,1).getContext('webgl2')?.getExtension('EXT_color_buffer_float'))return null;
 let gpu=createGPU(64);gpu.upload(b);
 for(let i=0;i<12;i++){step(a,.025);gpu.step(b,.025)}
 gpu.read(b);gpu.close();return Math.max(...a.z.map((x,i)=>Math.abs(x-b.z[i])))
 })()`);
        console.log("WebGL max error", delta);
        if (delta !== null) check(delta < .00005, "GPU matches CPU");
      }
      await click("run");
      await click("hidePanel");
      check(await ev("document.querySelector('#panel').hidden"), "collapse");
      await click("showPanel");
      await click("info");
      console.log(
        "math",
        await ev("document.querySelectorAll('#guide mjx-container').length"),
      );
      check(await ev("document.querySelector('#guide').open"), "Info");
      await ev("document.querySelector('#guide').close()");
      await page.send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: 100,
        y: 120,
      });
      await click("fork");
      await page.waitFor("!document.querySelector('#compare').hidden");
      await page.waitFor(
        "document.querySelector('#rms').textContent.includes('0.000000')",
      );
      await ev(
        "document.querySelector('#tool').value='Impulse';document.querySelector('#field').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))",
      );
      await page.waitFor(
        "!document.querySelector('#rms').textContent.includes('0.000000')",
      );
      await click("step");
      await click("files");
      await click("save");
      await page.waitFor(
        "document.querySelector('#fileStatus').textContent==='Saved'",
      );
      await click("restore");
      await page.waitFor("!document.querySelector('#storage').open");
      await click("keepA");
      await page.waitFor("!document.querySelector('#fork').disabled");
      for (let i = 0; i < 5; i++) {
        await click("experiments");
        await ev(
          "document.querySelector('#choices').children[" + i + "].click()",
        );
        await click("step");
        await new Promise((r) => setTimeout(r, 250));
      }
      await ev(
        "document.querySelector('#modes').value='Crystal';document.querySelector('#modes').dispatchEvent(new Event('change'));document.querySelector('#tabs').children[1].click()",
      );
      await new Promise((r) => setTimeout(r, 500));
      check(
        await ev(
          "document.querySelector('#legend').textContent.includes('FFT')&&document.querySelector('#values').textContent.includes('defects')",
        ),
        "Crystal and instruments",
      );
      await click("reset");
      await new Promise((r) => setTimeout(r, 200));
      await ev("document.querySelector('#tool').value='Inspect'");
      let pt = await ev(
        "(()=>{let r=document.querySelector('#field').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()",
      );
      if (width > 500) {
        for (let type of ["mousePressed", "mouseReleased"]) {
          await page.send("Input.dispatchMouseEvent", {
            type,
            ...pt,
            button: "left",
            clickCount: 1,
          });
        }
      } else {
        await page.send("Emulation.setTouchEmulationEnabled", {
          enabled: true,
        });
        await page.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [pt],
        });
        await page.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      }
      await page.waitFor(
        "document.querySelector('#inspect').textContent.includes('x')",
      );
      await ev("document.querySelector('#tabs').children[3].click()");
      await click("audio");
      await page.waitFor(
        "document.querySelector('#audio').textContent==='Disable sound'||!document.querySelector('#notice').hidden",
        3000,
      );
      console.log(
        "audio",
        await ev("document.querySelector('#audio').textContent"),
      );
      await click("audio");
      if (width > 500) {
        await ev(
          "document.querySelector('.quarto-color-scheme-toggle').click()",
        );
        await page.waitFor("document.body.classList.contains('quarto-dark')");
      }
      check(!page.errors.length, page.errors.join("; ") || "No browser errors");
    } catch (e) {
      console.log(
        page.errors,
        await page.eval("document.querySelector('#notice')?.textContent"),
        await page.eval("document.body.innerText.slice(0,400)"),
      );
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await server.shutdown();
}
