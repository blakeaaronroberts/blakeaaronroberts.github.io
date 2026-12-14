// Fault injection in a disposable headless browser profile.
import { launch, serve } from "../../tools/figure-editor/test/browser/cdp.js";
const server = serve("_site", 4198);
let page;
try {
  page = await launch({ port: 9378, motion: "reduce" });
  const url = "http://127.0.0.1:4198/toys/aftercurrent.html";
  await page.beforeLoad(`
 const nativeWorker=Worker;
 window.Worker=class extends nativeWorker{
 constructor(path,options){
 let src="const get=OffscreenCanvas.prototype.getContext;OffscreenCanvas.prototype.getContext=function(type,...rest){if(type==='webgl2')return null;return get.call(this,type,...rest)};await import("+JSON.stringify(String(path))+")";
 // Queue messages until the worker module installs its handler.
 src="const queue=[];onmessage=e=>queue.push(e);"+src+";for(let e of queue)onmessage(e)";
 super(URL.createObjectURL(new Blob([src],{type:'text/javascript'})),options)
 }
 };
 window.AudioContext=class {constructor(){throw Error("Audio unavailable")}};
 window.originalDB=window.indexedDB;Object.defineProperty(window,"indexedDB",{configurable:true,get(){throw Error("Storage unavailable")}})
 `);
  await page.goto(url);
  async function expect(expr, label) {
    await page.waitFor(expr, 6000);
    console.log("PASS", label);
  }
  await expect(
    "document.querySelector('#status')?.textContent.includes('CPU')",
    "missing WebGL2",
  );
  const ev = page.eval.bind(page);
  await ev(
    "document.querySelector('#audio').click();document.querySelector('#files').click()",
  );
  await expect(
    "document.querySelector('#fileStatus').textContent==='Storage unavailable'&&document.querySelector('#notice').textContent==='Audio unavailable'",
    "storage and audio errors",
  );
  await ev(
    `(()=>{let input=document.querySelector('#upload'),dt=new DataTransfer();dt.items.add(new File(['{"version":42}'],'bad.json'));input.files=dt.files;input.dispatchEvent(new Event('change'))})()`,
  );
  await expect(
    "document.querySelector('#fileStatus').textContent.includes('Invalid')",
    "malformed import",
  );
  await ev(
    `document.querySelector('#storage').close();window.events=[];window.addEventListener('message',e=>{if(e.data?.type==='aftercurrent:change')events.push(e.data.action)});let iframe=document.createElement('iframe');iframe.src='?embed=1';document.body.append(iframe)`,
  );
  await expect(
    "document.querySelector('iframe').contentDocument.querySelector('#status')?.textContent.includes('CPU')",
    "embedded CPU worker",
  );
  await ev(`(()=>{
 let w=document.querySelector('iframe').contentWindow;
 window.impulse={protocol:'toybench-v1',type:'aftercurrent:impulse',x:.5,y:.5};
 w.dispatchEvent(new MessageEvent('message',{source:window,origin:'https://invalid.example',data:impulse}));
 w.postMessage({...impulse,x:12},location.origin);
 w.dispatchEvent(new MessageEvent('message',{source:w,origin:location.origin,data:impulse}));
 })()`);
  await new Promise((r) => setTimeout(r, 250));
  if (await ev("events.includes('perturbation')")) {
    throw Error("invalid impulse accepted");
  }
  await ev(
    "document.querySelector('iframe').contentWindow.postMessage(impulse,location.origin)",
  );
  await expect("events.includes('perturbation')", "same-origin parent only");
  await ev(
    `document.querySelector('iframe').remove();Object.defineProperty(window,"indexedDB",{value:window.originalDB});IDBObjectStore.prototype.put=function(){throw new DOMException('Quota exceeded','QuotaExceededError')};document.querySelector('#files').click();document.querySelector('#save').click()`,
  );
  await expect(
    "document.querySelector('#fileStatus').textContent==='Quota exceeded'",
    "quota exhaustion",
  );
  let failure = await ev(`(async()=>{
 let {createGPU}=await import('/assets/js/aftercurrent-gpu.js'),{make}=await import('/assets/js/aftercurrent-model.js');
 let get=OffscreenCanvas.prototype.getContext;
 let c=new OffscreenCanvas(1,1).getContext("webgl2");
 if(!c)return "WebGL unavailable";
 let ext=c.getExtension("WEBGL_lose_context");
 OffscreenCanvas.prototype.getContext=()=>({getExtension:()=>null});
 let missing=false,lost=false;
 try{createGPU(64)}catch(e){missing=e.message.includes("Float")}
 OffscreenCanvas.prototype.getContext=get;
 let gpu=createGPU(64);gpu.close();
 await new Promise(r=>setTimeout(r,100));
 try{gpu.step(make(0,64),.05)}catch(e){lost=e.message.includes("context lost")}
 return missing&&lost
 })()`);
  if (failure !== true) throw Error(String(failure));
  console.log("PASS missing float targets and context loss");
} catch (e) {
  console.log(page?.errors);
  throw e;
} finally {
  await page?.close();
  await server.shutdown();
}
