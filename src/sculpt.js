// ===== sculpt.js : (trial models) making smooth meshes in code: lofted limbs and trunks, ellipsoids, tubes along a path, value noise for folds and wear. =====
// Drawing only. A mesh is built once (in metres, in the frame of the body it rides on) and handed to the renderer (render.js addMesh).
(function (G) {
  'use strict';
  // --- noise ---
  function h3(x, y, z) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise3(x, y, z) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z);
    let fx = x - ix,
      fy = y - iy,
      fz = z - iz;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(
      l(l(h3(ix, iy, iz), h3(ix + 1, iy, iz), fx), l(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), fx), fy),
      l(l(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), fx), l(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), fx), fy),
      fz,
    );
  }
  function fbm(x, y, z, o) {
    let s = 0,
      a = 0.5,
      f = 1;
    for (let i = 0; i < (o || 3); i++) {
      s += a * noise3(x * f, y * f, z * f);
      f *= 2.03;
      a *= 0.5;
    }
    return s;
  }
  const sm = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // a smooth curve through keys [[t, v0, v1, ...], ...] (t rising), read at t: Catmull-Rom between keys, held flat beyond the ends
  function curve(K) {
    return function (t) {
      if (t <= K[0][0]) return K[0].slice(1);
      const n = K.length;
      if (t >= K[n - 1][0]) return K[n - 1].slice(1);
      let i = 0;
      while (i < n - 2 && t > K[i + 1][0]) i++;
      const p0 = K[Math.max(0, i - 1)],
        p1 = K[i],
        p2 = K[i + 1],
        p3 = K[Math.min(n - 1, i + 2)],
        u = (t - p1[0]) / (p2[0] - p1[0]),
        u2 = u * u,
        u3 = u2 * u,
        out = [];
      for (let k = 1; k < p1.length; k++)
        out.push(
          0.5 *
            (2 * p1[k] +
              (-p0[k] + p2[k]) * u +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
              (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3),
        );
      return out;
    };
  }
  // --- geometry ---
  function Geo() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
  }
  // a grid surface: f(u, v) -> [x, y, z] for u, v in 0..1; col(u, v, P) -> [r, g, b, material or -1]; wrapU closes it round in u; normals smooth within it.
  // capped: the v = 0 and v = 1 rows are closed with a centre point each (for open lofts)
  Geo.prototype.surf = function (nu, nv, f, col, wrapU, capped, flip) {
    const base = this.p.length / 3,
      cu = wrapU ? nu : nu + 1,
      P = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i < cu; i++) {
        const u = i / nu,
          v = j / nv,
          q = f(u, v);
        P.push(q);
        this.p.push(q[0], q[1], q[2]);
        const c = col(u, v, q);
        this.c.push(c[0], c[1], c[2], c.length > 3 ? c[3] : -1);
      }
    const idx = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const i1 = wrapU ? (i + 1) % nu : i + 1,
          a = base + j * cu + i,
          b = base + j * cu + i1,
          c = base + (j + 1) * cu + i,
          d = base + (j + 1) * cu + i1;
        if (flip) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    if (capped)
      for (const j of [0, nv]) {
        let cx = 0,
          cy = 0,
          cz = 0;
        for (let i = 0; i < cu; i++) {
          const q = P[j * cu + i];
          cx += q[0] / cu;
          cy += q[1] / cu;
          cz += q[2] / cu;
        }
        const ci = this.p.length / 3;
        this.p.push(cx, cy, cz);
        const c0 = this.c.slice((base + j * cu) * 4, (base + j * cu) * 4 + 4);
        this.c.push(...c0);
        for (let i = 0; i < nu; i++) {
          const i1 = wrapU ? (i + 1) % nu : i + 1,
            a = base + j * cu + i,
            b = base + j * cu + i1;
          if ((j === 0) !== !!flip) idx.push(ci, b, a);
          else idx.push(ci, a, b);
        }
      }
    // smooth normals within this surface
    const vn = this.p.length / 3 - base,
      N = new Float32Array(vn * 3),
      p = this.p;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t],
        b = idx[t + 1],
        c = idx[t + 2],
        ux = p[b * 3] - p[a * 3],
        uy = p[b * 3 + 1] - p[a * 3 + 1],
        uz = p[b * 3 + 2] - p[a * 3 + 2],
        wx = p[c * 3] - p[a * 3],
        wy = p[c * 3 + 1] - p[a * 3 + 1],
        wz = p[c * 3 + 2] - p[a * 3 + 2],
        nx = uy * wz - uz * wy,
        ny = uz * wx - ux * wz,
        nz = ux * wy - uy * wx;
      for (const k of [a, b, c]) {
        N[(k - base) * 3] += nx;
        N[(k - base) * 3 + 1] += ny;
        N[(k - base) * 3 + 2] += nz;
      }
    }
    for (let k = 0; k < vn; k++) {
      const l = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1;
      this.n.push(N[k * 3] / l, N[k * 3 + 1] / l, N[k * 3 + 2] / l);
    }
    for (const k of idx) this.i.push(k);
    return this;
  };
  // A LOFT along y: rings from y0 to y1; prof(v) -> [rx, rz, cx, cz] (radii and centre at that height), shape(a, v) multiplies the radius at angle a
  // (a = 0 is +x, a = PI/2 is +z, the front); disp(x, y, z, a, v) adds a push out along the surface. Angle runs round so the outside faces out.
  Geo.prototype.loft = function (o) {
    const nu = o.nu || 20,
      nv = o.nv || 16,
      y0 = o.y0,
      y1 = o.y1,
      prof = o.prof,
      shape = o.shape,
      disp = o.disp;
    return this.surf(
      nu,
      nv,
      (u, v) => {
        const a = -u * Math.PI * 2,
          y = y0 + (y1 - y0) * v,
          P = prof(v),
          k = shape ? shape(a, v) : 1;
        let x = P[2] + Math.cos(a) * P[0] * k,
          z = P[3] + Math.sin(a) * P[1] * k,
          yy = y + (P[4] || 0);
        if (disp) {
          const d = disp(x, yy, z, a, v);
          x += Math.cos(a) * d;
          z += Math.sin(a) * d;
        }
        return [x, yy, z];
      },
      o.col || (() => [1, 1, 1, -1]),
      true,
      o.capped !== false,
    );
  };
  // an ellipsoid (or superellipsoid with e > 1 for a boxier shape) at c with radii r; deform(P, n) may move the point
  Geo.prototype.ell = function (c, r, col, o) {
    o = o || {};
    const e = o.e || 1,
      pw = (x, k) => Math.sign(x) * Math.pow(Math.abs(x), k);
    return this.surf(
      o.nu || 16,
      o.nv || 10,
      (u, v) => {
        const a = -u * Math.PI * 2,
          b = -Math.PI / 2 + v * Math.PI,
          cb = pw(Math.cos(b), 1 / e),
          sb = pw(Math.sin(b), 1 / e),
          ca = pw(Math.cos(a), 1 / e),
          sa = pw(Math.sin(a), 1 / e);
        let P = [c[0] + r[0] * cb * ca, c[1] + r[1] * sb, c[2] + r[2] * cb * sa];
        if (o.deform) P = o.deform(P, u, v);
        return P;
      },
      col || (() => [1, 1, 1, -1]),
      true,
      false,
    );
  };
  // a round tube through points pts [[x, y, z, r], ...], with its own frame carried along (parallel transport); ends closed
  Geo.prototype.tube = function (pts, col, o) {
    o = o || {};
    const nu = o.nu || 10,
      m = pts.length,
      fr = [];
    let prev = null;
    for (let k = 0; k < m; k++) {
      const a = pts[Math.max(0, k - 1)],
        b = pts[Math.min(m - 1, k + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const tl = Math.hypot(...t) || 1;
      t = t.map((x) => x / tl);
      let n;
      if (!prev) {
        n = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      } else n = prev;
      const d = n[0] * t[0] + n[1] * t[1] + n[2] * t[2];
      n = [n[0] - d * t[0], n[1] - d * t[1], n[2] - d * t[2]];
      const nl = Math.hypot(...n) || 1;
      n = n.map((x) => x / nl);
      const bb = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
      fr.push([n, bb]);
      prev = n;
    }
    return this.surf(
      nu,
      m - 1,
      (u, v) => {
        const k = Math.round(v * (m - 1)),
          q = pts[k],
          a = -u * Math.PI * 2,
          [n, bb] = fr[k],
          r = q[3],
          rz = q[4] == null ? r : q[4];
        return [
          q[0] + (n[0] * Math.cos(a) * r + bb[0] * Math.sin(a) * rz),
          q[1] + (n[1] * Math.cos(a) * r + bb[1] * Math.sin(a) * rz),
          q[2] + (n[2] * Math.cos(a) * r + bb[2] * Math.sin(a) * rz),
        ];
      },
      col || (() => [1, 1, 1, -1]),
      true,
      o.capped !== false,
      true,
    );
  };
  // a box with rounded edges: a superellipsoid, e about 3 to 6
  Geo.prototype.rbox = function (c, r, col, e, o) {
    return this.ell(c, r, col, Object.assign({ e: e || 4, nu: 24, nv: 14 }, o || {}));
  };
  // moves every vertex added since mark through fn (for bending or turning a finished piece)
  Geo.prototype.mark = function () {
    return this.p.length / 3;
  };
  Geo.prototype.xform = function (from, fn) {
    const p = this.p,
      n = this.n;
    for (let k = from; k < p.length / 3; k++) {
      const P = fn([p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]),
        e = 1e-3,
        Q = fn([p[k * 3] + n[k * 3] * e, p[k * 3 + 1] + n[k * 3 + 1] * e, p[k * 3 + 2] + n[k * 3 + 2] * e]);
      let nx = Q[0] - P[0],
        ny = Q[1] - P[1],
        nz = Q[2] - P[2];
      const l = Math.hypot(nx, ny, nz) || 1;
      p[k * 3] = P[0];
      p[k * 3 + 1] = P[1];
      p[k * 3 + 2] = P[2];
      n[k * 3] = nx / l;
      n[k * 3 + 1] = ny / l;
      n[k * 3 + 2] = nz / l;
    }
    return this;
  };
  // turn by angle about an axis through a point (axis 'x' | 'y' | 'z')
  function rotFn(ax, ang, c) {
    const cs = Math.cos(ang),
      sn = Math.sin(ang);
    c = c || [0, 0, 0];
    return (P) => {
      const x = P[0] - c[0],
        y = P[1] - c[1],
        z = P[2] - c[2];
      if (ax === 'x') return [P[0], c[1] + y * cs - z * sn, c[2] + y * sn + z * cs];
      if (ax === 'y') return [c[0] + x * cs + z * sn, P[1], c[2] - x * sn + z * cs];
      return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, P[2]];
    };
  }
  Geo.prototype.upload = function (R) {
    return R.addMesh(new Float32Array(this.p), new Float32Array(this.n), new Float32Array(this.c), new Uint32Array(this.i));
  };
  Geo.prototype.tris = function () {
    return this.i.length / 3;
  };
  G.sculpt = { Geo, noise3, fbm, curve, sm, rotFn };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
