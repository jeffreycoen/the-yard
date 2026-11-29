// Joins the page's code (in the order src/sources.json gives, through join.cjs) into shell.html and writes index.html.
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { names, sourceOf, SRC } = require('./join.cjs');
const code = names()
  .map((n) => sourceOf(n))
  .join('\n');
const html = fs.readFileSync(SRC + '/shell.html', 'utf8').replace('/*__CODE__*/', () => code);
fs.writeFileSync(SRC + '/index.html', html);
console.log('index.html', html.length, 'bytes');
