// The page's code, in the order it is joined. A plain name is one file. A unit with parts is one file's code kept as several files in a folder by job:
// the parts are joined in the listed order inside one shared block (they share their names, as one file would), so a part is not loaded alone.
// build.mjs uses this to write the page; the tools in Node use load() to run the same code.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const SRC = __dirname;
const OPEN = "(function (G) {\n  'use strict';\n",
  CLOSE = "})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);\n";
const ORDER = JSON.parse(fs.readFileSync(path.join(SRC, 'sources.json'), 'utf8'));
function unitOf(name) {
  return ORDER.find((u) => (typeof u === 'string' ? u : u.name) === name);
}
function sourceOf(name) {
  const u = unitOf(name);
  if (!u) throw new Error('no source named ' + name);
  if (typeof u === 'string') return fs.readFileSync(path.join(SRC, u), 'utf8');
  return OPEN + u.parts.map((p) => fs.readFileSync(path.join(SRC, u.dir, p), 'utf8')).join('\n') + CLOSE;
}
function names() {
  return ORDER.map((u) => (typeof u === 'string' ? u : u.name));
}
const loaded = new Set();
function load(list) {
  for (const n of list || names()) {
    if (loaded.has(n)) continue;
    loaded.add(n);
    const u = unitOf(n);
    if (typeof u === 'string') require(path.join(SRC, u));
    else vm.runInThisContext(sourceOf(n), { filename: path.join(SRC, u.dir, '(' + n + ', all parts joined)') });
  }
}
module.exports = { names, sourceOf, load, SRC };
