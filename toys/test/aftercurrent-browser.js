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
      await page.goto(url + (width < 500 ? "?backend=cpu" : ""));
      let ev = page.eval.bind(page);
      await page.waitFor(
        "document.querySelector('#status')?.textContent.includes('²')",
        12000,
      );
      let click = async (id) =>
        await ev("document.getElementById('" + id + "').click()");
      await new Promise((r) => setTimeout(r, 1500));
      console.log(await ev("document.querySelector('#status').textContent"));
      check(
        await ev(`(()=>{
        const b=document.querySelector('#field').getBoundingClientRect();
        const top=document.querySelector('#quarto-header').getBoundingClientRect().bottom;
        return Math.abs(b.top-top)<2 && Math.abs(b.bottom-innerHeight)<2 && b.width===innerWidth
      })()`),
        "field fills viewport below navbar",
      );
      check(
        await ev(`(async()=>{
        const doc=new DOMParser().parseFromString(await(await fetch('/home.html')).text(),'text/html');
        return Array.from(doc.querySelectorAll('.navbar .dropdown')).some(el=>el.querySelector('.dropdown-toggle')?.textContent.trim()==='Toys'&&el.querySelector('a[href$="toys/aftercurrent.html"]'))
      })()`),
        "Toys menu on Home",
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
 const {illustrate}=await import('/assets/js/aftercurrent-art.js');
 const {artModes}=await import('/assets/js/aftercurrent-model.js');
 const {palette,paletteCss}=await import('/assets/js/aftercurrent-display.js');
 const shade=gpu.shade;
 gpu.shade=(...args)=>{if(!shade(...args))throw Error("GPU shading unavailable");return true};
 const ctx=new OffscreenCanvas(256,256).getContext('2d',{willReadFrequently:true});
 function pixels(s,g){
   const frame=illustrate(s,g,palette(true),256,1,paletteCss(true));
   ctx.drawImage(frame,0,0);frame.close();
   return ctx.getImageData(0,0,256,256).data;
 }
 for(const mode of artModes){
   a.view.mode=b.view.mode=mode;
   const cpu=pixels(a,null),gl=pixels(b,gpu);
   const mae=gl.reduce((sum,x,i)=>sum+Math.abs(x-cpu[i]),0)/gl.length;
   if(mae>1)throw Error(mode+" channel error "+mae);
 }
 for(let i=0;i<12;i++){step(a,.025);gpu.step(b,.025)}
 gpu.read(b);gpu.close();return Math.max(...a.z.map((x,i)=>Math.abs(x-b.z[i])))
 })()`);
        console.log("WebGL max error", delta);
        if (delta !== null) check(delta < .00005, "GPU matches CPU");
      }
      await click("run");
      const xy = await ev(
        `(()=>{const b=document.querySelector('#field').getBoundingClientRect();return {x:b.width/2,y:b.y+b.height/2}})()`,
      );
      for (let type of ["mousePressed", "mouseReleased"]) {
        await page.send("Input.dispatchMouseEvent", {
          type,
          ...xy,
          button: "left",
          clickCount: 1,
        });
      }
      check(
        await ev(
          "Array.from(document.querySelectorAll('#positions input')).slice(0,2).every(x=>Math.abs(x.valueAsNumber-" +
            (width < 500 ? 48 : 128) + ")<=1)",
        ),
        "center maps to correct probe cell",
      );
      await click("hidePanel");
      check(await ev("document.querySelector('#panel').hidden"), "collapse");
      await click("showPanel");
      await click("info");
      await page.waitFor(
        "document.querySelectorAll('#guide mjx-container').length>=427",
        30000,
      );
      console.log(
        "math",
        await ev("document.querySelectorAll('#guide mjx-container').length"),
      );
      check(
        await ev(
          "document.querySelector('#guide').open&&document.querySelector('#population').textContent.includes('oscillators')&&document.querySelectorAll('#guide .ac-chapter').length===14&&document.querySelector('#guideText').textContent.includes('Integration scheme')",
        ),
        "Live Info and equations",
      );
      if (Deno.args[0] && width > 500) {
        await page.shot(Deno.args[0] + "/info.png");
      }
      await click("guideOutline");
      check(
        await ev(
          "document.querySelectorAll('#guide details[open]').length===0",
        ),
        "chapter outline",
      );
      await ev(
        "document.querySelector('#guideJump').selectedIndex=6;document.querySelector('#guideJump').dispatchEvent(new Event('change'))",
      );
      await page.waitFor(
        "document.querySelector('#guide details[open] summary')?.textContent.startsWith('06')",
      );
      check(
        await ev(
          "document.querySelector('#guide').scrollWidth<=document.querySelector('#guide').clientWidth+1 && !document.querySelector('#guide mjx-merror, #guide [data-mjx-error]')",
        ),
        "guide fits and contains no MathJax errors",
      );
      await ev("document.querySelector('#guide').close()");
      await page.send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: 100,
        y: 120,
      });
      await click("instruments");
      await click("fit");
      await click("fit");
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
      for (let i = 0; i < 6; i++) {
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
      await click("instruments");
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
