import { createScene } from './scene.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { GYM } = SG;

/* ------------------------------------------------ scroll choreography */
// Each key: [section, progress inside it, pose changes]. Progress 0 = section top at the
// top of the screen, 1 = section bottom at the bottom. Poses carry forward between keys.
const phone = () => innerWidth <= 820;
const base = {
  lift: { x: 0, y: 0, s: 0, rx: 0, ry: 0, rz: 0, ext: 0, load: 0 },
  bell: { x: 0, y: 3, s: 0, rx: 0, ry: 0, rz: 0 },
  disk: { x: -3, y: 0, s: 0, rx: 0, ry: 0, rz: 0 },
  ring: { x: 0, y: 0, s: 0, rx: 0, ry: 0, rz: 0, o: 1 }
};
const script = m => ({
  lift: [
    ['#hero', 0, m ? { x: 0, y: .3, s: 1.5, rx: .2, ry: .92, rz: .34 } : { x: .44, y: -.04, s: 1.3, rx: .2, ry: .92, rz: .34 }],
    ['#load', 0, { x: 0, y: m ? .1 : .12, s: 1.25, rx: 3.6, ry: .45, rz: -.12 }],
    ['#load', .13, { ext: 1, s: m ? 1.02 : 1.3, rx: 5, ry: .5, rz: 0 }],
    ['#load', .2, {}],
    ['#load', .34, { load: 1, ry: .62 }], ['#load', .4, {}],
    ['#load', .54, { load: 2, ry: -.55, rx: 6 }], ['#load', .6, {}],
    ['#load', .72, { load: 3, ry: -.7 }], ['#load', .78, {}],
    ['#load', .9, { load: 4, ry: .5, rx: 7 }], ['#load', 1, {}],
    ['#lift', .14, { y: -.72, ry: 0, s: m ? 1.05 : 1.35 }],
    ['#lift', .22, { y: -.78 }],
    ['#lift', .62, { y: 1.55, rx: 8 }],
    ['#lift', .7, { y: 2.7 }]
  ],
  ring: [
    // Scrolling flies you through the ring and on to the bar.
    ['#hero', 0, m ? { x: 0, y: .3, s: 2.35, ry: -.3, rx: .08 } : { x: .44, y: -.04, s: 1.95, ry: -.38, rx: .08 }],
    ['#hero', 1, { s: 3.4, x: m ? 0 : .3, ry: -.2 }],
    ['#load', 0, { x: 0, y: .1, s: 9, ry: 0, o: 0 }],
    ['#load', .02, { s: 0 }]
  ],
  bell: m ? [
    ['#batch', -.9, { x: 0, y: 2.5, s: 1.75, rz: -1.1, ry: -1.2 }],
    ['#batch', -.4, { y: -.1, rz: .4, ry: .3 }],
    ['#batch', 0, { y: .46, rz: -.2, ry: -.2 }],
    ['#batch', .9, { y: 1.9, rz: .2 }],
    ['#batch', 1.4, { y: 2.7 }]
  ] : [
    ['#batch', -.9, { x: .12, y: 2.5, s: 1.35, rz: -1.1, ry: -1.2 }],
    ['#batch', -.2, { y: .1, rz: .45, ry: .3 }],
    ['#batch', .3, { y: -.1, rz: -.25, ry: -.3 }],
    ['#batch', .9, { y: .2, rz: .2, ry: .5 }],
    ['#batch', 2.1, { y: 2.6, rz: -.4 }]
  ],
  disk: [
    ['#hours', -1.2, { x: m ? -2.2 : -1.8, y: m ? .5 : 0, s: m ? 2.2 : 2.15, ry: -1.35, rx: -5 }],
    ['#hours', .1, { x: m ? 0 : -.56, ry: -1.25, rx: 0 }],
    ['#hours', .7, { ry: -1.45, rx: .7 }],
    ['#hours', 1, {}],
    ['#hours', 2.3, { y: 2.7, rx: 2 }]
  ]
});

let tracks = {}, ranges = {};
function measure() {
  const vh = innerHeight;
  const box = {};
  const at = (sel, p) => {
    const b = box[sel] ||= (() => { const r = $(sel).getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; })();
    // Sections shorter than about two screens use a screen-based unit outside 0..1.
    const span = Math.max(b.h - vh, vh * .25);
    return b.top + (p < 0 ? p * vh : p > 1 ? span + (p - 1) * vh : p * span);
  };
  const s = script(phone());
  for (const name in s) {
    let pose = { ...base[name] };
    tracks[name] = s[name].map(([sel, p, d]) => ({ y: at(sel, p), pose: (pose = { ...pose, ...d }) }));
  }
  ranges = { load: [at('#load', 0), at('#load', 1)], lift: [at('#lift', 0), at('#lift', 1)] };
}
function sample(track, y) {
  if (y <= track[0].y) return { ...track[0].pose };
  const i = track.findIndex(k => k.y > y);
  if (i < 0) return { ...track[track.length - 1].pose };
  const a = track[i - 1], b = track[i];
  let t = clamp((y - a.y) / (b.y - a.y || 1)); t = t * t * (3 - 2 * t);
  const out = {};
  for (const k in a.pose) out[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * t;
  return out;
}

let scene = null;
const kg = $('#kg'), kgBox = $('.kg'), steps = [...$('#steps').children], shutter = $('.lift .pin');
const kilos = [20, 70, 120, 160, 180];
let born = 0;
let smooth = scrollY, last = performance.now(), mx = 0, my = 0, px = 0, py = 0, stepNow = -1;

function dom(pose, y) {
  const l = clamp(pose.load, 0, 4), i = Math.min(3, Math.floor(l));
  kg.textContent = Math.round(kilos[i] + (kilos[i + 1] - kilos[i]) * (l - i));
  kgBox.style.setProperty('--w', Math.round(200 + l * 175));
  kgBox.style.setProperty('--s', 60 + l * 12 + '%');
  const p = (y - ranges.load[0]) / (ranges.load[1] - ranges.load[0]);
  const step = p < -.02 ? -1 : p < .22 ? 0 : p < .42 ? 1 : p < .62 ? 2 : p < .8 ? 3 : 4;
  if (step !== stepNow) { steps.forEach((s, n) => s.classList.toggle('on', n === step)); stepNow = step; }

  const q = (y - ranges.lift[0]) / (ranges.lift[1] - ranges.lift[0]);
  // The bar is the bottom edge of a shutter: the photo starts exactly where the bar is.
  shutter.style.setProperty('--cut', q < .2 ? '100%' : clamp((1 - pose.y) * 50, 0, 100) + '%');
  shutter.style.setProperty('--zoom', clamp((q - .2) / .8));
  shutter.style.setProperty('--copy', clamp((q - .58) / .14));
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  smooth += (scrollY - smooth) * (calm ? 1 : 1 - Math.exp(-dt * 11));
  if (Math.abs(scrollY - smooth) < .2) smooth = scrollY;
  const poses = {};
  for (const n in tracks) poses[n] = sample(tracks[n], smooth);
  dom(poses.lift, smooth);
  if (!scene) return;
  if (!calm) {
    px += (mx - px) * .06; py += (my - py) * .06;
    const t = now / 1000, idle = 1 - clamp(smooth / (innerHeight * .8));
    poses.lift.y += Math.sin(t * 1.1) * .025 * idle;
    poses.lift.rx += t * .25 * idle;
    poses.lift.ry += px * .12; poses.lift.rz += py * .05 * idle;
    poses.bell.rz += Math.sin(t * 1.6) * .05;
    poses.ring.ry += px * .1;
    // The sign strikes like a real tube: two flickers, then on.
    const on = (now - born) / 1000;
    poses.ring.o *= on < .25 ? 0 : on < .33 ? .8 : on < .55 ? .08 : on < .62 ? 1 : on < .85 ? .25 : 1;
  }
  scene.render(poses);
}

async function start() {
  await Promise.race([document.fonts.load('900 100px Anybody'), new Promise(r => setTimeout(r, 1500))]);
  try { scene = createScene($('#gl')); } catch (e) { console.warn('3D unavailable, showing the page without it.', e); $('#gl').remove(); }
  measure();
  born = performance.now();
  let w = innerWidth;
  addEventListener('resize', () => {
    // Mobile address bars change only the height, so don't rebuild for that.
    if (innerWidth === w && phone()) return;
    w = innerWidth; scene?.resize(); measure();
  });
  addEventListener('load', measure);
  new ResizeObserver(measure).observe(document.body);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });
  requestAnimationFrame(frame);
}
start();

/* ------------------------------------------------ header */
let lastY = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 8) return;
  $('.top').classList.toggle('away', scrollY > lastY && scrollY > 200);
  $('.top').classList.toggle('solid', scrollY > innerHeight * .4);
  lastY = scrollY;
}, { passive: true });

/* ------------------------------------------------ barbell slider control */
function barbell(el, onInput, { steps: n, onRelease } = {}) {
  let v = 0, down = false;
  const set = x => { v = clamp(x); el.style.setProperty('--v', v); };
  const from = e => { const r = el.getBoundingClientRect(); return clamp((e.clientX - r.left - 38) / (r.width - 76)); };
  const go = x => { set(x); onInput(v); };
  el.addEventListener('pointerdown', e => { down = true; el.setPointerCapture(e.pointerId); go(from(e)); });
  el.addEventListener('pointermove', e => down && go(from(e)));
  const up = () => { if (!down) return; down = false; onRelease?.(v); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : d ? Math.round(v * (n - 1) + d) / (n - 1) : null;
    if (to === null) return;
    e.preventDefault(); go(to); onRelease?.(clamp(to));
  });
  return { set, get dragging() { return down; } };
}

/* ------------------------------------------------ programme reel */
const reel = $('#reel'), cards = [...reel.children];
const max = () => reel.scrollWidth - reel.clientWidth;
const reelbar = barbell($('#reelbar'), v => { reel.classList.add('drag'); reel.scrollLeft = v * max(); }, { steps: cards.length, onRelease: () => reel.classList.remove('drag') });
function onReel() {
  const v = max() ? reel.scrollLeft / max() : 0;
  if (!reelbar.dragging) reelbar.set(v);
  const n = Math.round(v * (cards.length - 1));
  $('#reelbar').setAttribute('aria-valuenow', n + 1);
  $('#reelbar').setAttribute('aria-valuetext', cards[n].querySelector('h3').textContent);
  const mid = innerWidth / 2;
  cards.forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--off', clamp((r.left + r.width / 2 - mid) / innerWidth, -1, 1)); });
}
reel.addEventListener('scroll', onReel, { passive: true }); addEventListener('resize', onReel); onReel();
let grab = null;
reel.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { grab = { x: e.clientX, s: reel.scrollLeft, v: 0, t: e.timeStamp }; reel.classList.add('drag'); } });
addEventListener('pointermove', e => {
  if (!grab) return;
  const next = grab.s + grab.x - e.clientX;
  grab.v = (next - reel.scrollLeft) / Math.max(1, e.timeStamp - grab.t); grab.t = e.timeStamp;
  reel.scrollLeft = next;
});
addEventListener('pointerup', () => {
  if (!grab) return;
  let v = grab.v * 16; grab = null;
  (function glide() {
    if (grab) return;
    if (calm || Math.abs(v) < .6) return reel.classList.remove('drag');
    reel.scrollLeft += v; v *= .94; requestAnimationFrame(glide);
  })();
});

/* ------------------------------------------------ hours */
const hm = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const short = t => SG.t12(t).replace(':00', '');
function hours() {
  const d = SG.load();
  const now = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const n = (+now.hour % 24) * 60 + +now.minute, o = hm(d.open), c = hm(d.close), open = n >= o && n < c;
  $('#hoursline').textContent = `${short(d.open)} to ${short(d.close)}`;
  $('#status').className = 'status' + (open ? ' open' : '');
  $('#status').textContent = open ? `Open now, closes at ${short(d.close)}` : `Closed now, opens at ${short(d.open)}`;
  $('#herostatus').className = 'status' + (open ? ' open' : '');
  $('#herostatus').textContent = $('#status').textContent;
  const [bar, mark] = $('#dayline').children;
  bar.style.left = o / 14.4 + '%'; bar.style.width = (c - o) / 14.4 + '%'; mark.style.left = n / 14.4 + '%';
}
hours(); setInterval(hours, 30000);

/* ------------------------------------------------ plans */
const terms = [1, 3, 6, 12];
let plan = 2;
const label = t => t === 1 ? '1 month' : t + ' months';
$('#ticks').innerHTML = terms.map((t, i) => `<button type="button" data-i="${i}">${label(t)}</button>`).join('');
const planbar = barbell($('#planbar'), v => showPlan(Math.round(v * 3), false), { steps: 4, onRelease: () => planbar.set(plan / 3) });
function showPlan(i, move = true) {
  plan = i;
  const { prices } = SG.load(), t = terms[i], price = prices[t], save = prices[1] * t - price;
  $('#price').textContent = SG.inr(price);
  $('#term').textContent = 'for ' + label(t);
  $('#per').textContent = t === 1 ? 'Try it for a month, no strings.' : `Works out to ${SG.inr(Math.round(price / t))} a month` + (save > 0 ? `. You save ${SG.inr(save)}.` : '.');
  $('#planbar').setAttribute('aria-valuenow', i); $('#planbar').setAttribute('aria-valuetext', `${label(t)}, ${SG.inr(price)}`);
  [...$('#ticks').children].forEach((b, n) => b.classList.toggle('on', n === i));
  if (move) planbar.set(i / 3);
}
$('#ticks').addEventListener('click', e => e.target.dataset.i && showPlan(+e.target.dataset.i));
showPlan(2);
addEventListener('sg:change', () => { hours(); showPlan(plan); });

/* ------------------------------------------------ contact */
const wa = text => `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(text)}`;
$('#address').innerHTML = GYM.address.map(SG.esc).join('<br>');
$('#phones').innerHTML = GYM.phones.map(p => `<a href="tel:+91${p}">${p.slice(0, 5)} ${p.slice(5)}</a>`).join('');
$('#map').href = GYM.map; $('#insta').href = GYM.instagram;
$('#dockcall').href = 'tel:+91' + GYM.phones[0];
$('#dockwa').href = wa('Hi, I want to know about SG Fitness Gym membership.');

const form = $('#lead');
$('#planbtn').addEventListener('click', () => { form.note.value = `Interested in the ${label(terms[plan])} plan`; });
$('[data-goal]').addEventListener('click', e => { form.goal.value = e.target.dataset.goal; });
form.addEventListener('submit', e => {
  e.preventDefault();
  const err = form.querySelector('.err'), done = form.querySelector('.done');
  const name = form.name.value.trim(), digits = form.phone.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  err.textContent = done.textContent = '';
  if (!name) { err.textContent = 'Please add your name so we know who to expect.'; return form.name.focus(); }
  if (!/^\d{10}$/.test(digits)) { err.textContent = 'That mobile number needs 10 digits.'; return form.phone.focus(); }
  SG.update(d => d.leads.unshift({ id: SG.uid('L'), name, phone: digits.slice(0, 5) + ' ' + digits.slice(5), goal: form.goal.value, note: form.note.value.trim(), status: 'new', date: SG.day() }));
  const text = `Hi, I'm ${name}. I'd like a free trial at SG Fitness Gym. Goal: ${form.goal.value}.`;
  done.innerHTML = `Trial request saved, ${SG.esc(name.split(' ')[0])}. In this demo it appears in the admin panel under Enquiries. <a href="${wa(text)}" target="_blank" rel="noopener">Message the gym on WhatsApp</a>`;
  form.reset();
});
