// Fragment equivalent of raster() in aftercurrent-art.js. Input is the same
// sampled complex field used for the CPU tracers. No solver texture is modified.
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D samples, coordinates;
uniform vec3 colors[7];
uniform vec3 visual;
uniform int mode;
uniform float size,grid;
out vec4 outputColor;
float glow(float x){return 1./(1.+x*x);}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
vec2 value(ivec2 p){return texelFetch(samples,p,0).xy;}
void main(){
 vec4 data=texelFetch(coordinates,ivec2(gl_FragCoord.x,size-gl_FragCoord.y),0);
 ivec2 i=ivec2(data.xy);
 vec2 f=fract(data.xy);
 vec2 a=value(i),b=value(i+ivec2(1,0)),c=value(i+ivec2(0,1)),d=value(i+1);
 vec2 top=mix(a,b,f.x),bot=mix(c,d,f.x);
 vec2 z=mix(top,bot,f.y);
 float r=length(z);
 vec2 phase=(z*cos(visual.z)+vec2(-z.y,z.x)*sin(visual.z))/(r+.00001);
 float X=phase.x,Y=phase.y,haze=data.z,grain=data.w;
 float cold=0.,green=0.,warm=0.,white=0.;
 vec3 hot=colors[4]*colors[4];
 if(mode==0){
   float dist=Y+.68*(haze*.8+grain*.48)+.14*X;
   float satellite=glow(94.*(dist-.17-.16*grain-.09*X*haze));
   float vein=glow(115.*(dist+.16+.13*haze*Y));
   float thread=glow(64.*dist),mist=sq(sat(.54+.42*grain+.22*haze));
   float light=(.13+1.05*glow(6.*dist)+1.9*thread)*mist;
   float tint=sat(.5+.42*X+.48*haze);
   cold=light*(1.-tint)*2.5+(.06+.83*satellite)*mist;
   warm=light*tint*1.35+(.24*glow(17.*(dist+.2))+.84*vein)*mist;
   green=(.45*glow(26.*(dist-.1))+.72*satellite)*mist;
   white=(1.5*thread+.33*glow(90.*(dist-.055)))*mist;
   hot=colors[3]*colors[3]*1.65;
 }else if(mode==1){
   float slope=(mix(b.x-a.x,d.x-c.x,f.y)*.83+(bot.x-top.x)*.56)*grid/65.;
   float bend=Y+.67*X+.65*slope+.32*haze+.16*grain;
   float rim=glow(15.*(bend-.28));
   cold=.12+.84*glow(5.*(bend+.5))+.5*glow(28.*(bend+.32));
   green=.23*sq(1.+X)*glow(2.*bend);
   warm=(.18+.64*rim)*sq(1.-Y)+.65*glow(45.*(bend-.6));
   white=1.6*rim*rim+.65*glow(46.*(bend+.45));
   hot=colors[3]*colors[3]*1.3;
 }else if(mode==2){
   float xy=2.*X*Y,facet=glow(5.*(xy-.18));
   cold=.065+1.25*sq(1.+X)*facet;
   warm=.1*sq(1.-Y)+2.15*glow(7.*(X-.66));
   green=1.8*glow(6.*(Y+.72));
   white=1.25*facet*facet+.85*glow(13.*(xy+.6));
   hot=colors[2]*colors[2]*1.4;
 }else{
   float pulse=glow(26.*Y);
   green=.31*glow(6.*Y)+.26*pulse;
   cold=.08+.1*sq(1.+X);
   warm=.25*pulse*(1.-X);
 }
 vec3 power=colors[0]*colors[0]*(1.25*cold)+colors[1]*colors[1]*(1.45*green)+hot*warm+colors[5]*white;
 float intensity=sat(r*1.3)*(mode==0?1.35:1.);
 vec3 level=min(vec3(2047.),floor(power*intensity*510.))*(visual.x/512.);
 vec3 mapped=visual.y==1.?level:pow(level,vec3(visual.y));
 outputColor=vec4(.06*colors[6]+.04*colors[0]+1.-exp(-mapped),1.);
}`;

/** Compile the illustrative views' fragment shader for a WebGL2 context. */
export function createShade(g, vertex) {
  const program = g.createProgram();
  for (
    const [type, src] of [[g.VERTEX_SHADER, vertex], [
      g.FRAGMENT_SHADER,
      fragment,
    ]]
  ) {
    const shader = g.createShader(type);
    g.shaderSource(shader, src);
    g.compileShader(shader);
    if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) {
      throw Error(g.getShaderInfoLog(shader));
    }
    g.attachShader(program, shader);
    g.deleteShader(shader);
  }
  g.linkProgram(program);
  if (!g.getProgramParameter(program, g.LINK_STATUS)) {
    throw Error(g.getProgramInfoLog(program));
  }
  const loc = Object.fromEntries(
    "coordinates samples mode colors size grid visual".split(" ").map(
      (k) => [k, g.getUniformLocation(program, k)],
    ),
  );
  const texture = g.createTexture();
  let cached;
  return (tile, view, palette, mode, samples) => {
    const { w, n, uv, cloud, filament, ctx } = tile;
    g.useProgram(program);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, samples);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, texture);
    if (cached !== uv) {
      const packed = new Float32Array(w * w * 4);
      for (let j = 0; j < w * w; j++) {
        packed[4 * j] = uv[2 * j];
        packed[4 * j + 1] = uv[2 * j + 1];
        packed[4 * j + 2] = cloud[j];
        packed[4 * j + 3] = filament[j];
      }
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      g.texImage2D(
        g.TEXTURE_2D,
        0,
        g.RGBA32F,
        w,
        w,
        0,
        g.RGBA,
        g.FLOAT,
        packed,
      );
      cached = uv;
    }
    g.uniform1i(loc.samples, 0);
    g.uniform1i(loc.coordinates, 1);
    g.uniform1i(loc.mode, mode);
    g.uniform1f(loc.size, w);
    g.uniform1f(loc.grid, n);
    g.uniform3fv(loc.colors, palette.slice(0, 21).map((v) => v / 255));
    g.uniform3f(loc.visual, view.intensity, view.contrast, view.offset);
    if (g.canvas.width !== w) g.canvas.width = g.canvas.height = w;
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, w, w);
    if (tile.skip) {
      g.enable(g.SCISSOR_TEST);
      g.scissor(0, tile.skip, w, w - 2 * tile.skip);
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.disable(g.SCISSOR_TEST);
    const bitmap = g.canvas.transferToImageBitmap();
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
  };
}
