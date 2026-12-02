// ===== render.js : raw WebGL2 renderer. One instanced draw for the whole scene. =====
// Instance record (16 floats): pos + shape | quat xyzw | half extents + alpha | color + material
(function (G) {
  'use strict';
  const MAXL = 18;
  // materials
  const MAT = {
    PLAIN: 0,
    GROUND: 1,
    WALL: 2,
    CRATE: 3,
    HOLLOW: 4,
    DRUM: 5,
    CONT: 6,
    FENCE: 7,
    ROCK: 8,
    METAL: 9,
    CLOTH: 10,
    EMIS: 11,
    HAZARD: 12,
    GHOST: 13,
    FLOOR: 14,
    MAST: 15,
    CARD: 16,
    GEAR: 17,
    SKIN: 18,
    CAMO: 19,
    PAINT: 20,
  };
  const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm;
layout(location=2) in vec4 i0; layout(location=3) in vec4 i1; layout(location=4) in vec4 i2; layout(location=5) in vec4 i3; layout(location=6) in vec4 vcol;
uniform mat4 uVP; uniform mat4 uLVP; uniform float uShadow;
out vec3 vN; out vec3 vW; out vec4 vL; out vec4 vC; out float vF; out vec3 vLoc; out vec3 vLN; out vec3 vS;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
void main(){
  vec3 lp; vec3 ln;
  float shp = floor(i0.w + 0.01), tp = i0.w - shp;
  if (shp < 0.5) { lp = p * i2.xyz; ln = nrm; }
  else if (shp > 4.5) { lp = p * i2.xyz; ln = normalize(nrm / i2.xyz); } // (trial models) a sculpted mesh, in metres, scaled per instance
  else if (shp < 1.5) { vec3 d = normalize(p); lp = d * i2.xyz; ln = normalize(d / i2.xyz); }
  else if (shp < 2.5) { vec3 a = abs(p), a2 = a * a; float k = sqrt(sqrt(dot(a2, a2))); lp = p / k * i2.xyz; ln = normalize(sign(p) * a2 * a / i2.xyz); } // rounded box
  else { // round limb along y: tp is how much the lower end narrows; the ends are domed (shape 4: nearly flat ends, for a wheel)
    float m = max(abs(p.x), abs(p.z)), r = length(p.xz); vec2 c = r > 1e-5 ? p.xz * (m / r) : vec2(0.0);
    float tw = mix(1.0 - tp, 1.0, p.y * 0.5 + 0.5), capv = step(0.999, abs(p.y)), dome = sqrt(max(0.0, 1.0 - m * m));
    lp = vec3(c.x * i2.x * tw, p.y * i2.y + sign(p.y) * capv * dome * (shp > 3.5 ? 0.12 : 0.6) * min(i2.x, i2.z) * tw, c.y * i2.z * tw);
    vec2 cn = m > 1e-5 ? c / m : vec2(0.0); vec3 sn = normalize(vec3(cn.x / i2.x, 0.0, cn.y / i2.z) + vec3(1e-6));
    ln = normalize(mix(sn, vec3(0.0, sign(p.y), 0.0), capv * dome));
  }
  vec3 w = qrot(i1, lp) + i0.xyz;
  vN = qrot(i1, ln); vW = w; vL = uLVP * vec4(w, 1.0); vC = vec4(i3.rgb * vcol.rgb, i2.w); vF = vcol.a > -0.5 ? vcol.a : i3.w; vLoc = p; vLN = nrm; vS = i2.xyz;
  gl_Position = uVP * vec4(w, 1.0);
  if (uShadow > 0.5 && (abs(vF - 7.0) < 0.5 || abs(vF - 11.0) < 0.5 || abs(vF - 13.0) < 0.5 || abs(vF - 14.0) < 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec3 vW; in vec4 vL; in vec4 vC; in float vF; in vec3 vLoc; in vec3 vLN; in vec3 vS;
uniform sampler2DShadow uSh; uniform vec3 uLD; uniform float uFlat; uniform vec4 uFlatC;
uniform vec4 uLP[${MAXL}]; uniform vec3 uLC[${MAXL}]; uniform vec2 uRes; uniform vec2 uMap;
uniform int uNL; uniform sampler2D uNz; uniform vec3 uEye; uniform vec2 uCamT; uniform float uShTex; uniform int uLook; uniform int uReal;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  if (uFlat > 0.5) { o = uFlatC; return; }
  int m = int(vF + 0.5);
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n; // (trial models) a one-sided sheet seen from behind is lit from its own side
  vec3 base = vC.rgb;
  vec3 lm = vLoc * vS;
  vec2 fc = abs(vLN.x) > 0.5 ? vLoc.zy : (abs(vLN.y) > 0.5 ? vLoc.xz : vLoc.xy);
  vec2 fm = abs(vLN.x) > 0.5 ? lm.zy : (abs(vLN.y) > 0.5 ? lm.xz : lm.xy);
  vec3 SNOW = uLook == 1 ? vec3(0.80, 0.81, 0.82) : (uLook == 2 ? vec3(0.95, 0.93, 0.88) : (uLook == 4 ? vec3(0.96, 0.95, 0.93) : vec3(0.80, 0.86, 0.95)));
  if (uLook == 1) base = mix(base, vec3(dot(base, vec3(0.3, 0.55, 0.15))), 0.3); // LOOK 1 grey day: colours drained a little
  if (uLook == 4) base = clamp(mix(vec3(dot(base, vec3(0.3, 0.55, 0.15))), base, 1.45) * 1.08, 0.0, 1.0); // LOOK 4 toy: colours pushed
  float spec = 0.0; float edgeK = 0.0;
  if (m == 11) { o = vec4(base * 1.5, vC.a); return; }
  if (m == 13) { float rim = 1.0 - abs(n.y) * 0.6; o = vec4(base * (0.7 + 0.5 * rim), vC.a * (0.55 + 0.45 * rim)); return; }
  if (m == 1) {
    if (n.y > 0.5) {
      // SNOW: drifts and fine relief read from a small repeating noise picture (height and slope), so the moon lights the lie of the snow; cheaper than working the noise out per pixel
      vec4 dA = texture(uNz, vW.xz * 0.097), dB = texture(uNz, vW.zx * 0.61 + 0.37);
      float hh = dA.r * 0.62 + dB.r * 0.38;
      vec2 sl = (dA.gb - 0.5) * 0.85 + (dB.bg - 0.5) * 0.75;
      n = normalize(vec3(-sl.x, 1.0, -sl.y));
      base = mix(vec3(0.60, 0.68, 0.83), vec3(0.90, 0.94, 0.99), smoothstep(0.2, 0.8, hh));
      if (uLook == 1) { base = mix(vec3(0.58, 0.59, 0.60), vec3(0.86, 0.87, 0.88), smoothstep(0.2, 0.8, hh)); base = mix(base, vec3(0.36, 0.33, 0.29), smoothstep(0.58, 0.78, dB.r) * smoothstep(0.3, 0.7, dA.g) * 0.55); } // trodden slush and grit
      else if (uLook == 2) { base = vec3(0.95, 0.94, 0.90); n = vec3(0.0, 1.0, 0.0); }
      else if (uLook == 4) base = mix(vec3(0.86, 0.88, 0.93), vec3(0.98, 0.97, 0.95), smoothstep(0.3, 0.7, hh));
      vec2 g = abs(fract(vW.xz) - 0.5); float line = smoothstep(0.485, 0.5, max(g.x, g.y));
      base = mix(base, base * 0.86, line * 0.16);
      float ed = min(uMap.x - abs(vW.x), uMap.y - abs(vW.z));
      float glint = texture(uNz, vW.xz * 0.43).a * smoothstep(0.42, 0.62, texture(uNz, vW.zx * 0.13 + uCamT * 0.031).r);
      spec = uLook == 2 ? 0.0 : glint * 1.6;
      if (ed < 5.5) {
        float n2 = dB.r;
        float ice = smoothstep(3.6, 0.4, ed + (n2 - 0.5) * 1.6);
        float crack = smoothstep(0.035, 0.0, abs(vnoise(vW.xz * 0.9) - 0.5)) * ice;
        base = mix(base, vec3(0.36, 0.56, 0.72), ice * 0.75); base = mix(base, vec3(0.75, 0.9, 1.0), crack * 0.6);
        n = normalize(mix(n, vec3(0.0, 1.0, 0.0), ice)); spec = spec * (1.0 - ice) + ice * 0.15;
      }
    } else {
      base = mix(vec3(0.42, 0.62, 0.78), vec3(0.03, 0.08, 0.14), clamp(-vW.y / 1.8, 0.0, 1.0));
      base *= 0.8 + 0.3 * vnoise(vec2((vW.x + vW.z) * 1.4, vW.y * 0.5));
    }
  } else if (m == 2) {
    if (n.y > 0.5) { base = SNOW * (0.88 + 0.12 * vnoise(vW.xz * 3.0)); }
    else {
      float u = abs(n.x) > 0.5 ? vW.z : vW.x;
      float seam = smoothstep(0.47, 0.5, abs(fract(u * 0.5) - 0.5));
      base *= 0.84 + 0.2 * vnoise(vec2(u * 1.3, vW.y * 5.0));
      base = mix(base, base * 0.62, seam);
      base = mix(base, base * 0.62, smoothstep(0.9, 0.25, vW.y) * 0.7);
      float wn = vnoise(vec2(u * 0.7, 3.1));
      base = mix(base, SNOW * 0.92, smoothstep(0.32, 0.05, vW.y + (wn - 0.5) * 0.24)); // snow banked against the foot of the wall
      base = mix(base, SNOW * 0.85, smoothstep(0.8, 1.0, vLoc.y + 0.14 * wn) * 0.5); // frost creeping down from the top
      float band = step(2.5, vW.y) * step(vW.y, 2.72);
      base = mix(base, vec3(0.78, 0.36, 0.14), band * 0.7 * step(2.9, vS.y * 2.0));
      edgeK = 0.5;
    }
  } else if (m == 3 || m == 4) {
    float fr = step(0.8, max(abs(fc.x), abs(fc.y)));
    float plank = smoothstep(0.40, 0.5, abs(fract(fc.x * 2.5) - 0.5));
    base *= 0.86 + 0.24 * vnoise(fc * vec2(3.0, 17.0) + 3.7);
    base = mix(base, base * 0.7, plank * (1.0 - fr));
    float dg = smoothstep(0.13, 0.08, abs(fc.x - fc.y)) * (1.0 - fr) * step(abs(vLN.y), 0.5);
    base = mix(base, base * 0.72, dg);
    base = mix(base, base * 0.6, fr * 0.85);
    if (m == 4) { float bd = step(abs(fc.y - 0.1), 0.2) * (1.0 - fr) * step(abs(vLN.y), 0.5); base = mix(base, vec3(0.16, 0.74, 0.86), bd * 0.85); }
    if (n.y > 0.75) base = mix(base, SNOW, 0.35 + 0.35 * vnoise(fc * 3.0 + 9.1));
    edgeK = 1.0;
  } else if (m == 5) {
    float yy = normalize(vLoc).y;
    float band = step(abs(abs(yy) - 0.42), 0.06);
    base = mix(base, base * 0.35, band);
    base = mix(base, vec3(0.95, 0.78, 0.15), step(0.84, yy));
    spec = 0.35;
  } else if (m == 6) {
    float cu = abs(vLN.x) > 0.5 ? lm.z : lm.x;
    if (abs(vLN.y) < 0.5) base *= 0.80 + 0.2 * sin(cu * 24.0);
    float fr = step(0.92, max(abs(fc.x), abs(fc.y))); base = mix(base, base * 0.55, fr);
    if (abs(vLN.y) < 0.5) {
      float rs = vnoise(vec2(cu * 1.3, vLoc.y * 2.0 + 5.0));
      base = mix(base, vec3(0.3, 0.16, 0.09), smoothstep(0.62, 0.82, rs) * 0.55); // rust blooms
      base = mix(base, SNOW * 0.92, smoothstep(0.24, 0.03, vW.y + (rs - 0.5) * 0.2)); // snow banked at its foot
    }
    if (n.y > 0.75) base = mix(base, SNOW, 0.5 + 0.35 * texture(uNz, vW.xz * 0.23).r);
    edgeK = 1.0; spec = 0.15;
  } else if (m == 7) {
    if (abs(n.y) < 0.5) {
      float u = abs(vLN.x) > 0.5 ? vW.z : vW.x;
      vec2 q = vec2(u + vW.y, u - vW.y) * 3.6; vec2 f = abs(fract(q) - 0.5);
      float wire = step(0.41, max(f.x, f.y));
      float post = step(0.47, abs(fract(u * 0.5) - 0.5));
      float rail = step(vS.y * 2.0 - 0.1, vW.y) + step(vW.y, 0.07);
      if (wire + post + rail < 0.5) discard;
      base = mix(vec3(0.40, 0.46, 0.55), vec3(0.24, 0.28, 0.34), min(1.0, post + rail));
    } else base = vec3(0.3, 0.34, 0.4);
  } else if (m == 8) {
    base *= 0.72 + 0.4 * vnoise(lm.xz * 2.2 + lm.y * 1.7);
    base = mix(base, SNOW, smoothstep(0.45, 0.85, n.y) * 0.9);
  } else if (m == 9) {
    edgeK = 1.0; spec = 0.25;
  } else if (m == 10 || m == 19) { // cloth: a fine weave and a darker lower end on every part; 19 adds camouflage blotches
    if (m == 19) { float cm = vnoise(lm.xy * 13.0 + lm.z * 9.0 + 3.1), c2 = vnoise(lm.zy * 21.0 + lm.x * 11.0); base = mix(base, base * 0.55, smoothstep(0.52, 0.58, cm)); base = mix(base, base * 1.35 + 0.03, smoothstep(0.66, 0.7, c2)); }
    base *= 0.92 + 0.08 * vnoise(lm.xy * 90.0 + lm.z * 70.0);
    base *= 0.80 + 0.20 * smoothstep(-1.0, 0.5, vLoc.y);
  } else if (m == 17) { // gear: leather, rubber, polymer
    spec = 0.3; base *= 0.86 + 0.14 * smoothstep(-1.0, 0.5, vLoc.y);
  } else if (m == 18) { // skin
    base *= 0.9 + 0.1 * smoothstep(-1.0, 0.3, vLoc.y); spec = 0.06;
  } else if (m == 12) {
    float st = step(0.5, fract((lm.x + lm.y + lm.z) * 1.3));
    base = mix(vec3(0.07, 0.07, 0.08), base, st); edgeK = 1.0; spec = 0.2;
  } else if (m == 14) {
    vec2 g = abs(fract(vW.xz * 0.5) - 0.5); float line = smoothstep(0.48, 0.5, max(g.x, g.y));
    base *= 0.86 + 0.2 * vnoise(vW.xz * 2.4); base = mix(base, base * 0.7, line);
    float ee = min(vS.x - abs(lm.x), vS.z - abs(lm.z));
    if (vC.a > 1.5) base = mix(base, mix(vec3(0.07), vec3(0.9, 0.7, 0.1), step(0.5, fract((vW.x + vW.z) * 1.1))), step(ee, 0.3));
    if (uReal == 1 && n.y > 0.5) { // (trial models) the road and forecourt as they would lie: stones in the asphalt, cracks, tar patches, snow packed at the edges and in drifts, clear wheel ruts
      float ag = vnoise(vW.xz * 260.0) * 0.6 + vnoise(vW.xz * 90.0) * 0.4;
      base *= 0.8 + 0.4 * ag;
      float ck = smoothstep(0.03, 0.0, abs(vnoise(vW.xz * 1.3 + 4.0) - 0.5)) * smoothstep(0.4, 0.7, vnoise(vW.xz * 0.4));
      base = mix(base, base * 0.35, ck);
      base = mix(base, vec3(0.05), smoothstep(0.66, 0.7, vnoise(vW.xz * 0.35 + 9.0)) * 0.6);
      float edge = vS.x - abs(lm.x), road = step(8.0, vS.z);
      float rut = road * (smoothstep(0.35, 0.1, abs(abs(lm.x) - 1.0)) + smoothstep(0.35, 0.1, abs(abs(lm.x) - 2.6)));
      float lie = smoothstep(0.45, 0.7, texture(uNz, vW.xz * 0.11).r + 0.35 * smoothstep(1.2, 0.0, edge)) * (1.0 - 0.85 * min(1.0, rut));
      vec3 sn = mix(vec3(0.55, 0.58, 0.64), vec3(0.82, 0.86, 0.93), texture(uNz, vW.xz * 0.6).r);
      base = mix(base, sn, lie * 0.9);
      n = normalize(n + vec3((texture(uNz, vW.xz * 0.6).gb - 0.5) * 0.5 * lie, 0.0).xzy);
    }
    if (uLook == 1 || uLook == 4) { // daylight looks: asphalt greys up, packed snow and grey slush lie in drifts across it, wheel ruts run along it
      vec4 sA = texture(uNz, vW.xz * 0.13 + 0.21);
      base = base * (uLook == 1 ? 1.7 : 1.9) + 0.05;
      float lie = smoothstep(0.48, 0.66, sA.r + 0.25 * texture(uNz, vW.xz * 0.9).r - 0.1);
      base = mix(base, uLook == 1 ? vec3(0.55, 0.55, 0.54) : SNOW * 0.92, lie * 0.8);
    }
  } else if (m == 16) {
    float side = step(abs(vLN.y), 0.5);
    base *= 0.92 + 0.1 * vnoise(fc * vec2(46.0, 3.0));
    base = mix(base, base * 1.2, step(abs(fc.x), 0.1) * (1.0 - side) + step(abs(fc.y - 0.62), 0.05) * side * 0.0);
    base = mix(base, base * 0.72, side * step(abs(fc.y - 0.5), 0.025));
    float slot = step(length((fc - vec2(0.0, 0.18)) * vec2(1.0, 3.2)), 0.26) * side;
    base = mix(base, vec3(0.04, 0.04, 0.05), slot);
    if (n.y > 0.75) base = mix(base, SNOW, 0.25 * vnoise(fc * 4.0 + 2.0));
    edgeK = 0.7;
  } else if (m == 20) { // a vehicle's paint: snow lying on the roof, road dirt on the lower third, run-off streaks, panel seams, frost creeping down from the top edge
    if (n.y > 0.75) {
      float sn = texture(uNz, vW.xz * 0.21).r + 0.3 * (1.0 - max(abs(vLoc.x), abs(vLoc.z)));
      base = mix(base * 0.9, SNOW * (0.86 + 0.14 * sn), smoothstep(0.38, 0.56, sn));
    } else {
      float u = abs(vLN.x) > 0.5 ? lm.z : lm.x, hgt = vLoc.y * 0.5 + 0.5;
      float gr = vnoise(vec2(u * 2.5, vLoc.y * 1.5)), st = vnoise(vec2(u * 9.0, 0.3));
      base *= 0.84 + 0.16 * hgt;
      base *= 1.0 - 0.12 * st * smoothstep(1.0, 0.3, hgt);
      base = mix(base, vec3(0.17, 0.18, 0.2), smoothstep(0.36, 0.0, hgt) * (0.35 + 0.45 * gr));
      float seam = smoothstep(0.014, 0.004, abs(fract(u / 1.15 + 0.5) - 0.5) * 1.15);
      base = mix(base, base * 0.55, seam * step(0.1, hgt));
      base = mix(base, SNOW, smoothstep(0.92, 1.0, hgt + 0.06 * gr) * 0.6);
      spec = 0.35;
    }
    edgeK = 0.6;
  } else if (m >= 21 && m <= 29) { // (trial models) the sculpted meshes' surfaces, worked out in the world so they keep their size on any mesh
    vec3 wq = vW * 260.0; float fine = vnoise(wq.xy + wq.z * 0.7) * 0.5 + vnoise(wq.zy * 1.3 + 7.0) * 0.5;
    if (m == 21) { base *= 0.9 + 0.16 * fine; spec = 0.1 + 0.1 * fine; } // dead skin: pores, a waxy sheen
    else if (m == 22) { float wv = vnoise(vW.xy * 900.0 + vW.z * 600.0) * 0.5 + vnoise(vW.zy * 900.0) * 0.5; base *= 0.86 + 0.2 * wv; base *= 0.9 + 0.12 * fine; } // worn cloth: weave and wear
    else if (m == 23) { base *= 0.85 + 0.25 * fine; spec = 0.35; } // leather, rubber
    else if (m == 24) { base *= 0.8 + 0.3 * fine; spec = 0.9; } // wet blood
    else if (m == 25) { base *= 0.9 + 0.12 * fine; spec = 0.25; } // bone, teeth
    else if (m == 26) { spec = 1.2; } // an eye's wet gloss
    else if (m == 27) { float st = vnoise(vec2(vW.x * 1600.0 + vW.z * 1600.0, vW.y * 90.0)); base *= 0.75 + 0.45 * st; spec = 0.3 * st; } // hair in strands
    else if (m == 28) { base = mix(base * 0.4, vec3(0.55, 0.62, 0.72), 0.35); spec = 1.4; } // glass
    else if (m == 29) { base *= 0.85 + 0.25 * fine; spec = 0.05; } // tyre rubber
  } else if (m == 30) { // (trial models) brick and stone: grit at two sizes, no shine
    float gr = vnoise(vW.xy * 140.0 + vW.z * 90.0) * 0.5 + vnoise(vW.zy * 400.0) * 0.5;
    base *= 0.78 + 0.34 * gr;
    if (n.y > 0.7) base = mix(base, SNOW, 0.55 * smoothstep(0.35, 0.6, texture(uNz, vW.xz * 0.7).r));
  } else if (m == 15) {
    base = mix(vec3(0.82, 0.16, 0.12), vec3(0.9, 0.9, 0.92), step(0.0, lm.y)); spec = 0.2;
  }
  // moonlight with 4-tap shadow
  vec3 sc = vL.xyz / vL.w * 0.5 + 0.5; float sh = 1.0;
  if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0) {
    float ts = 0.75 / 2048.0, zb = sc.z - uShTex;
    sh = 0.25 * (texture(uSh, vec3(sc.xy + vec2(-ts, -ts), zb)) + texture(uSh, vec3(sc.xy + vec2(ts, -ts), zb)) + texture(uSh, vec3(sc.xy + vec2(-ts, ts), zb)) + texture(uSh, vec3(sc.xy + vec2(ts, ts), zb)));
  }
  float nl = dot(n, -uLD);
  float wrap = (m == 10 || m == 18 || m == 19 || m == 21 || m == 22 || m == 27) ? 0.35 : ((m == 17 || m == 23) ? 0.15 : 0.0);
  float dif = clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0) * sh;
  vec3 lit = mix(vec3(0.115, 0.135, 0.20), vec3(0.24, 0.30, 0.44), n.y * 0.5 + 0.5) + vec3(0.60, 0.70, 0.95) * dif * 0.92;
  float glowK = 1.0;
  if (uLook == 1) { lit = mix(vec3(0.34, 0.36, 0.40), vec3(0.74, 0.76, 0.80), n.y * 0.5 + 0.5) * (0.78 + 0.22 * sh) + vec3(0.42, 0.40, 0.36) * dif; glowK = 0.15; spec *= 0.3; }
  else if (uLook == 2) { float bnd = step(0.18, dif) * 0.55 + step(0.7, dif) * 0.18; lit = mix(vec3(0.46, 0.46, 0.62), vec3(1.02, 0.98, 0.90), bnd / 0.73); glowK = 0.3; spec = step(0.75, spec * dif) * 0.6; }
  else if (uLook == 3) { lit = mix(vec3(0.16, 0.15, 0.30), vec3(0.32, 0.36, 0.55), n.y * 0.5 + 0.5) + vec3(0.80, 0.76, 0.95) * dif; glowK = 1.4; }
  else if (uLook == 4) { lit = mix(vec3(0.30, 0.33, 0.46), vec3(0.48, 0.52, 0.64), n.y * 0.5 + 0.5) + vec3(1.30, 1.04, 0.74) * dif; glowK = 0.2; }
  vec3 glow = vec3(0.0);
  for (int i = 0; i < ${MAXL}; i++) {
    if (i >= uNL) break;
    vec3 d = uLP[i].xyz - vW; float dist = length(d);
    float a = clamp(1.0 - dist / uLP[i].w, 0.0, 1.0);
    if (a <= 0.0) continue; a *= a;
    float l = max(dot(n, d / dist) * 0.7 + 0.3, 0.0);
    glow += uLC[i] * a * l;
  }
  glow *= glowK;
  lit += glow;
  vec3 col = base * lit + spec * (dif * vec3(0.6, 0.7, 0.9) + glow * 0.5);
  if (m == 10 || m == 17 || m == 18 || m == 19 || (m >= 21 && m <= 27)) { // figures: a cool edge light from the sky, so a body reads round and stands off the snow
    float rim = 1.0 - max(dot(n, uEye), 0.0); col += base * vec3(0.21, 0.25, 0.34) * (1.0 - rim) * (1.0 - 0.6 * dif); rim *= rim * rim; // and a faint light from where he is watched from, so the side turned from the moon keeps its shape
    col += base * vec3(0.55, 0.70, 1.0) * rim * (0.35 + 0.65 * clamp(n.y + 0.6, 0.0, 1.0)) * 0.9;
  }
  if (edgeK > 0.0) {
    vec3 de = (1.0 - abs(vLoc)) * vS;
    float e2 = step(de.x, 0.035) + step(de.y, 0.035) + step(de.z, 0.035);
    col *= 1.0 - step(1.5, e2) * 0.3 * edgeK;
  }
  col = mix(vec3(0.02, 0.04, 0.07), col, clamp((vW.y + 5.0) / 5.0, 0.0, 1.0));
  vec2 uv = gl_FragCoord.xy / uRes; float vg = smoothstep(0.95, 0.25, length(uv - 0.5));
  if (uLook == 0) col *= 0.70 + 0.30 * vg; else if (uLook == 1) col *= 0.86 + 0.14 * vg; else if (uLook == 4) col *= 0.9 + 0.1 * vg;
  if (uLook == 2) col = min(col, vec3(1.0)); else col = 1.0 - exp(-col * (uLook == 1 ? 1.35 : (uLook == 4 ? 1.45 : 1.55)));
  col += (hash(gl_FragCoord.xy * 0.7137) - 0.5) / 255.0; // a grain finer than one colour step: no banding in the dark gradients
  o = vec4(col, 1.0);
}`;
  const SHFS = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(1.0); }`;
  const LVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; uniform mat4 uVP; out vec4 vc; void main(){ vc = c; gl_Position = uVP * vec4(p, 1.0); gl_PointSize = 5.0; }`;
  const LFS = `#version 300 es
precision mediump float; in vec4 vc; out vec4 o; void main(){ o = vc; }`;
  const PVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 c; layout(location=2) in float sz; uniform mat4 uVP; uniform float uPx; out vec4 vc;
void main(){ vc = c; gl_Position = uVP * vec4(p, 1.0); gl_PointSize = max(1.5, sz * uPx); }`;
  const PFS = `#version 300 es
precision mediump float; in vec4 vc; out vec4 o; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, d); o = vec4(vc.rgb, vc.a * a); }`;

  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    return p;
  }
  function cubeMesh(N) {
    const pos = [],
      nrm = [],
      idx = [];
    const faces = [
      [0, 1, 2, 1],
      [0, 1, 2, -1],
      [1, 2, 0, 1],
      [1, 2, 0, -1],
      [2, 0, 1, 1],
      [2, 0, 1, -1],
    ];
    for (const [a, b, c, s] of faces) {
      const base = pos.length / 3;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const v = [0, 0, 0];
          v[a] = s;
          v[b] = ((i / N) * 2 - 1) * s;
          v[c] = (j / N) * 2 - 1;
          pos.push(v[0], v[1], v[2]);
          const n = [0, 0, 0];
          n[a] = s;
          nrm.push(n[0], n[1], n[2]);
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const k = base + j * (N + 1) + i;
          idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
        }
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }
  const CAP = 4096;
  function Renderer(canvas) {
    // Nothing reads the picture back, so the browser is not asked to keep each finished frame (keeping it makes a phone copy the whole picture every frame),
    // and the canvas is opaque, so the browser need not blend it with the page behind it.
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      preserveDrawingBuffer: false,
      stencil: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is not available on this device.');
    this.gl = gl;
    this.canvas = canvas;
    this.prog = compile(gl, VS, FS);
    this.shProg = compile(gl, VS, SHFS);
    this.lProg = compile(gl, LVS, LFS);
    this.pProg = compile(gl, PVS, PFS);
    this.U = {};
    for (const n of [
      'uVP',
      'uLVP',
      'uShadow',
      'uSh',
      'uLD',
      'uFlat',
      'uFlatC',
      'uLP',
      'uLC',
      'uRes',
      'uMap',
      'uNL',
      'uNz',
      'uEye',
      'uCamT',
      'uShTex',
      'uLook',
      'uReal',
    ])
      this.U[n] = gl.getUniformLocation(this.prog, n);
    this.SU = {
      uVP: gl.getUniformLocation(this.shProg, 'uVP'),
      uLVP: gl.getUniformLocation(this.shProg, 'uLVP'),
      uShadow: gl.getUniformLocation(this.shProg, 'uShadow'),
    };
    const m = cubeMesh(5);
    this.nIdx = m.idx.length;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const nb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nb);
    gl.bufferData(gl.ARRAY_BUFFER, m.nrm, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    this.inst = new Float32Array(CAP * 16);
    this.ibuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 4; k++) {
      gl.enableVertexAttribArray(2 + k);
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, k * 16);
      gl.vertexAttribDivisor(2 + k, 1);
    }
    gl.bindVertexArray(null);
    // overlay lines/triangles
    this.lvao = gl.createVertexArray();
    gl.bindVertexArray(this.lvao);
    this.lbuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
    // particles: pos, color, size
    this.pvao = gl.createVertexArray();
    gl.bindVertexArray(this.pvao);
    this.pbuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
    gl.bindVertexArray(null);
    // shadow map
    this.shSize = 2048;
    this.shTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.shSize, this.shSize);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.shFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const ld = [-0.42, -0.66, 0.5];
    const l = Math.hypot(...ld);
    this.ld = ld.map((v) => v / l);
    this.lvp = lightMatrix(this.ld);
    this.shE = 44;
    this.nzTex = noiseTex(gl);
    this.vp = new Float32Array(16);
    this.draws = 0;
    this.n = 0;
    this.nOps = 0;
    this.nGhost = 0;
    this.ghostStart = 0;
    this.lp = new Float32Array(MAXL * 4);
    this.lc = new Float32Array(MAXL * 3);
    this.nLights = 0;
    this.map = [26, 32];
  }
  // THE MOON'S SHADOW PICTURE covers only the ground in view (plus a margin for tall things beside it), so its 2048 points are spent where they are seen:
  // about twice as sharp at the usual zoom as when it covered the whole map. Its centre moves in whole points of the picture, so shadows do not crawl as the view moves.
  function lightMatrix(d, cam, size, out) {
    const b = [-d[0], -d[1], -d[2]];
    let r = [b[2], 0, -b[0]];
    const rl = Math.hypot(...r);
    r = r.map((v) => v / rl);
    const u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
    let E = 44,
      cx = 0,
      cy = 0;
    if (cam) {
      E = Math.min(44, Math.ceil((Math.max(cam.halfW, cam.halfH / cam.back[1]) + 4) / 2) * 2);
      if (E < 44) {
        const tex = (2 * E) / size;
        cx = Math.round((r[0] * cam.tx + r[2] * cam.tz) / tex) * tex;
        cy = Math.round((u[0] * cam.tx + u[2] * cam.tz) / tex) * tex;
      }
    }
    const s = 1 / E,
      sz = -1 / 90;
    out = out || new Float32Array(16);
    out[0] = r[0] * s;
    out[4] = r[1] * s;
    out[8] = r[2] * s;
    out[12] = -cx * s;
    out[1] = u[0] * s;
    out[5] = u[1] * s;
    out[9] = u[2] * s;
    out[13] = -cy * s;
    out[2] = b[0] * sz;
    out[6] = b[1] * sz;
    out[10] = b[2] * sz;
    out[14] = 0;
    out[15] = 1;
    out.E = E;
    return out;
  }
  // A SMALL REPEATING NOISE PICTURE, made once: red = height of rolling drifts, green and blue = its slope each way, alpha = scattered glints.
  // The ground reads it instead of working noise out for every pixel (less work for the phone), and its smaller copies keep far snow from shimmering.
  function noiseTex(gl) {
    const N = 256,
      H = new Float32Array(N * N),
      d = new Uint8Array(N * N * 4);
    let sd = 20261130;
    const rnd = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const [P, amp] of [
      [4, 0.5],
      [8, 0.25],
      [16, 0.13],
      [32, 0.08],
      [64, 0.04],
    ]) {
      const L = new Float32Array(P * P);
      for (let i = 0; i < P * P; i++) L[i] = rnd();
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const fx = (x / N) * P,
            fy = (y / N) * P,
            ix = Math.floor(fx),
            iy = Math.floor(fy);
          let tx = fx - ix,
            ty = fy - iy;
          tx = tx * tx * (3 - 2 * tx);
          ty = ty * ty * (3 - 2 * ty);
          const x1 = (ix + 1) % P,
            y1 = (iy + 1) % P;
          H[y * N + x] +=
            amp *
            ((L[iy * P + ix] * (1 - tx) + L[iy * P + x1] * tx) * (1 - ty) +
              (L[y1 * P + ix] * (1 - tx) + L[y1 * P + x1] * tx) * ty);
        }
    }
    const A = new Float32Array(N * N);
    for (let i = 0; i < 420; i++) {
      const cx = rnd() * N,
        cy = rnd() * N,
        k = 0.45 + 0.55 * rnd();
      for (let oy = -3; oy <= 3; oy++)
        for (let ox = -3; ox <= 3; ox++) {
          const x = (Math.floor(cx) + ox + N) % N,
            y = (Math.floor(cy) + oy + N) % N,
            dx = Math.floor(cx) + ox + 0.5 - cx,
            dy = Math.floor(cy) + oy + 0.5 - cy;
          A[y * N + x] = Math.max(A[y * N + x], k * Math.exp(-(dx * dx + dy * dy) / 1.6));
        }
    }
    const c8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const o = (y * N + x) * 4,
          gx = (H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)]) * 0.5,
          gy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * 0.5;
        d[o] = c8(H[y * N + x]);
        d[o + 1] = c8(0.5 + gx * 12);
        d[o + 2] = c8(0.5 + gy * 12);
        d[o + 3] = c8(A[y * N + x]);
      }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return t;
  }
  // ---- instance list ----
  Renderer.prototype.begin = function () {
    this.mn = 0;
    this.mOps = 0;
    this.n = 0;
    this.nOps = 0;
    this.nGhost = 0;
    this.ghostStart = 0;
    this.nLights = 0;
  };
  // shape: 0 box, 1 ellipsoid, 2 rounded box, 4 a round disc with nearly flat ends, 3 + t round limb along y whose lower end is narrower by t (0 to 0.9). q is x,y,z,w.
  Renderer.prototype.push = function (x, y, z, qx, qy, qz, qw, sx, sy, sz, shape, r, g, b, mat, alpha) {
    if (this.n >= CAP) return;
    const k = this.n * 16,
      a = this.inst;
    a[k] = x;
    a[k + 1] = y;
    a[k + 2] = z;
    a[k + 3] = shape;
    a[k + 4] = qx;
    a[k + 5] = qy;
    a[k + 6] = qz;
    a[k + 7] = qw;
    a[k + 8] = sx;
    a[k + 9] = sy;
    a[k + 10] = sz;
    a[k + 11] = alpha === undefined ? 1 : alpha;
    a[k + 12] = r;
    a[k + 13] = g;
    a[k + 14] = b;
    a[k + 15] = mat;
    this.n++;
  };
  Renderer.prototype.light = function (x, y, z, radius, r, g, b) {
    if (this.nLights >= MAXL) return;
    const k = this.nLights;
    this.lp[k * 4] = x;
    this.lp[k * 4 + 1] = y;
    this.lp[k * 4 + 2] = z;
    this.lp[k * 4 + 3] = radius;
    this.lc[k * 3] = r;
    this.lc[k * 3 + 1] = g;
    this.lc[k * 3 + 2] = b;
    this.nLights++;
  };
  Renderer.prototype.draw = function (cam, ov, parts) {
    const gl = this.gl,
      U = this.U;
    this.draws = 0;
    this.frameNo = (this.frameNo | 0) + 1;
    this.mTris = 0;
    const W = this.canvas.width,
      H = this.canvas.height;
    cam.viewProj(this.vp);
    lightMatrix(this.ld, cam, this.shSize, this.lvp);
    const nSolid = this.nGhost > 0 ? this.ghostStart : this.n;
    for (let k = this.nLights; k < MAXL; k++) this.lp[k * 4 + 3] = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst, 0, this.n * 16);
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.viewport(0, 0, this.shSize, this.shSize);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    gl.useProgram(this.shProg);
    gl.uniformMatrix4fv(this.SU.uVP, false, this.lvp);
    gl.uniformMatrix4fv(this.SU.uLVP, false, this.lvp);
    gl.uniform1f(this.SU.uShadow, 1);
    gl.bindVertexArray(this.vao);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.vertexAttrib4f(6, 1, 1, 1, -1); // the cube's parts take the instance's colour and material whole
    gl.drawElementsInstanced(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0, nSolid);
    this.draws++;
    if (this.mn > 0) {
      // sculpted shapes are drawn two-sided, so their shadow is pushed back a touch: without it fine rings of self-shadow show on gently curved faces such as a wheel's hub
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(2.5, 6);
      this.drawMeshes(0, this.mn);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.colorMask(true, true, true, true);
    // LOOKS (trial): with ?look=N the scene is drawn into a picture of its own and finished by looks.js; without it, straight to the screen as before
    const tgt = this.look && this.lookTarget ? this.lookTarget(W, H) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fbo : null);
    this.curH = tgt ? tgt.h : H;
    // main pass
    gl.viewport(0, 0, tgt ? tgt.w : W, tgt ? tgt.h : H);
    gl.clearColor(0.02, 0.04, 0.07, 1);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(U.uVP, false, this.vp);
    gl.uniformMatrix4fv(U.uLVP, false, this.lvp);
    gl.uniform3fv(U.uLD, this.ld);
    gl.uniform1f(U.uFlat, 0);
    gl.uniform1f(U.uShadow, 0);
    gl.uniform4fv(U.uLP, this.lp);
    gl.uniform3fv(U.uLC, this.lc);
    gl.uniform2f(U.uRes, tgt ? tgt.w : W, tgt ? tgt.h : H);
    gl.uniform1i(U.uLook, this.look | 0);
    gl.uniform1i(U.uReal, this.models === 'real' ? 1 : 0);
    gl.uniform2f(U.uMap, this.map[0], this.map[1]);
    gl.uniform1i(U.uNL, this.nLights);
    gl.uniform3f(U.uEye, cam.back[0], cam.back[1], cam.back[2]);
    gl.uniform2f(U.uCamT, cam.tx, cam.tz);
    gl.uniform1f(
      U.uShTex,
      0.0004 + 0.0012 * (this.lvp.E / 44),
    ); /* the shadow's stand-off shrinks with the sharper picture */
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.nzTex);
    gl.uniform1i(U.uNz, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shTex);
    gl.uniform1i(U.uSh, 0);
    // everything but the operative first, then the operative marking the stencil where it is visible
    this.range(this.nOps, nSolid - this.nOps);
    if (this.mn > (this.mOps | 0)) this.drawMeshes(this.mOps | 0, this.mn);
    if (this.nOps > 0 || this.mOps > 0) {
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.ALWAYS, 1, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      this.range(0, this.nOps);
      if (this.mOps > 0) this.drawMeshes(0, this.mOps);
      gl.disable(gl.STENCIL_TEST);
    }
    // ground overlays (cones, rings)
    if (ov) this.drawOverlay(ov);
    // silhouette: the operative behind things
    if (this.nOps > 0) {
      gl.useProgram(this.prog);
      gl.uniform1f(U.uFlat, 1);
      gl.uniform4f(U.uFlatC, 0.3, 0.9, 1.0, this.silA == null ? 0.5 : this.silA);
      gl.depthFunc(gl.GREATER);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.NOTEQUAL, 1, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.bindVertexArray(this.vao);
      this.range(0, this.nOps);
      if (this.mOps > 0) this.drawMeshes(0, this.mOps);
      gl.disable(gl.STENCIL_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.uniform1f(U.uFlat, 0);
    }
    // ghosts (appended after the solid instances)
    if (this.nGhost > 0) {
      gl.useProgram(this.prog);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf);
      for (let k = 0; k < 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, this.ghostStart * 64 + k * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0, this.nGhost);
      this.draws++;
      for (let k = 0; k < 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, k * 16);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if (parts && parts.n > 0) this.drawParticles(parts, cam);
    if (ov && ov.top) this.drawOverlay(ov.top, true);
    gl.bindVertexArray(null);
    if (tgt) this.lookPost(tgt, W, H);
  };
  // ---- (trial models) SCULPTED MESHES: each is its own vertex buffer (position, normal, colour with material); its instances use the same 16-float record,
  // shape 5, scale in i2. Instances are kept in their own list in the order they are pushed and drawn in runs of one mesh. ----
  const MCAP = 14000;
  Renderer.prototype.addMesh = function (pos, nrm, col, idx) {
    const gl = this.gl;
    if (!this.meshes) {
      this.meshes = [];
      this.minst = new Float32Array(MCAP * 16);
      this.mids = new Int32Array(MCAP);
      this.mbuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.mbuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.minst.byteLength, gl.DYNAMIC_DRAW);
      this.msort = new Float32Array(MCAP * 16);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const mk = (data, loc, n) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
    };
    mk(pos, 0, 3);
    mk(nrm, 1, 3);
    mk(col, 6, 4);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mbuf);
    for (let k = 0; k < 4; k++) {
      gl.enableVertexAttribArray(2 + k);
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, k * 16);
      gl.vertexAttribDivisor(2 + k, 1);
    }
    gl.bindVertexArray(null);
    this.meshes.push({ vao, n: idx.length, tris: idx.length / 3 });
    return this.meshes.length - 1;
  };
  Renderer.prototype.pushMesh = function (id, x, y, z, qx, qy, qz, qw, sx, sy, sz, r, g, b, mat, alpha) {
    if (!this.meshes || this.mn >= MCAP) return;
    const k = this.mn * 16,
      a = this.minst;
    a[k] = x;
    a[k + 1] = y;
    a[k + 2] = z;
    a[k + 3] = 5;
    a[k + 4] = qx;
    a[k + 5] = qy;
    a[k + 6] = qz;
    a[k + 7] = qw;
    a[k + 8] = sx;
    a[k + 9] = sy;
    a[k + 10] = sz;
    a[k + 11] = alpha === undefined ? 1 : alpha;
    a[k + 12] = r;
    a[k + 13] = g;
    a[k + 14] = b;
    a[k + 15] = mat;
    this.mids[this.mn] = id;
    this.mn++;
  };
  // draws mesh instances [a, b): grouped by mesh into a sorted copy (uploaded once per frame, at the first call), one instanced draw per mesh
  Renderer.prototype.drawMeshes = function (a, b) {
    const gl = this.gl;
    if (this.mUp !== this.frameNo) {
      this.mUp = this.frameNo;
      const nm = this.meshes.length,
        cnt = (this.mCnt = new Int32Array(nm * 2 + 2));
      // runs: [ops part, rest] each sorted by mesh
      // (version 163) put in order by counting, not by a sort that compares pairs (the same order as before: the rest, then his, each by mesh, then as pushed)
      const ops = this.mOps | 0,
        mn = this.mn,
        order = this.mOrder || (this.mOrder = new Int32Array(MCAP)),
        at = (this.mAt && this.mAt.length >= 2 * nm ? this.mAt : (this.mAt = new Int32Array(2 * nm))).fill(0, 0, 2 * nm),
        ids = this.mids;
      for (let i = 0; i < mn; i++) at[(i < ops ? nm : 0) + ids[i]]++;
      for (let k = 0, sum = 0; k < 2 * nm; k++) {
        const c = at[k];
        at[k] = sum;
        sum += c;
      }
      for (let i = 0; i < mn; i++) order[at[(i < ops ? nm : 0) + ids[i]]++] = i;
      for (let j = 0; j < order.length; j++) this.msort.set(this.minst.subarray(order[j] * 16, order[j] * 16 + 16), j * 16);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.mbuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.msort, 0, this.mn * 16);
    }
    // the sorted list puts the rest first, then the ops; [a, b) is either [0, mOps) (ops) or [mOps, mn) (rest)
    const ops = this.mOps | 0,
      all = b - a === this.mn,
      lo = all ? 0 : a === 0 ? this.mn - ops : 0,
      hi = all ? this.mn : a === 0 ? this.mn : this.mn - ops;
    let j = lo;
    gl.disable(gl.CULL_FACE); // sheets (a coat's skirt, a hat's brim) are seen from both sides
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mbuf);
    while (j < hi) {
      const id = this.mids[this.mOrder[j]];
      let e = j;
      while (e < hi && this.mids[this.mOrder[e]] === id) e++;
      const M = this.meshes[id];
      gl.bindVertexArray(M.vao);
      for (let k = 0; k < 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, j * 64 + k * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, M.n, gl.UNSIGNED_INT, 0, e - j);
      this.draws++;
      this.mTris = (this.mTris || 0) + M.tris * (e - j);
      j = e;
    }
    gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(this.vao);
  };
  Renderer.prototype.range = function (start, count) {
    const gl = this.gl;
    if (count <= 0) return;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf);
    for (let k = 0; k < 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, start * 64 + k * 16);
    gl.drawElementsInstanced(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0, count);
    this.draws++;
    for (let k = 0; k < 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, k * 16);
  };
  Renderer.prototype.drawParticles = function (P, cam) {
    const gl = this.gl;
    gl.useProgram(this.pProg);
    const PU =
      this.PU ||
      (this.PU = { uVP: gl.getUniformLocation(this.pProg, 'uVP'), uPx: gl.getUniformLocation(this.pProg, 'uPx') });
    gl.uniformMatrix4fv(PU.uVP, false, this.vp);
    gl.uniform1f(PU.uPx, (this.curH || this.canvas.height) / (2 * cam.zoom));
    gl.bindVertexArray(this.pvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
    gl.bufferData(gl.ARRAY_BUFFER, P.buf.subarray(0, P.n * 8), gl.STREAM_DRAW);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    if (P.nAlpha > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, 0, P.nAlpha);
      this.draws++;
    }
    if (P.n - P.nAlpha > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.drawArrays(gl.POINTS, P.nAlpha, P.n - P.nAlpha);
      this.draws++;
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
  Renderer.prototype.drawOverlay = function (ov, noDepth) {
    const gl = this.gl;
    gl.useProgram(this.lProg);
    gl.uniformMatrix4fv(this.LU || (this.LU = gl.getUniformLocation(this.lProg, 'uVP')), false, this.vp);
    gl.bindVertexArray(this.lvao);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (noDepth) gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf);
    if (ov.nt > 0) {
      gl.bufferData(gl.ARRAY_BUFFER, ov.tris.subarray(0, ov.nt * 7), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, ov.nt);
      this.draws++;
    }
    if (ov.nl > 0) {
      gl.bufferData(gl.ARRAY_BUFFER, ov.lines.subarray(0, ov.nl * 7), gl.STREAM_DRAW);
      gl.drawArrays(gl.LINES, 0, ov.nl);
      this.draws++;
    }
    if (ov.np > 0) {
      gl.bufferData(gl.ARRAY_BUFFER, ov.pts.subarray(0, ov.np * 7), gl.STREAM_DRAW);
      gl.drawArrays(gl.POINTS, 0, ov.np);
      this.draws++;
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
  };
  // overlay builder
  function Overlay(cap) {
    this.tris = new Float32Array(cap * 7);
    this.lines = new Float32Array(cap * 7);
    this.pts = new Float32Array(8000 * 7);
    this.nt = 0;
    this.nl = 0;
    this.np = 0;
    this.cap = cap;
  }
  Overlay.prototype.clear = function () {
    this.nt = 0;
    this.nl = 0;
    this.np = 0;
  };
  Overlay.prototype.v = function (arr, n, x, y, z, c) {
    const k = n * 7;
    arr[k] = x;
    arr[k + 1] = y;
    arr[k + 2] = z;
    arr[k + 3] = c[0];
    arr[k + 4] = c[1];
    arr[k + 5] = c[2];
    arr[k + 6] = c[3];
  };
  Overlay.prototype.tri = function (a, b, c, col, colB) {
    if (this.nt + 3 > this.cap) return;
    this.v(this.tris, this.nt++, a[0], a[1], a[2], col);
    this.v(this.tris, this.nt++, b[0], b[1], b[2], colB || col);
    this.v(this.tris, this.nt++, c[0], c[1], c[2], colB || col);
  };
  Overlay.prototype.line = function (a, b, col, colB) {
    if (this.nl + 2 > this.cap) return;
    this.v(this.lines, this.nl++, a[0], a[1], a[2], col);
    this.v(this.lines, this.nl++, b[0], b[1], b[2], colB || col);
  };
  // a line with real width (metres), flat in the ground plane
  Overlay.prototype.wline = function (a, b, wd, col, colB) {
    if (this.nt + 6 > this.cap) return;
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz);
    if (l < 1e-6) return;
    const nx = (-dz / l) * wd * 0.5,
      nz = (dx / l) * wd * 0.5,
      cb = colB || col,
      T = this.tris;
    this.v(T, this.nt++, a[0] - nx, a[1], a[2] - nz, col);
    this.v(T, this.nt++, a[0] + nx, a[1], a[2] + nz, col);
    this.v(T, this.nt++, b[0] + nx, b[1], b[2] + nz, cb);
    this.v(T, this.nt++, a[0] - nx, a[1], a[2] - nz, col);
    this.v(T, this.nt++, b[0] + nx, b[1], b[2] + nz, cb);
    this.v(T, this.nt++, b[0] - nx, b[1], b[2] - nz, cb);
  };
  Overlay.prototype.pt = function (a, col) {
    if (this.np + 1 > 8000) return;
    this.v(this.pts, this.np++, a[0], a[1], a[2], col);
  };
  Overlay.prototype.ring = function (x, z, r, y, col, seg, wd) {
    seg = seg || 40;
    let px = x + r,
      pz = z;
    for (let i = 1; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const nx = x + Math.cos(a) * r,
        nz = z + Math.sin(a) * r;
      if (wd) this.wline([px, y, pz], [nx, y, nz], wd, col);
      else this.line([px, y, pz], [nx, y, nz], col);
      px = nx;
      pz = nz;
    }
  };
  Overlay.prototype.arc = function (x, z, r, y, a0, a1, col, wd, seg) {
    seg = seg || 24;
    let pa = a0;
    for (let i = 1; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      this.wline(
        [x + Math.sin(pa) * r, y, z + Math.cos(pa) * r],
        [x + Math.sin(a) * r, y, z + Math.cos(a) * r],
        wd,
        col,
      );
      pa = a;
    }
  };
  Overlay.prototype.disc = function (x, z, r, y, col, seg, colE) {
    seg = seg || 32;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2;
      this.tri(
        [x, y, z],
        [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r],
        [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r],
        col,
        colE,
      );
    }
  };
  // a soft-edged oval lying on the ground, its long axis turned to (cs, sn): centre colour col, edge colour colE
  Overlay.prototype.oval = function (x, z, y, hl, hw, cs, sn, col, colE, seg) {
    seg = seg || 8;
    if (this.nt + seg * 3 > this.cap) return;
    const T = this.tris;
    let px = x + sn * hl,
      pz = z + cs * hl;
    for (let i = 1; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2,
        l = Math.cos(a) * hl,
        w = Math.sin(a) * hw,
        nx = x + sn * l + cs * w,
        nz = z + cs * l - sn * w;
      this.v(T, this.nt++, x, y, z, col);
      this.v(T, this.nt++, px, y, pz, colE);
      this.v(T, this.nt++, nx, y, nz, colE);
      px = nx;
      pz = nz;
    }
  };
  Overlay.prototype.box = function (ab, col) {
    const [a, b, c, d, e, f] = ab;
    const P = [
      [a, b, c],
      [d, b, c],
      [d, b, f],
      [a, b, f],
      [a, e, c],
      [d, e, c],
      [d, e, f],
      [a, e, f],
    ];
    const E = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (const [i, j] of E) this.line(P[i], P[j], col);
  };

  G.render = { Renderer, Overlay, MAT, MAXL };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
