// page code, part: (version 121) THE JEEP'S FUEL GAUGE, shown while he sits in the jeep or stands within a few metres of it. The needle reads what is in the
// tank, from empty to its 57 litres, as the jeep's own gauge does; the litres are written under it as well. A red lamp lights when the tank is nearly dry,
// and a second word says whether the engine is running, coughing on the last of it, or dead.
const FUELG = { near: 4, low: 1 }; // metres from the jeep's side it shows within; litres under which the lamp lights
function fuelGauge(g) {
  let el = $('fuelg');
  const s = g.s,
    e = Gm.jeepOf(g),
    o = Gm.op(g);
  const show = !!(e && o && !s.over && (s.drive || Gm.jeepRel(g, e).d < FUELG.near));
  if (!el) {
    if (!show) return;
    el = document.createElement('div');
    el.id = 'fuelg';
    el.innerHTML =
      '<div class="fgh">FUEL <b></b></div><div class="fgd"><i></i><span>E</span><span>½</span><span>F</span></div><div class="fgl"><u></u><em></em></div>';
    const st = document.createElement('style');
    st.textContent =
      '#fuelg{position:fixed;left:10px;top:168px;z-index:8;width:116px;padding:5px 8px 6px;background:rgba(14,20,26,.84);border:1px solid #3a4148;border-radius:10px;color:#cfe8f0;font:700 10px/1.2 system-ui,sans-serif;letter-spacing:.06em;pointer-events:none}' +
      '#fuelg .fgh{display:flex;justify-content:space-between}#fuelg .fgh b{font-weight:800;color:#ff5a47}' +
      '#fuelg .fgd{position:relative;height:16px;margin-top:4px;border-bottom:2px solid #6c7a86;display:flex;justify-content:space-between;align-items:flex-end;color:#8a98a4;font-size:9px}' +
      '#fuelg .fgd span{transform:translateY(-3px)}#fuelg .fgd span:first-of-type{color:#ff7b6b}' +
      '#fuelg .fgd i{position:absolute;bottom:-2px;width:3px;height:19px;margin-left:-1px;background:#ffb347;border-radius:2px;box-shadow:0 0 4px rgba(255,170,60,.7);transition:left .4s}' +
      '#fuelg .fgl{display:flex;justify-content:space-between;margin-top:4px;font-weight:600;letter-spacing:.02em}#fuelg .fgl u{text-decoration:none}#fuelg .fgl em{font-style:normal;color:#9fb3c4}' ;
    document.head.appendChild(st);
    document.body.appendChild(el);
  }
  el.style.display = show ? 'block' : 'none';
  if (!show) return;
  {
    // (version 126) it sits just under the menu button, which moves down as the top bar gains lines; if that would reach the survivor card, it sits beside the button instead
    const mb = $('menu'),
      who = $('who');
    if (mb) {
      const m = mb.getBoundingClientRect(),
        h = el.offsetHeight || 64,
        lim = who && who.offsetParent ? who.getBoundingClientRect().top - 6 : innerHeight;
      let top = m.bottom + 8,
        left = m.left;
      if (top + h > lim) {
        top = m.top;
        left = m.right + 8;
      }
      el.style.top = Math.round(top) + 'px';
      el.style.left = Math.round(left) + 'px';
    }
  }
  const T = Gm.JEEP.tankL,
    f = Math.max(0, Math.min(T, e.fuel)),
    low = f < FUELG.low;
  el.querySelector('i').style.left = ((f / T) * 100).toFixed(1) + '%';
  el.querySelector('.fgh b').textContent = low ? '● LOW' : '';
  el.querySelector('u').textContent = (f < 10 ? f.toFixed(2) : f.toFixed(0)) + ' of ' + T + ' L';
  el.querySelector('em').textContent = !s.drive
    ? ''
    : e.on
      ? e.well < 0.006
        ? 'coughing'
        : 'running'
      : e.crank > 0
        ? 'cranking'
        : 'dead';
}
