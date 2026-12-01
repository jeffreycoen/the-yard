// Joins the page's code (in the order src/sources.json gives, through join.cjs) into shell.html and writes index.html.
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { names, sourceOf, SRC } = require('./join.cjs');
const code = names()
  .map((n) => sourceOf(n))
  .join('\n');
let build = '';
try {
  build = require('child_process').execSync('git rev-parse --short HEAD', { cwd: SRC }).toString().trim();
} catch (e) {}
// (version 152) the version number: the highest "(version N)" among the recent commit subjects (the Pages build fetches 200 of them)
let ver = 0;
try {
  for (const m of require('child_process')
    .execSync('git log -200 --format=%s', { cwd: SRC })
    .toString()
    .matchAll(/\(version (\d+)\)/g))
    ver = Math.max(ver, +m[1]);
} catch (e) {}
build = 'build ' + (build || 'local') + ' · ' + new Date().toISOString().slice(5, 16).replace('T', ' ') + ' UTC'; // which version the page is, shown small under the frame rate
const html = fs
  .readFileSync(SRC + '/shell.html', 'utf8')
  .replace('/*__CODE__*/', () => code)
  .replace('__BUILD__', build)
  .replace('__VER__', ver ? 'v' + ver : '');
fs.writeFileSync(SRC + '/index.html', html);
console.log('index.html', html.length, 'bytes');
