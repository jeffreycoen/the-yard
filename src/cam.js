// ===== cam.js : camera math and gesture logic. No DOM; outside the simulation. =====
(function (G) {
  'use strict';
  const PITCH = 0.72; // radians above the horizon (fixed)
  const CHASE_FAR = 60; // (version 158) the chase camera: how far round the point it looks at things are drawn, in metres
  function Camera() {
    this.tx = 0;
    this.tz = -20;
    this.yaw = 0.0;
    this.zoom = 12;
    this.w = 400;
    this.h = 800;
    this.minZoom = 3;
    this.maxZoom = 40;
    this.persp = 0; // (version 158) 1: the chase camera (a lens with perspective; see update)
    this.ty = 0;
    this.dist = 6;
    this.fov = 1.0;
    this.cpitch = 0.4;
    this.update();
  }
  Camera.prototype.update = function () {
    const pt = this.persp ? this.cpitch : PITCH,
      cp = Math.cos(pt),
      sp = Math.sin(pt),
      sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw);
    this.back = [sy * cp, sp, cy * cp];
    this.right = [cy, 0, -sy];
    const b = this.back,
      r = this.right;
    this.up = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
    this.halfH = this.zoom;
    this.halfW = (this.zoom * this.w) / this.h;
    if (this.persp) {
      // (version 158) THE CHASE CAMERA: a lens with perspective, set this.dist behind and above the point it looks at (tx, ty, tz). zoom is the half height of
      // the view at that point, so sizes in metres per pixel read as before there; halfW and halfH are wide, so the cutting of what is off the screen
      // (made for the flat view) leaves everything within CHASE_FAR of the point drawn
      this.ten = Math.tan(this.fov / 2);
      this.zoom = this.dist * this.ten;
      this.halfH = this.halfW = CHASE_FAR;
    }
  };
  Camera.prototype.viewProj = function (out) {
    if (this.persp) return this.viewProjP(out);
    // column-major 4x4: ortho of the camera frame centered at target
    const r = this.right,
      u = this.up,
      b = this.back,
      tx = this.tx,
      tz = this.tz,
      sx = 1 / this.halfW,
      sy = 1 / this.halfH,
      sz = -1 / 120;
    const dR = -(r[0] * tx + r[2] * tz),
      dU = -(u[0] * tx + u[2] * tz),
      dB = -(b[0] * tx + b[2] * tz);
    out[0] = r[0] * sx;
    out[4] = r[1] * sx;
    out[8] = r[2] * sx;
    out[12] = dR * sx;
    out[1] = u[0] * sy;
    out[5] = u[1] * sy;
    out[9] = u[2] * sy;
    out[13] = dU * sy;
    out[2] = b[0] * sz;
    out[6] = b[1] * sz;
    out[10] = b[2] * sz;
    out[14] = dB * sz;
    out[3] = 0;
    out[7] = 0;
    out[11] = 0;
    out[15] = 1;
    return out;
  };
  Camera.prototype.eyeAt = function () {
    // the chase camera's eye, from the point it looks at as it is now (so a shake of tx, tz moves it too)
    const b = this.back;
    return [this.tx + b[0] * this.dist, this.ty + b[1] * this.dist, this.tz + b[2] * this.dist];
  };
  Camera.prototype.viewProjP = function (out) {
    // (version 158) the chase camera's lens: looking along -back from the eye, fov high, near 0.15 m, far 250 m
    const r = this.right,
      u = this.up,
      b = this.back,
      e = this.eyeAt(),
      f = 1 / this.ten,
      fa = f * (this.h / this.w),
      n = 0.15,
      fr = 250,
      A2 = (fr + n) / (n - fr),
      B2 = (2 * fr * n) / (n - fr),
      re = r[0] * e[0] + r[1] * e[1] + r[2] * e[2],
      ue = u[0] * e[0] + u[1] * e[1] + u[2] * e[2],
      be = b[0] * e[0] + b[1] * e[1] + b[2] * e[2];
    out[0] = r[0] * fa;
    out[4] = r[1] * fa;
    out[8] = r[2] * fa;
    out[12] = -re * fa;
    out[1] = u[0] * f;
    out[5] = u[1] * f;
    out[9] = u[2] * f;
    out[13] = -ue * f;
    out[2] = b[0] * A2;
    out[6] = b[1] * A2;
    out[10] = b[2] * A2;
    out[14] = -be * A2 + B2;
    out[3] = -b[0];
    out[7] = -b[1];
    out[11] = -b[2];
    out[15] = be;
    return out;
  };
  Camera.prototype.project = function (x, y, z) {
    // world -> screen pixels
    if (this.persp) {
      const e = this.eyeAt(),
        dx = x - e[0],
        dy = y - e[1],
        dz = z - e[2],
        r = this.right,
        u = this.up,
        b = this.back,
        zv = -(b[0] * dx + b[1] * dy + b[2] * dz);
      if (zv < 0.05) return [-1e5, -1e5]; // behind the lens: off the screen
      const nx = (r[0] * dx + r[1] * dy + r[2] * dz) / (zv * this.ten * (this.w / this.h)),
        ny = (u[0] * dx + u[1] * dy + u[2] * dz) / (zv * this.ten);
      return [(nx + 1) * 0.5 * this.w, (1 - ny) * 0.5 * this.h];
    }
    const dx = x - this.tx,
      dy = y,
      dz = z - this.tz;
    const r = this.right,
      u = this.up;
    const nx = (r[0] * dx + r[1] * dy + r[2] * dz) / this.halfW,
      ny = (u[0] * dx + u[1] * dy + u[2] * dz) / this.halfH;
    return [(nx + 1) * 0.5 * this.w, (1 - ny) * 0.5 * this.h];
  };
  Camera.prototype.unproject = function (sx, sy, h) {
    // screen pixels -> world point on plane y=h
    h = h || 0;
    const nx = (sx / this.w) * 2 - 1,
      ny = 1 - (sy / this.h) * 2;
    if (this.persp) {
      // (version 158) along the ray from the eye through that pixel to the plane; above the horizon, the point CHASE_FAR out along the ground that way
      const r = this.right,
        u = this.up,
        b = this.back,
        e = this.eyeAt(),
        kx = nx * this.ten * (this.w / this.h),
        ky = ny * this.ten,
        d = [r[0] * kx + u[0] * ky - b[0], r[1] * kx + u[1] * ky - b[1], r[2] * kx + u[2] * ky - b[2]];
      let t = d[1] < -1e-4 ? (h - e[1]) / d[1] : 1e9;
      const fl = Math.hypot(d[0], d[2]) || 1;
      if (t * fl > CHASE_FAR * 2) t = (CHASE_FAR * 2) / fl;
      return [e[0] + d[0] * t, h, e[2] + d[2] * t];
    }
    const r = this.right,
      u = this.up,
      b = this.back;
    const p0 = [
      this.tx + r[0] * nx * this.halfW + u[0] * ny * this.halfH,
      r[1] * nx * this.halfW + u[1] * ny * this.halfH,
      this.tz + r[2] * nx * this.halfW + u[2] * ny * this.halfH,
    ];
    const t = (p0[1] - h) / b[1];
    return [p0[0] - b[0] * t, h, p0[2] - b[2] * t];
  };
  Camera.prototype.panPixels = function (dx, dy) {
    // move the target so the ground point under the finger follows it
    const a = this.unproject(this.w / 2, this.h / 2),
      c = this.unproject(this.w / 2 + dx, this.h / 2 + dy);
    this.tx -= c[0] - a[0];
    this.tz -= c[2] - a[2];
    this.clamp();
  };
  Camera.prototype.zoomAt = function (factor, sx, sy) {
    // keep the ground point under (sx,sy) fixed
    const before = this.unproject(sx, sy);
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom / factor));
    this.update();
    const after = this.unproject(sx, sy);
    this.tx += before[0] - after[0];
    this.tz += before[2] - after[2];
    this.clamp();
  };
  Camera.prototype.rotateAt = function (da, sx, sy) {
    const before = this.unproject(sx, sy);
    this.yaw += da;
    this.update();
    const after = this.unproject(sx, sy);
    this.tx += before[0] - after[0];
    this.tz += before[2] - after[2];
    this.clamp();
  };
  Camera.prototype.clamp = function () {
    const lx = 30,
      lz = 36;
    this.tx = Math.max(-lx, Math.min(lx, this.tx));
    this.tz = Math.max(-lz, Math.min(lz, this.tz));
  };
  Camera.prototype.resize = function (w, h) {
    this.w = w;
    this.h = h;
    this.maxZoom = Math.max(20, 40 * Math.max(1, h / w) * 0.75);
    this.update();
  };

  // Gestures: pure state machine. Callbacks: isUnit(x,y), aim(x,y), aimEnd(commit), pan(dx,dy), pinch(f,da,cx,cy), reset()
  function Gestures(cb) {
    this.cb = cb;
    this.p = new Map();
    this.mode = 'none';
    this.lastTap = -1e9;
    this.lastTapXY = [0, 0];
    this.moved = false;
  }
  Gestures.prototype.down = function (id, x, y, t) {
    this.p.set(id, { x, y, sx: x, sy: y });
    if (this.p.size === 1) {
      this.moved = false;
      this.t0 = t;
      if (this.cb.isUnit(x, y)) {
        this.mode = 'aim';
        this.cb.aim(x, y);
      } else this.mode = 'pan';
    } else if (this.p.size === 2) {
      if (this.mode === 'aim') {
        this.cb.aimEnd(false);
        this.mode = 'cancelled';
      } else {
        this.mode = 'pinch';
        const [a, b] = [...this.p.values()];
        this.pd = Math.hypot(b.x - a.x, b.y - a.y);
        this.pa = Math.atan2(b.y - a.y, b.x - a.x);
      }
    }
  };
  Gestures.prototype.move = function (id, x, y) {
    const q = this.p.get(id);
    if (!q) return;
    const dx = x - q.x,
      dy = y - q.y;
    q.x = x;
    q.y = y;
    if (Math.hypot(q.x - q.sx, q.y - q.sy) > 8) this.moved = true;
    if (this.mode === 'aim') this.cb.aim(x, y);
    else if (this.mode === 'pan' && this.p.size === 1) this.cb.pan(dx, dy);
    else if (this.mode === 'pinch' && this.p.size === 2) {
      const [a, b] = [...this.p.values()];
      const d = Math.hypot(b.x - a.x, b.y - a.y),
        an = Math.atan2(b.y - a.y, b.x - a.x);
      let da = an - this.pa;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      this.cb.pinch(d / (this.pd || d), da, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pd = d;
      this.pa = an;
    }
  };
  Gestures.prototype.up = function (id, x, y, t) {
    const q = this.p.get(id);
    if (!q) return;
    this.p.delete(id);
    if (this.mode === 'aim') {
      this.cb.aimEnd(true);
      this.mode = this.p.size ? 'cancelled' : 'none';
      return;
    }
    if (this.p.size === 0) {
      if (!this.moved && this.mode === 'pan') {
        if (t - this.lastTap < 320 && Math.hypot(x - this.lastTapXY[0], y - this.lastTapXY[1]) < 30) {
          this.cb.reset();
          this.lastTap = -1e9;
        } else {
          this.lastTap = t;
          this.lastTapXY = [x, y];
          if (this.cb.tap) this.cb.tap(x, y);
        }
      }
      this.mode = 'none';
    } else if (this.mode === 'pinch') this.mode = 'cancelled';
  };
  Gestures.prototype.cancel = function () {
    if (this.mode === 'aim') this.cb.aimEnd(false);
    this.p.clear();
    this.mode = 'none';
  };

  G.cam = { Camera, Gestures, PITCH };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
