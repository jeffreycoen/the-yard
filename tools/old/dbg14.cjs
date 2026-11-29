for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  h = G.tests._h;
for (const [w, p] of [
  ['hunt', 4],
  ['hatchet', 5],
  ['hatchet', 3],
]) {
  const x = h.hitOnce(12345, 'dead', 0, w, p);
  console.log(w, p, x.ok, x.e.limp, x.e.st, x.e.crawl, x.hash === x.pvHash);
}
for (const w of ['knife', 'pipe', 'hatchet'])
  for (const sd of [0, 1, 2])
    for (const p of [3, 5, 4, 6]) {
      const x = h.hitOnce(12345, 'dead', sd, w, p);
      console.log(w, 'side', sd, 'part', p, x.e.limp.join(''), x.e.st, x.e.crawl | 0, x.e.push);
    }
