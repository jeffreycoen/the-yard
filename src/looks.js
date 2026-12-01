// ===== looks.js : TRIAL art styles, shown only with ?look=N in the address (1 grey day, 2 ink, 3 pixel, 4 toy). =====
// Without ?look the renderer never calls into this file and draws straight to the screen as before.
// With it, the scene is drawn into a picture of its own (render.js, lookTarget) and this pass finishes it onto the screen.
(function (G) {
  'use strict';
  const R = G.render && G.render.Renderer;
  if (!R) return;
  const QVS = `#version 300 es
out vec2 vUv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  const QFS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uC; uniform highp sampler2D uD; uniform vec2 uTx; uniform int uLook; uniform float uT; uniform float uPs; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
float metres(float d){ return (d - 0.5) * 240.0; } // the ground under the view's centre is 0.5; each metre further from the eye adds 1/240
float flakes(vec2 fc, float cell, float spd, float sz, float seed){
  vec2 q = fc / cell + vec2(sin(uT * 0.7 + seed) * 0.6, uT * spd);
  vec2 id = floor(q), f = fract(q) - 0.5;
  float h = hash(id + seed);
  if (h < 0.82) return 0.0;
  vec2 off = (vec2(hash(id + 3.1 + seed), hash(id + 7.7 + seed)) - 0.5) * 0.6;
  return smoothstep(sz, sz * 0.35, length(f - off));
}
const float BY[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
void main(){
  vec2 uv = vUv; vec3 c = texture(uC, uv).rgb; float d = texture(uD, uv).r;
  if (uLook == 1) { // GREY DAY: haze thickening with distance, falling snow, film grain, soft contrast
    float far = metres(d);
    float hz = smoothstep(-8.0, 34.0, far) * 0.55 + step(0.9999, d) * 0.45;
    c = mix(c, vec3(0.70, 0.72, 0.75), clamp(hz, 0.0, 1.0));
    vec2 fc = gl_FragCoord.xy / uPs;
    float fl = flakes(fc, 46.0, 0.55, 0.11, 1.0) * 0.9 + flakes(fc, 27.0, 0.9, 0.12, 5.0) * 0.6 + flakes(fc, 15.0, 1.4, 0.14, 9.0) * 0.4;
    c = mix(c, vec3(0.94, 0.95, 0.96), clamp(fl, 0.0, 1.0) * 0.85);
    c = mix(vec3(lum(c)), c, 0.82);
    c = c * c * (3.0 - 2.0 * c) * 0.35 + c * 0.65;
    c += (hash(gl_FragCoord.xy + fract(uT) * 91.0) - 0.5) * 0.045;
  } else if (uLook == 2) { // INK: black lines where depth jumps or colour turns, hatching in the dark, flat tones on paper
    vec2 t = uTx * uPs * 1.1;
    float dl = texture(uD, uv - vec2(t.x, 0.0)).r, dr = texture(uD, uv + vec2(t.x, 0.0)).r, du = texture(uD, uv + vec2(0.0, t.y)).r, dd = texture(uD, uv - vec2(0.0, t.y)).r;
    float dj = max(max(abs(dl - d), abs(dr - d)), max(abs(du - d), abs(dd - d))) * 240.0;
    float cl = abs(lum(texture(uC, uv - vec2(t.x, 0.0)).rgb) - lum(texture(uC, uv + vec2(t.x, 0.0)).rgb)) + abs(lum(texture(uC, uv + vec2(0.0, t.y)).rgb) - lum(texture(uC, uv - vec2(0.0, t.y)).rgb));
    float crease = abs(dl + dr - 2.0 * d) * 240.0 + abs(du + dd - 2.0 * d) * 240.0;
    float edge = max(smoothstep(0.25, 0.5, dj), max(smoothstep(0.16, 0.3, cl), smoothstep(0.06, 0.14, crease)));
    float L = lum(c);
    float L2 = max(floor(L * 4.0 + 0.5) / 4.0, 0.12);
    c = clamp(c * (L2 / max(L, 0.02)), 0.0, 1.0);
    c = mix(vec3(lum(c)), c, 1.2);
    vec2 fc = gl_FragCoord.xy / uPs;
    float hatch = step(0.62, fract((fc.x + fc.y) / 4.0)) * smoothstep(0.24, 0.16, L) + step(0.62, fract((fc.x - fc.y) / 4.0)) * smoothstep(0.12, 0.07, L);
    c = mix(c, vec3(0.08, 0.07, 0.10), clamp(hatch, 0.0, 1.0) * 0.55);
    c *= 0.95 + 0.05 * hash(floor(fc * 0.5));
    c = mix(c, vec3(0.06, 0.05, 0.08), edge);
  } else if (uLook == 3) { // PIXEL: a quarter-size picture blown up square, a dark line behind every near edge, a 4x4 dither down to a short palette
    vec2 px = floor(uv / uTx);
    vec2 cu = (px + 0.5) * uTx;
    c = texture(uC, cu).rgb; d = texture(uD, cu).r;
    float nb = min(min(texture(uD, cu - vec2(uTx.x, 0.0)).r, texture(uD, cu + vec2(uTx.x, 0.0)).r), min(texture(uD, cu + vec2(0.0, uTx.y)).r, texture(uD, cu - vec2(0.0, uTx.y)).r));
    float out1 = step(0.6, (d - nb) * 240.0);
    int bi = int(mod(px.x, 4.0)) + int(mod(px.y, 4.0)) * 4;
    float b = (BY[bi] + 0.5) / 16.0 - 0.5;
    c = clamp((c - 0.5) * 1.15 + 0.5, 0.0, 1.0);
    c = floor(c * 6.0 + 0.5 + b * 0.35) / 6.0;
    c = mix(c, vec3(0.05, 0.04, 0.10), out1 * 0.85);
  } else if (uLook == 4) { // TOY: everything but a middle band thrown out of focus, as if a small model were photographed close
    float k = smoothstep(0.1, 0.42, abs(uv.y - 0.47));
    if (k > 0.01) {
      vec3 acc = c; float w = 1.0;
      vec2 r = uTx * uPs * 7.0 * k;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / 12.0);
        acc += texture(uC, uv + vec2(cos(a), sin(a)) * rr * r).rgb; w += 1.0;
      }
      c = acc / w;
    }
    c = mix(vec3(lum(c)), c, 1.15);
  }
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('look shader: ' + gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('look link: ' + gl.getProgramInfoLog(p));
    return p;
  }
  // the sun or moon each look is lit by (a grey day's light high and soft, the toy's low and warm for long shadows)
  const SUN = { 1: [-0.3, -0.9, 0.35], 2: [-0.42, -0.66, 0.5], 3: [-0.42, -0.66, 0.5], 4: [-0.62, -0.42, 0.66] };
  R.prototype.setLook = function (n) {
    this.look = n | 0;
    const ld = SUN[this.look] || [-0.42, -0.66, 0.5],
      l = Math.hypot(...ld);
    this.ld = ld.map((v) => v / l);
  };
  function tex(gl, w, h, ifmt, fmt, type, filt) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  // the picture the scene is drawn into: full size with 4x smoothing (looks 1, 2, 4), or about 200 points across with none (look 3)
  R.prototype.lookTarget = function (W, H) {
    const gl = this.gl,
      px = this.look === 3,
      pw = Math.round(W / Math.max(1, W / ((typeof innerWidth !== 'undefined' && innerWidth) || W)) / 3),
      w = px ? pw : W,
      h = px ? Math.round((pw * H) / W) : H;
    let T = this.lkT;
    if (T && T.w === w && T.h === h && T.px === px) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
      gl.clearColor(0.02, 0.04, 0.07, 1);
      return T;
    }
    if (T) {
      for (const x of [T.ct, T.dt]) gl.deleteTexture(x);
      for (const x of [T.rf, T.ms]) if (x) gl.deleteFramebuffer(x);
      for (const x of [T.rc, T.rd]) if (x) gl.deleteRenderbuffer(x);
    }
    T = this.lkT = { w, h, px };
    T.ct = tex(gl, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, px ? gl.NEAREST : gl.LINEAR);
    T.dt = tex(gl, w, h, gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, gl.NEAREST);
    T.rf = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.rf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.ct, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, T.dt, 0);
    if (px) T.fbo = T.rf;
    else {
      const ns = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      T.ms = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
      T.rc = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc);
      T.rd = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH24_STENCIL8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, T.rd);
      T.fbo = T.ms;
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('look picture incomplete');
    if (!this.lkP) {
      this.lkP = compile(gl, QVS, QFS);
      this.lkU = {};
      for (const n of ['uC', 'uD', 'uTx', 'uLook', 'uT', 'uPs']) this.lkU[n] = gl.getUniformLocation(this.lkP, n);
      this.lkV = gl.createVertexArray();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
    return T;
  };
  R.prototype.lookPost = function (T, W, H) {
    const gl = this.gl,
      U = this.lkU;
    if (T.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.rf);
      gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.lkP);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, T.ct);
    gl.uniform1i(U.uC, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T.dt);
    gl.uniform1i(U.uD, 1);
    gl.uniform2f(U.uTx, 1 / T.w, 1 / T.h);
    gl.uniform1i(U.uLook, this.look);
    gl.uniform1f(U.uT, ((this.lookT != null ? this.lookT : performance.now()) / 1000) % 1000);
    gl.uniform1f(U.uPs, Math.max(1, W / ((typeof innerWidth !== 'undefined' && innerWidth) || W)));
    gl.bindVertexArray(this.lkV);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.draws++;
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.DEPTH_TEST);
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
