// After a site render: quarto run toys/test/aftercurrent-performance.js
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";
const server = serve("_site", 4194);
try {
  for (const [width, cpu] of [[1280, false], [375, true]]) {
    const p = await launch({
      port: 9384,
      width,
      height: 800,
      motion: "no-preference",
    });
    try {
      await p.beforeLoad(`
 window.draws=[];window.jobs=[];window.startTime=0;window.first=0;
 const post=Worker.prototype.postMessage;
 Worker.prototype.postMessage=function(...args){
 if(!this.measured){this.measured=true;this.addEventListener('message',e=>{
 if(e.data.frames)jobs.push(performance.now()-startTime)
 },true)}
 startTime=performance.now();return post.apply(this,args)
 };
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...args){
 if(this.canvas.id==="field"){const now=performance.now();if(!first)first=now;draws.push(now)}
 return draw.apply(this,args)
 };`);
      await p.goto(
        "http://127.0.0.1:4194/toys/aftercurrent.html" +
          (cpu ? "?backend=cpu" : ""),
      );
      await p.waitFor("window.first>0", 30000);
      await new Promise((r) => setTimeout(r, 1300));
      for (
        const mode of cpu
          ? ["Electric Nebula"]
          : ["Electric Nebula", "Flow", "Mathematical Hallucination"]
      ) {
        console.log(
          width,
          mode,
          await p.eval(`(async()=>{
 let el=document.getElementById("modes");
 if(el.value!==${JSON.stringify(mode)}){el.value=${
            JSON.stringify(mode)
          };el.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,800))}
 draws.length=jobs.length=0;
 await new Promise(r=>setTimeout(r,4000));
 const gaps=draws.slice(1).map((v,i)=>v-draws[i]).sort((a,b)=>a-b);
 const q=(arr,f)=>Math.round(arr[Math.floor(arr.length*f)]);
 jobs.sort((a,b)=>a-b);
 return {first:Math.round(first),fps:+(gaps.length*1000/(draws.at(-1)-draws[0])).toFixed(1),p95:q(gaps,.95),worker:q(jobs,.5),worker95:q(jobs,.95),status:document.querySelector("#status").textContent}
 })()`),
        );
      }
      if (p.errors.length) throw Error(p.errors.join("; "));
    } finally {
      await p.close();
    }
  }
} finally {
  await server.shutdown();
}
