import fs from 'fs';
const dir = new URL('.', import.meta.url).pathname;
const files = [
  'core.js',
  'mech.gen.js',
  'body.js',
  'lib.js',
  'game.js',
  'cam.js',
  'tests.js',
  'render.js',
  'scene.js',
  'app.js',
];
let code = files.map((f) => fs.readFileSync(dir + f, 'utf8')).join('\n');
if (fs.existsSync(dir + 'ref.js')) code = fs.readFileSync(dir + 'ref.js', 'utf8') + '\n' + code;
const html = fs.readFileSync(dir + 'shell.html', 'utf8').replace('/*__CODE__*/', () => code);
fs.writeFileSync(dir + 'index.html', html);
console.log('index.html', html.length, 'bytes');
