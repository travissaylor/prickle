/** Draws thousands of sprites a frame: one instance per sprite, one draw call per run of the same texture. */
const VS = `#version 300 es
in vec2 q; in vec4 pos; in vec4 uv; in vec2 rot; in vec4 tint; in float fx;
uniform vec2 screen; out vec2 vUv; out vec2 vQ; out vec4 vTint; flat out float vFx; out vec2 vPx;
void main(){ vec2 p=(q-.5)*pos.zw; p=vec2(p.x*rot.x-p.y*rot.y,p.x*rot.y+p.y*rot.x)+pos.xy; vUv=mix(uv.xy,uv.zw,q); vQ=q*2.-1.; vTint=tint; vFx=fx; vPx=pos.zw; gl_Position=vec4(p/screen*2.-1.,0,1); gl_Position.y*=-1.; }`;
const FS = `#version 300 es
precision mediump float; in vec2 vUv; in highp vec2 vQ; in vec4 vTint; flat in float vFx; in highp vec2 vPx; uniform sampler2D tex; out vec4 o;
void main(){
  if(vFx>=2.){ // a disc: soft below 3, a ring from 3 to 4, a filled zone with an edge from 4
    highp float r=length(vQ), px=2./vPx.x; float a;
    if(vFx<3.) a=(1.-smoothstep(vFx-2.,1.,r));
    else if(vFx<4.){ highp float w=(vFx-3.); a=smoothstep(1.,1.-px*1.5,r)*smoothstep(1.-w-px*1.5,1.-w,r); }
    else a=smoothstep(1.,1.-px*1.5,r)*mix(.26,1.,smoothstep(1.-px*3.5,1.-px*2.,r));
    o=vTint*a; return;
  }
  vec4 c=texture(tex,vUv)*vTint.a; o=vec4(mix(c.rgb*vTint.rgb/max(vTint.a,.001),vec3(c.a),vFx),c.a);
}`;
const FLOATS = 12, MAX = 6000;

export interface Tex { t: WebGLTexture; w: number; h: number }
export class Batch {
  private gl!: WebGL2RenderingContext; private data = new Float32Array(MAX * FLOATS); private bytes = new Uint8Array(this.data.buffer);
  private n = 0; private cur: Tex | null = null; private buf!: WebGLBuffer; private screen!: WebGLUniformLocation; private made: { tex: Tex; src: TexImageSource }[] = [];
  lost = false; calls = 0; count = 0;
  constructor(readonly canvas: HTMLCanvasElement) {
    this.start();
    // iOS drops the context when memory runs short. Rebuild and carry on.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.start(); for (const m of this.made) this.fill(m.tex, m.src); this.lost = false; });
  }
  private start(): void {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser cannot draw the garden (WebGL 2 is missing).');
    this.gl = gl;
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
    ['q', 'pos', 'uv', 'rot', 'tint', 'fx'].forEach((n, i) => gl.bindAttribLocation(prog, i, n));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
    gl.useProgram(prog); this.screen = gl.getUniformLocation(prog, 'screen')!;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    const S = FLOATS * 4;
    [[1, 4, gl.FLOAT, 0], [2, 4, gl.FLOAT, 16], [3, 2, gl.FLOAT, 32], [4, 4, gl.UNSIGNED_BYTE, 40], [5, 1, gl.FLOAT, 44]].forEach(([i, size, type, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, type === gl.UNSIGNED_BYTE, S, off); gl.vertexAttribDivisor(i, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  texture(src: TexImageSource, w: number, h: number): Tex {
    const tex = { t: null as unknown as WebGLTexture, w, h };
    this.fill(tex, src); this.made.push({ tex, src });
    return tex;
  }
  drop(tex: Tex | null): void { if (tex) { this.gl.deleteTexture(tex.t); this.made = this.made.filter((m) => m.tex !== tex); } }
  private fill(tex: Tex, src: TexImageSource): void {
    const gl = this.gl; tex.t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  begin(w: number, h: number): void {
    const gl = this.gl; gl.viewport(0, 0, w, h); gl.uniform2f(this.screen, w, h); this.cur = null; this.n = 0; this.calls = 0; this.count = 0;
  }
  /**
   * Queues one sprite centred on x, y. Colour is 0xRRGGBB. `fx` from 0 to 1 whitens the sprite.
   * From 2 it draws a shape instead of a texture. `add` makes it glow.
   */
  draw(tex: Tex, u0: number, v0: number, u1: number, v1: number, x: number, y: number, w: number, h: number, rot = 0, alpha = 1, color = 0xffffff, fx = 0, add = 0): void {
    if (fx < 2 && tex !== this.cur) { this.flush(); this.cur = tex; }
    if (!this.cur) this.cur = tex;
    if (this.n >= MAX) this.flush();
    const i = this.n++ * FLOATS, d = this.data, b = i * 4 + 40, c = rot ? Math.cos(rot) : 1, s = rot ? Math.sin(rot) : 0, a = alpha * 255;
    d[i] = x; d[i + 1] = y; d[i + 2] = w; d[i + 3] = h; d[i + 4] = u0; d[i + 5] = v0; d[i + 6] = u1; d[i + 7] = v1; d[i + 8] = c; d[i + 9] = s;
    this.bytes[b] = ((color >> 16) & 255) * alpha; this.bytes[b + 1] = ((color >> 8) & 255) * alpha; this.bytes[b + 2] = (color & 255) * alpha; this.bytes[b + 3] = fx >= 2 ? a * (1 - add) : a;
    d[i + 11] = fx;
  }
  flush(): void {
    if (!this.n || !this.cur) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.cur.t); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * FLOATS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    this.calls++; this.count += this.n; this.n = 0;
  }
}
