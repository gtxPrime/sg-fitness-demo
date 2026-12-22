/* Admin panel: hash-routed views over the shared demo data in data.js */
const $ = (s, r = document) => r.querySelector(s);
const { esc, inr, date, day, daysTo } = SG;
const view = $('#view'), dlg = $('#dlg');
const PAGES = { today: 'Today', members: 'Members', enquiries: 'Enquiries', payments: 'Payments', whatsapp: 'WhatsApp', classes: 'Classes', settings: 'Prices and hours' };
const LANES = { new: 'New', called: 'Called', trial: 'Trial done', joined: 'Joined' };
const NEXT = { new: ['called', 'Mark as called'], called: ['trial', 'Mark trial done'], trial: ['joined', 'Add as member'] };
const termText = t => t == 1 ? '1 month' : t + ' months';
const AUTO = {
  welcome: ['Welcome message', 'Hi Aarav, welcome to SG Fitness Gym. Your member ID is SG-1001. See you on the floor.'],
  reminder: ['Renewal reminder, 3 days before', 'Hi Aarav, your plan ends in 3 days. Renew in the app or at the front desk.'],
  receipt: ['Payment receipt', 'Hi Aarav, we have received your payment. Your receipt is in the app.'],
  expiry: ['Plan expired', 'Hi Aarav, your plan ended today. Come back this week and keep your streak.']
};
const ui = { q: '', filter: 'all' };

let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3200); }

function state(m) {
  const d = daysTo(m.end);
  return d < 0 ? { k: 'expired', c: 'off', t: `Expired ${-d} day${d === -1 ? '' : 's'} ago` }
    : d <= 7 ? { k: 'due', c: 'due', t: d === 0 ? 'Ends today' : `${d} day${d === 1 ? '' : 's'} left` }
    : { k: 'active', c: '', t: 'Active' };
}

/* One series, one colour. Values are labelled and also shown on hover or focus. */
function bars(rows, fmt, label, W = 640) {
  const H = 220, base = H - 28, top = Math.max(1, ...rows.map(r => r.v)), slot = W / rows.length, w = Math.min(34, slot * .6);
  const peak = rows.findIndex(r => r.v === top);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${esc(rows.map(r => r.name + ' ' + fmt(r.v)).join(', '))}">
    <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#ddd5c8"/>
    ${rows.map((r, i) => {
      const h = r.v / top * (base - 28), x = i * slot + (slot - w) / 2, y = base - h, k = Math.min(4, h);
      return `<g tabindex="0" data-tip="${esc(r.name + ': ' + fmt(r.v))}" data-x="${(x + w / 2) / W}" data-y="${y / H}">
        <rect class="hit" x="${i * slot}" y="0" width="${slot}" height="${H}"/>
        ${h ? `<path class="b" d="M${x},${base}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${base}Z"/>` : ''}
        ${i === peak && r.v ? `<text class="v" x="${x + w / 2}" y="${y - 8}" text-anchor="middle">${fmt(r.v)}</text>` : ''}
        ${r.tick === '' ? '' : `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${esc(r.tick || r.name)}</text>`}</g>`;
    }).join('')}</svg><span class="tip"></span></div>`;
}
function tips() {
  document.querySelectorAll('.chart').forEach(c => {
    const tip = $('.tip', c), show = e => { const g = e.target.closest('g'); if (!g) return; tip.textContent = g.dataset.tip; tip.style.left = g.dataset.x * 100 + '%'; tip.style.top = g.dataset.y * 100 + '%'; tip.classList.add('on'); };
    c.onpointerover = show; c.onfocusin = show; c.onpointerleave = c.onfocusout = () => tip.classList.remove('on');
  });
}
const revenue = d => {
  const weeks = [...Array(8)].map((_, i) => ({ from: day(-7 * (8 - i) + 1), to: day(-7 * (7 - i)), v: 0 }));
  SG.paid(d).forEach(p => { const w = weeks.find(w => p.date >= w.from && p.date <= w.to); if (w) w.v += p.amount; });
  return weeks.map((w, i) => ({ name: `${date(w.from)} to ${date(w.to)}`, tick: i % 2 ? date(w.to) : '', v: w.v }));
};

const views = {
  today(d) {
    const due = d.members.filter(m => daysTo(m.end) <= 7).sort((a, b) => a.end.localeCompare(b.end));
    const month = SG.paid(d).filter(p => p.date.slice(0, 7) === day().slice(0, 7)).reduce((a, p) => a + p.amount, 0);
    const [o, c] = [d.open, d.close].map(t => +t.slice(0, 2));
    const hrs = []; for (let h = Math.min(o, ...d.today.list.map(x => x.hour)); h <= Math.max(c, ...d.today.list.map(x => x.hour)); h++) hrs.push({ name: SG.t12(h + ':00').replace(':00', ''), tick: (h - o) % 3 ? '' : undefined, v: d.today.list.filter(x => x.hour === h).length });
    const n = d.today.list.length;
    return `<div class="bar"><h1>${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</h1><button class="btn gold" data-act="add">Add member</button></div>
    <section class="desk"><div class="desk-in"><h2>Who just walked in?</h2>
      <input id="desk" type="search" placeholder="Type a name or member ID" aria-label="Check in a member" autocomplete="off"><div class="hits" id="hits"></div></div>
      <div class="floor"><strong class="num">${n}</strong><p>${n === 1 ? 'member has' : 'members have'} checked in today</p></div></section>
    <section class="facts num"><a href="#members"><b>${d.members.filter(m => daysTo(m.end) >= 0).length}</b><span>active members</span></a>
      <a href="#members" data-filter="due"><b>${due.filter(m => daysTo(m.end) >= 0).length}</b><span>renewals due this week</span></a>
      <a href="#payments"><b>${inr(month)}</b><span>collected this month</span></a>
      <a href="#enquiries"><b>${d.leads.filter(l => l.status === 'new').length}</b><span>enquiries to call back</span></a></section>
    <div class="two"><section class="card"><h2>Check-ins by hour</h2><p class="sub">Today, by the hour they walked in</p>${bars(hrs, v => v, 'Check-ins by hour')}</section>
    <section class="card"><h2>Renew these first</h2><p class="sub">Expired, or ending within 7 days</p>${due.map(m => { const s = state(m); return `<div class="row"><div><b>${esc(m.name)}</b><small class="${s.c === 'off' ? 'late' : ''}">${s.t}</small></div><button class="btn ghost s" data-act="remind" data-id="${m.id}">Copy reminder</button><button class="btn s" data-act="renew" data-id="${m.id}">Renew</button></div>`; }).join('') || '<p class="empty">Nobody is due. Enjoy it.</p>'}</section></div>`;
  },
  members(d) {
    const seg = { all: 'All', active: 'Active', due: 'Due soon', expired: 'Expired' };
    return `<div class="bar"><h1>Members</h1><button class="btn ghost" data-act="export">Export CSV</button><button class="btn gold" data-act="add">Add member</button></div>
    <div class="tools"><input id="q" type="search" placeholder="Search name, ID or phone" aria-label="Search members" value="${esc(ui.q)}"><div class="seg">${Object.entries(seg).map(([k, t]) => `<button data-seg="${k}" aria-pressed="${ui.filter === k}">${t}</button>`).join('')}</div></div>
    <div class="tbl members"><table><thead><tr><th>Member</th><th>Status</th><th>Plan</th><th>Batch</th><th>Ends</th></tr></thead><tbody id="rows">${rows(d)}</tbody></table></div>`;
  },
  enquiries(d) {
    return `<div class="bar"><h1>Enquiries</h1></div><p style="margin:-14px 0 22px;color:var(--mute)">Trial requests from the website land here.</p>
    <div class="board">${Object.entries(LANES).map(([k, t]) => { const L = d.leads.filter(l => l.status === k); return `<section class="lane"><h2>${t}<span class="num">${L.length}</span></h2>${L.map(l => `<article class="lead"><b>${esc(l.name)}</b><p>${esc(l.goal)}, ${date(l.date)}</p><p><a href="tel:${esc(l.phone.replace(/\s/g, ''))}">${esc(l.phone)}</a></p>${l.note ? `<p>${esc(l.note)}</p>` : ''}${NEXT[k] ? `<button class="btn s ${k === 'trial' ? 'gold' : 'ghost'}" data-act="lead" data-id="${esc(l.id)}">${NEXT[k][1]}</button>` : ''}</article>`).join('') || '<p class="empty">Nothing here.</p>'}</section>`; }).join('')}</div>`;
  },
  payments(d) {
    const sum = l => l.reduce((a, p) => a + p.amount, 0), inn = sum(SG.paid(d)), out = sum(d.expenses), wait = SG.pending(d);
    const who = p => { const m = find(p.member); return `<b>${esc(m ? m.name : 'Removed member')}</b>`; };
    return `<div class="bar"><h1>Payments</h1><button class="btn ghost" data-act="expense">Add expense</button></div>
    ${wait.length ? `<section class="card wait"><h2>${wait.length} waiting for your OK</h2><p class="sub">Members sent these from the app. Check your bank before approving.</p>${wait.map(p => `<div class="row"><div>${who(p)}<small>${esc(p.mode)}${p.ref ? ', ref ' + esc(p.ref) : ''}, ${termText(p.term)}</small></div><b class="num">${inr(p.amount)}</b><button class="btn gold s" data-act="review" data-id="${esc(p.id)}">Review</button></div>`).join('')}</section>` : ''}
    <div class="two"><section class="tbl"><table><thead><tr><th>Member</th><th>Date</th><th>Paid by</th><th class="right">Amount</th><th></th></tr></thead><tbody>
      ${d.payments.filter(p => p.status !== 'pending').slice(0, 30).map(p => `<tr><td>${who(p)}<small>${esc(p.member)}</small></td><td>${date(p.date)}</td><td>${esc(p.mode)}</td><td class="right num"><b>${inr(p.amount)}</b></td><td>${p.status === 'rejected' ? '<span class="tag off">Rejected</span>' : `<button class="btn ghost s" data-act="receipt" data-id="${esc(p.id)}">Receipt</button>`}</td></tr>`).join('')}</tbody></table></section>
      <div class="stack"><section class="card"><h2>${inr(inn)}</h2><p class="sub">Collected so far. Bars show the last 8 weeks.</p>${bars(revenue(d), inr, 'Collected per week', 400)}</section>
      <section class="card"><h2>${inr(inn - out)} left</h2><p class="sub">After ${inr(out)} of expenses</p>${d.expenses.map(e => `<div class="row"><div><b>${esc(e.name)}</b><small>${date(e.date)}</small></div><span class="num">${inr(e.amount)}</span></div>`).join('')}</section></div></div>`;
  },
  whatsapp(d) {
    return `<div class="bar"><h1>WhatsApp</h1></div><section class="card"><p class="sub">Choose what members get automatically. This is a demo, so nothing is actually sent.</p>
    ${Object.entries(AUTO).map(([k, [t, msg]]) => `<div class="row auto"><div><b>${t}</b><p>${msg}</p></div><button class="switch" role="switch" aria-checked="${d.auto[k]}" aria-label="${t}" data-act="auto" data-id="${k}"><i></i></button></div>`).join('')}</section>`;
  },
  classes(d) {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], now = new Date().getDay();
    return `<div class="bar"><h1>Classes</h1></div><div class="week"><span></span>${names.map((n, i) => `<span class="${i + 1 === now ? 'now' : ''}">${n}${i + 1 === now ? ', today' : ''}</span>`).join('')}
    ${d.classes.map(c => `<span>${SG.t12(c.time)}</span>${names.map((_, i) => { const on = c.days.includes(i + 1), t = on && i + 1 === now, b = d.bookings.filter(x => x.cls === c.id && x.date === day()).length; return on ? `<div class="slot ${t ? 'today' : ''}"><b>${esc(c.name)}</b><small>${t ? `${b} of ${c.cap} booked` : `${c.cap} spots`}</small></div>` : '<div class="slot none"></div>'; }).join('')}`).join('')}</div>
    <p class="empty">Bookings made in the member app show up in today’s column. This timetable is a sample.</p>`;
  },
  settings(d) {
    return `<div class="bar"><h1>Prices and hours</h1></div><section class="card"><p class="sub">Save here and the website updates straight away.</p>
    <form class="form" id="settings"><div class="pair">${[1, 3, 6, 12].map(t => `<label>${termText(t)} (₹)<input name="p${t}" type="number" min="1" max="999999" required value="${d.prices[t]}"></label>`).join('')}</div>
    <div class="pair"><label>Opens<input name="open" type="time" required value="${d.open}"></label><label>Closes<input name="close" type="time" required value="${d.close}"></label></div><p class="err" role="alert"></p>
    <div><button class="btn gold">Save changes</button> <a class="btn ghost" href="index.html#plans" target="_blank">See it on the website</a></div></form></section>`;
  }
};

function rows(d) {
  const q = ui.q.trim().toLowerCase();
  const list = d.members.filter(m => (ui.filter === 'all' || state(m).k === ui.filter || (ui.filter === 'active' && state(m).k === 'due')) && (m.name + m.id + m.phone.replace(/\s/g, '') + m.phone).toLowerCase().includes(q));
  return list.map(m => { const s = state(m); return `<tr data-id="${m.id}"><td><button class="link">${esc(m.name)}</button><small>${m.id}</small></td><td><span class="tag ${s.c}">${s.t}</span></td><td>${termText(m.term)}</td><td>${esc(m.batch)}</td><td>${date(m.end, { day: 'numeric', month: 'short', year: 'numeric' })}</td></tr>`; }).join('')
    || '<tr><td colspan="5" class="empty">No members match. Try another name or filter.</td></tr>';
}

const page = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'today';
function render() {
  const d = SG.load(), p = page(), fresh = d.leads.filter(l => l.status === 'new').length;
  document.title = PAGES[p] + ', SG Fitness admin';
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, t]) => `<a href="#${k}" ${k === p ? 'aria-current="page"' : ''}>${t}${k === 'enquiries' && fresh ? `<em>${fresh}</em>` : ''}${k === 'payments' && SG.pending(d).length ? `<em>${SG.pending(d).length}</em>` : ''}</a>`).join('');
  view.innerHTML = views[p](d);
  if (p === 'today') hits('');
  tips();
}
function hits(q) {
  const d = SG.load(); q = q.trim().toLowerCase();
  const inside = new Set(d.today.list.map(x => x.member));
  const list = q ? d.members.filter(m => (m.name + ' ' + m.id).toLowerCase().includes(q)).slice(0, 3) : [];
  $('#hits').innerHTML = list.map(m => { const s = state(m), here = inside.has(m.id); return `<button data-act="checkin" data-id="${m.id}"><span><b>${esc(m.name)}</b><small>${m.id}, ${s.t.toLowerCase()}</small></span><span>${here ? 'Already in' : s.k === 'expired' ? 'Renew first' : 'Check in'}</span></button>`; }).join('')
    || `<p class="msg">${q ? 'No member by that name. Add them from the button above.' : 'Start typing and press the name. Expired plans get flagged before they reach the rack.'}</p>`;
}

/* ---------------------------------------------- side panel */
const open = html => { dlg.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button>${html}`; if (!dlg.open) dlg.showModal(); };
const field = (l, n, a = '') => `<label>${l}<input name="${n}" ${a}></label>`;
const planOptions = (sel = 3, m) => [1, 3, 6, 12].map(t => `<option value="${t}" ${t == sel ? 'selected' : ''}>${termText(t)}, ${inr(SG.price(m, t))}</option>`).join('');
const modes = '<label>Paid by<select name="mode"><option>UPI</option><option>Cash</option><option>Card</option></select></label>';

function addForm(lead) {
  open(`<h2>Add member</h2><p>${lead ? 'From the website enquiry.' : 'They can train as soon as you save.'}</p><form class="form" data-form="add" data-lead="${lead ? esc(lead.id) : ''}" style="margin-top:22px">
    ${field('Name', 'name', `required value="${lead ? esc(lead.name) : ''}"`)}${field('Mobile number', 'phone', `type="tel" required value="${lead ? esc(lead.phone) : ''}"`)}
    <label>Plan<select name="term">${planOptions()}</select></label>
    <label>Batch<select name="batch"><option>Morning</option><option>Evening</option><option ${lead && /Women/.test(lead.goal) ? 'selected' : ''}>Women’s batch</option></select></label>${modes}
    <p class="err" role="alert"></p><button class="btn gold">Take payment and add</button></form>`);
}
function renewForm(m) {
  open(`<h2>Renew ${esc(m.name)}</h2><p>${state(m).t}. The new plan starts ${daysTo(m.end) < 0 ? 'today' : 'when this one ends'}.</p><form class="form" data-form="renew" data-id="${m.id}" style="margin-top:22px"><label>Plan<select name="term">${planOptions(m.term, m)}</select></label>${modes}<button class="btn gold">Take payment and renew</button></form>`);
}
function profile(m) {
  const s = state(m), set = new Set(m.visits);
  open(`<h2>${esc(m.name)}</h2><span class="tag ${s.c}">${s.t}</span>
    <dl><dt>Member ID</dt><dd>${m.id}</dd><dt>Phone</dt><dd>${esc(m.phone)}</dd><dt>Plan</dt><dd>${termText(m.term)}, until ${date(m.end, { day: 'numeric', month: 'long', year: 'numeric' })}</dd><dt>Batch</dt><dd>${esc(m.batch)}</dd><dt>Goal</dt><dd>${esc(m.goal)}</dd></dl>
    <div class="acts"><button class="btn gold" data-act="checkin" data-id="${m.id}">Check in</button><button class="btn" data-act="renew" data-id="${m.id}">Renew</button><button class="btn ghost" data-act="remind" data-id="${m.id}">Copy reminder</button></div>
    <details><summary>Set their own prices</summary><form class="form" data-form="custom" data-id="${m.id}"><div class="pair">${[1, 3, 6, 12].map(t => `<label>${termText(t)} (₹)<input name="c${t}" type="number" min="0" max="999999" placeholder="${SG.load().prices[t]}" value="${m.custom?.[t] ?? ''}"></label>`).join('')}</div><p class="sub">Leave blank to use the standard price.</p><button class="btn">Save prices</button></form></details>
    <h3 style="font-size:20px;margin-bottom:12px">Last 5 weeks</h3><div class="cal">${[...Array(35)].map((_, i) => { const k = day(i - 34); return `<i class="${set.has(k) ? 'on' : ''}" title="${date(k)}${set.has(k) ? ', visited' : ''}">${+k.slice(8)}</i>`; }).join('')}</div>`);
}

/* ---------------------------------------------- actions */
const find = id => SG.load().members.find(m => m.id === id);
const acts = {
  add: () => addForm(), close: () => dlg.close(),
  renew: id => renewForm(find(id)),
  checkin(id) {
    const m = find(id), r = SG.checkIn(id);
    if (r === 'expired') { toast(`${m.name}’s plan has expired. Renew it first.`); return renewForm(m); }
    toast(r === 'ok' ? `${m.name} is checked in.` : `${m.name} already checked in today.`);
    if (dlg.open) dlg.close(); render(); $('#desk')?.focus();
  },
  receipt: id => SG.receipt(SG.load().payments.find(p => p.id === id)),
  review(id) {
    const p = SG.load().payments.find(x => x.id === id), m = find(p.member);
    open(`<h2>${inr(p.amount)}</h2><p>${esc(m ? m.name : p.member)}, ${termText(p.term)}. ${esc(p.mode)}${p.ref ? ', ref ' + esc(p.ref) : ''}.</p>
      ${/^data:image\/(jpeg|png|webp);base64,/.test(p.proof || '') ? `<img class="proof" src="${esc(p.proof)}" alt="Payment screenshot sent by the member">` : '<p class="noproof">No screenshot attached.</p>'}
      <form class="form" data-form="approve" data-id="${esc(p.id)}"><label class="tick"><input type="checkbox" required> I can see this money in the bank or till</label><button class="btn gold">Approve and renew</button></form>
      <button class="btn ghost" style="margin-top:12px;width:100%" data-act="reject" data-id="${esc(p.id)}">Reject</button>`);
  },
  reject(id) { SG.update(d => { d.payments.find(p => p.id === id).status = 'rejected'; }); dlg.close(); render(); toast('Payment rejected. The plan was not renewed.'); },
  expense: () => open(`<h2>Add expense</h2><form class="form" data-form="expense" style="margin-top:22px">${field('What was it for?', 'name', 'required')}${field('Amount (₹)', 'amount', 'type="number" min="1" max="9999999" required')}<button class="btn gold">Save expense</button></form>`),
  auto(k) { SG.update(d => { d.auto[k] = !d.auto[k]; }); render(); $(`[data-act=auto][data-id=${k}]`).focus(); },
  export() {
    // A leading quote stops spreadsheets from running a name as a formula.
    const cell = x => '"' + String(x).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    SG.download('sg-members-demo.csv', '\ufeff' + [['ID', 'Name', 'Phone', 'Plan (months)', 'Batch', 'Starts', 'Ends', 'Status'], ...SG.load().members.map(m => [m.id, m.name, m.phone, m.term, m.batch, m.start, m.end, state(m).t])].map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv');
    toast('Member list downloaded.');
  },
  async remind(id) {
    const m = find(id), n = daysTo(m.end);
    const text = `Hi ${m.name.split(' ')[0]}, your SG Fitness Gym plan ${n < 0 ? 'ended' : 'ends'} on ${date(m.end)}. Renew at the front desk or call ${SG.GYM.phones[0]} to keep your streak going.`;
    try { await navigator.clipboard.writeText(text); toast('Reminder copied. Paste it in WhatsApp.'); }
    catch { open(`<h2>Reminder</h2><p style="margin-top:16px;user-select:all">${esc(text)}</p>`); }
  },
  lead(id) {
    const l = SG.load().leads.find(x => x.id === id);
    if (l.status === 'trial') return addForm(l);
    SG.update(() => { l.status = NEXT[l.status][0]; }); toast(`${l.name} moved to ${LANES[l.status]}.`); render();
  }
};
document.addEventListener('click', e => {
  if (e.target === dlg) return dlg.close();
  const f = e.target.closest('[data-filter]'); if (f) { ui.filter = f.dataset.filter; ui.q = ''; }
  const a = e.target.closest('[data-act]'); if (a) return acts[a.dataset.act](a.dataset.id);
  const s = e.target.closest('[data-seg]'); if (s) { ui.filter = s.dataset.seg; return render(); }
  const r = e.target.closest('tr[data-id]'); if (r) profile(find(r.dataset.id));
});
document.addEventListener('input', e => {
  if (e.target.id === 'desk') hits(e.target.value);
  if (e.target.id === 'q') { ui.q = e.target.value; $('#rows').innerHTML = rows(SG.load()); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'desk' && e.key === 'Enter') $('#hits button')?.click(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.id === 'settings') {
    if (v.close <= v.open) { $('.err', f).textContent = 'Closing time has to be after opening time.'; return; }
    SG.update(d => { [1, 3, 6, 12].forEach(t => d.prices[t] = Math.round(+v['p' + t])); d.open = v.open; d.close = v.close; });
    $('.err', f).textContent = ''; return toast('Saved. The website is showing the new details.');
  }
  const pay = (d, m, term) => d.payments.unshift({ id: SG.uid('P'), member: m.id, amount: SG.price(m, term), date: day(), mode: v.mode });
  if (f.dataset.form === 'renew') SG.update(d => { const m = find(f.dataset.id); pay(d, m, v.term); SG.renew(m, v.term); toast(`${m.name} renewed until ${date(m.end)}.`); });
  if (f.dataset.form === 'approve') SG.update(d => { const p = d.payments.find(x => x.id === f.dataset.id), m = find(p.member); delete p.status; if (m) SG.renew(m, p.term); toast(m ? `Approved. ${m.name} is renewed until ${date(m.end)}.` : 'Approved.'); });
  if (f.dataset.form === 'custom') SG.update(() => { const m = find(f.dataset.id); m.custom = {}; [1, 3, 6, 12].forEach(t => { if (v['c' + t] !== '') m.custom[t] = Math.round(+v['c' + t]); }); toast(`Prices saved for ${m.name}.`); });
  if (f.dataset.form === 'expense') SG.update(d => { d.expenses.unshift({ id: SG.uid('E'), name: v.name.trim(), amount: Math.round(+v.amount), date: day() }); toast('Expense saved.'); });
  if (f.dataset.form === 'add') {
    const digits = v.phone.replace(/\D/g, '');
    if (!v.name.trim() || digits.length !== 10) { $('.err', f).textContent = v.name.trim() ? 'The mobile number needs 10 digits.' : 'Add their name first.'; return; }
    SG.update(d => {
      const id = 'SG-' + (Math.max(1000, ...d.members.map(m => +m.id.slice(3))) + 1), lead = d.leads.find(l => l.id === f.dataset.lead);
      const m = { id, name: v.name.trim(), phone: digits.slice(0, 5) + ' ' + digits.slice(5), term: +v.term, start: day(), end: SG.addMonths(day(), +v.term), goal: lead ? lead.goal : 'General fitness', batch: v.batch, visits: [] };
      d.members.unshift(m);
      if (lead) lead.status = 'joined'; pay(d, m, v.term); toast(`${v.name.trim()} added as ${id}.`);
    });
  }
  dlg.close(); render();
});
$('#reset').onclick = () => { if (confirm('Put the sample data back? Anything you added in this demo will be lost.')) { SG.reset(); render(); toast('Demo data is back to the start.'); } };
addEventListener('hashchange', () => { render(); scrollTo(0, 0); view.focus({ preventScroll: true }); });
addEventListener('sg:change', () => { if (!dlg.open && page() !== 'settings' && document.activeElement?.tagName !== 'INPUT') render(); });
render();
