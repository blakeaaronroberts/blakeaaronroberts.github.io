// Aftercurrent's WebGL2 solver: the same equations and Runge-Kutta steps as aftercurrent-model.js, in float textures.
// Runs in the worker. createGPU throws when float targets are missing, and the worker then uses the CPU solver.
import { createShade } from "./aftercurrent-shade.js";
const vertex = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D base,current,params;
uniform vec4 p,q;
uniform vec2 drive;
uniform int periodic,stage;
uniform ivec4 probePair;
uniform float h;
uniform vec3 colors[7];
uniform vec3 visual;
out vec4 result;
vec2 get(ivec2 i){
 ivec2 n=textureSize(current,0);
 return texelFetch(current,periodic==1?(i+n)%n:clamp(i,ivec2(0),n-1),0).xy;
}
vec2 rot(vec2 x){return vec2(-x.y,x.x);}
void main(){
 ivec2 i=ivec2(gl_FragCoord.xy);
 if(stage==6)i=i.x==0?probePair.xy:probePair.zw;
 vec4 v=texelFetch(current,i,0),m=texelFetch(params,i,0);
 vec2 z=v.xy;
 vec2 lap=get(i+ivec2(1,0))+get(i-ivec2(1,0))+get(i+ivec2(0,1))+get(i-ivec2(0,1))-4.*z;
 float r=dot(z,z);
 vec2 d=(p.x-r)*z+(p.y+p.z*m.x+m.y-p.w*r)*rot(z)+q.x*(lap+q.y*rot(lap))+drive.x*m.zw+drive.y*rot(m.zw);
 if(stage<4){
 vec2 sum=stage==0?d:v.zw+(stage==3?1.:2.)*d;
 vec2 start=texelFetch(base,i,0).xy;
 result=vec4(start+(stage==3?h*sum/6.:(stage==2?h:.5*h)*d),sum);
 }else if(stage==7){
 vec2 at=gl_FragCoord.xy*vec2(textureSize(current,0))/h-.5;
 ivec2 cell=ivec2(floor(at));
 vec2 f=fract(at);
 vec2 a=mix(get(cell),get(cell+ivec2(1,0)),f.x);
 vec2 b=mix(get(cell+ivec2(0,1)),get(cell+ivec2(1,1)),f.x);
 result=vec4(mix(a,b,f.y),0.,1.);
 }else if(stage==6){
 result=vec4(z,d);
 }else{
 bool storm=stage==5;
 float a=storm?length(d)*.35:sqrt(r);
 float f=6.*fract((atan(z.y,z.x)+visual.z)/6.2831853+.5);
 int k=int(f)%6;
 vec3 ink=storm?mix(colors[2],colors[4],min(a,1.)):mix(colors[k],colors[(k+1)%6],fract(f));
 float level=pow(clamp(visual.x*a*(storm?1.:.72+.28*cos(f*1.04719755)),0.,1.),visual.y);
 result=vec4(mix(colors[6],ink,level),1.);
 }
}`;
// Three ping-pong textures keep the RK starting value intact through all four stages.
export function createGPU(n) {
  let canvas = new OffscreenCanvas(n, n),
    g = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!g?.getExtension("EXT_color_buffer_float")) {
    throw Error("Float targets unavailable");
  }
  let program = g.createProgram();
  for (
    let [type, src] of [[g.VERTEX_SHADER, vertex], [
      g.FRAGMENT_SHADER,
      fragment,
    ]]
  ) {
    let s = g.createShader(type);
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) {
      throw Error(g.getShaderInfoLog(s));
    }
    g.attachShader(program, s);
    g.deleteShader(s);
  }
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) {
    throw Error(g.getProgramInfoLog(program));
  }
  g.useProgram(program);
  g.disable(g.DITHER);
  const loc = Object.fromEntries(
    "base current params p q drive periodic stage h colors visual probePair"
      .split(" ")
      .map((k) => [k, g.getUniformLocation(program, k)]),
  );
  const fb = g.createFramebuffer(), raw = new Float32Array(n * n * 4);
  const tex = Array.from({ length: 4 }, () => {
    let t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, n, n);
    for (let k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) {
      g.texParameteri(g.TEXTURE_2D, k, g.NEAREST);
    }
    return t;
  });
  let index = 0, shade;
  const pair = new Float32Array(8);
  function target(i) {
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(
      g.FRAMEBUFFER,
      g.COLOR_ATTACHMENT0,
      g.TEXTURE_2D,
      tex[i],
      0,
    );
  }
  target(0);
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) {
    throw Error("Float framebuffer incomplete");
  }
  function bind(unit, i) {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, tex[i]);
  }
  for (let [i, key] of ["base", "current", "params"].entries()) {
    g.uniform1i(loc[key], i);
  }
  function uniforms({ p }) {
    g.uniform4f(loc.p, p.mu, p.omega, p.sigma, p.beta);
    g.uniform4f(loc.q, p.K, p.alpha, 0, 0);
    g.uniform1i(loc.periodic, +p.periodic);
    bind(0, index);
    bind(2, 3);
  }
  function draw(s, k, t) {
    if (g.isContextLost()) throw Error("Graphics context lost");
    bind(1, index);
    g.uniform1i(loc.stage, k);
    g.uniform2f(
      loc.drive,
      s.p.F * Math.cos(t * s.p.wd),
      s.p.F * Math.sin(t * s.p.wd),
    );
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  return {
    upload(s) {
      for (let i = 0; i < n * n; i++) {
        raw[i * 4] = s.z[2 * i];
        raw[i * 4 + 1] = s.z[2 * i + 1];
      }
      for (let [i, data] of [[index, raw], [3, s.map]]) {
        bind(0, i);
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, n, n, g.RGBA, g.FLOAT, data);
      }
    },
    step(s, h) {
      uniforms(s);
      g.uniform1f(loc.h, h);
      let start = index;
      for (let k = 0; k < 4; k++) {
        let next = (start + 1 + k % 2) % 3;
        target(next);
        draw(s, k, s.t + [0, h / 2, h / 2, h][k]);
        index = next;
      }
      s.t += h;
    },
    read(s) {
      if (g.isContextLost()) throw Error("Graphics context lost");
      target(index);
      g.readPixels(0, 0, n, n, g.RGBA, g.FLOAT, raw);
      for (let i = 0; i < n * n; i++) {
        s.z[i * 2] = raw[i * 4];
        s.z[i * 2 + 1] = raw[i * 4 + 1];
      }
    },
    // A small linear sample for the four illustrative views. Keep the full state on the GPU.
    preview(s, size, out) {
      uniforms(s);
      target((index + 1) % 3);
      g.uniform1f(loc.h, size);
      g.viewport(0, 0, size, size);
      try {
        draw(s, 7, s.t);
        g.readPixels(0, 0, size, size, g.RGBA, g.FLOAT, raw);
        for (let j = 0; j < size * size; j++) {
          out[2 * j] = raw[4 * j];
          out[2 * j + 1] = raw[4 * j + 1];
        }
      } finally {
        g.viewport(0, 0, n, n);
      }
    },
    sample(s) {
      uniforms(s);
      target((index + 1) % 3);
      g.uniform4i(loc.probePair, ...s.probes[0], ...s.probes[1]);
      g.viewport(0, 0, 2, 1);
      try {
        draw(s, 6, s.t);
        g.readPixels(0, 0, 2, 1, g.RGBA, g.FLOAT, pair);
        return [pair.subarray(0, 4), pair.subarray(4)];
      } finally {
        g.viewport(0, 0, n, n);
      }
    },
    shade(tile, view, palette, mode) {
      if (shade === false) return false;
      try {
        shade ??= createShade(g, vertex);
        shade(tile, view, palette, mode, tex[(index + 1) % 3]);
        return true;
      } catch (err) {
        if (g.isContextLost()) throw Error("Graphics context lost");
        console.warn("Falling back to CPU shading", err);
        shade = false;
        return false;
      } finally {
        g.useProgram(program);
        g.viewport(0, 0, n, n);
      }
    },
    frame(s, palette) {
      if (canvas.width !== n) canvas.width = canvas.height = n;
      uniforms(s);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      g.uniform3fv(loc.colors, palette.map((v) => v / 255));
      g.uniform3f(loc.visual, s.view.intensity, s.view.contrast, s.view.offset);
      draw(s, s.view.mode === "Storm" ? 5 : 4, s.t);
      return canvas.transferToImageBitmap();
    },
    close() {
      g.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
