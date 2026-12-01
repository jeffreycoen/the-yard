// game.js, part: the game saved as it stands, and put back. The parts are joined in the order src/sources.json lists and share one scope.
// (version 124) A refresh used to play the whole game again from its record of inputs, which takes as long as the physics took the first time.
// snapTake(g) copies the whole game as plain data instead, and snapRestore puts it back in a moment. It copies everything the game holds, found by
// walking it, so state added later is carried without anyone listing it. To keep that from going wrong without a sound, it refuses (throws) on
// anything it does not know how to copy exactly: a function other than the machine worlds' ground helpers, an object of a kind other than plain
// objects, arrays, Map, Set, World and whole typed arrays, a typed array that shares its memory with another, or a symbol. A refused or failed
// restore goes back to playing the record again, which is always kept beside the snapshot. tools/snap-test.cjs checks that a restored game goes
// on exactly as the original does, in a fresh process, against the game played again from its record.
const SNAP_V = 1;
const SNAP_K = '\u0001'; // the key that marks a copied object that is not a plain object or array
const SNAP_TA = {
  Float64Array,
  Float32Array,
  Int32Array,
  Uint32Array,
  Int16Array,
  Uint16Array,
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
};
const SNAP_FN = { heightAt: 1, normalAt: 1, mechStep: 1 }; // a machine world's ground helpers and its step cache: made again by Mx.bindField
function snapTake(g) {
  try {
    return snapTake1(g, false);
  } catch (e) {
    snapTake1(g, true); /* again, naming where: the fast pass builds no names */
    throw e;
  }
}
function snapTake1(g, named) {
  const memo = new Map(),
    bind = [];
  const at = (path, k) => (named ? path + k : '');
  const enc = (v, path) => {
    if (v === null || typeof v !== 'object') {
      if (typeof v === 'function') throw new Error('snapshot: a function at ' + path);
      if (typeof v === 'symbol') throw new Error('snapshot: a symbol at ' + path);
      return v;
    }
    let o = memo.get(v);
    if (o !== undefined) return o;
    const pr = Object.getPrototypeOf(v);
    if (ArrayBuffer.isView(v)) {
      const T = v.constructor && v.constructor.name;
      if (SNAP_TA[T] !== v.constructor) throw new Error('snapshot: a ' + T + ' at ' + path);
      if (v.byteOffset || v.byteLength !== v.buffer.byteLength)
        throw new Error('snapshot: a typed array sharing its memory at ' + path);
      let l = v.length;
      while (l > 0 && v[l - 1] === 0 && 1 / v[l - 1] > 0)
        l--; /* the zeros at the end are left off: most of each array is room not yet used */
      o = { [SNAP_K]: T, n: v.length, d: v.slice(0, l) };
      memo.set(v, o);
      return o;
    }
    if (pr === Map.prototype) {
      o = { [SNAP_K]: 'Map', e: [] };
      memo.set(v, o);
      for (const [k, x] of v) o.e.push([enc(k, at(path, '<key>')), enc(x, at(path, '<value>'))]);
      return o;
    }
    if (pr === Set.prototype) {
      o = { [SNAP_K]: 'Set', e: [] };
      memo.set(v, o);
      for (const k of v) o.e.push(enc(k, at(path, '<item>')));
      return o;
    }
    const arr = Array.isArray(v);
    if (!arr && pr !== Object.prototype && pr !== World.prototype)
      throw new Error(
        'snapshot: an object of an unknown kind (' +
          ((pr && pr.constructor && pr.constructor.name) || 'none') +
          ') at ' +
          path,
      );
    if (arr && pr !== Array.prototype) throw new Error('snapshot: an array of an unknown kind at ' + path);
    if (Object.getOwnPropertySymbols(v).length) throw new Error('snapshot: a symbol key at ' + path);
    const f = arr ? snapArr(v.length) : {};
    o = pr === World.prototype ? { [SNAP_K]: 'World', f } : f;
    memo.set(v, o);
    const keys = Object.keys(v);
    if (arr && keys.length === v.length) {
      for (let i = 0; i < v.length; i++) {
        const x = v[i];
        if (typeof x === 'function') throw new Error('snapshot: a function at ' + path + '[' + i + ']');
        f[i] = enc(x, at(path, '[' + i + ']'));
      }
      return o;
    }
    for (const k of keys) {
      if (k === SNAP_K && !arr) throw new Error('snapshot: the marker key at ' + path);
      const x = v[k];
      if (typeof x === 'function') {
        if (!SNAP_FN[k]) throw new Error('snapshot: a function at ' + path + '.' + k);
        continue;
      }
      f[k] = enc(x, at(path, '.' + k));
    }
    if (!arr && v.field && typeof v.field.heightAt === 'function')
      bind.push(o); /* a machine world: its helpers are made again on restore */
    return o;
  };
  const root = enc(g, named ? 'g' : '');
  return { v: SNAP_V, root, bind, hash: hashGame(g), steps: g.s.steps | 0, n: g.s.log ? g.s.log.length : 0 };
}
function snapRestore(snap) {
  if (!snap || snap.v !== SNAP_V) throw new Error('snapshot: not a snapshot this build can read');
  const memo = new Map();
  const dec = (o) => {
    if (o === null || typeof o !== 'object') return o;
    let v = memo.get(o);
    if (v !== undefined) return v;
    if (ArrayBuffer.isView(o)) throw new Error('snapshot: a bare typed array');
    const t = Array.isArray(o) ? undefined : o[SNAP_K];
    if (t === undefined) {
      v = Array.isArray(o) ? snapArr(o.length) : {};
      memo.set(o, v);
      for (const k of Object.keys(o)) v[k] = dec(o[k]);
      return v;
    }
    if (t === 'Map') {
      v = new Map();
      memo.set(o, v);
      for (const [k, x] of o.e) v.set(dec(k), dec(x));
      return v;
    }
    if (t === 'Set') {
      v = new Set();
      memo.set(o, v);
      for (const k of o.e) v.add(dec(k));
      return v;
    }
    if (t === 'World') {
      v = Object.create(World.prototype);
      memo.set(o, v);
      for (const k of Object.keys(o.f)) v[k] = dec(o.f[k]);
      return v;
    }
    const T = SNAP_TA[t];
    if (!T) throw new Error('snapshot: an unknown kind ' + t);
    v = new T(o.n);
    v.set(o.d);
    memo.set(o, v);
    return v;
  };
  const g = dec(snap.root);
  for (const b of snap.bind) Mx.bindField(dec(b));
  const h = hashGame(g);
  if (h !== snap.hash)
    throw new Error('snapshot: the restored game differs from the saved one (hash ' + h + ', saved ' + snap.hash + ')');
  return g;
}
function snapArr(n) {
  // an array of n slots filled in order, so it stays the packed kind of array the game's own arrays are, not one with holes
  const a = [];
  for (let i = 0; i < n; i++) a.push(undefined);
  return a;
}
