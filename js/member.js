/* Member app: always signed in as the first sample member */
const $ = (s, r = document) => r.querySelector(s);
const { esc, date, day, daysTo } = SG;
const ID = 'SG-1001', view = $('#view');
const PAGES = { home: 'Home', workout: 'Workout', classes: 'Classes', progress: 'Progress', plan: 'Plan' };
const MEALS = [['Breakfast', 'Oats, fruit and eggs or paneer'], ['Lunch', 'Roti or rice, dal, sabzi and curd'], ['Snack', 'Roasted chana, fruit and nuts'], ['Dinner', 'Paneer, chicken or tofu with vegetables']];
const termText = t => t == 1 ? '1 month' : t + ' months';
let term = 3;
const PLANS = {
  Push: [['Bench press', 4, 8, 50], ['Shoulder press', 3, 10, 30], ['Incline dumbbell press', 3, 10, 20], ['Tricep pushdown', 3, 12, 25]],
  Pull: [['Deadlift', 4, 5, 90], ['Lat pulldown', 3, 10, 45], ['Seated row', 3, 10, 40], ['Barbell curl', 3, 12, 25]],
  Legs: [['Squat', 4, 8, 70], ['Leg press', 3, 12, 120], ['Leg curl', 3, 12, 35], ['Calf raise', 4, 15, 50]]
};
let split = Object.keys(PLANS)[new Date().getDay() % 3];
const me = d => d.members.find(m => m.id === ID);

let timer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 3200); }

const visitsThisMonth = m => m.visits.filter(v => v.slice(0, 7) === day().slice(0, 7)).length;
function logFor(d) {
  const k = `${ID}|${day()}|${split}`;
  return d.workouts[k] ||= PLANS[split].map(([, sets, , kg]) => ({ kg, done: Array(sets).fill(false) }));
}
const longDate = s => date(s, { day: 'numeric', month: 'long', year: 'numeric' });

const views = {
  home(d) {
    const m = me(d), here = d.today.list.some(x => x.member === ID), left = daysTo(m.end), n = visitsThisMonth(m);
    const now = new Date(), first = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7, len = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), set = new Set(m.visits), ym = day().slice(0, 8);
    return `<h1 class="hello">${here ? 'Good to see you' : 'Ready'}, ${esc(m.name.split(' ')[0])}${here ? '.' : '?'}</h1>
    <div class="home"><section class="pass"><span class="id">${m.id}</span><h2>${esc(m.name)}</h2>
      <p>${left < 0 ? `Plan ended on ${longDate(m.end)}` : `Plan runs until ${longDate(m.end)}`}</p>
      ${left < 0 ? `<a class="btn gold" href="#plan">Renew now</a>` : `<button class="btn gold" data-act="checkin" ${here ? 'disabled' : ''}>${here ? 'You’re checked in' : 'Check in'}</button>`}</section>
    <div class="stack"><section class="streak"><b class="num">${n}</b><p>${n === 1 ? 'visit' : 'visits'} in<br>${now.toLocaleDateString('en-IN', { month: 'long' })}</p></section>
      ${left <= 7 && left >= 0 ? `<section class="card"><h2>${left === 0 ? 'Your plan ends today' : `${left} day${left === 1 ? '' : 's'} left on your plan`}</h2><p class="sub">Renew here, or at the front desk.</p><a class="btn" href="#plan">Renew now</a></section>` : ''}
      <section class="card"><h2 style="margin-bottom:16px">This month</h2><div class="cal">${'<i class="pre"></i>'.repeat(first)}${[...Array(len)].map((_, i) => { const k = ym + String(i + 1).padStart(2, '0'); return `<i class="${set.has(k) ? 'on' : ''} ${k === day() ? 'today' : ''}" title="${set.has(k) ? 'Visited' : ''}">${i + 1}</i>`; }).join('')}</div></section></div></div>`;
  },
  workout(d) {
    const log = logFor(d), all = log.flatMap(x => x.done), done = all.filter(Boolean).length;
    const vol = log.reduce((a, x, i) => a + x.done.filter(Boolean).length * PLANS[split][i][2] * x.kg, 0);
    return `<h1 class="hello">${done === all.length ? 'That’s the lot.' : split + ' day'}</h1>
    <div class="splits">${Object.keys(PLANS).map(k => `<button data-split="${k}" aria-pressed="${k === split}">${k}</button>`).join('')}</div>
    <p style="margin-bottom:10px"><b class="num">${done} of ${all.length} sets</b>, ${vol.toLocaleString('en-IN')} kg moved</p><div class="meter"><i style="width:${done / all.length * 100}%"></i></div>
    ${PLANS[split].map(([name, , reps], i) => `<section class="ex"><div><h3>${name}</h3><p>${reps} reps a set</p><div class="load"><button data-kg="${i},-2.5" aria-label="Less weight on ${name}">−</button><output>${log[i].kg} kg</output><button data-kg="${i},2.5" aria-label="More weight on ${name}">+</button></div></div>
      <div class="sets">${log[i].done.map((v, s) => `<button data-set="${i},${s}" aria-pressed="${v}" aria-label="${name}, set ${s + 1}">${s + 1}</button>`).join('')}</div></section>`).join('')}
    <section class="card meals"><h2>Eat for it</h2>${MEALS.map(([a, b]) => `<div class="row"><div><b>${a}</b><small>${b}</small></div></div>`).join('')}</section>
    <p style="color:var(--mute);margin-top:16px">Sample workout and meals. Your trainer can change both.</p>`;
  },
  classes(d) {
    const wd = new Date().getDay(), women = /Women/.test(me(d).batch), list = d.classes.filter(c => c.days.includes(wd) && (women || c.id !== 'c2'));
    return `<h1 class="hello">On today</h1><div class="classes">${list.map(c => {
      const b = d.bookings.filter(x => x.cls === c.id && x.date === day()), mine = b.some(x => x.member === ID), left = c.cap - b.length;
      return `<section class="cls" style="background-image:url(img/${esc(c.img)}.webp)"><h2>${esc(c.name)}</h2><p>${SG.t12(c.time)}, ${left} spots left</p><button class="btn ${mine ? 'ghost' : 'gold'}" data-book="${esc(c.id)}" ${!mine && left < 1 ? 'disabled' : ''}>${mine ? 'Cancel my spot' : left < 1 ? 'Full' : 'Save my spot'}</button></section>`;
    }).join('') || '<p>No classes on Sunday. The floor is yours.</p>'}</div>`;
  },
  plan(d) {
    const m = me(d), wait = SG.pending(d).find(p => p.member === ID), mine = d.payments.filter(p => p.member === ID);
    return `<h1 class="hello">${daysTo(m.end) < 0 ? 'Your plan has ended' : 'Good until ' + date(m.end)}</h1><div class="home">
    ${wait ? `<section class="card"><h2>Waiting for the gym to confirm</h2><p class="sub">You sent ${SG.inr(wait.amount)} for ${termText(wait.term)}. Your plan extends as soon as the owner approves it.</p></section>`
    : `<section class="card"><h2>Renew your plan</h2><p class="sub">Demo only. Please don’t send real money.</p><form class="form" id="renew">
      <div class="terms">${[1, 3, 6, 12].map(t => `<label><input type="radio" name="term" value="${t}" ${t === term ? 'checked' : ''}><span><b class="num">${SG.inr(SG.price(m, t))}</b>${termText(t)}</span></label>`).join('')}</div>
      <label>How are you paying?<select name="mode"><option>UPI</option><option>Cash at the desk</option></select></label>
      <div class="upi form"><label>UPI reference number<input name="ref" placeholder="For the demo, type DEMO-1234" maxlength="40" required></label><label>Payment screenshot<input name="proof" type="file" accept="image/png,image/jpeg,image/webp" required></label></div>
      <p class="err" role="alert"></p><button class="btn gold">Send for approval</button></form></section>`}
    <section class="card"><h2>Your payments</h2>${mine.map(p => `<div class="row"><div><b class="num">${SG.inr(p.amount)}</b><small>${date(p.date)}, ${esc(p.mode)}</small></div>${p.status ? `<span class="tag ${p.status === 'pending' ? 'due' : 'off'}">${p.status === 'pending' ? 'Waiting' : 'Rejected'}</span>` : `<button class="btn ghost s" data-receipt="${esc(p.id)}">Receipt</button>`}</div>`).join('') || '<p class="empty">No payments yet.</p>'}</section></div>`;
  },
  progress(d) {
    const w = d.weights[ID] || [], diff = w.length > 1 ? +(w[w.length - 1].kg - w[0].kg).toFixed(1) : 0;
    return `<h1 class="hello">${diff ? `${Math.abs(diff)} kg ${diff < 0 ? 'down' : 'up'}` : 'Your progress'}</h1>
    <section class="card"><h2>Body weight</h2><p class="sub">Since ${date(w[0].date)}</p>${line(w)}
    <form class="inline" id="weigh"><input name="kg" type="number" step="0.1" min="25" max="300" required placeholder="Today’s weight in kg" aria-label="Today’s weight in kg"><button class="btn gold">Log it</button></form></section>`;
  }
};
function line(w) {
  const W = 900, H = 300, L = 44, R = 70, T = 24, B = 34, v = w.map(x => x.kg), lo = Math.floor(Math.min(...v) - 1), hi = Math.ceil(Math.max(...v) + 1);
  const t = w.map(x => +new Date(x.date)), span = (t[t.length - 1] - t[0]) || 1;
  const X = i => L + (t[i] - t[0]) / span * (W - L - R), Y = k => T + (hi - k) / (hi - lo) * (H - T - B);
  const marks = [lo, (lo + hi) / 2, hi];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Body weight: ${w.map(x => date(x.date) + ' ' + x.kg + ' kg').join(', ')}">
    ${marks.map(k => `<line x1="${L}" x2="${W - R}" y1="${Y(k)}" y2="${Y(k)}" stroke="#3a3128"/><text x="0" y="${Y(k) + 4}">${k}</text>`).join('')}
    <path class="l" d="M${w.map((x, i) => X(i) + ',' + Y(x.kg)).join('L')}"/>
    ${w.map((x, i) => `<g tabindex="0" data-tip="${date(x.date)}: ${x.kg} kg" data-x="${X(i) / W}" data-y="${Y(x.kg) / H}"><circle class="hit" cx="${X(i)}" cy="${Y(x.kg)}" r="24"/><circle class="d" cx="${X(i)}" cy="${Y(x.kg)}" r="6"/></g>`).join('')}
    <text class="v" x="${X(w.length - 1) + 14}" y="${Y(v[v.length - 1]) + 5}">${v[v.length - 1]} kg</text>
    <text x="${L}" y="${H - 6}">${date(w[0].date)}</text>${w.length > 1 ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${date(w[w.length - 1].date)}</text>` : ''}</svg><span class="tip"></span></div>`;
}

const page = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
function render() {
  const p = page();
  document.title = PAGES[p] + ', SG Fitness Gym';
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, t]) => `<a href="#${k}" ${k === p ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  view.innerHTML = views[p](SG.load());
  const c = $('.chart'); if (!c) return;
  const tip = $('.tip', c), show = e => { const g = e.target.closest('g'); if (!g) return; tip.textContent = g.dataset.tip; tip.style.left = g.dataset.x * 100 + '%'; tip.style.top = g.dataset.y * 100 + '%'; tip.classList.add('on'); };
  c.onpointerover = show; c.onfocusin = show; c.onpointerleave = c.onfocusout = () => tip.classList.remove('on');
}
// Re-render, then put keyboard focus back on the control that was used.
function again(sel) { render(); $(sel)?.focus({ preventScroll: true }); }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = b.dataset;
  if (s.act === 'checkin') { const r = SG.checkIn(ID); toast(r === 'ok' ? 'Checked in. Go lift something.' : 'You’re already checked in today.'); render(); }
  if (s.receipt) SG.receipt(SG.load().payments.find(p => p.id === s.receipt));
  if (s.split) { split = s.split; again(`[data-split="${split}"]`); }
  if (s.set) { const [i, n] = s.set.split(',').map(Number); let end; SG.update(d => { const l = logFor(d); l[i].done[n] = !l[i].done[n]; end = l.every(x => x.done.every(Boolean)); }); again(`[data-set="${s.set}"]`); if (end) toast('Every set done. Stronger than yesterday.'); }
  if (s.kg) { const [i, k] = s.kg.split(',').map(Number); SG.update(d => { const l = logFor(d)[i]; l.kg = Math.max(0, l.kg + k); }); again(`[data-kg="${s.kg}"]`); }
  if (s.book) {
    const on = SG.update(d => { const i = d.bookings.findIndex(x => x.cls === s.book && x.date === day() && x.member === ID); if (i >= 0) { d.bookings.splice(i, 1); return false; } d.bookings.push({ cls: s.book, date: day(), member: ID }); return true; });
    toast(on ? 'Spot saved.' : 'Spot cancelled.'); again(`[data-book="${s.book}"]`);
  }
});
// Shrink the screenshot so it fits in browser storage.
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .7);
}
async function sendPayment(f) {
  const err = $('.err', f), upi = f.mode.value === 'UPI', ref = upi ? f.ref.value.trim() : '', t = +f.term.value, btn = $('button', f);
  if (upi && SG.load().payments.some(p => p.ref && p.ref.toLowerCase() === ref.toLowerCase())) { err.textContent = 'That reference has already been used.'; return; }
  btn.disabled = true;
  let proof = '';
  if (upi) { try { proof = await shrink(f.proof.files[0]); } catch { err.textContent = 'That file didn’t open. Try a PNG or JPG screenshot.'; btn.disabled = false; return; } }
  SG.update(d => d.payments.unshift({ id: SG.uid('P'), member: ID, amount: SG.price(me(d), t), term: t, date: day(), mode: upi ? 'UPI' : 'Cash', ref, proof, status: 'pending' }));
  toast('Sent. The owner will confirm it.'); render();
}
document.addEventListener('change', e => {
  if (e.target.name === 'term') term = +e.target.value;
  if (e.target.name === 'mode') { const on = e.target.value === 'UPI', box = $('.upi'); box.hidden = !on; box.querySelectorAll('input').forEach(i => { i.required = on; }); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'renew') return sendPayment(e.target);
  const kg = Math.round(+e.target.kg.value * 10) / 10;
  SG.update(d => { const w = d.weights[ID], t = w.find(x => x.date === day()); if (t) t.kg = kg; else w.push({ date: day(), kg }); });
  toast(`${kg} kg logged.`); render();
});
addEventListener('hashchange', () => { render(); scrollTo(0, 0); view.focus({ preventScroll: true }); });
addEventListener('sg:change', () => { if (document.activeElement?.tagName !== 'INPUT') render(); });
render();
