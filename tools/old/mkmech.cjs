// builds walker.js from coldsnap's walker source (read only) plus the two local halves
const fs = require('fs'),
  path = require('path');
const src = process.argv[2] || '/home/user/coldsnap/src/engine/mech.js';
let s = fs.readFileSync(src, 'utf8');
const n0 = s.length;
s = s.replace(/^import [^\n]*\n/m, '');
s = s.replace(/^export (function|const|let) /gm, '$1 ');
const subs = { sin: 0, cos: 0, atan2: 0, asin: 0, acos: 0, tan: 0, exp: 0, atan: 0, pow: 0, hypot: 0 };
s = s.replace(/Math\.(sin|cos|atan2|asin|acos|tan|exp|atan|pow|hypot)\(/g, (m, f) => {
  subs[f]++;
  return 'fm.' + (f === 'hypot' ? 'hyp' : f) + '(';
});
if (/Math\.(log|cbrt|sinh|cosh|tanh|random|expm1|log2|log10|fround)/.test(s) || /Date\.|performance\./.test(s))
  throw new Error('unexpected call left in the walker source');
if (/^(import|export) /m.test(s)) throw new Error('module line left');
fs.writeFileSync(
  path.join(__dirname, '../../src', 'walker.js'),
  fs.readFileSync(path.join(__dirname, 'mech.pre.js'), 'utf8') +
    s +
    '\n' +
    fs.readFileSync(path.join(__dirname, 'mech.post.js'), 'utf8'),
);
console.log('walker.js built from', n0, 'bytes; replaced calls', JSON.stringify(subs));
